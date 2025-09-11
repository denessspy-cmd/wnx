import { db } from './database';

// Database Models and Queries for Admin Dashboard

// User Management Models
export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  generation?: number;
  is_admin: boolean;
  is_active: boolean;
  registration_date: string;
  last_login?: string;
  created_at: string;
  updated_at: string;
  course_count: number;
  group_count: number;
  profile?: UserProfile;
}

export interface UserProfile {
  user_id: string;
  bio?: string;
  avatar_url?: string;
  social_links?: any;
  preferences?: any;
  timezone: string;
  language: string;
  updated_at: string;
}

// Course Management Models
export interface AdminCourse {
  id: string;
  title: string;
  description?: string;
  category: string;
  difficulty_level: string;
  duration_hours?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  enrollment_count: number;
  unit_count: number;
  lesson_count: number;
}

// Study Group Management Models
export interface AdminStudyGroup {
  id: string;
  title: string;
  description?: string;
  category?: string;
  member_count: number;
  max_members?: number;
  group_link?: string;
  created_date: string;
  last_activity: string;
  is_active: boolean;
  members: Array<{
    user_id: string;
    full_name: string;
    email: string;
    joined_date: string;
  }>;
}

// Link Management Models
export interface AdminLink {
  id: string;
  title: string;
  url: string;
  description?: string;
  category?: string;
  type?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Settings Management Models
export interface Setting {
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  description?: string;
  updated_at: string;
  updated_by?: string;
}

// Notification Models
export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  priority: 'low' | 'normal' | 'high';
  target_audience: 'all' | 'students' | 'admins';
  is_active: boolean;
  created_at: string;
  created_by?: string;
  expires_at?: string;
  read_count: number;
  total_recipients: number;
}

// Login History Models
export interface LoginHistory {
  id: number;
  user_id: string;
  user_email: string;
  user_name: string;
  login_time: string;
  ip_address?: string;
  user_agent?: string;
  success: boolean;
  failure_reason?: string;
}

// User Activity Models
export interface UserActivity {
  id: number;
  user_id: string;
  user_email: string;
  user_name: string;
  action: string;
  resource_type?: string;
  resource_id?: string;
  details?: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

// Admin Audit Log Models
export interface AdminAuditLog {
  id: number;
  admin_id: string;
  admin_email: string;
  admin_name: string;
  action: string;
  target_user_id?: string;
  target_user_email?: string;
  target_resource?: string;
  old_values?: string;
  new_values?: string;
  reason?: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

// User Queries
export class UserQueries {
  static getAllUsers(filters?: {
    search?: string;
    isAdmin?: boolean;
    isActive?: boolean;
    generation?: number;
  }) {
    let query = `
      SELECT 
        u.*,
        COALESCE(uc.course_count, 0) as course_count,
        COALESCE(sg.group_count, 0) as group_count
      FROM users u
      LEFT JOIN (
        SELECT user_id, COUNT(*) as course_count
        FROM user_courses
        GROUP BY user_id
      ) uc ON u.id = uc.user_id
      LEFT JOIN (
        SELECT user_id, COUNT(*) as group_count
        FROM user_study_groups
        GROUP BY user_id
      ) sg ON u.id = sg.user_id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (filters?.search) {
      query += ` AND (u.email LIKE ? OR u.full_name LIKE ?)`;
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }
    
    if (filters?.isAdmin !== undefined) {
      query += ` AND u.is_admin = ?`;
      params.push(filters.isAdmin ? 1 : 0);
    }
    
    if (filters?.isActive !== undefined) {
      query += ` AND u.is_active = ?`;
      params.push(filters.isActive ? 1 : 0);
    }
    
    if (filters?.generation) {
      query += ` AND u.generation = ?`;
      params.push(filters.generation);
    }
    
    query += ` ORDER BY u.created_at DESC`;
    
    return db.prepare(query).all(...params);
  }

  static getUserById(id: string) {
    const user = db.prepare(`
      SELECT u.*, up.*
      FROM users u
      LEFT JOIN user_profiles up ON u.id = up.user_id
      WHERE u.id = ?
    `).get(id);
    
    if (!user) return null;
    
    const [courseCount, groupCount] = db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM user_courses WHERE user_id = ?) as course_count,
        (SELECT COUNT(*) FROM user_study_groups WHERE user_id = ?) as group_count
    `).get(id, id);
    
