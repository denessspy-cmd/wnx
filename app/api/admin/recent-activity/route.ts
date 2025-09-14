import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get recent user registrations
    const registrations = db.prepare(`
      SELECT 
        u.id,
        u.full_name,
        u.created_at as timestamp,
        'registration' as type,
        'New student registered' as description
      FROM users u
      WHERE u.is_admin = 0
      ORDER BY u.created_at DESC
      LIMIT 5
    `).all();

    // Get recent course completions
    const completions = db.prepare(`
      SELECT 
        u.id,
        u.full_name,
        c.title as course_title,
        uc.enrollment_date as timestamp,
        'course_completion' as type,
        'Completed ' || c.title as description
      FROM user_courses uc
      JOIN users u ON uc.user_id = u.id
      JOIN courses c ON uc.course_id = c.id
      WHERE uc.completed = 1
      ORDER BY uc.enrollment_date DESC
      LIMIT 3
    `).all();

    // Get recent admin actions from user activity log
    const adminActions = db.prepare(`
      SELECT 
        ua.id,
        u.full_name,
        ua.action,
        ua.details as description,
        ua.created_at as timestamp,
        'admin_action' as type
      FROM user_activity_log ua
      JOIN users u ON ua.user_id = u.id
      WHERE ua.action IN ('course_created', 'course_updated', 'user_updated', 'settings_changed')
      ORDER BY ua.created_at DESC
      LIMIT 3
    `).all();

    // Get recent logins
    const logins = db.prepare(`
      SELECT 
        u.id,
        u.full_name,
        lh.login_time as timestamp,
        'login' as type,
        'Student login' as description
      FROM login_history lh
      JOIN users u ON lh.user_id = u.id
      WHERE u.is_admin = 0
      ORDER BY lh.login_time DESC
      LIMIT 4
    `).all();

    // Combine and sort all activities
    const allActivities = [
      ...registrations.map((r: any, index: number) => ({
        id: `reg_${r.id}_${index}`,
        type: r.type,
        description: r.description,
        timestamp: r.timestamp,
        user_name: r.full_name
      })),
      ...completions.map((c: any, index: number) => ({
        id: `comp_${c.id}_${index}`,
        type: c.type,
        description: c.description,
        timestamp: c.timestamp,
        user_name: c.full_name
      })),
      ...adminActions.map((a: any, index: number) => ({
        id: `admin_${a.id}_${index}`,
        type: a.type,
        description: a.description,
        timestamp: a.timestamp,
        user_name: a.full_name
      })),
      ...logins.map((l: any, index: number) => ({
        id: `login_${l.id}_${index}`,
        type: l.type,
        description: l.description,
        timestamp: l.timestamp,
        user_name: l.full_name
      }))
    ];

    // Sort by timestamp and limit to 10
    const activities = allActivities
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10);

    return NextResponse.json({ activities });

  } catch (error) {
    console.error('Error fetching recent activity:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}