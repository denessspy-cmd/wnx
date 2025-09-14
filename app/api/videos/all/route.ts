import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';

// GET - جلب جميع الفيديوهات للاختبار
export async function GET(request: NextRequest) {
  try {
    const videos = db.prepare(`
      SELECT v.*, cl.title as lesson_title, u.title as unit_title, c.title as course_title
      FROM videos v
      LEFT JOIN course_lessons cl ON v.lesson_id = cl.id
      LEFT JOIN course_units u ON cl.unit_id = u.id
      LEFT JOIN courses c ON u.course_id = c.id
      WHERE v.is_active = TRUE 
      ORDER BY c.title, u.order_index, cl.order_index, v.order_index ASC
    `).all();

    return NextResponse.json({ videos });
  } catch (error) {
    console.error('Error fetching all videos:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}