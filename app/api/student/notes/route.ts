import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import db from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = user.id;

    // Fetch notes from database
    const stmt = db.prepare(`
      SELECT 
        id,
        lesson_id as lessonId,
        lesson_title as lessonTitle,
        course_title as courseTitle,
        content,
        created_at as timestamp
      FROM notes 
      WHERE user_id = ?
      ORDER BY created_at DESC
    `);
    
    const dbNotes = stmt.all(userId);
    
    // Transform the data to match the expected format
    const notes = dbNotes.map(note => ({
      id: note.id,
      lessonId: note.lessonId,
      lessonTitle: note.lessonTitle || 'Untitled Lesson',
      courseTitle: note.courseTitle || 'Untitled Course',
      content: note.content,
      timestamp: new Date(note.timestamp),
      userId: userId
    }));

    return NextResponse.json({ notes });
  } catch (error) {
    console.error('Error fetching notes:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { lessonId, lessonTitle, courseTitle, content } = await request.json();

    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    // Generate unique ID
    const noteId = `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Insert note into database
    const stmt = db.prepare(`
      INSERT INTO notes (id, user_id, lesson_id, lesson_title, course_title, content)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      noteId,
      user.id,
      lessonId || null,
      lessonTitle || 'Untitled Lesson',
      courseTitle || 'Untitled Course',
      content
    );
    
    // Fetch the created note
    const selectStmt = db.prepare(`
      SELECT 
        id,
        lesson_id as lessonId,
        lesson_title as lessonTitle,
        course_title as courseTitle,
        content,
        created_at as timestamp
      FROM notes 
      WHERE id = ?
    `);
    
    const createdNote = selectStmt.get(noteId);
    
    const newNote = {
      id: createdNote.id,
      lessonId: createdNote.lessonId,
      lessonTitle: createdNote.lessonTitle,
      courseTitle: createdNote.courseTitle,
      content: createdNote.content,
      timestamp: new Date(createdNote.timestamp),
      userId: user.id
    };

    return NextResponse.json({ note: newNote }, { status: 201 });
  } catch (error) {
    console.error('Error creating note:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { noteId } = await request.json();

    if (!noteId) {
      return NextResponse.json({ error: 'Note ID is required' }, { status: 400 });
    }

    // Check if note exists and belongs to the user
    const checkStmt = db.prepare('SELECT id FROM notes WHERE id = ? AND user_id = ?');
    const existingNote = checkStmt.get(noteId, user.id);
    
    if (!existingNote) {
      return NextResponse.json({ error: 'Note not found or access denied' }, { status: 404 });
    }

    // Delete the note from database
    const deleteStmt = db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?');
    const result = deleteStmt.run(noteId, user.id);
    
    if (result.changes === 0) {
      return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Note deleted successfully' });
  } catch (error) {
    console.error('Error deleting note:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}