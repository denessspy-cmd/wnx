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
    const active = searchParams.get('active');

    let query = `
      SELECT 
        sg.id, sg.title, sg.description, sg.category, sg.member_count,
        sg.max_members, sg.group_link, sg.created_date, sg.last_activity,
        sg.is_active
      FROM study_groups sg
      WHERE 1=1
    `;
    const params: any[] = [];

    if (category) {
      query += ' AND sg.category = ?';
      params.push(category);
    }

    if (active !== null) {
      query += ' AND sg.is_active = ?';
      params.push(active === 'true' ? 1 : 0);
    }

    query += ' ORDER BY sg.created_date DESC';

    const stmt = db.prepare(query);
    const groups = stmt.all(...params);

    // Transform groups to match expected format
    const transformedGroups = groups.map(group => ({
      id: group.id,
      title: group.title,
      description: group.description,
      category: group.category,
      memberCount: group.member_count,
      maxMembers: group.max_members,
      groupLink: group.group_link,
      createdDate: new Date(group.created_date),
      lastActivity: new Date(group.last_activity),
      isActive: Boolean(group.is_active)
    }));

    return NextResponse.json({ groups: transformedGroups });
  } catch (error) {
    console.error('Error fetching groups:', error);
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
    const { title, description, category, maxMembers, groupLink } = body;

    if (!title) {
      return NextResponse.json({ error: 'Group title is required' }, { status: 400 });
    }

    const groupId = uuidv4();
    const now = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT INTO study_groups (
        id, title, description, category, member_count, max_members, 
        group_link, created_date, last_activity, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      insertStmt.run(
        groupId,
        title,
        description || null,
        category || null,
        0, // member_count
        maxMembers || 50,
        groupLink || null,
        now,
        now,
        1 // is_active (SQLite integer)
      );
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create group' },
        { status: 500 }
      );
    }

    const group = {
      id: groupId,
      title,
      description: description || '',
      category: category || '',
      memberCount: 0,
      maxMembers: maxMembers || 50,
      groupLink: groupLink || '',
      createdDate: new Date(now),
      lastActivity: new Date(now),
      isActive: true
    };

    return NextResponse.json({ group }, { status: 201 });
  } catch (error) {
    console.error('Error creating group:', error);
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
      return NextResponse.json({ error: 'Group ID is required' }, { status: 400 });
    }

    // Validate and prepare update data
    const allowedFields = ['title', 'description', 'category', 'max_members', 'group_link', 'is_active'];
    const updateFields: any = {};
    
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        if (key === 'is_active' && typeof updates[key] === 'boolean') {
          updateFields[key] = updates[key] ? 1 : 0;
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

    // Build dynamic SQL query
    const setClause = Object.keys(updateFields).map(field => `${field} = ?`).join(', ');
    const updateStmt = db.prepare(`UPDATE study_groups SET ${setClause} WHERE id = ?`);
    
    try {
      const values = Object.values(updateFields);
      values.push(id);
      const result = updateStmt.run(...values);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Group not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to update group' },
        { status: 500 }
      );
    }

    // Fetch and return updated group
    const selectStmt = db.prepare(`
      SELECT id, title, description, category, member_count, max_members,
             group_link, created_date, last_activity, is_active
      FROM study_groups WHERE id = ?
    `);
    const updatedGroup = selectStmt.get(id);

    if (!updatedGroup) {
      return NextResponse.json(
        { error: 'Group not found after update' },
        { status: 404 }
      );
    }

    const transformedGroup = {
      id: updatedGroup.id,
      title: updatedGroup.title,
      description: updatedGroup.description,
      category: updatedGroup.category,
      memberCount: updatedGroup.member_count,
      maxMembers: updatedGroup.max_members,
      groupLink: updatedGroup.group_link,
      createdDate: new Date(updatedGroup.created_date),
      lastActivity: new Date(updatedGroup.last_activity),
      isActive: Boolean(updatedGroup.is_active)
    };

    return NextResponse.json({ group: transformedGroup });
  } catch (error) {
    console.error('Error updating group:', error);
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
      return NextResponse.json({ error: 'Group ID is required' }, { status: 400 });
    }

    const deleteStmt = db.prepare('DELETE FROM study_groups WHERE id = ?');
    
    try {
      const result = deleteStmt.run(id);
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Group not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to delete group' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true,
      message: 'Group deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting group:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}