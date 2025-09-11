import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/database'
import { getUserFromRequest } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'

// GET /api/admin/videos - Get all videos with lesson, unit, and course information
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request)
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const lessonId = searchParams.get('lessonId')
    
    // Build query with optional lesson filter
    let query = `
      SELECT 
        v.*,
        l.title as lesson_title,
        u.title as unit_title,
        c.title as course_title
      FROM videos v
      LEFT JOIN course_lessons l ON v.lesson_id = l.id
      LEFT JOIN course_units u ON l.unit_id = u.id
      LEFT JOIN courses c ON u.course_id = c.id
    `
    
    const params: any[] = []
    
    // Filter by lesson if specified
    if (lessonId) {
      query += ' WHERE v.lesson_id = ?'
      params.push(lessonId)
    }
    
    query += ' ORDER BY v.order_index ASC'
    
    const stmt = db.prepare(query)
    const videos = stmt.all(...params) as any[]
    
    // Transform the data to include nested information
    const transformedVideos = videos?.map((video: any) => ({
      ...video,
      lesson_title: video.lesson_title,
      unit_title: video.unit_title,
      course_title: video.course_title
    })) || []
    
    return NextResponse.json({
      success: true,
      videos: transformedVideos
    })
  } catch (error) {
    console.error('Error in GET /api/admin/videos:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/admin/videos - Create a new video
export async function POST(request: NextRequest) {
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
    
    // Verify lesson exists
    const lessonStmt = db.prepare('SELECT id FROM course_lessons WHERE id = ?')
    const lesson = lessonStmt.get(lesson_id)
    
    if (!lesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404 }
      )
    }
    
    // If order_index is not provided, set it to the next available order
    let finalOrderIndex = order_index
    if (!finalOrderIndex) {
      const lastVideoStmt = db.prepare(
        'SELECT order_index FROM videos WHERE lesson_id = ? ORDER BY order_index DESC LIMIT 1'
      )
      const lastVideo = lastVideoStmt.get(lesson_id) as any
      
      finalOrderIndex = lastVideo ? lastVideo.order_index + 1 : 1
    }
    
    // Generate UUID for the video
    const videoId = uuidv4()
    
    // Create the video
    try {
      const insertStmt = db.prepare(`
        INSERT INTO videos (
          id, title, description, video_url, lesson_id, duration_minutes,
          order_index, thumbnail_url, use_custom_headers, custom_referer,
          custom_origin, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      
      const result = insertStmt.run(
        videoId,
        title,
        description || null,
        video_url,
        lesson_id,
        duration_minutes || null,
        finalOrderIndex,
        thumbnail_url || null,
        use_custom_headers ? 1 : 0,
        custom_referer || null,
        custom_origin || null,
        is_active !== undefined ? (is_active ? 1 : 0) : 1
      )
      
      // Get the created video
      const getVideoStmt = db.prepare('SELECT * FROM videos WHERE id = ?')
      const video = getVideoStmt.get(videoId)
      
      return NextResponse.json({
        success: true,
        video
      })
    } catch (dbError) {
      console.error('Error creating video:', dbError)
      return NextResponse.json(
        { success: false, error: 'Failed to create video' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Error in POST /api/admin/videos:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}