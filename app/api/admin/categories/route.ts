import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { randomUUID } from 'crypto';
import { getUserFromRequest } from '@/lib/auth';

// GET - Fetch all categories
export async function GET(request: NextRequest) {
  try {
    // Verify admin session
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const categories = db.prepare(`
      SELECT * FROM categories 
      ORDER BY name ASC
    `).all();

    return NextResponse.json({ categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

// POST - Create new category
export async function POST(request: NextRequest) {
  try {
    // Verify admin session
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, description, type } = await request.json();

    if (!name || !type) {
      return NextResponse.json(
        { error: 'Name and type are required' },
        { status: 400 }
      );
    }

    const categoryId = randomUUID();
    const now = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO categories (id, name, description, type, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertStmt.run(
      categoryId,
      name,
      description || null,
      type,
      1, // is_active as integer
      now,
      now
    );

    const newCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(categoryId);

    return NextResponse.json({ category: newCategory }, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    );
  }
}

// PUT - Update category
export async function PUT(request: NextRequest) {
  try {
    // Verify admin session
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, name, description, type, is_active } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Category ID is required' },
        { status: 400 }
      );
    }

    // Check if category exists
    const existingCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    const updateFields: any = {};
    const params: any[] = [];
    let query = 'UPDATE categories SET ';
    const setParts: string[] = [];

    if (name !== undefined) {
      setParts.push('name = ?');
      params.push(name);
    }

    if (description !== undefined) {
      setParts.push('description = ?');
      params.push(description);
    }

    if (type !== undefined) {
      setParts.push('type = ?');
      params.push(type);
    }

    if (is_active !== undefined) {
      setParts.push('is_active = ?');
      params.push(typeof is_active === 'boolean' ? (is_active ? 1 : 0) : is_active);
    }

    setParts.push('updated_at = ?');
    params.push(new Date().toISOString());

    query += setParts.join(', ') + ' WHERE id = ?';
    params.push(id);

    const updateStmt = db.prepare(query);
    updateStmt.run(...params);

    const updatedCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);

    return NextResponse.json({ category: updatedCategory });
  } catch (error) {
    console.error('Error updating category:', error);
    return NextResponse.json(
      { error: 'Failed to update category' },
      { status: 500 }
    );
  }
}

// DELETE - Delete category
export async function DELETE(request: NextRequest) {
  try {
    // Verify admin session
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Category ID is required' },
        { status: 400 }
      );
    }

    // Check if category exists
    const existingCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as any;
    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    // Check if category is being used
    const courseCount = db.prepare('SELECT COUNT(*) as count FROM courses WHERE category = ?').get(existingCategory.name) as {count: any};
    const linkCount = db.prepare('SELECT COUNT(*) as count FROM links WHERE category = ?').get(existingCategory.name) as {count: any};
    const groupCount = db.prepare('SELECT COUNT(*) as count FROM study_groups WHERE category = ?').get(existingCategory.name) as {count: any};

    if (courseCount.count > 0 || linkCount.count > 0 || groupCount.count > 0) {
      return NextResponse.json(
        { error: 'Cannot delete category that is being used by courses, links, or study groups' },
        { status: 400 }
      );
    }

    const deleteStmt = db.prepare('DELETE FROM categories WHERE id = ?');
    deleteStmt.run(id);

    return NextResponse.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    );
  }
}