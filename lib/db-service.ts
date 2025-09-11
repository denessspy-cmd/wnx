import { db } from './database';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

// Types
export interface User {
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
}

export interface Course {
  id: string;
  title: string;
  description?: string;
  category: string;
  difficulty_level?: string;
  duration_hours?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  units?: Unit[];
}

export interface Unit {
  id: string;
  course_id: string;
  title: string;
  description?: string;
  order_index: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  unit_id: string;
  title: string;
  description?: string;
  video_url?: string;
  duration_minutes?: number;
  order_index: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  completed?: boolean;
}

export interface UserLessonProgress {
  id: number;
  user_id: string;
  lesson_id: string;
  completed: boolean;
  completion_date?: string;
  watch_time_seconds: number;
  created_at?: string;
  updated_at?: string;
}

export interface StudyGroup {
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
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content?: string;
  course_id?: string;
  tags?: string;
  created_at: string;
  updated_at: string;
}

export interface Link {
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

// User Service
export class UserService {
  static async createUser(userData: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    generation?: number;
    is_admin?: boolean;
  }): Promise<User> {
    const id = randomUUID();
    const password_hash = await bcrypt.hash(userData.password, 12);
    
    const stmt = db.prepare(`
      INSERT INTO users (id, email, password_hash, full_name, phone, generation, is_admin)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      userData.email,
      password_hash,
      password_hash,
      userData.full_name,
      userData.phone || null,
      userData.generation || null,
      userData.is_admin ? 1 : 0
    );
    
    return this.getUserById(id)!;
  }
  
  static async authenticateUser(email: string, password: string): Promise<User | null> {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = TRUE');
    const user = stmt.get(email) as any;
    
    if (!user) return null;
    
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return null;
    
    // Update last login
    const updateStmt = db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?');
    updateStmt.run(user.id);
    
    // Remove password hash from returned user
    const { password_hash, ...userWithoutPassword } = user;
    // Convert boolean fields from SQLite integers
    return {
      ...userWithoutPassword,
      is_admin: Boolean(userWithoutPassword.is_admin),
      is_active: Boolean(userWithoutPassword.is_active)
    } as User;
  }
  
  static getUserById(id: string): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    const user = stmt.get(id) as any;
    
    if (!user) return null;
    
    const { password_hash, ...userWithoutPassword } = user;
    // Convert boolean fields from SQLite integers
    return {
      ...userWithoutPassword,
      is_admin: Boolean(userWithoutPassword.is_admin),
      is_active: Boolean(userWithoutPassword.is_active)
    } as User;
  }
  
  static getUserByEmail(email: string): User | null {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    const user = stmt.get(email) as any;
    
    if (!user) return null;
    
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }
  
  static getAllUsers(): User[] {
    const stmt = db.prepare('SELECT * FROM users ORDER BY created_at DESC');
    const users = stmt.all() as any[];
    
    return users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      // Convert boolean fields from SQLite integers
      return {
        ...userWithoutPassword,
        is_admin: Boolean(userWithoutPassword.is_admin),
        is_active: Boolean(userWithoutPassword.is_active)
      } as User;
    });
  }
  
  static updateUser(id: string, updates: Partial<User>): boolean {
    const fields = Object.keys(updates).filter(key => key !== 'id');
    if (fields.length === 0) return false;
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => (updates as any)[field]);
    
    const stmt = db.prepare(`UPDATE users SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
    const result = stmt.run(...values, id);
    
    return result.changes > 0;
  }
  
  static deleteUser(id: string): boolean {
    const stmt = db.prepare('DELETE FROM users WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
}

// Course Service
export class CourseService {
  static createCourse(courseData: {
    title: string;
    description?: string;
    category: string;
    difficulty_level?: string;
    duration_hours?: number;
  }): Course {
    const id = randomUUID();
    
    const stmt = db.prepare(`
      INSERT INTO courses (id, title, description, category, difficulty_level, duration_hours)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      courseData.title,
      courseData.description || null,
      courseData.category,
      courseData.difficulty_level || 'beginner',
      courseData.duration_hours || null
    );
    
    return this.getCourseById(id)!;
  }
  
  static getCourseById(id: string): Course | null {
    const stmt = db.prepare('SELECT * FROM courses WHERE id = ?');
    return stmt.get(id) as Course | null;
  }
  
  static getAllCourses(): Course[] {
    const stmt = db.prepare('SELECT * FROM courses ORDER BY created_at DESC');
    return stmt.all() as Course[];
  }
  
  static getCoursesByCategory(category: string): Course[] {
    const stmt = db.prepare('SELECT * FROM courses WHERE category = ? AND is_active = TRUE ORDER BY created_at DESC');
    return stmt.all(category) as Course[];
  }
  
  static enrollUserInCourse(userId: string, courseId: string): boolean {
    try {
      const stmt = db.prepare(`
        INSERT INTO user_courses (user_id, course_id)
        VALUES (?, ?)
      `);
      stmt.run(userId, courseId);
      return true;
    } catch (error) {
      // Handle duplicate enrollment
      return false;
    }
  }
  
  static getUserCourses(userId: string): Course[] {
    const stmt = db.prepare(`
      SELECT c.* FROM courses c
      JOIN user_courses uc ON c.id = uc.course_id
      WHERE uc.user_id = ? AND c.is_active = TRUE
      ORDER BY uc.enrollment_date DESC
    `);
    return stmt.all(userId) as Course[];
  }
  
  static updateCourse(id: string, updates: Partial<Course>): boolean {
    const fields = Object.keys(updates).filter(key => key !== 'id');
    if (fields.length === 0) return false;
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => (updates as any)[field]);
    
    const stmt = db.prepare(`UPDATE courses SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
    const result = stmt.run(...values, id);
    
    return result.changes > 0;
  }
  
  static deleteCourse(id: string): boolean {
    const stmt = db.prepare('DELETE FROM courses WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
  
  static getCourseEnrollmentCount(courseId: string): number {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM user_courses WHERE course_id = ?');
    const result = stmt.get(courseId) as { count: number };
    return result.count;
  }

  static getUserEnrollmentCount(userId: string): number {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM user_courses WHERE user_id = ?');
    const result = stmt.get(userId) as { count: number };
    return result.count;
  }

  // Unit methods
  static createUnit(unitData: {
    course_id: string;
    title: string;
    description?: string;
    order_index: number;
  }): Unit {
    const id = randomUUID();
    
    const stmt = db.prepare(`
      INSERT INTO course_units (id, course_id, title, description, order_index)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      unitData.course_id,
      unitData.title,
      unitData.description || null,
      unitData.order_index
    );
    
    return this.getUnitById(id)!;
  }

  static getUnitById(id: string): Unit | null {
    const stmt = db.prepare('SELECT * FROM course_units WHERE id = ?');
    const unit = stmt.get(id) as any;
    
    if (!unit) return null;
    
    return {
      ...unit,
      is_active: Boolean(unit.is_active)
    } as Unit;
  }

  static getCourseUnits(courseId: string): Unit[] {
    const stmt = db.prepare('SELECT * FROM course_units WHERE course_id = ? AND is_active = 1 ORDER BY order_index');
    const units = stmt.all(courseId) as any[];
    
    return units.map(unit => ({
      ...unit,
      is_active: Boolean(unit.is_active)
    })) as Unit[];
  }

  // Lesson methods
  static createLesson(lessonData: {
    unit_id: string;
    title: string;
    description?: string;
    video_url?: string;
    duration_minutes?: number;
    order_index: number;
  }): Lesson {
    const id = randomUUID();
    
    const stmt = db.prepare(`
      INSERT INTO course_lessons (id, unit_id, title, description, video_url, duration_minutes, order_index)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      lessonData.unit_id,
      lessonData.title,
      lessonData.description || null,
      lessonData.video_url || null,
      lessonData.duration_minutes || null,
      lessonData.order_index
    );
    
    return this.getLessonById(id)!;
  }

  static getLessonById(id: string): Lesson | null {
    const stmt = db.prepare('SELECT * FROM course_lessons WHERE id = ?');
    const lesson = stmt.get(id) as any;
    
    if (!lesson) return null;
    
    return {
      ...lesson,
      is_active: Boolean(lesson.is_active)
    } as Lesson;
  }

  static getUnitLessons(unitId: string): Lesson[] {
    const stmt = db.prepare('SELECT * FROM course_lessons WHERE unit_id = ? AND is_active = 1 ORDER BY order_index');
    const lessons = stmt.all(unitId) as any[];
    
    return lessons.map(lesson => ({
      ...lesson,
      is_active: Boolean(lesson.is_active)
    })) as Lesson[];
  }

  static getCourseWithContent(courseId: string, userId?: string): Course | null {
    const course = this.getCourseById(courseId);
    if (!course) return null;

    const units = this.getCourseUnits(courseId);
    
    for (const unit of units) {
      const lessons = this.getUnitLessons(unit.id);
      
      if (userId) {
        // Add completion status for each lesson
        for (const lesson of lessons) {
          const progress = this.getUserLessonProgress(userId, lesson.id);
          lesson.completed = progress?.completed || false;
        }
      }
      
      unit.lessons = lessons;
    }
    
    course.units = units;
    return course;
  }

  // User progress methods
  static getUserLessonProgress(userId: string, lessonId: string): UserLessonProgress | null {
    const stmt = db.prepare('SELECT * FROM user_lesson_progress WHERE user_id = ? AND lesson_id = ?');
    const progress = stmt.get(userId, lessonId) as any;
    
    if (!progress) return null;
    
    return {
      ...progress,
      completed: Boolean(progress.completed)
    } as UserLessonProgress;
  }

  static updateLessonProgress(userId: string, lessonId: string, data: {
    completed?: boolean;
    watch_time_seconds?: number;
  }): boolean {
    const existing = this.getUserLessonProgress(userId, lessonId);
    
    if (existing) {
      const stmt = db.prepare(`
        UPDATE user_lesson_progress 
        SET completed = ?, watch_time_seconds = ?, completion_date = ?, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND lesson_id = ?
      `);
      
      const result = stmt.run(
        data.completed !== undefined ? data.completed : existing.completed,
        data.watch_time_seconds !== undefined ? data.watch_time_seconds : existing.watch_time_seconds,
        data.completed ? new Date().toISOString() : existing.completion_date,
        userId,
        lessonId
      );
      
      return result.changes > 0;
    } else {
      const stmt = db.prepare(`
        INSERT INTO user_lesson_progress (user_id, lesson_id, completed, watch_time_seconds, completion_date)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        userId,
        lessonId,
        data.completed || false,
        data.watch_time_seconds || 0,
        data.completed ? new Date().toISOString() : null
      );
      
      return result.changes > 0;
    }
  }

  static getCourseProgress(userId: string, courseId: string): {
    totalLessons: number;
    completedLessons: number;
    progressPercentage: number;
  } {
    const stmt = db.prepare(`
      SELECT 
        COUNT(cl.id) as total_lessons,
        COUNT(CASE WHEN ulp.completed = 1 THEN 1 END) as completed_lessons
      FROM course_units cu
      JOIN course_lessons cl ON cu.id = cl.unit_id
      LEFT JOIN user_lesson_progress ulp ON cl.id = ulp.lesson_id AND ulp.user_id = ?
      WHERE cu.course_id = ? AND cu.is_active = 1 AND cl.is_active = 1
    `);
    
    const result = stmt.get(userId, courseId) as any;
    const totalLessons = result.total_lessons || 0;
    const completedLessons = result.completed_lessons || 0;
    const progressPercentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    
    return {
      totalLessons,
      completedLessons,
      progressPercentage
    };
  }
}

// Study Group Service
export class StudyGroupService {
  static createGroup(groupData: {
    name: string;
    description?: string;
    course_id?: string;
    max_members?: number;
  }): StudyGroup {
    const id = randomUUID();
    const now = new Date().toISOString();
    
    const stmt = db.prepare(`
      INSERT INTO study_groups (id, title, description, category, max_members, member_count, created_date, last_activity, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      groupData.name,
      groupData.description || '',
      groupData.course_id || '',
      groupData.max_members || 10,
      0,
      now,
      now,
      true
    );
    
    return this.getGroupById(id)!;
  }
  
  static getGroupById(id: string): StudyGroup | null {
    const stmt = db.prepare('SELECT * FROM study_groups WHERE id = ?');
    return stmt.get(id) as StudyGroup | null;
  }
  
  static getAllGroups(): StudyGroup[] {
    const stmt = db.prepare('SELECT * FROM study_groups WHERE is_active = 1 ORDER BY last_activity DESC');
    return stmt.all() as StudyGroup[];
  }
  
  static getGroupsByCourse(courseId: string): StudyGroup[] {
    const stmt = db.prepare('SELECT * FROM study_groups WHERE category = ? AND is_active = 1 ORDER BY last_activity DESC');
    return stmt.all(courseId) as StudyGroup[];
  }
  
  static getUserGroups(userId: string): StudyGroup[] {
    const stmt = db.prepare(`
      SELECT sg.* FROM study_groups sg
      JOIN user_study_groups usg ON sg.id = usg.group_id
      WHERE usg.user_id = ? AND sg.is_active = 1
      ORDER BY sg.last_activity DESC
    `);
    return stmt.all(userId) as StudyGroup[];
  }
  
  static getAvailableGroups(userId: string, courseId?: string): StudyGroup[] {
    let query = `
      SELECT sg.* FROM study_groups sg
      WHERE sg.is_active = 1 
      AND sg.member_count < sg.max_members
      AND sg.id NOT IN (
        SELECT group_id FROM user_study_groups WHERE user_id = ?
      )
    `;
    const params = [userId];
    
    if (courseId) {
      query += ' AND sg.category = ?';
      params.push(courseId);
    }
    
    query += ' ORDER BY sg.last_activity DESC';
    
    const stmt = db.prepare(query);
    return stmt.all(...params) as StudyGroup[];
  }
  
  static isUserInGroup(userId: string, groupId: string): boolean {
    const stmt = db.prepare('SELECT 1 FROM user_study_groups WHERE user_id = ? AND group_id = ?');
    return !!stmt.get(userId, groupId);
  }
  
  static getGroupMemberCount(groupId: string): number {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM user_study_groups WHERE group_id = ?');
    const result = stmt.get(groupId) as { count: number };
    return result.count;
  }
  
  static addUserToGroup(userId: string, groupId: string): boolean {
    try {
      const stmt = db.prepare(`
        INSERT INTO user_study_groups (user_id, group_id, joined_at)
        VALUES (?, ?, ?)
      `);
      stmt.run(userId, groupId, new Date().toISOString());
      
      // Update member count
      const updateStmt = db.prepare(`
        UPDATE study_groups 
        SET member_count = member_count + 1, last_activity = ? 
        WHERE id = ?
      `);
      updateStmt.run(new Date().toISOString(), groupId);
      
      return true;
    } catch (error) {
      return false;
    }
  }
  
  static removeUserFromGroup(userId: string, groupId: string): boolean {
    try {
      const stmt = db.prepare('DELETE FROM user_study_groups WHERE user_id = ? AND group_id = ?');
      const result = stmt.run(userId, groupId);
      
      if (result.changes > 0) {
        // Update member count
        const updateStmt = db.prepare(`
          UPDATE study_groups 
          SET member_count = member_count - 1, last_activity = ? 
          WHERE id = ?
        `);
        updateStmt.run(new Date().toISOString(), groupId);
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }
  
  static updateGroup(id: string, updates: Partial<StudyGroup>): boolean {
    try {
      const fields = Object.keys(updates).filter(key => key !== 'id').map(key => `${key} = ?`).join(', ');
      const values = Object.keys(updates).filter(key => key !== 'id').map(key => updates[key as keyof StudyGroup]);
      values.push(new Date().toISOString()); // last_activity
      values.push(id);
      
      const stmt = db.prepare(`UPDATE study_groups SET ${fields}, last_activity = ? WHERE id = ?`);
      const result = stmt.run(...values);
      return result.changes > 0;
    } catch (error) {
      return false;
    }
  }
  
  static deleteGroup(id: string): boolean {
    try {
      // First remove all user associations
      const removeUsersStmt = db.prepare('DELETE FROM user_study_groups WHERE group_id = ?');
      removeUsersStmt.run(id);
      
      // Then delete the group
      const stmt = db.prepare('DELETE FROM study_groups WHERE id = ?');
      const result = stmt.run(id);
      return result.changes > 0;
    } catch (error) {
      return false;
    }
  }
  
  static joinStudyGroup(userId: string, groupId: string): boolean {
    return this.addUserToGroup(userId, groupId);
  }
}

// Note Service
export class NoteService {
  static createNote(noteData: {
    user_id: string;
    title: string;
    content?: string;
    course_id?: string;
    tags?: string;
  }): Note {
    const id = randomUUID();
    const now = new Date().toISOString();
    
    const stmt = db.prepare(`
      INSERT INTO notes (id, user_id, title, content, course_id, tags, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, noteData.user_id, noteData.title, noteData.content || '', noteData.course_id || null, noteData.tags || '', now, now);
    
    return {
      id,
      user_id: noteData.user_id,
      title: noteData.title,
      content: noteData.content || '',
      course_id: noteData.course_id || '',
      tags: noteData.tags || '',
      created_at: now,
      updated_at: now
    };
  }
  
  static getNoteById(id: string): Note | null {
    const stmt = db.prepare('SELECT * FROM notes WHERE id = ?');
    return stmt.get(id) as Note | null;
  }
  
  static getUserNotes(userId: string): Note[] {
    const stmt = db.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC');
    return stmt.all(userId) as Note[];
  }
  
  static updateNote(id: string, updates: Partial<Note>): boolean {
    try {
      const fields = Object.keys(updates).filter(key => key !== 'id').map(key => `${key} = ?`).join(', ');
      const values = Object.keys(updates).filter(key => key !== 'id').map(key => updates[key as keyof Note]);
      values.push(new Date().toISOString()); // updated_at
      values.push(id);
      
      const stmt = db.prepare(`UPDATE notes SET ${fields}, updated_at = ? WHERE id = ?`);
      const result = stmt.run(...values);
      return result.changes > 0;
    } catch (error) {
      return false;
    }
  }
  
  static deleteNote(id: string): boolean {
    const stmt = db.prepare('DELETE FROM notes WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
}

// Link Service
export class LinkService {
  static createLink(linkData: {
    title: string;
    url: string;
    description?: string;
    category?: string;
    type?: string;
  }): Link {
    const id = randomUUID();
    const now = new Date().toISOString();
    
    const stmt = db.prepare(`
      INSERT INTO links (id, title, url, description, category, type, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, linkData.title, linkData.url, linkData.description || '', linkData.category || '', linkData.type || 'general', 1, now, now);
    
    return {
      id,
      title: linkData.title,
      url: linkData.url,
      description: linkData.description || '',
      category: linkData.category || '',
      type: linkData.type || 'general',
      is_active: true,
      created_at: now,
      updated_at: now
    };
  }
  
  static getLinkById(id: string): Link | null {
    const stmt = db.prepare('SELECT * FROM links WHERE id = ?');
    return stmt.get(id) as Link | null;
  }
  
  static getAllLinks(): Link[] {
    const stmt = db.prepare('SELECT * FROM links WHERE is_active = 1 ORDER BY created_at DESC');
    return stmt.all() as Link[];
  }
  
  static getLinksByCategory(category: string): Link[] {
    const stmt = db.prepare('SELECT * FROM links WHERE category = ? AND is_active = 1 ORDER BY created_at DESC');
    return stmt.all(category) as Link[];
  }
  
  static updateLink(id: string, updates: Partial<Link>): boolean {
    try {
      const fields = Object.keys(updates).filter(key => key !== 'id').map(key => `${key} = ?`).join(', ');
      const values = Object.keys(updates).filter(key => key !== 'id').map(key => updates[key as keyof Link]);
      values.push(new Date().toISOString()); // updated_at
      values.push(id);
      
      const stmt = db.prepare(`UPDATE links SET ${fields}, updated_at = ? WHERE id = ?`);
      const result = stmt.run(...values);
      return result.changes > 0;
    } catch (error) {
      return false;
    }
  }
  
  static deleteLink(id: string): boolean {
    const stmt = db.prepare('UPDATE links SET is_active = 0 WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
}

// Session Service (for authentication)
export class SessionService {
  static createSession(userId: string): string {
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    
    const stmt = db.prepare(`
      INSERT INTO sessions (id, user_id, expires_at)
      VALUES (?, ?, ?)
    `);
    
    stmt.run(sessionId, userId, expiresAt.toISOString());
    return sessionId;
  }
  
  static getSession(sessionId: string): { user_id: string } | null {
    const stmt = db.prepare(`
      SELECT user_id FROM sessions 
      WHERE id = ? AND expires_at > ?
    `);
    return stmt.get(sessionId, new Date().toISOString()) as { user_id: string } | null;
  }
  
  static deleteSession(sessionId: string): boolean {
    const stmt = db.prepare('DELETE FROM sessions WHERE id = ?');
    const result = stmt.run(sessionId);
    return result.changes > 0;
  }
  
  static cleanExpiredSessions(): number {
    const stmt = db.prepare('DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP');
    const result = stmt.run();
    return result.changes;
  }
  
  static validateSession(sessionId: string, userId: string): boolean {
    const stmt = db.prepare(`
      SELECT user_id FROM sessions 
      WHERE id = ? AND user_id = ? AND expires_at > ?
    `);
    const session = stmt.get(sessionId, userId, new Date().toISOString()) as { user_id: string } | null;
    return session !== null;
  }
}