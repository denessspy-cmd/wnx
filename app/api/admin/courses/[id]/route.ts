import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const courseId = params.id;
    
    // Get course data
    const courseStmt = db.prepare(`
      SELECT * FROM courses WHERE id = ?
    `);
    
    const course = courseStmt.get(courseId);
    
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    return NextResponse.json(course);
  } catch (error) {
    console.error('Error fetching course:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const courseId = params.id;
    const courseData = await request.json();
    
    if (!courseData.title || !courseData.category) {
      return NextResponse.json(
        { error: 'Title and category are required' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    
    // Update course in database
    const updateStmt = db.prepare(`
      UPDATE courses SET 
        title = ?, description = ?, category = ?, difficulty_level = ?, 
        duration_hours = ?, referrer_url = ?, updated_at = ?
      WHERE id = ?
    `);
    
    const result = updateStmt.run(
      courseData.title,
      courseData.description || '',
      courseData.category,
      courseData.difficultyLevel || 'beginner',
      courseData.durationHours || 0,
      courseData.referrerUrl || '',
      now,
      courseId
    );

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Get updated course
    const courseStmt = db.prepare(`
      SELECT * FROM courses WHERE id = ?
    `);
    
    const updatedCourse = courseStmt.get(courseId);

    return NextResponse.json(updatedCourse);
  } catch (error) {
    console.error('Error updating course:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const courseId = params.id;
    
    // Delete course from database
    const deleteStmt = db.prepare(`
      DELETE FROM courses WHERE id = ?
    `);
    
    const result = deleteStmt.run(courseId);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}