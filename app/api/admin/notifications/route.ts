import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    console.log(user)
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const status = searchParams.get('status');
    const limit = searchParams.get('limit') || '50';
    const offset = searchParams.get('offset') || '0';

    let query = `
      SELECT 
        n.id, n.title, n.message, n.type, n.priority,
        n.target_audience as targetAudience, n.scheduled_for as scheduledFor,
        n.sent_at as sentAt, n.expires_at as expiresAt,
        n.created_at as createdAt, n.created_by as createdBy,
        u.full_name as createdByUsername
      FROM notifications n
      LEFT JOIN users u ON n.created_by = u.id
      WHERE 1=1
    `;
    
    const params: any[] = [];

    if (type) {
      query += ' AND n.type = ?';
      params.push(type);
    }

    if (status) {
      if (status === 'sent') {
        query += ' AND n.sent_at IS NOT NULL';
      } else if (status === 'pending') {
        query += ' AND n.sent_at IS NULL AND n.scheduled_for > datetime("now")';
      } else if (status === 'expired') {
        query += ' AND n.expires_at < datetime("now")';
      }
    }

    query += ' ORDER BY n.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const stmt = db.prepare(query);
    const notifications = stmt.all(...params);

    // Transform notifications to match expected format
    const transformedNotifications = notifications.map(notification => ({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      priority: notification.priority,
      targetAudience: notification.targetAudience,
      scheduledFor: notification.scheduledFor ? new Date(notification.scheduledFor) : null,
      sentAt: notification.sentAt ? new Date(notification.sentAt) : null,
      expiresAt: notification.expiresAt ? new Date(notification.expiresAt) : null,
      createdAt: new Date(notification.createdAt),
      createdBy: notification.createdBy,
      createdByUsername: notification.createdByUsername
    }));

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM notifications n
      LEFT JOIN users u ON n.created_by = u.id
      WHERE 1=1
    `;
    const countParams: any[] = [];

    if (type) {
      countQuery += ' AND n.type = ?';
      countParams.push(type);
    }

    if (status) {
      if (status === 'sent') {
        countQuery += ' AND n.sent_at IS NOT NULL';
      } else if (status === 'pending') {
        countQuery += ' AND n.sent_at IS NULL AND n.scheduled_for > datetime("now")';
      } else if (status === 'expired') {
        countQuery += ' AND n.expires_at < datetime("now")';
      }
    }

    const countStmt = db.prepare(countQuery);
    const { total } = countStmt.get(...countParams);

    return NextResponse.json({ 
      notifications: transformedNotifications,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, message, type, priority, targetAudience, scheduledFor, expiresAt } = body;

    if (!title || !message || !type) {
      return NextResponse.json(
        { error: 'Title, message, and type are required' },
        { status: 400 }
      );
    }

    const notificationId = uuidv4();
    const now = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO notifications (
        id, title, message, type, priority, target_audience,
        scheduled_for, expires_at, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      insertStmt.run(
        notificationId,
        title,
        message,
        type,
        priority || 'medium',
        targetAudience || 'all',
        scheduledFor || null,
        expiresAt || null,
        user.id,
        now,
        now
      );
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create notification' },
        { status: 500 }
      );
    }

    const newNotification = {
      id: notificationId,
      title,
      message,
      type,
      priority: priority || 'medium',
      targetAudience: targetAudience || 'all',
      scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
      sentAt: null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      createdAt: new Date(now),
      createdBy: user.id,
      createdByUsername: user.username
    };

    return NextResponse.json({ notification: newNotification }, { status: 201 });
  } catch (error) {
    console.error('Error creating notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Notification ID is required' }, { status: 400 });
    }

    // Validate and prepare update data
    const allowedFields = ['title', 'message', 'type', 'priority', 'target_audience', 'scheduled_for', 'expires_at', 'sent_at'];
    const updateFields: any = {};
    
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        updateFields[key] = updates[key];
      }
    });
    
    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    updateFields.updated_at = new Date().toISOString();

    // Build dynamic SQL query
    const setClause = Object.keys(updateFields).map(field => `${field} = ?`).join(', ');
    const updateStmt = db.prepare(`UPDATE notifications SET ${setClause} WHERE id = ?`);
    
    try {
      const values = Object.values(updateFields);
      values.push(id);
      const result = updateStmt.run(...values);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Notification not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to update notification' },
        { status: 500 }
      );
    }

    // Fetch and return updated notification
    const selectStmt = db.prepare(`
      SELECT 
        n.id, n.title, n.message, n.type, n.priority,
        n.target_audience as targetAudience, n.scheduled_for as scheduledFor,
        n.sent_at as sentAt, n.expires_at as expiresAt,
        n.created_at as createdAt, n.created_by as createdBy,
        u.username as createdByUsername
      FROM notifications n
      LEFT JOIN users u ON n.created_by = u.id
      WHERE n.id = ?
    `);
    const updatedNotification = selectStmt.get(id);

    if (!updatedNotification) {
      return NextResponse.json(
        { error: 'Notification not found after update' },
        { status: 404 }
      );
    }

    const transformedNotification = {
      id: updatedNotification.id,
      title: updatedNotification.title,
      message: updatedNotification.message,
      type: updatedNotification.type,
      priority: updatedNotification.priority,
      targetAudience: updatedNotification.targetAudience,
      scheduledFor: updatedNotification.scheduledFor ? new Date(updatedNotification.scheduledFor) : null,
      sentAt: updatedNotification.sentAt ? new Date(updatedNotification.sentAt) : null,
      expiresAt: updatedNotification.expiresAt ? new Date(updatedNotification.expiresAt) : null,
      createdAt: new Date(updatedNotification.createdAt),
      createdBy: updatedNotification.createdBy,
      createdByUsername: updatedNotification.createdByUsername
    };

    return NextResponse.json({ notification: transformedNotification });
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const olderThan = searchParams.get('olderThan');

    if (id) {
      // Delete specific notification
      const deleteStmt = db.prepare('DELETE FROM notifications WHERE id = ?');
      const result = deleteStmt.run(id);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Notification not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ 
        success: true,
        message: 'Notification deleted successfully'
      });
    }

    if (olderThan) {
      // Delete notifications older than specified date
      const deleteStmt = db.prepare('DELETE FROM notifications WHERE created_at < ?');
      const result = deleteStmt.run(olderThan);

      return NextResponse.json({ 
        success: true,
        message: `${result.changes} notifications deleted successfully`
      });
    }

    return NextResponse.json(
      { error: 'Either id or olderThan parameter is required' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error deleting notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}