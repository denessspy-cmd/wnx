import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { getUserFromRequest } from '@/lib/auth'

// GET /api/admin/videos/[id] - Get a specific video with lesson, unit, and course information
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request)
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get video with lesson, unit, and course information
    const stmt = db.prepare(`
      SELECT 
        v.*,
        l.title as lesson_title,
        u.title as unit_title,
        c.title as course_title
      FROM videos v
      LEFT JOIN course_lessons l ON v.lesson_id = l.id
      LEFT JOIN course_units u ON l.unit_id = u.id
      LEFT JOIN courses c ON u.course_id = c.id
      WHERE v.id = ?
    `)
    
    const video = stmt.get(params.id) as any
    
    if (!video) {
      return NextResponse.json(
        { success: false, error: 'Video not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      video
    })
  } catch (error) {
    console.error('Error in GET /api/admin/videos/[id]:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/videos/[id] - Update a specific video
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request)
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const {
      title,
      description,
      video_url,
      video_type, // <--- Add video_type
      lesson_id,
      duration_minutes,
      order_index,
      thumbnail_url,
      use_custom_headers,
      custom_referer,
      custom_origin,
      is_active
    } = body
    
    // Validate required fields
    if (!title || !video_url || !lesson_id) {
      return NextResponse.json(
        { success: false, error: 'Title, video URL, and lesson ID are required' },
        { status: 400 }
      )
    }
    
    // Check if video exists
    const checkStmt = db.prepare('SELECT id FROM videos WHERE id = ?')
    const existingVideo = checkStmt.get(params.id)
    
    if (!existingVideo) {
      return NextResponse.json(
        { success: false, error: 'Video not found' },
        { status: 404 }
      )
    }
    
    // Verify lesson exists if lesson_id is being changed
    const lessonStmt = db.prepare('SELECT id FROM course_lessons WHERE id = ?')
    const lesson = lessonStmt.get(lesson_id)
    
    if (!lesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404 }
      )
    }
    
    // Build update query dynamically
    const updateFields = ['title = ?', 'video_url = ?', 'lesson_id = ?', 'updated_at = ?']
    const updateValues = [title, video_url, lesson_id, new Date().toISOString()]
    
    // Add optional fields if provided
    if (description !== undefined) {
      updateFields.push('description = ?')
      updateValues.push(description)
    }
    if (video_type !== undefined) { // <--- Add this block
      updateFields.push('video_type = ?')
      updateValues.push(video_type)
    }
    if (duration_minutes !== undefined) {
      updateFields.push('duration_minutes = ?')
      updateValues.push(duration_minutes)
    }
    if (order_index !== undefined) {
      updateFields.push('order_index = ?')
      updateValues.push(order_index)
    }
    if (thumbnail_url !== undefined) {
      updateFields.push('thumbnail_url = ?')
      updateValues.push(thumbnail_url)
    }
    if (use_custom_headers !== undefined) {
      updateFields.push('use_custom_headers = ?')
      updateValues.push(use_custom_headers ? 1 : 0)
    }
    if (custom_referer !== undefined) {
      updateFields.push('custom_referer = ?')
      updateValues.push(custom_referer)
    }
    if (custom_origin !== undefined) {
      updateFields.push('custom_origin = ?')
      updateValues.push(custom_origin)
    }
    if (is_active !== undefined) {
      updateFields.push('is_active = ?')
      updateValues.push(is_active ? 1 : 0)
    }
    
    // Update the video
    const updateStmt = db.prepare(`UPDATE videos SET ${updateFields.join(', ')} WHERE id = ?`)
    updateValues.push(params.id)
    
    try {
      updateStmt.run(...updateValues)
      
      // Get updated video
      const getStmt = db.prepare('SELECT * FROM videos WHERE id = ?')
      const video = getStmt.get(params.id)
      
      return NextResponse.json({
        success: true,
        video
      })
    } catch (dbError) {
      console.error('Error updating video:', dbError)
      return NextResponse.json(
        { success: false, error: 'Failed to update video' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Error in PUT /api/admin/videos/[id]:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/videos/[id] - Delete a specific video
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request)
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if video exists
    const checkStmt = db.prepare('SELECT id, title FROM videos WHERE id = ?')
    const existingVideo = checkStmt.get(params.id) as any
    
    if (!existingVideo) {
      return NextResponse.json(
        { success: false, error: 'Video not found' },
        { status: 404 }
      )
    }
    
    // Delete the video
    const deleteStmt = db.prepare('DELETE FROM videos WHERE id = ?')
    
    try {
      deleteStmt.run(params.id)
      
      return NextResponse.json({
         success: true,
         message: `Video "${existingVideo.title}" deleted successfully`
       })
     } catch (dbError) {
       console.error('Error deleting video:', dbError)
       return NextResponse.json(
         { success: false, error: 'Failed to delete video' },
         { status: 500 }
       )
     }
  } catch (error) {
    console.error('Error in DELETE /api/admin/videos/[id]:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}