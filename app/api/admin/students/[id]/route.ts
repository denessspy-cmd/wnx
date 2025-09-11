import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: studentId } = await params;
    const body = await request.json();

    // Validate existence
    const existing = db.prepare('SELECT id FROM users WHERE id = ? AND is_admin = 0').get(studentId);
    if (!existing) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const updates: any = {};
    const allowed = ['fullName', 'email', 'phone', 'generation', 'password'];
    for (const key of Object.keys(body)) {
      if (allowed.includes(key)) updates[key] = body[key];
    }

    // Map to DB column names and coerce values
    const dbUpdates: Record<string, any> = {};
    if (updates.fullName !== undefined) {
      const v = String(updates.fullName).trim();
      if (!v) return NextResponse.json({ error: 'Full name is required' }, { status: 400 });
      dbUpdates.full_name = v;
    }
    if (updates.email !== undefined) {
      const v = String(updates.email).trim();
      if (!v) return NextResponse.json({ error: 'Email is required' }, { status: 400 });
      dbUpdates.email = v;
    }
    if (updates.phone !== undefined) {
      dbUpdates.phone = updates.phone === '' ? null : String(updates.phone);
    }
    if (updates.generation !== undefined) {
      const n = Number(updates.generation);
      if (!Number.isFinite(n)) return NextResponse.json({ error: 'Invalid generation' }, { status: 400 });
      dbUpdates.generation = n;
    }

    // Build SQL
    const fields: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(dbUpdates)) {
      fields.push(`${k} = ?`);
      values.push(v);
    }

    // Handle password separately if provided
    let passwordUpdated = false;
    if (updates.password) {
      const hash = await bcrypt.hash(String(updates.password), 12);
      fields.push('password_hash = ?');
      values.push(hash);
      passwordUpdated = true;
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    fields.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(studentId);

    const stmt = db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ? AND is_admin = 0`);
    const result = stmt.run(...values);
    if (result.changes === 0) {
      return NextResponse.json({ error: 'Student not updated' }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'Student updated successfully', passwordUpdated });
  } catch (error) {
    console.error('Error updating student by id:', error);
    return NextResponse.json({ error: 'Failed to update student' }, { status: 500 });
  }
}


