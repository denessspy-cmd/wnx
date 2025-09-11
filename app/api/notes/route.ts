import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('course_id');
    const tags = searchParams.get('tags');
    const search = searchParams.get('search');

    // TODO: Implement notes table when needed
    // For now, return empty array
    let notes: any[] = [];

    // Filter by course if specified
    if (courseId) {
      notes = notes.filter((note: any) => note.course_id === courseId);
    }

    // Filter by tags if specified
    if (tags) {
      const tagList = tags.split(',').map(tag => tag.trim().toLowerCase());
      notes = notes.filter((note: any) => {
        const noteTags = note.tags?.toLowerCase().split(',').map((tag: any) => tag.trim()) || [];
        return tagList.some(tag => noteTags.includes(tag));
      });
    }

    // Search in title and content if specified
    if (search) {
      const searchLower = search.toLowerCase();
      notes = notes.filter((note: any) => 
        note.title.toLowerCase().includes(searchLower) ||
        note.content?.toLowerCase().includes(searchLower)
      );
    }

    return NextResponse.json({ notes });
  } catch (error) {
    console.error('Error fetching notes:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { title, content, course_id, tags } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Validate course_id if provided
    if (course_id) {
      // TODO: Implement courses table and course validation
      // For now, skip validation
    }

    // TODO: Implement note creation in database
    const note = {
      id: Date.now(),
      user_id: payload.id,
      title,
      content,
      course_id,
      tags,
      created_at: new Date().toISOString()
    };

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    console.error('Error creating note:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { id, course_id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Note ID is required' }, { status: 400 });
    }

    // TODO: Implement note existence check and user validation
    // For now, return a placeholder response
    
    // Validate course_id if provided
    if (course_id) {
      // TODO: Implement courses table and course validation
      // For now, skip course validation
      updates.course_id = course_id;
    }

    // TODO: Implement note update in database
    const updatedNote = {
      id,
      user_id: payload.id,
      ...updates,
      updated_at: new Date().toISOString()
    };
    
    return NextResponse.json({ note: updatedNote });
  } catch (error) {
    console.error('Error updating note:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Note ID is required' }, { status: 400 });
    }

    // TODO: Implement note existence check and user validation
    // TODO: Implement note deletion in database
    // For now, return success response

    return NextResponse.json({ message: 'Note deleted successfully' });
  } catch (error) {
    console.error('Error deleting note:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}