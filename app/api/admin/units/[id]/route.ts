import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'

// GET /api/admin/units/[id] - Get a specific unit
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    
    const unit = db.prepare(`
      SELECT 
        u.*,
        c.title as course_title,
        COUNT(l.id) as lesson_count
      FROM course_units u
      LEFT JOIN courses c ON u.course_id = c.id
      LEFT JOIN course_lessons l ON u.id = l.unit_id
      WHERE u.id = ?
      GROUP BY u.id, c.title
    `).get(id)
    
    if (!unit) {
      return NextResponse.json(
        { success: false, error: 'Unit not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      unit
    })
  } catch (error) {
    console.error('Error fetching unit:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch unit' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/units/[id] - Update a unit
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const body = await request.json()
    const { title, description, course_id, order_index, is_active } = body
    
    // Check if unit exists
    const existingUnit = db.prepare('SELECT id FROM course_units WHERE id = ?').get(id)
    if (!existingUnit) {
      return NextResponse.json(
        { success: false, error: 'Unit not found' },
        { status: 404 }
      )
    }
    
    // If course_id is being changed, check if new course exists
    if (course_id) {
      const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(course_id)
      if (!course) {
        return NextResponse.json(
          { success: false, error: 'Course not found' },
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
    
    if (course_id !== undefined) {
      updateFields.push('course_id = ?')
      updateValues.push(course_id)
    }
    
    if (order_index !== undefined) {
      updateFields.push('order_index = ?')
      updateValues.push(order_index)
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
      UPDATE course_units 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `
    
    db.prepare(updateQuery).run(...updateValues)
    
    // Get the updated unit with course info
    const updatedUnit = db.prepare(`
      SELECT 
        u.*,
        c.title as course_title,
        COUNT(l.id) as lesson_count
      FROM course_units u
      LEFT JOIN courses c ON u.course_id = c.id
      LEFT JOIN course_lessons l ON u.id = l.unit_id
      WHERE u.id = ?
      GROUP BY u.id, c.title
    `).get(id)
    
    return NextResponse.json({
      success: true,
      unit: updatedUnit
    })
  } catch (error) {
    console.error('Error updating unit:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update unit' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/units/[id] - Delete a unit
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    
    // Check if unit exists
    const existingUnit = db.prepare('SELECT id FROM course_units WHERE id = ?').get(id)
    if (!existingUnit) {
      return NextResponse.json(
        { success: false, error: 'Unit not found' },
        { status: 404 }
      )
    }
    
    // Check if unit has lessons
    const lessonCount = db.prepare(
      'SELECT COUNT(*) as count FROM course_lessons WHERE unit_id = ?'
    ).get(id) as { count: number }
    
    if (lessonCount.count > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Cannot delete unit. It contains ${lessonCount.count} lesson(s). Please delete all lessons first.` 
        },
        { status: 400 }
      )
    }
    
    // Delete the unit
    db.prepare('DELETE FROM course_units WHERE id = ?').run(id)
    
    return NextResponse.json({
      success: true,
      message: 'Unit deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting unit:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete unit' },
      { status: 500 }
    )
  }
}