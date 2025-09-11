import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const isActive = searchParams.get('active');
    const search = searchParams.get('search');
    const category = searchParams.get('category');
    const type = searchParams.get('type');

    // Get all courses from database
    const stmt = db.prepare(`
      SELECT id, title, description, category, level, 
             duration_hours, price, is_published, created_at, updated_at
      FROM courses 
      WHERE is_published = 1
      ORDER BY created_at DESC
    `);
    let courses = stmt.all();

    // Filter by active status if specified
    if (isActive !== null) {
      const activeFilter = isActive === 'true';
      courses = courses.filter((course: any) => course.is_active === activeFilter);
    }

    // Filter by category if specified
    if (category) {
      courses = courses.filter((course: any) => 
        course.category?.toLowerCase() === category.toLowerCase()
      );
    }

    // Filter by type if specified
    if (type) {
      courses = courses.filter((course: any) => 
        course.category?.toLowerCase() === type.toLowerCase()
      );
    }

    // Search in title and description if specified
    if (search) {
      const searchLower = search.toLowerCase();
      courses = courses.filter((course: any) => 
        course.title.toLowerCase().includes(searchLower) ||
        course.description?.toLowerCase().includes(searchLower) ||
        course.instructor?.toLowerCase().includes(searchLower)
      );
    }

    // Group courses by category for better organization
    const groupedCourses = courses.reduce((acc: any, course: any) => {
      const cat = course.category || 'uncategorized';
      if (!acc[cat]) {
        acc[cat] = [];
      }
      acc[cat].push(course);
      return acc;
    }, {} as Record<string, any>);

    return NextResponse.json({ 
      courses,
      groupedCourses,
      categories: Object.keys(groupedCourses as Record<string, unknown>)
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, instructor, category, duration, difficulty, prerequisites } = body;

    if (!title) {
      return NextResponse.json({ error: 'Course title is required' }, { status: 400 });
    }

    // Validate difficulty level
    if (difficulty && !['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
      return NextResponse.json({ error: 'Invalid difficulty level. Use: beginner, intermediate, or advanced' }, { status: 400 });
    }

    // Create course in database
    const insertStmt = db.prepare(`
      INSERT INTO courses (
        title, description, category, level, duration_hours, 
        price, is_published, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const now = new Date().toISOString();
    const result = insertStmt.run(
      title,
      description || null,
      category || null,
      difficulty || 'beginner',
      duration || 0,
      0, // price
      0, // is_published
      now,
      now
    );
    
    const course = {
       id: result.lastInsertRowid,
       title,
       description,
       category,
       level: difficulty || 'beginner',
       duration_hours: duration || 0,
       price: 0,
       is_published: false,
       created_at: now,
       updated_at: now
     };

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error('Error creating course:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { id, difficulty, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    // Validate difficulty level if provided
    if (difficulty && !['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
      return NextResponse.json({ error: 'Invalid difficulty level. Use: beginner, intermediate, or advanced' }, { status: 400 });
    }

    if (difficulty) {
      updates.difficulty = difficulty;
    }

    // Update course in database
    const fields = Object.keys(updates);
    const values = Object.values(updates);
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    
    const updateStmt = db.prepare(`UPDATE courses SET ${setClause}, updated_at = ? WHERE id = ?`);
    const result = updateStmt.run(...values, new Date().toISOString(), id);
    
    if (result.changes === 0) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Get updated course
    const getStmt = db.prepare('SELECT * FROM courses WHERE id = ?');
    const updatedCourse = getStmt.get(id);
    return NextResponse.json({ course: updatedCourse });
  } catch (error) {
    console.error('Error updating course:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 });
    }

    // Delete course from database
    const deleteStmt = db.prepare('DELETE FROM courses WHERE id = ?');
    const result = deleteStmt.run(id);
    
    if (result.changes === 0) {
      return NextResponse.json({ error: 'Course not found or deletion failed' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}