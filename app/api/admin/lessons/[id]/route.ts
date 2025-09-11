import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'

// GET /api/admin/lessons/[id] - Get a specific lesson
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    
    const lesson = db.prepare(`
      SELECT 
        l.*,
        u.title as unit_title,
        c.title as course_title,
        COUNT(v.id) as video_count
      FROM course_lessons l
      LEFT JOIN course_units u ON l.unit_id = u.id
      LEFT JOIN courses c ON u.course_id = c.id
      LEFT JOIN videos v ON l.id = v.lesson_id
      WHERE l.id = ?
      GROUP BY l.id, u.title, c.title
    `).get(id)
    
    if (!lesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      lesson
    })
  } catch (error) {
    console.error('Error fetching lesson:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch lesson' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/lessons/[id] - Update a lesson
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const body = await request.json()
    const { title, description, unit_id, order_index, duration, is_active } = body
    
    // Check if lesson exists
    const existingLesson = db.prepare('SELECT id FROM course_lessons WHERE id = ?').get(id)
    if (!existingLesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404 }
      )
    }
    
    // If unit_id is being changed, check if new unit exists
    if (unit_id) {
      const unit = db.prepare('SELECT id FROM course_units WHERE id = ?').get(unit_id)
      if (!unit) {
        return NextResponse.json(
          { success: false, error: 'Unit not found' },
          { status: 404 }
        )
      }
    }
    
    const now = new Date().toISOString()
    
    // Build dynamic update query
    const updateFields: string[] = []
    const updateValues: any[] = []
    
    if (title !== undefined) {
      updateFields.push('title = ?')
      updateValues.push(title)
    }
    
    if (description !== undefined) {
      updateFields.push('description = ?')
      updateValues.push(description)
    }
    

    
    if (unit_id !== undefined) {
      updateFields.push('unit_id = ?')
      updateValues.push(unit_id)
    }
    
    if (order_index !== undefined) {
      updateFields.push('order_index = ?')
      updateValues.push(order_index)
    }
    
    if (duration !== undefined) {
      updateFields.push('duration_minutes = ?')
      updateValues.push(duration)
    }
    
    if (is_active !== undefined) {
      updateFields.push('is_active = ?')
      updateValues.push(is_active)
    }
    
    updateFields.push('updated_at = ?')
    updateValues.push(now)
    updateValues.push(id)
    
    if (updateFields.length === 1) { // Only updated_at
      return NextResponse.json(
        { success: false, error: 'No fields to update' },
        { status: 400 }
      )
    }
    
    const updateQuery = `
      UPDATE course_lessons 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `
    
    db.prepare(updateQuery).run(...updateValues)
    
    // Get the updated lesson with unit and course info
    const updatedLesson = db.prepare(`
      SELECT 
        l.*,
        u.title as unit_title,
        c.title as course_title,
        COUNT(v.id) as video_count
      FROM course_lessons l
      LEFT JOIN course_units u ON l.unit_id = u.id
      LEFT JOIN courses c ON u.course_id = c.id
      LEFT JOIN videos v ON l.id = v.lesson_id
      WHERE l.id = ?
      GROUP BY l.id, u.title, c.title
    `).get(id)
    
    return NextResponse.json({
      success: true,
      lesson: updatedLesson
    })
  } catch (error) {
    console.error('Error updating lesson:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update lesson' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/lessons/[id] - Delete a lesson
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    
    // Check if lesson exists
    const existingLesson = db.prepare('SELECT id FROM course_lessons WHERE id = ?').get(id)
    if (!existingLesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404 }
      )
    }
    
    // Check if lesson has videos
    const videoCount = db.prepare(
      'SELECT COUNT(*) as count FROM videos WHERE lesson_id = ?'
    ).get(id) as { count: number }
    
    if (videoCount.count > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Cannot delete lesson. It contains ${videoCount.count} video(s). Please delete all videos first.` 
        },
        { status: 400 }
      )
    }
    
    // Delete the lesson
    db.prepare('DELETE FROM course_lessons WHERE id = ?').run(id)
    
    return NextResponse.json({
      success: true,
      message: 'Lesson deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting lesson:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete lesson' },
      { status: 500 }
    )
  }
}