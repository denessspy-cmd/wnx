import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';

// GET - جلب فيديو واحد بـ ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }

    // Database is already imported as db
    const video = db.prepare(`
      SELECT v.*, cl.title as lesson_title, c.title as course_title
      FROM videos v
      LEFT JOIN course_lessons cl ON v.lesson_id = cl.id
      LEFT JOIN courses c ON cl.course_id = c.id
      WHERE v.id = ? AND v.is_active = TRUE
    `).get(id);

    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    return NextResponse.json({ video });
  } catch (error) {
    console.error('Error fetching video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - حذف فيديو محدد
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }

    // Database is already imported as db
    
    // حذف ناعم - تعيين is_active إلى false
    const stmt = db.prepare(`
      UPDATE videos SET 
        is_active = 0,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    const result = stmt.run(id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }
    
    return NextResponse.json({ message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Error deleting video:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}