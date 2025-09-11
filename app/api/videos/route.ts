import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { v4 as uuidv4 } from 'uuid';

// GET - جلب جميع الفيديوهات لدرس معين
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lessonId = searchParams.get('lesson_id');
    
    if (!lessonId) {
      return NextResponse.json({ error: 'lesson_id is required' }, { status: 400 });
    }

    const videos = db.prepare(`
      SELECT * FROM videos 
      WHERE lesson_id = ? AND is_active = TRUE 
      ORDER BY order_index ASC
    `).all(lessonId);

    return NextResponse.json({ videos });
  } catch (error) {
    console.error('Error fetching videos:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - إضافة فيديو جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      lesson_id,
      title,
      description,
      video_url,
      duration_minutes,
      order_index,
      thumbnail_url,
      use_custom_headers,
      custom_referer,
      custom_origin
    } = body;

    if (!lesson_id || !title || !video_url) {
      return NextResponse.json({ 
        error: 'lesson_id, title, and video_url are required' 
      }, { status: 400 });
    }

    const videoId = uuidv4();
    
    const stmt = db.prepare(`
      INSERT INTO videos (
        id, lesson_id, title, description, video_url, 
        duration_minutes, order_index, thumbnail_url,
        use_custom_headers, custom_referer, custom_origin
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      videoId,
      lesson_id,
      title,
      description || null,
      video_url,
      duration_minutes || null,
      order_index || 0,
      thumbnail_url || null,
      use_custom_headers || false,
      custom_referer || null,
      custom_origin || null
    );

    const newVideo = db.prepare('SELECT * FROM videos WHERE id = ?').get(videoId);
    
    return NextResponse.json({ video: newVideo }, { status: 201 });
  } catch (error) {
    console.error('Error creating video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT - تحديث فيديو موجود
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      title,
      description,
      video_url,
      duration_minutes,
      order_index,
      thumbnail_url,
      use_custom_headers,
      custom_referer,
      custom_origin,
      is_active
    } = body;

    if (!id) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }

    
    const stmt = db.prepare(`
      UPDATE videos SET 
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        video_url = COALESCE(?, video_url),
        duration_minutes = COALESCE(?, duration_minutes),
        order_index = COALESCE(?, order_index),
        thumbnail_url = COALESCE(?, thumbnail_url),
        use_custom_headers = COALESCE(?, use_custom_headers),
        custom_referer = COALESCE(?, custom_referer),
        custom_origin = COALESCE(?, custom_origin),
        is_active = COALESCE(?, is_active),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    const result = stmt.run(
      title,
      description,
      video_url,
      duration_minutes,
      order_index,
      thumbnail_url,
      use_custom_headers,
      custom_referer,
      custom_origin,
      is_active,
      id
    );

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const updatedVideo = db.prepare('SELECT * FROM videos WHERE id = ?').get(id);
    
    return NextResponse.json({ video: updatedVideo });
  } catch (error) {
    console.error('Error updating video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - حذف فيديو
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const videoId = searchParams.get('id');
    
    if (!videoId) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }

    
    // حذف ناعم - تعيين is_active إلى false
    const stmt = db.prepare(`
      UPDATE videos SET 
        is_active = 0,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    const result = stmt.run(videoId);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }
    
    return NextResponse.json({ message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Error deleting video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}