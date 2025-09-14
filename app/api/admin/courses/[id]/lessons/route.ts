import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const courseId = params.id;
    
    // Get lessons for the course
    const lessonsStmt = db.prepare(`
      SELECT l.*, u.title as unit_title 
      FROM lessons l
      LEFT JOIN units u ON l.unit_id = u.id
      WHERE l.course_id = ?
      ORDER BY l.order_index ASC
    `);
    
    const lessons = lessonsStmt.all(courseId);

    return NextResponse.json(lessons);
  } catch (error) {
    console.error('Error fetching lessons:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const courseId = params.id;
    const lessonData = await request.json();
    
    if (!lessonData.title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    const lessonId = uuidv4();
    const now = new Date().toISOString();
    
    // Create lesson in database
    const insertStmt = db.prepare(`
      INSERT INTO lessons (
        id, course_id, unit_id, title, description, content, 
        video_url, duration_minutes, order_index, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    try {
      insertStmt.run(
        lessonId,
        courseId,
        lessonData.unit_id || null,
        lessonData.title,
        lessonData.description || '',
        lessonData.content || '',
        lessonData.video_url || '',
        lessonData.duration_minutes || 0,
        lessonData.order_index || 0,
        lessonData.is_active !== false,
        now,
        now
      );

      // Get created lesson
      const lessonStmt = db.prepare(`
        SELECT l.*, u.title as unit_title 
        FROM lessons l
        LEFT JOIN units u ON l.unit_id = u.id
        WHERE l.id = ?
      `);
      
      const newLesson = lessonStmt.get(lessonId);

      return NextResponse.json(newLesson, { status: 201 });
    } catch (dbError) {
      console.error('Database error:', dbError);
      return NextResponse.json(
        { error: 'Failed to create lesson' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error creating lesson:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}