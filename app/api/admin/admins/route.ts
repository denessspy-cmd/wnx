import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const active = searchParams.get('active');

    let query = `
      SELECT 
        id, email, full_name, phone, generation,
        is_admin as isAdmin, is_active as isActive,
        last_login as lastLogin, registration_date as registrationDate,
        created_at as createdAt, updated_at as updatedAt
      FROM users 
      WHERE is_admin = 1
    `;
    const params: any[] = [];

    if (active !== null) {
      query += ' AND is_active = ?';
      params.push(active === 'true' ? 1 : 0);
    }

    query += ' ORDER BY created_at DESC';

    const stmt = db.prepare(query);
    const admins = stmt.all(...params);

    // Remove password from response
    const safeAdmins = admins.map(admin => ({
      id: admin.id,
      email: admin.email,
      fullName: admin.full_name,
      phone: admin.phone,
      generation: admin.generation,
      isAdmin: Boolean(admin.isAdmin),
      isActive: Boolean(admin.isActive),
      lastLogin: admin.lastLogin ? new Date(admin.lastLogin).toISOString() : null,
      registrationDate: admin.registrationDate ? new Date(admin.registrationDate).toISOString() : null,
      createdAt: new Date(admin.createdAt).toISOString(),
      updatedAt: new Date(admin.updatedAt).toISOString()
    }));

    return NextResponse.json({ admins: safeAdmins });
  } catch (error) {
    console.error('Error fetching admins:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { email, password, fullName } = body;

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: 'Email, password, and full name are required' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const checkStmt = db.prepare(`
      SELECT id FROM users 
      WHERE email = ?
    `);
    const existingUser = checkStmt.get(email);
    
    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const adminId = uuidv4();
    const now = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO users (
        id, email, password_hash, full_name,
        is_admin, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      insertStmt.run(
        adminId,
        email,
        hashedPassword,
        fullName,
        true, // is_admin
        true, // is_active
        now,
        now
      );
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create admin' },
        { status: 500 }
      );
    }

    const newAdmin = {
      id: adminId,
      email,
      fullName,
      isAdmin: true,
      isActive: true,
      lastLogin: null,
      createdAt: new Date(now),
      updatedAt: new Date(now)
    };

    return NextResponse.json({ admin: newAdmin }, { status: 201 });
  } catch (error) {
    console.error('Error creating admin:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Admin ID is required' }, { status: 400 });
    }

    // Validate and prepare update data
    const updateFields: any = {};
    
    // Map frontend fields to database fields
    if (updates.fullName) {
      updateFields.full_name = updates.fullName;
    }
    if (updates.email) {
      updateFields.email = updates.email;
    }
    if (updates.phone) {
      updateFields.phone = updates.phone;
    }
    if (updates.generation !== undefined) {
      updateFields.generation = updates.generation;
    }
    if (updates.is_active !== undefined) {
      updateFields.is_active = updates.is_active;
    }
    if (updates.first_name) {
      updateFields.first_name = updates.first_name;
    }
    if (updates.last_name) {
      updateFields.last_name = updates.last_name;
    }

    // Handle password update separately
    if (updates.password) {
      updateFields.password_hash = await bcrypt.hash(updates.password, 10);
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    updateFields.updated_at = new Date().toISOString();

    // Build dynamic SQL query
    const setClause = Object.keys(updateFields).map(field => `${field} = ?`).join(', ');
    const updateStmt = db.prepare(`UPDATE users SET ${setClause} WHERE id = ? AND is_admin = 1`);
    
    try {
      const values = Object.values(updateFields);
      values.push(id);
      const result = updateStmt.run(...values);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Admin not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to update admin' },
        { status: 500 }
      );
    }

    // Fetch and return updated admin
    const selectStmt = db.prepare(`
      SELECT id, email, full_name, phone, generation,
             is_admin as isAdmin, is_active as isActive,
             last_login as lastLogin, registration_date as registrationDate,
             created_at as createdAt, updated_at as updatedAt
      FROM users
      WHERE id = ?
    `);
    const updatedAdmin = selectStmt.get(id);

    if (!updatedAdmin) {
      return NextResponse.json(
        { error: 'Admin not found after update' },
        { status: 404 }
      );
    }

    const transformedAdmin = {
      id: updatedAdmin.id,
      email: updatedAdmin.email,
      fullName: updatedAdmin.full_name || '',
      phone: updatedAdmin.phone || '',
      generation: updatedAdmin.generation || new Date().getFullYear(),
      isAdmin: Boolean(updatedAdmin.isAdmin),
      isActive: Boolean(updatedAdmin.isActive),
      lastLogin: updatedAdmin.lastLogin ? new Date(updatedAdmin.lastLogin) : null,
      registrationDate: updatedAdmin.registrationDate ? new Date(updatedAdmin.registrationDate) : new Date(),
      createdAt: new Date(updatedAdmin.createdAt),
      updatedAt: new Date(updatedAdmin.updatedAt)
    };

    return NextResponse.json({ admin: transformedAdmin });
  } catch (error) {
    console.error('Error updating admin:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Admin ID is required' }, { status: 400 });
    }

    // Prevent deleting the last admin
    const countStmt = db.prepare(`
      SELECT COUNT(*) as count FROM users WHERE is_admin = 1 AND is_active = 1
    `);
    const { count } = countStmt.get();
    
    if (count <= 1) {
      return NextResponse.json(
        { error: 'Cannot delete the last active admin' },
        { status: 400 }
      );
    }

    const deleteStmt = db.prepare('DELETE FROM users WHERE id = ? AND is_admin = 1');
    
    try {
      const result = deleteStmt.run(id);
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Admin not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to delete admin' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true,
      message: 'Admin deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting admin:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}