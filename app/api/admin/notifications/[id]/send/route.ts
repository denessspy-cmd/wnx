import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: notificationId } = await params;
    if (!notificationId) {
      return NextResponse.json({ error: 'Notification ID is required' }, { status: 400 });
    }

    // Get the notification
    const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(notificationId);
    if (!notification) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    // Get target users based on audience
    let targetUsers: any[] = [];
    
    if (notification.target_audience === 'all') {
      targetUsers = db.prepare('SELECT id FROM users WHERE is_active = 1').all();
    } else if (notification.target_audience === 'students') {
      targetUsers = db.prepare('SELECT id FROM users WHERE is_admin = 0 AND is_active = 1').all();
    } else if (notification.target_audience === 'admins') {
      targetUsers = db.prepare('SELECT id FROM users WHERE is_admin = 1 AND is_active = 1').all();
    }

    // Create user notifications for each target user
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO user_notifications (user_id, notification_id)
      VALUES (?, ?)
    `);

    const insertMany = db.transaction((users: any[]) => {
      for (const targetUser of users) {
        insertStmt.run(targetUser.id, notificationId);
      }
    });

    insertMany(targetUsers);

    return NextResponse.json({
      success: true,
      message: `Notification sent to ${targetUsers.length} users`,
      recipients: targetUsers.length
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}