import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get all students from database
    const stmt = db.prepare(`
      SELECT 
        id, full_name, email, phone, generation, 
        registration_date, is_active, is_admin, last_login
      FROM users 
      
      ORDER BY registration_date DESC
    `);
    const users = stmt.all() as any[];
    
    // Get enrollment counts for each student
    const enrollmentStmt = db.prepare(`
      SELECT user_id, COUNT(*) as course_count
      FROM user_courses
      GROUP BY user_id
    `);
    const enrollments = enrollmentStmt.all() as any[];
    
    const enrollmentMap = new Map(
      enrollments.map((e: any) => [e.user_id, e.course_count])
    );

    // Transform users to match the Student interface
    const students = users.map((user: any) => ({
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone || 'N/A',
      generation: user.generation || 0,
      registrationDate: new Date(user.registration_date),
      isActive: Boolean(user.is_active),
      isAdmin: Boolean(user.is_admin),
      coursesEnrolled: enrollmentMap.get(user.id) || 0,
      lastLogin: user.last_login ? new Date(user.last_login) : undefined,
    }));
    // console.log(users)

    return NextResponse.json({ students });
  } catch (error) {
    console.error('Error fetching students:', error);
    return NextResponse.json(
      { error: 'Failed to fetch students' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { fullName, email, phone, password, generation } = await request.json();
    
    // Validate required fields
    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: 'Full name, email, and password are required' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const checkStmt = db.prepare('SELECT id FROM users WHERE email = ?');
    const existingUser = checkStmt.get(email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    const userId = uuidv4();
    
    // Create new student
    const insertStmt = db.prepare(`
      INSERT INTO users (
        id, full_name, email, phone, password_hash, generation,
        is_active, is_admin, registration_date, last_login
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    try {
      insertStmt.run(
        userId,
        fullName,
        email,
        phone || null,
        hashedPassword,
        generation || 0,
        1, // is_active
        0, // is_admin
        new Date().toISOString(),
        null // last_login
      );
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create student' },
        { status: 500 }
      );
    }

    const student = {
      id: userId,
      fullName,
      email,
      phone,
      generation: generation || 0,
      isActive: true,
      isAdmin: false,
      coursesEnrolled: 0,
      registrationDate: new Date()
    };

    // Return both keys for compatibility with existing frontend
    return NextResponse.json({ 
      success: true,
      message: 'Student created successfully',
      data: student,
      student
    });
  } catch (error) {
    console.error('Error creating student:', error);
    return NextResponse.json(
      { error: 'Failed to create student' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { studentId, field, value } = await request.json();
    
    if (!studentId || !field) {
      return NextResponse.json(
        { error: 'Student ID and field are required' },
        { status: 400 }
      );
    }

    // Validate field name to prevent SQL injection
    const allowedFields = ['full_name', 'email', 'phone', 'generation', 'is_active', 'is_admin'];
    if (!allowedFields.includes(field)) {
      return NextResponse.json(
        { error: 'Invalid field name' },
        { status: 400 }
      );
    }

    // Coerce value types for SQLite binding
    let coercedValue: any = value;
    if (field === 'is_active' || field === 'is_admin') {
      // SQLite binding does not accept booleans; use 0/1
      coercedValue = value ? 1 : 0;
    } else if (field === 'generation') {
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) {
        return NextResponse.json(
          { error: 'Invalid generation value' },
          { status: 400 }
        );
      }
      coercedValue = parsed;
    } else if (field === 'phone') {
      // Allow null for empty phone values
      coercedValue = (value === '' || value === undefined) ? null : String(value);
    } else if (field === 'email' || field === 'full_name') {
      if (value === null || value === undefined || String(value).trim() === '') {
        return NextResponse.json(
          { error: `${field === 'email' ? 'Email' : 'Full name'} is required` },
          { status: 400 }
        );
      }
      coercedValue = String(value).trim();
    }

    // Update user in database (prevent modifying admin users via this bulk endpoint)
    const updateStmt = db.prepare(`UPDATE users SET ${field} = ?, updated_at = ? WHERE id = ?`);
    
    try {
      const result = updateStmt.run(coercedValue, new Date().toISOString(), studentId);
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Student not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to update student' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true,
      message: 'Student updated successfully'
    });
  } catch (error) {
    console.error('Error updating student:', error);
    return NextResponse.json(
      { error: 'Failed to update student' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('id');
    
    if (!studentId) {
      return NextResponse.json(
        { error: 'Student ID is required' },
        { status: 400 }
      );
    }

    // Delete user from database (this will cascade delete related records)
    const deleteStmt = db.prepare('DELETE FROM users WHERE id = ? AND is_admin = FALSE');
    
    try {
      const result = deleteStmt.run(studentId);
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Student not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to delete student' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true,
      message: 'Student deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting student:', error);
    return NextResponse.json(
      { error: 'Failed to delete student' },
      { status: 500 }
    );
  }
}