    return {
      ...user,
      course_count: courseCount,
      group_count: groupCount
    };
  }

  static getUserActivity(userId: string, limit = 50) {
    return db.prepare(`
      SELECT 
        ual.*,
        u.email as user_email,
        u.full_name as user_name
      FROM user_activity_log ual
      JOIN users u ON ual.user_id = u.id
      WHERE ual.user_id = ?
      ORDER BY ual.created_at DESC
      LIMIT ?
    `).all(userId, limit);
  }

  static getUserLoginHistory(userId: string, limit = 20) {
    return db.prepare(`
      SELECT 
        lh.*,
        u.email as user_email,
        u.full_name as user_name
      FROM login_history lh
      JOIN users u ON lh.user_id = u.id
      WHERE lh.user_id = ?
      ORDER BY lh.login_time DESC
      LIMIT ?
    `).all(userId, limit);
  }
}

// Course Queries
export class CourseQueries {
  static getAllCourses(filters?: {
    search?: string;
    category?: string;
    isActive?: boolean;
  }) {
    let query = `
      SELECT 
        c.*,
        COALESCE(uc.enrollment_count, 0) as enrollment_count,
        COALESCE(u.unit_count, 0) as unit_count,
        COALESCE(l.lesson_count, 0) as lesson_count
      FROM courses c
      LEFT JOIN (
        SELECT course_id, COUNT(*) as enrollment_count
        FROM user_courses
        GROUP BY course_id
      ) uc ON c.id = uc.course_id
      LEFT JOIN (
        SELECT course_id, COUNT(*) as unit_count
        FROM course_units
        GROUP BY course_id
      ) u ON c.id = u.course_id
      LEFT JOIN (
        SELECT cu.course_id, COUNT(*) as lesson_count
        FROM course_lessons cl
        JOIN course_units cu ON cl.unit_id = cu.id
        GROUP BY cu.course_id
      ) l ON c.id = l.course_id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (filters?.search) {
      query += ` AND (c.title LIKE ? OR c.description LIKE ?)`;
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }
    
    if (filters?.category) {
      query += ` AND c.category = ?`;
      params.push(filters.category);
    }
    
    if (filters?.isActive !== undefined) {
      query += ` AND c.is_active = ?`;
      params.push(filters.isActive ? 1 : 0);
    }
    
    query += ` ORDER BY c.created_at DESC`;
    
    return db.prepare(query).all(...params);
  }

  static getCourseEnrollments(courseId: string) {
    return db.prepare(`
      SELECT 
        uc.*,
        u.email,
        u.full_name,
        u.generation
      FROM user_courses uc
      JOIN users u ON uc.user_id = u.id
      WHERE uc.course_id = ?
      ORDER BY uc.enrollment_date DESC
    `).all(courseId);
  }
}

// Study Group Queries
export class StudyGroupQueries {
  static getAllGroups(filters?: {
    search?: string;
    category?: string;
    isActive?: boolean;
  }) {
    let query = `
      SELECT 
        sg.*,
        COALESCE(ug.member_count, 0) as member_count
      FROM study_groups sg
      LEFT JOIN (
        SELECT group_id, COUNT(*) as member_count
        FROM user_study_groups
        GROUP BY group_id
      ) ug ON sg.id = ug.group_id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (filters?.search) {
      query += ` AND (sg.title LIKE ? OR sg.description LIKE ?)`;
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }
    
    if (filters?.category) {
      query += ` AND sg.category = ?`;
      params.push(filters.category);
    }
    
    if (filters?.isActive !== undefined) {
      query += ` AND sg.is_active = ?`;
      params.push(filters.isActive ? 1 : 0);
    }
    
    query += ` ORDER BY sg.created_date DESC`;
    
    return db.prepare(query).all(...params);
  }

