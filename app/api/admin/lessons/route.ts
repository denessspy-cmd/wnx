import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { randomUUID } from 'crypto'

// GET /api/admin/lessons - Get all lessons with unit and course info
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const unitId = searchParams.get('unitId')
    const courseId = searchParams.get('courseId')
    
    let query = `
      SELECT 
        l.*,
        u.title as unit_title,
        c.title as course_title,
        COUNT(v.id) as video_count
      FROM course_lessons l
      LEFT JOIN course_units u ON l.unit_id = u.id
      LEFT JOIN courses c ON u.course_id = c.id
      LEFT JOIN videos v ON l.id = v.lesson_id
    `
    
    const params: any[] = []
    const conditions: string[] = []
    
    if (unitId) {
      conditions.push('l.unit_id = ?')
      params.push(unitId)
    }
    
    if (courseId) {
      conditions.push('u.course_id = ?')
      params.push(courseId)
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ')
    }
    
    query += `
      GROUP BY l.id, u.title, c.title
      ORDER BY c.title, u.order_index, l.order_index ASC
    `
    
    const lessons = db.prepare(query).all(...params)
    
    return NextResponse.json({
      success: true,
      lessons
    })
  } catch (error) {
    console.error('Error fetching lessons:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch lessons' },
      { status: 500 }
    )
  }
}

// POST /api/admin/lessons - Create a new lesson
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, description, content, unit_id, order_index, duration } = body
    
    if (!title || !unit_id) {
      return NextResponse.json(
        { success: false, error: 'Title and unit_id are required' },
        { status: 400 }
      )
    }
    
    // Check if unit exists
    const unit = db.prepare('SELECT id FROM course_units WHERE id = ?').get(unit_id)
    if (!unit) {
      return NextResponse.json(
        { success: false, error: 'Unit not found' },
        { status: 404 }
      )
    }
    
    const lessonId = randomUUID()
    const now = new Date().toISOString()
    
    // If no order_index provided, get the next available order
    let finalOrderIndex = order_index
    if (!finalOrderIndex) {
      const lastLesson = db.prepare(
        'SELECT MAX(order_index) as max_order FROM course_lessons WHERE unit_id = ?'
      ).get(unit_id) as { max_order: number | null }
      finalOrderIndex = (lastLesson?.max_order || 0) + 1
    }
    
    const insertLesson = db.prepare(`
      INSERT INTO course_lessons (
        id, unit_id, title, description, order_index, duration_minutes, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    
    insertLesson.run(
      lessonId,
      unit_id,
      title,
      description || null,
      finalOrderIndex,
      duration || null,
      1, // Convert boolean true to integer 1
      now,
      now
    )
    
    // Get the created lesson with unit and course info
    const createdLesson = db.prepare(`
      SELECT 
        l.*,
        u.title as unit_title,
        c.title as course_title
      FROM course_lessons l
      LEFT JOIN course_units u ON l.unit_id = u.id
      LEFT JOIN courses c ON u.course_id = c.id
      WHERE l.id = ?
    `).get(lessonId)
    
    return NextResponse.json({
      success: true,
      lesson: createdLesson
    })
  } catch (error) {
    console.error('Error creating lesson:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create lesson' },
      { status: 500 }
    )
  }
}