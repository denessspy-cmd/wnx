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

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const type = searchParams.get('type');

    let query = `
      SELECT id, title, url, description, category, type, is_active, 
             created_at, updated_at
      FROM links 
      WHERE 1=1
    `;
    const params: any[] = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC';

    const stmt = db.prepare(query);
    const links = stmt.all(...params);

    // Transform links to match expected format
    const transformedLinks = links.map(link => ({
      id: link.id,
      title: link.title,
      url: link.url,
      description: link.description,
      category: link.category,
      type: link.type,
      isActive: Boolean(link.is_active),
      createdAt: new Date(link.created_at),
      updatedAt: new Date(link.updated_at)
    }));

    return NextResponse.json({ links: transformedLinks });
  } catch (error) {
    console.error('Error fetching links:', error);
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
    const { title, url, description, category, type } = body;

    if (!title || !url) {
      return NextResponse.json({ error: 'Title and URL are required' }, { status: 400 });
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
    }

    const linkId = uuidv4();
    const now = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO links (
        id, title, url, description, category, type, is_active, 
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      insertStmt.run(
        linkId,
        title,
        url,
        description || null,
        category || null,
        type || 'website',
        1, // is_active (SQLite boolean as integer)
        now,
        now
      );
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create link' },
        { status: 500 }
      );
    }

    const link = {
      id: linkId,
      title,
      url,
      description: description || '',
      category: category || '',
      type: type || 'website',
      isActive: true,
      createdAt: new Date(now),
      updatedAt: new Date(now)
    };

    return NextResponse.json({ link }, { status: 201 });
  } catch (error) {
    console.error('Error creating link:', error);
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
      return NextResponse.json({ error: 'Link ID is required' }, { status: 400 });
    }

    // Validate URL if provided
    if (updates.url) {
      try {
        new URL(updates.url);
      } catch {
        return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
      }
    }

    // Validate and prepare update data
    const allowedFields = ['title', 'url', 'description', 'category', 'type', 'is_active'];
    const updateFields: any = {};
    
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        if (key === 'is_active' && typeof updates[key] === 'boolean') {
          updateFields[key] = updates[key] ? 1 : 0; // Convert boolean to integer for SQLite
        } else {
          updateFields[key] = updates[key];
        }
      }
    });
    
    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    updateFields.updated_at = new Date().toISOString();

    // Build dynamic SQL query
    const setClause = Object.keys(updateFields).map(field => `${field} = ?`).join(', ');
    const updateStmt = db.prepare(`UPDATE links SET ${setClause} WHERE id = ?`);
    
    try {
      const values = Object.values(updateFields);
      values.push(id);
      const result = updateStmt.run(...values);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Link not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to update link' },
        { status: 500 }
      );
    }

    // Fetch and return updated link
    const selectStmt = db.prepare(`
      SELECT id, title, url, description, category, type, is_active,
             created_at, updated_at
      FROM links WHERE id = ?
    `);
    const updatedLink = selectStmt.get(id);

    if (!updatedLink) {
      return NextResponse.json(
        { error: 'Link not found after update' },
        { status: 404 }
      );
    }

    const transformedLink = {
      id: updatedLink.id,
      title: updatedLink.title,
      url: updatedLink.url,
      description: updatedLink.description,
      category: updatedLink.category,
      type: updatedLink.type,
      isActive: Boolean(updatedLink.is_active),
      createdAt: new Date(updatedLink.created_at),
      updatedAt: new Date(updatedLink.updated_at)
    };

    return NextResponse.json({ link: transformedLink });
  } catch (error) {
    console.error('Error updating link:', error);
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
      return NextResponse.json({ error: 'Link ID is required' }, { status: 400 });
    }

    const deleteStmt = db.prepare('DELETE FROM links WHERE id = ?');
    
    try {
      const result = deleteStmt.run(id);
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Link not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to delete link' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true,
      message: 'Link deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting link:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}