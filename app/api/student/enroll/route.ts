import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import { randomUUID } from 'crypto';
import { safeParseJSON } from '@/lib/safe-json';

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await safeParseJSON(request);
    if (error) return error;
    
    const { courseId } = data;
    
    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    const userId = user.id;

    // Check if course exists and is active
    const courseStmt = db.prepare('SELECT id, title FROM courses WHERE id = ? AND is_active = 1');
    const course = courseStmt.get(courseId);
    
    if (!course) {
      return NextResponse.json({ error: 'Course not found or inactive' }, { status: 404 });
    }

    // Check if user is already enrolled
    const existingEnrollmentStmt = db.prepare('SELECT user_id FROM user_courses WHERE user_id = ? AND course_id = ?');
    const existingEnrollment = existingEnrollmentStmt.get(userId, courseId);
    
    if (existingEnrollment) {
      return NextResponse.json({ error: 'Already enrolled in this course' }, { status: 409 });
    }

    // Enroll user in course
    const enrollStmt = db.prepare(`
      INSERT INTO user_courses (user_id, course_id, enrollment_date, progress, completed)
      VALUES (?, ?, CURRENT_TIMESTAMP, 0.0, FALSE)
    `);
    
    enrollStmt.run(userId, courseId);

    return NextResponse.json({ 
      message: 'Successfully enrolled in course',
      courseTitle: (course as { title?: string })?.title
    });
  } catch (error) {
    console.error('Error enrolling in course:', error);
    return NextResponse.json(
      { error: 'Failed to enroll in course' },
      { status: 500 }
    );
  }
}

// Update course progress
export async function PUT(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await safeParseJSON(request);
    if (error) return error;
    
    const { courseId, progress, completed } = data;
    
    if (!courseId || progress === undefined) {
      return NextResponse.json({ error: 'Course ID and progress are required' }, { status: 400 });
    }

    const userId = user.id;

    // Check if user is enrolled in the course
    const enrollmentStmt = db.prepare('SELECT user_id FROM user_courses WHERE user_id = ? AND course_id = ?');
    const enrollment = enrollmentStmt.get(userId, courseId);
    
    if (!enrollment) {
      return NextResponse.json({ error: 'Not enrolled in this course' }, { status: 404 });
    }

    // Update progress
    const updateStmt = db.prepare(`
      UPDATE user_courses 
      SET progress = ?, completed = ?
      WHERE user_id = ? AND course_id = ?
    `);
    
    updateStmt.run(progress, completed ? 1 : 0, userId, courseId);

    return NextResponse.json({ 
      message: 'Progress updated successfully',
      progress,
      completed: completed || false
    });
  } catch (error) {
    console.error('Error updating course progress:', error);
    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    );
  }
}

// Unenroll from course
export async function DELETE(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    
    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    const userId = user.id;

    // Check if user is enrolled in the course
    const enrollmentStmt = db.prepare('SELECT user_id FROM user_courses WHERE user_id = ? AND course_id = ?');
    const enrollment = enrollmentStmt.get(userId, courseId);
    
    if (!enrollment) {
      return NextResponse.json({ error: 'Not enrolled in this course' }, { status: 404 });
    }

    // Remove enrollment
    const deleteStmt = db.prepare('DELETE FROM user_courses WHERE user_id = ? AND course_id = ?');
    deleteStmt.run(userId, courseId);

    return NextResponse.json({ 
      message: 'Successfully unenrolled from course'
    });
  } catch (error) {
    console.error('Error unenrolling from course:', error);
    return NextResponse.json(
      { error: 'Failed to unenroll from course' },
      { status: 500 }
    );
  }
}