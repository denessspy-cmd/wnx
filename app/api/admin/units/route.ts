import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { randomUUID } from 'crypto'

// GET /api/admin/units - Get all units with course info and lesson count
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get('courseId')
    
    let query = `
      SELECT 
        u.*,
        c.title as course_title,
        COUNT(l.id) as lesson_count
      FROM course_units u
      LEFT JOIN courses c ON u.course_id = c.id
      LEFT JOIN course_lessons l ON u.id = l.unit_id
    `
    
    const params: any[] = []
    
    if (courseId) {
      query += ' WHERE u.course_id = ?'
      params.push(courseId)
    }
    
    query += `
      GROUP BY u.id, c.title
      ORDER BY u.course_id, u.order_index ASC
    `
    
    const units = db.prepare(query).all(...params)
    
    return NextResponse.json({
      success: true,
      units
    })
  } catch (error) {
    console.error('Error fetching units:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch units' },
      { status: 500 }
    )
  }
}

// POST /api/admin/units - Create a new unit
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, description, course_id, order_index } = body
    
    if (!title || !course_id) {
      return NextResponse.json(
        { success: false, error: 'Title and course_id are required' },
        { status: 400 }
      )
    }
    
    // Check if course exists
    const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(course_id)
    if (!course) {
      return NextResponse.json(
        { success: false, error: 'Course not found' },
        { status: 404 }
      )
    }
    
    const unitId = randomUUID()
    const now = new Date().toISOString()
    
    // If no order_index provided, get the next available order
    let finalOrderIndex = order_index
    if (!finalOrderIndex) {
      const lastUnit = db.prepare(
        'SELECT MAX(order_index) as max_order FROM course_units WHERE course_id = ?'
      ).get(course_id) as { max_order: number | null }
      finalOrderIndex = (lastUnit?.max_order || 0) + 1
    }
    
    const insertUnit = db.prepare(`
      INSERT INTO course_units (
        id, course_id, title, description, order_index, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    
    insertUnit.run(
      unitId,
      course_id,
      title,
      description || null,
      finalOrderIndex,
      1, // Convert boolean true to integer 1
      now,
      now
    )
    
    // Get the created unit with course info
    const createdUnit = db.prepare(`
      SELECT 
        u.*,
        c.title as course_title
      FROM course_units u
      LEFT JOIN courses c ON u.course_id = c.id
      WHERE u.id = ?
    `).get(unitId)
    
    return NextResponse.json({
      success: true,
      unit: createdUnit
    })
  } catch (error) {
    console.error('Error creating unit:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create unit' },
      { status: 500 }
    )
  }
}