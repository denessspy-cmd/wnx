import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Get all active study groups
    const groupsStmt = db.prepare(`
      SELECT 
        sg.id,
        sg.title,
        sg.description,
        sg.category,
        sg.member_count,
        sg.max_members,
        sg.group_link,
        sg.created_date,
        sg.last_activity,
        sg.is_active,
        CASE WHEN usg.user_id IS NOT NULL THEN 1 ELSE 0 END as is_joined
      FROM study_groups sg
      LEFT JOIN user_study_groups usg ON sg.id = usg.group_id AND usg.user_id = ?
      WHERE sg.is_active = 1
      ORDER BY sg.last_activity DESC, sg.created_date DESC
    `);
    
    const groups = groupsStmt.all(user.id);

    // Transform to match frontend interface
    const transformedGroups = groups.map((group: any) => ({
      id: group.id,
      title: group.title,
      description: group.description || '',
      category: group.category || 'General',
      memberCount: group.member_count || 0,
      maxMembers: group.max_members,
      groupLink: group.group_link || '',
      isJoined: Boolean(group.is_joined),
      createdDate: new Date(group.created_date),
      lastActivity: new Date(group.last_activity || group.created_date)
    }));

    return NextResponse.json({ groups: transformedGroups });
  } catch (error) {
    console.error('Error fetching groups:', error);
    return NextResponse.json(
      { error: 'Failed to fetch groups' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { groupId, action } = await request.json();
    
    if (!groupId || !action) {
      return NextResponse.json(
        { error: 'Group ID and action are required' },
        { status: 400 }
      );
    }

    // Verify group exists and is active
    const groupStmt = db.prepare('SELECT * FROM study_groups WHERE id = ? AND is_active = 1');
    const group = groupStmt.get(groupId) as any;
    
    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 }
      );
    }

    if (action === 'join') {
      // Check if already joined
      const membershipStmt = db.prepare('SELECT * FROM user_study_groups WHERE user_id = ? AND group_id = ?');
      const existingMembership = membershipStmt.get(user.id, groupId) as any;
      
      if (existingMembership) {
        return NextResponse.json(
          { error: 'Already a member of this group' },
          { status: 400 }
        );
      }

      // Check if group is full
      if (group.max_members && group.member_count >= group.max_members) {
        return NextResponse.json(
          { error: 'Group is full' },
          { status: 400 }
        );
      }

      // Join the group
      const joinStmt = db.prepare(`
        INSERT INTO user_study_groups (user_id, group_id, joined_date, role)
        VALUES (?, ?, ?, ?)
      `);
      joinStmt.run(user.id, groupId, new Date().toISOString(), 'member');

      // Update member count
      const updateCountStmt = db.prepare('UPDATE study_groups SET member_count = member_count + 1, last_activity = ? WHERE id = ?');
      updateCountStmt.run(new Date().toISOString(), groupId);

      return NextResponse.json({ 
        success: true, 
        message: 'Successfully joined the group',
        isJoined: true 
      });

    } else if (action === 'leave') {
      // Check if member
      const membershipStmt = db.prepare('SELECT * FROM user_study_groups WHERE user_id = ? AND group_id = ?');
      const membership = membershipStmt.get(user.id, groupId) as any;
      
      if (!membership) {
        return NextResponse.json(
          { error: 'Not a member of this group' },
          { status: 400 }
        );
      }

      // Leave the group
      const leaveStmt = db.prepare('DELETE FROM user_study_groups WHERE user_id = ? AND group_id = ?');
      leaveStmt.run(user.id, groupId);

      // Update member count
      const updateCountStmt = db.prepare('UPDATE study_groups SET member_count = CASE WHEN member_count > 0 THEN member_count - 1 ELSE 0 END, last_activity = ? WHERE id = ?');
      updateCountStmt.run(new Date().toISOString(), groupId);

      return NextResponse.json({ 
        success: true, 
        message: 'Successfully left the group',
        isJoined: false 
      });

    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "join" or "leave"' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Error managing group membership:', error);
    return NextResponse.json(
      { error: 'Failed to manage group membership' },
      { status: 500 }
    );
  }
}