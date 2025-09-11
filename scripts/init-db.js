// Database initialization script for SQLite
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');
const path = require('path');
const fs = require('fs');

// Database setup
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'wnx-platform.db');
const db = new Database(dbPath);

// Enable foreign keys and WAL mode
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

// Create tables
const createTables = () => {
  console.log('Creating database tables...');
  
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT,
      generation INTEGER,
      is_admin BOOLEAN DEFAULT FALSE,
      is_active BOOLEAN DEFAULT TRUE,
      registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Courses table
  db.exec(`
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      difficulty_level TEXT DEFAULT 'beginner',
      level TEXT DEFAULT 'beginner',
      duration_hours INTEGER,
      price REAL DEFAULT 0,
      is_published BOOLEAN DEFAULT TRUE,
      is_active BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // User courses junction table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_courses (
      user_id TEXT,
      course_id TEXT,
      enrollment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      progress REAL DEFAULT 0,
      completed BOOLEAN DEFAULT FALSE,
      PRIMARY KEY (user_id, course_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    )
  `);
  
  // Study groups table
  db.exec(`
    CREATE TABLE IF NOT EXISTS study_groups (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      member_count INTEGER DEFAULT 0,
      max_members INTEGER,
      group_link TEXT,
      created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_activity DATETIME DEFAULT CURRENT_TIMESTAMP,
      is_active BOOLEAN DEFAULT TRUE
    )
  `);
  
  // User study groups junction table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_study_groups (
      user_id TEXT,
      group_id TEXT,
      joined_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      role TEXT DEFAULT 'member',
      PRIMARY KEY (user_id, group_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE
    )
  `);
  
  // Notes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      course_id TEXT,
      lesson_id TEXT,
      lesson_title TEXT,
      course_title TEXT,
      tags TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
    )
  `);
  
  // Categories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      type TEXT NOT NULL CHECK (type IN ('course', 'link', 'study_group', 'general')),
      is_active BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Links table
  db.exec(`
    CREATE TABLE IF NOT EXISTS links (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT,
      category TEXT,
      type TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Sessions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  
  // Notifications table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('info', 'warning', 'success', 'error')),
      target_audience TEXT NOT NULL CHECK (target_audience IN ('all', 'students', 'admins')),
      is_active BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Notification reads table (tracks which users have read which notifications)
  db.exec(`
    CREATE TABLE IF NOT EXISTS notification_reads (
      notification_id TEXT,
      user_id TEXT,
      read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (notification_id, user_id),
      FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  
  console.log('✅ Database tables created successfully');
};

// Function to add missing columns to existing tables
const addMissingColumns = () => {
  console.log('Checking for missing columns...');
  
  try {
    // Add missing columns to courses table
    const coursesColumns = db.prepare("PRAGMA table_info(courses)").all();
    const coursesColumnNames = coursesColumns.map(col => col.name);
    
    if (!coursesColumnNames.includes('level')) {
      console.log('Adding level column to courses table...');
      db.exec('ALTER TABLE courses ADD COLUMN level TEXT DEFAULT "beginner"');
    }
    
    if (!coursesColumnNames.includes('price')) {
      console.log('Adding price column to courses table...');
      db.exec('ALTER TABLE courses ADD COLUMN price REAL DEFAULT 0');
    }
    
    if (!coursesColumnNames.includes('is_published')) {
      console.log('Adding is_published column to courses table...');
      db.exec('ALTER TABLE courses ADD COLUMN is_published BOOLEAN DEFAULT TRUE');
    }
    
    // Add missing columns to notes table
    const notesColumns = db.prepare("PRAGMA table_info(notes)").all();
    const notesColumnNames = notesColumns.map(col => col.name);
    
    if (!notesColumnNames.includes('lesson_id')) {
      console.log('Adding lesson_id column to notes table...');
      db.exec('ALTER TABLE notes ADD COLUMN lesson_id TEXT');
    }
    
    if (!notesColumnNames.includes('lesson_title')) {
      console.log('Adding lesson_title column to notes table...');
      db.exec('ALTER TABLE notes ADD COLUMN lesson_title TEXT');
    }
    
    if (!notesColumnNames.includes('course_title')) {
      console.log('Adding course_title column to notes table...');
      db.exec('ALTER TABLE notes ADD COLUMN course_title TEXT');
    }
    
    console.log('✅ Missing columns added successfully');
  } catch (error) {
    console.error('Error adding missing columns:', error);
  }
};

// Function to update existing data
const updateExistingData = () => {
  console.log('Updating existing data...');
  
  try {
    // Update courses table - copy difficulty_level to level if level is null
    db.exec(`
      UPDATE courses 
      SET level = difficulty_level 
      WHERE level IS NULL OR level = ''
    `);
    
    console.log('✅ Existing data updated successfully');
  } catch (error) {
    console.error('Error updating existing data:', error);
  }
};

async function initializeDatabase() {
  console.log('🚀 Initializing SQLite database...');
  
  try {
    // Create tables
    createTables();
    
    // Add missing columns to existing tables
    addMissingColumns();
    
    // Update existing data
    updateExistingData();
    
    // Check if admin user already exists
    const adminEmail = 'admin@wnx.com';
    const checkAdminStmt = db.prepare('SELECT * FROM users WHERE email = ?');
    const existingAdmin = checkAdminStmt.get(adminEmail);
    
    if (!existingAdmin) {
      // Create default admin user
      const adminId = randomUUID();
      const passwordHash = await bcrypt.hash('admin123', 12);
      
      const insertAdminStmt = db.prepare(`
        INSERT INTO users (id, email, password_hash, full_name, is_admin)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      insertAdminStmt.run(adminId, adminEmail, passwordHash, 'System Administrator', 1);
      
      console.log('✅ Default admin user created:');
      console.log(`   Email: ${adminEmail}`);
      console.log(`   Password: admin123`);
      console.log(`   User ID: ${adminId}`);
      console.log('⚠️  Please change the default password after first login!');
    } else {
      console.log('✅ Admin user already exists');
    }
    
    // Add sample courses
    console.log('\n📚 Adding sample courses...');
    
    const sampleCourses = [
      {
        id: randomUUID(),
        title: 'Introduction to Programming',
        description: 'Learn the basics of programming with Python',
        category: 'Programming',
        difficulty_level: 'beginner',
        duration_hours: 40
      },
      {
        id: randomUUID(),
        title: 'Web Development Fundamentals',
        description: 'HTML, CSS, and JavaScript basics',
        category: 'Web Development',
        difficulty_level: 'beginner',
        duration_hours: 60
      },
      {
        id: randomUUID(),
        title: 'Database Design',
        description: 'Learn how to design efficient databases',
        category: 'Database',
        difficulty_level: 'intermediate',
        duration_hours: 30
      }
    ];
    
    const insertCourseStmt = db.prepare(`
      INSERT OR IGNORE INTO courses (id, title, description, category, difficulty_level, duration_hours)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const course of sampleCourses) {
      const result = insertCourseStmt.run(
        course.id,
        course.title,
        course.description,
        course.category,
        course.difficulty_level,
        course.duration_hours
      );
      
      if (result.changes > 0) {
        console.log(`   ✅ Created course: ${course.title}`);
      } else {
        console.log(`   ⚠️  Course "${course.title}" already exists`);
      }
    }
    
    // Add sample study groups
    console.log('\n🎯 Adding sample study groups...');
    
    const sampleGroups = [
      {
        id: randomUUID(),
        title: 'Python Study Group',
        description: 'Weekly Python programming sessions',
        category: 'Programming',
        max_members: 15,
        group_link: 'https://discord.gg/python-study'
      },
      {
        id: randomUUID(),
        title: 'Web Dev Bootcamp',
        description: 'Intensive web development learning group',
        category: 'Web Development',
        max_members: 20,
        group_link: 'https://discord.gg/webdev-bootcamp'
      }
    ];
    
    const insertGroupStmt = db.prepare(`
      INSERT OR IGNORE INTO study_groups (id, title, description, category, max_members, group_link)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const group of sampleGroups) {
      const result = insertGroupStmt.run(
        group.id,
        group.title,
        group.description,
        group.category,
        group.max_members,
        group.group_link
      );
      
      if (result.changes > 0) {
        console.log(`   ✅ Created study group: ${group.title}`);
      } else {
        console.log(`   ⚠️  Study group "${group.title}" already exists`);
      }
    }
    
    console.log('\n🎉 Database initialization completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`   • Admin login: ${adminEmail} / admin123`);
    console.log(`   • Sample courses and study groups added`);
    console.log(`   • Database ready for use`);
    console.log(`   • Database location: ${dbPath}`);
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    db.close();
  }
}

// Run initialization
initializeDatabase();