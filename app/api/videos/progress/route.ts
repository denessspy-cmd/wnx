import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';

// GET - جلب تقدم المستخدم في فيديو معين
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id');
    const videoId = searchParams.get('video_id');
    
    if (!userId || !videoId) {
      return NextResponse.json({ 
        error: 'user_id and video_id are required' 
      }, { status: 400 });
    }

    const progress = db.prepare(`
      SELECT * FROM user_video_progress 
      WHERE user_id = ? AND video_id = ?
    `).get(userId, videoId);

    return NextResponse.json({ progress: progress || null });
  } catch (error) {
    console.error('Error fetching video progress:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - تحديث تقدم المستخدم في مشاهدة الفيديو
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      user_id,
      video_id,
      watch_time_seconds,
      last_position_seconds,
      completed
    } = body;

    if (!user_id || !video_id) {
      return NextResponse.json({ 
        error: 'user_id and video_id are required' 
      }, { status: 400 });
    }

    // التحقق من وجود الفيديو
    const videoExists = db.prepare('SELECT id FROM videos WHERE id = ?').get(video_id);
    if (!videoExists) {
      return NextResponse.json({ 
        error: 'Video not found' 
      }, { status: 404 });
    }

    // التحقق من وجود المستخدم
    const userExists = db.prepare('SELECT id FROM users WHERE id = ?').get(user_id);
    if (!userExists) {
      return NextResponse.json({ 
        error: 'User not found' 
      }, { status: 404 });
    }

    
    // التحقق من وجود سجل سابق
    const existingProgress = db.prepare(`
      SELECT * FROM user_video_progress 
      WHERE user_id = ? AND video_id = ?
    `).get(user_id, video_id);

    if (existingProgress) {
      // تحديث السجل الموجود
      const stmt = db.prepare(`
        UPDATE user_video_progress SET 
          watch_time_seconds = COALESCE(?, watch_time_seconds),
          last_position_seconds = COALESCE(?, last_position_seconds),
          completed = COALESCE(?, completed),
          completion_date = CASE 
            WHEN ? = TRUE AND completed = FALSE THEN CURRENT_TIMESTAMP 
            ELSE completion_date 
          END,
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND video_id = ?
      `);
      
      stmt.run(
        watch_time_seconds,
        last_position_seconds,
        completed ? 1 : 0,
        completed ? 1 : 0,
        user_id,
        video_id
      );
    } else {
      // إنشاء سجل جديد
      const stmt = db.prepare(`
        INSERT INTO user_video_progress (
          user_id, video_id, watch_time_seconds, 
          last_position_seconds, completed, completion_date
        ) VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      stmt.run(
        user_id,
        video_id,
        watch_time_seconds || 0,
        last_position_seconds || 0,
        completed ? 1 : 0,
        completed ? new Date().toISOString() : null
      );
    }

    // جلب السجل المحدث
    const updatedProgress = db.prepare(`
      SELECT * FROM user_video_progress 
      WHERE user_id = ? AND video_id = ?
    `).get(user_id, video_id);
    
    return NextResponse.json({ progress: updatedProgress });
  } catch (error) {
    console.error('Error updating video progress:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET - جلب تقدم المستخدم في جميع فيديوهات درس معين
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id');
    const lessonId = searchParams.get('lesson_id');
    
    if (!userId || !lessonId) {
      return NextResponse.json({ 
        error: 'user_id and lesson_id are required' 
      }, { status: 400 });
    }

    const progress = db.prepare(`
      SELECT 
        v.id as video_id,
        v.title,
        v.duration_minutes,
        v.order_index,
        uvp.watch_time_seconds,
        uvp.last_position_seconds,
        uvp.completed,
        uvp.completion_date,
        CASE 
          WHEN uvp.watch_time_seconds IS NULL THEN 0
          WHEN v.duration_minutes IS NULL OR v.duration_minutes = 0 THEN 0
          ELSE ROUND((uvp.watch_time_seconds * 100.0) / (v.duration_minutes * 60), 2)
        END as progress_percentage
      FROM videos v
      LEFT JOIN user_video_progress uvp ON v.id = uvp.video_id AND uvp.user_id = ?
      WHERE v.lesson_id = ? AND v.is_active = TRUE
      ORDER BY v.order_index ASC
    `).all(userId, lessonId);

    return NextResponse.json({ progress });
  } catch (error) {
    console.error('Error fetching lesson video progress:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}