  static getGroupMembers(groupId: string) {
    return db.prepare(`
      SELECT 
        usg.*,
        u.email,
        u.full_name,
        u.generation
      FROM user_study_groups usg
      JOIN users u ON usg.user_id = u.id
      WHERE usg.group_id = ?
      ORDER BY usg.joined_date ASC
    `).all(groupId);
  }
}

// Link Queries
export class LinkQueries {
  static getAllLinks(filters?: {
    search?: string;
    category?: string;
    type?: string;
    isActive?: boolean;
  }) {
    let query = `
      SELECT *
      FROM links
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (filters?.search) {
      query += ` AND (title LIKE ? OR description LIKE ? OR url LIKE ?)`;
      params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
    }
    
    if (filters?.category) {
      query += ` AND category = ?`;
      params.push(filters.category);
    }
    
    if (filters?.type) {
      query += ` AND type = ?`;
      params.push(filters.type);
    }
    
    if (filters?.isActive !== undefined) {
      query += ` AND is_active = ?`;
      params.push(filters.isActive ? 1 : 0);
    }
    
    query += ` ORDER BY created_at DESC`;
    
    return db.prepare(query).all(...params);
  }
}

// Settings Queries
export class SettingsQueries {
  static getAllSettings() {
    return db.prepare(`
      SELECT s.*, u.email as updated_by_email
      FROM settings s
      LEFT JOIN users u ON s.updated_by = u.id
      ORDER BY s.key
    `).all();
  }

  static getSetting(key: string) {
    return db.prepare(`
      SELECT s.*, u.email as updated_by_email
      FROM settings s
      LEFT JOIN users u ON s.updated_by = u.id
      WHERE s.key = ?
    `).get(key);
  }

  static setSetting(key: string, value: string, type: string, description?: string, updatedBy?: string) {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO settings (key, value, type, description, updated_at, updated_by)
      VALUES (?, ?, ?, ?, datetime('now'), ?)
    `);
    return stmt.run(key, value, type, description || null, updatedBy || null);
  }
}

// Notification Queries
export class NotificationQueries {
  static getAllNotifications() {
    return db.prepare(`
      SELECT 
        n.*,
        u.email as created_by_email,
        COALESCE(un.read_count, 0) as read_count,
        CASE 
          WHEN n.target_audience = 'all' THEN (SELECT COUNT(*) FROM users)
          WHEN n.target_audience = 'students' THEN (SELECT COUNT(*) FROM users WHERE is_admin = 0)
          WHEN n.target_audience = 'admins' THEN (SELECT COUNT(*) FROM users WHERE is_admin = 1)
          ELSE 0
        END as total_recipients
      FROM notifications n
      LEFT JOIN users u ON n.created_by = u.id
      LEFT JOIN (
        SELECT notification_id, COUNT(*) as read_count
        FROM user_notifications
        WHERE is_read = 1
        GROUP BY notification_id
      ) un ON n.id = un.notification_id
      ORDER BY n.created_at DESC
    `).all();
  }

  static getNotificationStats() {
    return db.prepare(`
      SELECT 
        COUNT(*) as total_notifications,
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_notifications,
        COUNT(CASE WHEN type = 'info' THEN 1 END) as info_count,
        COUNT(CASE WHEN type = 'warning' THEN 1 END) as warning_count,
        COUNT(CASE WHEN type = 'error' THEN 1 END) as error_count,
        COUNT(CASE WHEN type = 'success' THEN 1 END) as success_count
      FROM notifications
    `).get();
  }
}

// Login History Queries
export class LoginHistoryQueries {
  static getLoginHistory(filters?: {
    userId?: string;
    startDate?: string;
    endDate?: string;
    success?: boolean;
    limit?: number;
  }) {
    let query = `
      SELECT 
        lh.*,
        u.email as user_email,
        u.full_name as user_name
      FROM login_history lh
      JOIN users u ON lh.user_id = u.id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (filters?.userId) {
      query += ` AND lh.user_id = ?`;
      params.push(filters.userId);
    }
    
    if (filters?.startDate) {
      query += ` AND lh.login_time >= ?`;
      params.push(filters.startDate);
    }
    
    if (filters?.endDate) {
      query += ` AND lh.login_time <= ?`;
      params.push(filters.endDate);
    }
    
    if (filters?.success !== undefined) {
      query += ` AND lh.success = ?`;
      params.push(filters.success ? 1 : 0);
    }
    
    query += ` ORDER BY lh.login_time DESC`;
    
    if (filters?.limit) {
      query += ` LIMIT ?`;
      params.push(filters.limit);
    }
    
    return db.prepare(query).all(...params);
  }

  static getLoginStats() {
    return db.prepare(`
      SELECT 
        COUNT(*) as total_logins,
        COUNT(CASE WHEN success = 1 THEN 1 END) as successful_logins,
        COUNT(CASE WHEN success = 0 THEN 1 END) as failed_logins,
        COUNT(DISTINCT user_id) as unique_users,
        DATE(login_time) as date,
        COUNT(*) as logins_today
      FROM login_history
      WHERE DATE(login_time) = DATE('now')
      GROUP BY DATE(login_time)
    `).get();
  }
}

// Admin Audit Log Queries
export class AdminAuditQueries {
  static getAuditLog(filters?: {
    adminId?: string;
    action?: string;
    targetUserId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }) {
    let query = `
      SELECT 
        aal.*,
        admin.email as admin_email,
        admin.full_name as admin_name,
        target.email as target_user_email
      FROM admin_audit_log aal
      JOIN users admin ON aal.admin_id = admin.id
      LEFT JOIN users target ON aal.target_user_id = target.id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (filters?.adminId) {
      query += ` AND aal.admin_id = ?`;
      params.push(filters.adminId);
    }
    
    if (filters?.action) {
      query += ` AND aal.action = ?`;
      params.push(filters.action);
    }
    
    if (filters?.targetUserId) {
      query += ` AND aal.target_user_id = ?`;
      params.push(filters.targetUserId);
    }
    
    if (filters?.startDate) {
      query += ` AND aal.created_at >= ?`;
      params.push(filters.startDate);
    }
    
    if (filters?.endDate) {
      query += ` AND aal.created_at <= ?`;
      params.push(filters.endDate);
    }
    
    query += ` ORDER BY aal.created_at DESC`;
    
    if (filters?.limit) {
      query += ` LIMIT ?`;
      params.push(filters.limit);
    }
    
    return db.prepare(query).all(...params);
  }
}

