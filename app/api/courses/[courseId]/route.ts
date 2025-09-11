import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import db from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { courseId: string } }
) {
  try {
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseId } = await params;
    
    // Get course with basic info
    const courseStmt = db.prepare('SELECT * FROM courses WHERE id = ? AND is_published = 1');
    const course = courseStmt.get(courseId) as any;
    
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Get course units and lessons with videos
    const unitsStmt = db.prepare(`
      SELECT * FROM course_units 
      WHERE course_id = ? 
      ORDER BY order_index ASC
    `);
    const units = unitsStmt.all(courseId);
    
    // Get lessons for each unit
    const lessonsStmt = db.prepare(`
      SELECT * FROM course_lessons 
      WHERE unit_id = ?
      ORDER BY order_index ASC
    `);
    
    // Get videos for lessons
    const videosStmt = db.prepare(`
      SELECT * FROM videos 
      WHERE lesson_id = ? AND is_active = TRUE
      ORDER BY order_index ASC
    `);
    
    let totalLessons = 0;
    let completedLessons = 0;
    
    const formattedUnits = units.map((unit: any) => {
      const lessons = lessonsStmt.all(unit.id);
      totalLessons += lessons.length;
      
      const formattedLessons = lessons.map((lesson: any) => {
        if (lesson.completed) completedLessons++;
        
        // Get all videos for this lesson
        const videos = videosStmt.all(lesson.id).map((video: any) => ({
          id: video.id,
          title: video.title,
          description: video.description,
          videoUrl: video.video_url,
          duration: video.duration_minutes ? `${video.duration_minutes} min` : 'Not specified',
          thumbnailUrl: video.thumbnail_url,
          orderIndex: video.order_index,
          use_custom_headers: video.use_custom_headers || false,
          custom_referer: video.custom_referer || null,
          custom_origin: video.custom_origin || null
        }));
        
        return {
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          videoUrl: videos.length > 0 ? videos[0].videoUrl : '',
          duration: lesson.duration_minutes ? `${lesson.duration_minutes} min` : 'Not specified',
          isCompleted: lesson.completed || false,
          unitId: lesson.unit_id,
          videos: videos,
          videoCount: videos.length,
          // Backward compatibility - use first video's properties
          use_custom_headers: videos.length > 0 ? videos[0].use_custom_headers : false,
          custom_referer: videos.length > 0 ? videos[0].custom_referer : null,
          custom_origin: videos.length > 0 ? videos[0].custom_origin : null
        };
      });
      
      return {
        id: unit.id,
        title: unit.title,
        lessons: formattedLessons
      };
    });
    
    const progress = {
      completedLessons,
      totalLessons,
      percentage: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
    };


    // Format the response to match the frontend expectations
    const formattedCourse = {
      id: course.id,
      title: course.title,
      description: course.description,
      type: course.category,
      instructor: course.instructor || 'Instructor',
      telegramLink: course.telegram_link,
      units: formattedUnits,
      totalLessons: progress.totalLessons,
      completedLessons: progress.completedLessons,
      progress: progress.percentage
    };

    return NextResponse.json(formattedCourse);
  } catch (error) {
    console.error('Error fetching course:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}