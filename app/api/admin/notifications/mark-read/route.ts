import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { notification_id } = body;

    if (!notification_id) {
      return NextResponse.json({ error: 'Notification ID is required' }, { status: 400 });
    }

    // Check if notification exists and is active
    const notification = db.prepare(`
      SELECT id FROM notifications 
      WHERE id = ? AND is_active = 1 AND (target_audience = 'all' OR target_audience = ?)
    `).get(notification_id, user.role === 'admin' ? 'admins' : 'students');

    if (!notification) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    // Mark notification as read for this user
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO user_notifications (user_id, notification_id, is_read)
      VALUES (?, ?, 1)
    `);
    
    stmt.run(user.id, notification_id);

    return NextResponse.json({ 
      success: true, 
      message: 'Notification marked as read' 
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}