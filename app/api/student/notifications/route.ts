import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/database';

interface StudentNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  target_audience: 'all' | 'students' | 'admins';
  is_active: boolean;
  created_at: string;
  updated_at: string;
  read_at?: string;
  user_id?: string;
}

// GET - Fetch notifications for student
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unread') === 'true';
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Get notifications for students (target_audience = 'all' or 'students')
    let query = `
      SELECT n.*, nr.read_at, nr.user_id as read_user_id
      FROM notifications n
      LEFT JOIN notification_reads nr ON n.id = nr.notification_id AND nr.user_id = ?
      WHERE n.is_active = 1 AND (n.target_audience = 'all' OR n.target_audience = 'students')
    `;
    
    const params: any[] = [(payload as { userId?: string })?.userId];

    if (unreadOnly) {
      query += ' AND nr.read_at IS NULL';
    }

    query += ' ORDER BY n.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const stmt = db.prepare(query);
    const notifications = stmt.all(...params) as (StudentNotification & { read_user_id?: string })[];

    // Transform the data to include read status
    const transformedNotifications = notifications.map(notification => ({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      target_audience: notification.target_audience,
      is_active: notification.is_active,
      created_at: notification.created_at,
      updated_at: notification.updated_at,
      read: !!notification.read_at,
      read_at: notification.read_at
    }));

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM notifications n
      LEFT JOIN notification_reads nr ON n.id = nr.notification_id AND nr.user_id = ?
      WHERE n.is_active = 1 AND (n.target_audience = 'all' OR n.target_audience = 'students')
    `;
    
    const countParams: any[] = [(payload as { userId?: string })?.userId];
    
    if (unreadOnly) {
      countQuery += ' AND nr.read_at IS NULL';
    }

    const countStmt = db.prepare(countQuery);
    const { total } = countStmt.get(...countParams) as { total: number };

    return NextResponse.json({
      notifications: transformedNotifications,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    });
  } catch (error) {
    console.error('Error fetching student notifications:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - Mark notification as read
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { notificationId, markAllAsRead } = body;

    if (markAllAsRead) {
      // Mark all notifications as read for this user
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO notification_reads (notification_id, user_id, read_at)
        SELECT n.id, ?, ?
        FROM notifications n
        WHERE n.is_active = 1 AND (n.target_audience = 'all' OR n.target_audience = 'students')
        AND NOT EXISTS (
          SELECT 1 FROM notification_reads nr 
          WHERE nr.notification_id = n.id AND nr.user_id = ?
        )
      `);
      
      const now = new Date().toISOString();
      stmt.run((payload as { userId?: string })?.userId, now, (payload as { userId?: string })?.userId);
      
      return NextResponse.json({ message: 'All notifications marked as read' });
    } else if (notificationId) {
      // Mark specific notification as read
      if (!notificationId) {
        return NextResponse.json({ error: 'Notification ID is required' }, { status: 400 });
      }

      // Check if notification exists and is accessible to student
      const checkStmt = db.prepare(`
        SELECT id FROM notifications 
        WHERE id = ? AND is_active = 1 AND (target_audience = 'all' OR target_audience = 'students')
      `);
      
      const notification = checkStmt.get(notificationId);
      if (!notification) {
        return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
      }

      // Mark as read
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO notification_reads (notification_id, user_id, read_at)
        VALUES (?, ?, ?)
      `);
      
      const now = new Date().toISOString();
      stmt.run(notificationId, (payload as { userId?: string })?.userId, now);
      
      return NextResponse.json({ message: 'Notification marked as read' });
    } else {
      return NextResponse.json({ error: 'Either notificationId or markAllAsRead is required' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Clear/delete notification for user (soft delete by marking as read)
export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const notificationId = searchParams.get('id');
    const clearAll = searchParams.get('clearAll') === 'true';

    if (clearAll) {
      // Mark all notifications as read (soft delete)
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO notification_reads (notification_id, user_id, read_at)
        SELECT n.id, ?, ?
        FROM notifications n
        WHERE n.is_active = 1 AND (n.target_audience = 'all' OR n.target_audience = 'students')
      `);
      
      const now = new Date().toISOString();
      stmt.run((payload as { userId?: string })?.userId, now);
      
      return NextResponse.json({ message: 'All notifications cleared' });
    } else if (notificationId) {
      // Mark specific notification as read (soft delete)
      const checkStmt = db.prepare(`
        SELECT id FROM notifications 
        WHERE id = ? AND is_active = 1 AND (target_audience = 'all' OR target_audience = 'students')
      `);
      
      const notification = checkStmt.get(notificationId);
      if (!notification) {
        return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
      }

      const stmt = db.prepare(`
        INSERT OR REPLACE INTO notification_reads (notification_id, user_id, read_at)
        VALUES (?, ?, ?)
      `);
      
      const now = new Date().toISOString();
      stmt.run(notificationId, (payload as { userId?: string })?.userId, now);
      
      return NextResponse.json({ message: 'Notification cleared' });
    } else {
      return NextResponse.json({ error: 'Either notification ID or clearAll parameter is required' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error clearing notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}