import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // === BASIC STATISTICS ===
    
    // Get total students
    const totalStudents = db.prepare(`
      SELECT COUNT(*) as count FROM users WHERE is_admin = 0
    `).get() as { count: number };

    // Get active students (logged in within last 30 days)
    const activeStudents = db.prepare(`
      SELECT COUNT(DISTINCT user_id) as count 
      FROM login_history 
      WHERE login_time >= datetime('now', '-30 days') AND success = 1
    `).get() as { count: number };

    // Get total courses
    const totalCourses = db.prepare(`
      SELECT COUNT(*) as count FROM courses WHERE is_active = 1
    `).get() as { count: number };

    // Get total lessons
    const totalLessons = db.prepare(`
      SELECT COUNT(*) as count FROM course_lessons cl
      JOIN course_units cu ON cl.unit_id = cu.id
      JOIN courses c ON cu.course_id = c.id
      WHERE c.is_active = 1
    `).get() as { count: number };

    // Get total visits (successful logins only)
    const totalVisits = db.prepare(`
      SELECT COUNT(*) as count FROM login_history WHERE success = 1
    `).get() as { count: number };

    // Get new registrations (last 30 days)


    const newRegistrations = db.prepare(`
      SELECT COUNT(*) as count FROM users
      WHERE is_admin = 0 AND created_at >= datetime('now', '-30 days')
  `).get() as { count: number };

    // Get study groups
    const studyGroups = db.prepare(`
      SELECT COUNT(*) as count FROM study_groups WHERE is_active = 1
    `).get() as { count: number };

    // === ADVANCED ANALYTICS ===
    
    // Student engagement metrics
    const studentEngagement = db.prepare(`
      SELECT 
        COUNT(DISTINCT user_id) as totalActiveUsers,
        COUNT(*) as totalSessions,
        ROUND(AVG(julianday('now') - julianday(login_time)), 2) as avgDaysSinceLastLogin
      FROM login_history 
      WHERE success = 1 AND login_time >= datetime('now', '-30 days')
    `).get();

    // Course enrollment statistics
    const courseStats = db.prepare(`
      SELECT 
        COUNT(*) as totalEnrollments,
        COUNT(DISTINCT user_id) as uniqueStudents,
        COUNT(DISTINCT course_id) as coursesWithEnrollments
      FROM user_courses uc
      JOIN courses c ON uc.course_id = c.id
      WHERE c.is_active = 1
    `).get();

    // Average enrollments per course
    const avgEnrollmentsPerCourse = db.prepare(`
      SELECT 
        ROUND(AVG(enrollment_count), 2) as avgEnrollmentsPerCourse
      FROM (
        SELECT COUNT(*) as enrollment_count
        FROM user_courses uc
        JOIN courses c ON uc.course_id = c.id
        WHERE c.is_active = 1
        GROUP BY uc.course_id
      )
    `).get() as {avgEnrollmentsPerCourse: number};

    // Course completion rates
    const completionStats = db.prepare(`
      SELECT 
        COUNT(*) as totalEnrollments,
        SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completedCourses,
        ROUND(AVG(progress), 2) as avgCompletionRate,
        SUM(CASE WHEN progress > 0 THEN 1 ELSE 0 END) as startedCourses
      FROM user_courses uc
      JOIN courses c ON uc.course_id = c.id
      WHERE c.is_active = 1
    `).get();

    // Login success rate and security metrics
    const securityStats = db.prepare(`
      SELECT 
        COUNT(*) as totalLoginAttempts,
        SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) as successfulLogins,
        SUM(CASE WHEN success = 0 THEN 1 ELSE 0 END) as failedLogins,
        ROUND((SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 2) as successRate
      FROM login_history 
      WHERE login_time >= datetime('now', '-30 days')
    `).get();

    // Growth trends (comparing last 30 days vs previous 30 days)
    const growthTrends = {
      // New registrations trend
      registrations: db.prepare(`
        SELECT 
          SUM(CASE WHEN created_at >= datetime('now', '-30 days') THEN 1 ELSE 0 END) as current30Days,
          SUM(CASE WHEN created_at >= datetime('now', '-60 days') AND created_at < datetime('now', '-30 days') THEN 1 ELSE 0 END) as previous30Days
        FROM users WHERE is_admin = 0
      `).get(),
      
      // Active users trend
      activeUsers: db.prepare(`
        SELECT 
          COUNT(DISTINCT CASE WHEN login_time >= datetime('now', '-30 days') THEN user_id END) as current30Days,
          COUNT(DISTINCT CASE WHEN login_time >= datetime('now', '-60 days') AND login_time < datetime('now', '-30 days') THEN user_id END) as previous30Days
        FROM login_history WHERE success = 1
      `).get(),
      
      // Course enrollments trend
      enrollments: db.prepare(`
        SELECT 
          COUNT(CASE WHEN enrollment_date >= datetime('now', '-30 days') THEN 1 END) as current30Days,
          COUNT(CASE WHEN enrollment_date >= datetime('now', '-60 days') AND enrollment_date < datetime('now', '-30 days') THEN 1 END) as previous30Days
        FROM user_courses
      `).get()
    };

    // Calculate growth percentages
    const calculateGrowth = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    // Platform usage patterns
    const usagePatterns = {
      // Peak usage hours (last 7 days)
      peakHours: db.prepare(`
        SELECT 
          strftime('%H', login_time) as hour,
          COUNT(*) as loginCount
        FROM login_history 
        WHERE success = 1 AND login_time >= datetime('now', '-7 days')
        GROUP BY strftime('%H', login_time)
        ORDER BY loginCount DESC
        LIMIT 3
      `).all(),
      
      // Most popular courses
      popularCourses: db.prepare(`
        SELECT 
          c.title,
          COUNT(uc.user_id) as enrollmentCount,
          ROUND(AVG(uc.progress), 2) as avgCompletion
        FROM courses c
        LEFT JOIN user_courses uc ON c.id = uc.course_id
        WHERE c.is_active = 1
        GROUP BY c.id, c.title
        ORDER BY enrollmentCount DESC
        LIMIT 5
      `).all()
    };

    // Recent activity summary
    const recentActivity = {
      // Last 24 hours
      last24Hours: {
        newUsers: (db.prepare(`
          SELECT COUNT(*) as count FROM users 
          WHERE is_admin = 0 AND created_at >= datetime('now', '-1 day')
        `).get() as { count: number }).count,
        
        logins: (db.prepare(`
          SELECT COUNT(*) as count FROM login_history 
          WHERE success = 1 AND login_time >= datetime('now', '-1 day')
        `).get() as { count: number }).count,
        
        newEnrollments: (db.prepare(`
          SELECT COUNT(*) as count FROM user_courses 
          WHERE enrollment_date >= datetime('now', '-1 day')
        `).get() as { count: number }).count
      },
      
      last7Days: {
        newUsers: (db.prepare(`
          SELECT COUNT(*) as count FROM users 
          WHERE is_admin = 0 AND created_at >= datetime('now', '-7 days')
        `).get() as { count: number }).count,
        
        activeUsers: (db.prepare(`
          SELECT COUNT(DISTINCT user_id) as count FROM login_history 
          WHERE success = 1 AND login_time >= datetime('now', '-7 days')
        `).get() as { count: number }).count,
        
        completedCourses: (db.prepare(`
          SELECT COUNT(*) as count FROM user_courses 
          WHERE completed = 1 AND enrollment_date >= datetime('now', '-7 days')
        `).get() as {count: number}).count
      }
    };

    // System health metrics
    const adminCount = db.prepare(`SELECT COUNT(*) as count FROM users WHERE is_admin = 1`).get() as { count: number };
    const totalSessions = db.prepare(`SELECT COUNT(*) as count FROM sessions WHERE expires_at > datetime('now')`).get() as { count: number };
    const totalNotifications = db.prepare(`SELECT COUNT(*) as count FROM notifications`).get() as { count: number };
    
    const systemHealth = {
      // Database size and performance indicators
      totalUsers: totalStudents.count + adminCount.count,
      totalSessions: totalSessions.count,
      totalNotifications: totalNotifications.count,
      
      // Error rates
      errorRate: (securityStats as { totalLoginAttempts: number; failedLogins: number }).totalLoginAttempts > 0
        ? Math.round(((securityStats as { totalLoginAttempts: number; failedLogins: number }).failedLogins /
                    (securityStats as { totalLoginAttempts: number; failedLogins: number }).totalLoginAttempts) * 100)
        : 0
    };

    return NextResponse.json({
      // Basic stats (for backward compatibility)
      totalStudents: totalStudents.count,
      activeStudents: activeStudents.count,
      totalCourses: totalCourses.count,
      totalLessons: totalLessons.count,
      totalVisits: totalVisits.count,
      newRegistrations: newRegistrations.count,
      studyGroups: studyGroups.count,
      
      // Advanced analytics
      engagement: {
        totalActiveUsers: studentEngagement.totalActiveUsers || 0,
        totalSessions: studentEngagement.totalSessions || 0,
        avgDaysSinceLastLogin: studentEngagement.avgDaysSinceLastLogin || 0,
        engagementRate: totalStudents.count > 0 ? Math.round((activeStudents.count / totalStudents.count) * 100) : 0
      },
      
      courses: {
        total: totalCourses.count,
        totalEnrollments: courseStats.totalEnrollments || 0,
        uniqueStudentsEnrolled: courseStats.uniqueStudents || 0,
        coursesWithEnrollments: courseStats.coursesWithEnrollments || 0,
        avgEnrollmentsPerCourse: avgEnrollmentsPerCourse.avgEnrollmentsPerCourse || 0
      },
      
      completion: {
        totalEnrollments: completionStats.totalEnrollments || 0,
        completedCourses: completionStats.completedCourses || 0,
        startedCourses: completionStats.startedCourses || 0,
        avgCompletionRate: completionStats.avgCompletionRate || 0,
        completionRate: completionStats.totalEnrollments > 0 ? 
          Math.round((completionStats.completedCourses / completionStats.totalEnrollments) * 100) : 0
      },
      
      security: {
        totalLoginAttempts: securityStats.totalLoginAttempts || 0,
        successfulLogins: securityStats.successfulLogins || 0,
        failedLogins: securityStats.failedLogins || 0,
        successRate: securityStats.successRate || 0
      },
      
      growth: {
        registrations: {
          current: growthTrends.registrations.current30Days || 0,
          previous: growthTrends.registrations.previous30Days || 0,
          growthPercentage: calculateGrowth(
            growthTrends.registrations.current30Days || 0,
            growthTrends.registrations.previous30Days || 0
          )
        },
        activeUsers: {
          current: growthTrends.activeUsers.current30Days || 0,
          previous: growthTrends.activeUsers.previous30Days || 0,
          growthPercentage: calculateGrowth(
            growthTrends.activeUsers.current30Days || 0,
            growthTrends.activeUsers.previous30Days || 0
          )
        },
        enrollments: {
          current: growthTrends.enrollments.current30Days || 0,
          previous: growthTrends.enrollments.previous30Days || 0,
          growthPercentage: calculateGrowth(
            growthTrends.enrollments.current30Days || 0,
            growthTrends.enrollments.previous30Days || 0
          )
        }
      },
      
      usage: {
        peakHours: usagePatterns.peakHours,
        popularCourses: usagePatterns.popularCourses
      },
      
      recent: recentActivity,
      
      system: systemHealth,
      
      // Calculated metrics
      metrics: {
        studentRetentionRate: totalStudents.count > 0 ? Math.round((activeStudents.count / totalStudents.count) * 100) : 0,
        averageSessionsPerUser: activeStudents.count > 0 ? Math.round((studentEngagement.totalSessions || 0) / activeStudents.count) : 0,
        courseCatalogUtilization: totalCourses.count > 0 ? Math.round(((courseStats.coursesWithEnrollments || 0) / totalCourses.count) * 100) : 0,
        platformHealthScore: Math.round((
          (securityStats.successRate || 0) * 0.3 +
          (completionStats.avgCompletionRate || 0) * 0.3 +
          (totalStudents.count > 0 ? (activeStudents.count / totalStudents.count) * 100 : 0) * 0.4
        ))
      }
    });

  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}