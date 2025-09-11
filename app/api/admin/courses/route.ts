import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all courses from database with enrollment counts
    const stmt = db.prepare(`
      SELECT 
        c.id, c.title, c.description, c.category, c.difficulty_level,
        c.duration_hours, c.referrer_url, c.is_active, c.created_at, c.updated_at,
        COUNT(uc.user_id) as enrolled_students
      FROM courses c
      LEFT JOIN user_courses uc ON c.id = uc.course_id
      GROUP BY c.id, c.title, c.description, c.category, c.difficulty_level,
               c.duration_hours, c.referrer_url, c.is_active, c.created_at, c.updated_at
      ORDER BY c.created_at DESC
    `);
    const courses = stmt.all();
    
    // Transform courses to match expected format
    const coursesWithEnrollment = courses.map(course => ({
      id: course.id,
      title: course.title,
      description: course.description,
      category: course.category,
      difficultyLevel: course.difficulty_level,
      durationHours: course.duration_hours,
      referrerUrl: course.referrer_url || '',
      isActive: Boolean(course.is_active),
      enrolledStudents: course.enrolled_students || 0,
      createdAt: new Date(course.created_at),
      updatedAt: new Date(course.updated_at)
    }));

    return NextResponse.json({ courses: coursesWithEnrollment });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json(
      { error: 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const courseData = await request.json();
    
    if (!courseData.title || !courseData.category) {
      return NextResponse.json(
        { error: 'Title and category are required' },
        { status: 400 }
      );
    }

    const courseId = uuidv4();
    const now = new Date().toISOString();
    
    // Create course in database
    const insertStmt = db.prepare(`
      INSERT INTO courses (
        id, title, description, category, difficulty_level, 
        duration_hours, referrer_url, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    try {
      insertStmt.run(
        courseId,
        courseData.title,
        courseData.description || null,
        courseData.category,
        courseData.difficultyLevel || 'beginner',
        courseData.durationHours || 0,
        courseData.referrerUrl || null,
        courseData.isActive !== undefined ? (courseData.isActive ? 1 : 0) : 1,
        now,
        now
      );
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create course' },
        { status: 500 }
      );
    }

    const course = {
      id: courseId,
      title: courseData.title,
      description: courseData.description || '',
      category: courseData.category,
      difficultyLevel: courseData.difficultyLevel || 'beginner',
      durationHours: courseData.durationHours || 0,
      referrerUrl: courseData.referrerUrl || '',
      isActive: courseData.isActive !== undefined ? courseData.isActive : true,
      enrolledStudents: 0,
      createdAt: new Date(now),
      updatedAt: new Date(now)
    };
    
    return NextResponse.json({ course });
  } catch (error) {
    console.error('Error creating course:', error);
    return NextResponse.json(
      { error: 'Failed to create course' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseId, ...updateData } = await request.json();
    
    if (!courseId) {
      return NextResponse.json(
        { error: 'Course ID is required' },
        { status: 400 }
      );
    }

    // Validate and prepare update data
    const allowedFields = ['title', 'description', 'category', 'difficulty_level', 'duration_hours', 'referrer_url', 'is_active'];
    const updates: any = {};
    
    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key)) {
        updates[key] = updateData[key];
      }
    });
    
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    updates.updated_at = new Date().toISOString();

    // Build dynamic SQL query
    const setClause = Object.keys(updates).map(field => `${field} = ?`).join(', ');
    const updateStmt = db.prepare(`UPDATE courses SET ${setClause} WHERE id = ?`);
    
    try {
      const values = Object.values(updates);
      values.push(courseId);
      const result = updateStmt.run(...values);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Course not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to update course' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true,
      message: 'Course updated successfully'
    });
  } catch (error) {
    console.error('Error updating course:', error);
    return NextResponse.json(
      { error: 'Failed to update course' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('id');
    
    if (!courseId) {
      return NextResponse.json(
        { error: 'Course ID is required' },
        { status: 400 }
      );
    }

    // Delete course from database (will cascade delete related records)
    const deleteStmt = db.prepare('DELETE FROM courses WHERE id = ?');
    
    try {
      const result = deleteStmt.run(courseId);
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Course not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to delete course' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting course:', error);
    return NextResponse.json(
      { error: 'Failed to delete course' },
      { status: 500 }
    );
  }
}