// Dashboard Statistics
export class DashboardStats {
  static getOverview() {
    return db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM users WHERE is_admin = 1) as total_admins,
        (SELECT COUNT(*) FROM users WHERE is_active = 1) as active_users,
        (SELECT COUNT(*) FROM courses) as total_courses,
        (SELECT COUNT(*) FROM courses WHERE is_active = 1) as active_courses,
        (SELECT COUNT(*) FROM study_groups) as total_groups,
        (SELECT COUNT(*) FROM study_groups WHERE is_active = 1) as active_groups,
        (SELECT COUNT(*) FROM links) as total_links,
        (SELECT COUNT(*) FROM links WHERE is_active = 1) as active_links,
        (SELECT COUNT(*) FROM notifications) as total_notifications,
        (SELECT COUNT(*) FROM notifications WHERE is_active = 1) as active_notifications,
        (SELECT COUNT(*) FROM login_history WHERE DATE(login_time) = DATE('now')) as logins_today,
        (SELECT COUNT(*) FROM user_courses) as total_enrollments
    `).get();
  }

  static getRecentActivity(limit = 10) {
    return db.prepare(`
      SELECT 
        'user' as type,
        u.full_name as name,
        u.email,
        u.created_at as timestamp,
        'New user registered' as action
      FROM users u
      
      UNION ALL
      
      SELECT 
        'course' as type,
        c.title as name,
        NULL as email,
        c.created_at as timestamp,
        'New course created' as action
      FROM courses c
      
      UNION ALL
      
      SELECT 
        'login' as type,
        u.full_name as name,
        u.email,
        lh.login_time as timestamp,
        CASE WHEN lh.success = 1 THEN 'Logged in' ELSE 'Failed login' END as action
      FROM login_history lh
      JOIN users u ON lh.user_id = u.id
      
      ORDER BY timestamp DESC
      LIMIT ?
    `).all(limit);
  }
}

// Utility Functions
export class VideoQueries {
  static getVideoById(id: string) {
    return db.prepare(`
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
    `).get(id);
  }
}

export class DatabaseUtils {
  static getTableCounts() {
    const tables = [
      'users', 'courses', 'study_groups', 'links', 'notifications',
      'login_history', 'user_activity_log', 'admin_audit_log',
      'user_courses', 'user_study_groups', 'enrollment_requests'
    ];
    
    const counts: any = {};
    tables.forEach(table => {
      try {
        counts[table] = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get().count;
      } catch (error) {
        counts[table] = 0;
      }
    });
    
    return counts;
  }

  static backupDatabase() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `./backups/backup-${timestamp}.db`;
    
    try {
      const fs = require('fs');
      const path = require('path');
      
      // Ensure backup directory exists
      const backupDir = path.dirname(backupPath);
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }
      
      // Create backup
      db.backup(backupPath);
      return { success: true, path: backupPath };
    } catch (error) {
      console.error('Backup failed:', error);
      return { success: false, error: error.message };
    }
  }
}