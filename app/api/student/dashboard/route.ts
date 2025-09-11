import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = user.id;
    
    // Get user's enrolled courses from user_courses table
    const enrolledCoursesStmt = db.prepare(`
      SELECT 
        c.id, c.title, c.description, c.category, c.difficulty_level as level, c.duration_hours,
        uc.enrollment_date, uc.progress, uc.completed, uc.completion_date
      FROM user_courses uc
      JOIN courses c ON uc.course_id = c.id
      WHERE uc.user_id = ? AND c.is_active = 1
      ORDER BY uc.enrollment_date DESC
    `);
    const enrolledCourses = enrolledCoursesStmt.all(userId);
    
    // Transform courses to include progress data
    const coursesWithProgress = enrolledCourses.map(course => {
      // Calculate lessons progress (mock for now, can be enhanced with actual lesson tracking)
      const totalLessons = course.duration_hours || 20;
      const completedLessons = Math.floor((course.progress / 100) * totalLessons);
      
      return {
        id: course.id,
        title: course.title,
        description: course.description,
        type: course.category === 'tahseli' ? 'tahseli' : 'qudurat',
        totalLessons,
        completedLessons,
        progress: course.progress || 0,
        lastAccessed: course.enrollment_date ? new Date(course.enrollment_date) : new Date(),
        completed: course.completed || false,
        completionDate: course.completion_date ? new Date(course.completion_date) : null
      };
    });

    // Get user's notes count from notes table
    const notesCountStmt = db.prepare('SELECT COUNT(*) as count FROM notes WHERE user_id = ?');
    const notesResult = notesCountStmt.get(userId) as { count: number };
    const notesCount = notesResult?.count || 0;
    
    // Get user data
    const userStmt = db.prepare('SELECT full_name, last_login FROM users WHERE id = ?');
    const userData = userStmt.get(userId);
    
    const dashboardData = {
      student: {
        fullName: userData?.full_name || 'Student',
        courses: enrolledCourses.map(c => c.id),
        enrolledCoursesCount: enrolledCourses.length,
        notes: [], // Will be populated when notes API is implemented
        lastLogin: userData?.last_login ? new Date(userData.last_login) : new Date(),
        notesCount
      },
      courses: coursesWithProgress,
      stats: {
        totalCourses: enrolledCourses.length,
        totalProgress: coursesWithProgress.length > 0 
          ? Math.round(coursesWithProgress.reduce((sum, course) => sum + course.progress, 0) / coursesWithProgress.length)
          : 0,
        totalNotes: notesCount,
        studyTime: enrolledCourses.reduce((total, course) => total + (course.duration_hours || 0), 0),
        completedCourses: enrolledCourses.filter(c => c.completed).length
      }
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}