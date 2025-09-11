import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Mark all notifications as read for this user
    const notifications = db.prepare(`
      SELECT id FROM notifications 
      WHERE is_active = 1 AND (target_audience = 'all' OR target_audience = ?)
    `).all(user.role === 'admin' ? 'admins' : 'students');

    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO user_notifications (user_id, notification_id, is_read)
      VALUES (?, ?, 1)
    `);

    const insertMany = db.transaction((notifs: any[]) => {
      for (const notif of notifs) {
        insertStmt.run(user.id, notif.id);
      }
    });

    insertMany(notifications);

    return NextResponse.json({ 
      success: true, 
      message: `Cleared ${notifications.length} notifications` 
    });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}