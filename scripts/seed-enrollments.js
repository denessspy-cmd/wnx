const Database = require('better-sqlite3');
const { randomUUID } = require('crypto');
const path = require('path');

// Database connection
const dbPath = path.join(__dirname, '..', 'data', 'wnx-platform.db');
const db = new Database(dbPath);

console.log('🌱 Starting enrollment seeding...');

// Function to seed sample enrollments
const seedEnrollments = () => {
  console.log('\n📚 Adding sample course enrollments...');
  
  // Get existing users and courses
  const users = db.prepare('SELECT id, full_name FROM users WHERE is_admin = 0').all();
  const courses = db.prepare('SELECT id, title FROM courses WHERE is_active = 1').all();
  
  if (users.length === 0) {
    console.log('⚠️  No students found. Please run init-db.js first to create sample users.');
    return;
  }
  
  if (courses.length === 0) {
    console.log('⚠️  No courses found. Please run seed-courses.js first to create sample courses.');
    return;
  }
  
  console.log(`Found ${users.length} students and ${courses.length} courses`);
  
  // Sample enrollments data
  const enrollments = [
    // Student 1 enrollments
    {
      user_id: users[0]?.id,
      course_id: courses[0]?.id,
      progress: 75.5,
      completed: false
    },
    {
      user_id: users[0]?.id,
      course_id: courses[1]?.id,
      progress: 100,
      completed: true
    },
    
    // Student 2 enrollments (if exists)
    ...(users[1] ? [
      {
        user_id: users[1].id,
        course_id: courses[0]?.id,
        progress: 45.0,
        completed: false
      },
      {
        user_id: users[1].id,
        course_id: courses[2]?.id,
        progress: 30.0,
        completed: false
      }
    ] : []),
    
    // Student 3 enrollments (if exists)
    ...(users[2] ? [
      {
        user_id: users[2].id,
        course_id: courses[1]?.id,
        progress: 90.0,
        completed: false
      }
    ] : [])
  ];
  
  const insertEnrollmentStmt = db.prepare(`
    INSERT OR IGNORE INTO user_courses (user_id, course_id, enrollment_date, progress, completed)
    VALUES (?, ?, CURRENT_TIMESTAMP, ?, ?)
  `);
  
  for (const enrollment of enrollments) {
    if (enrollment.user_id && enrollment.course_id) {
      const result = insertEnrollmentStmt.run(
        enrollment.user_id,
        enrollment.course_id,
        enrollment.progress,
        enrollment.completed ? 1 : 0
      );
      
      if (result.changes > 0) {
        const user = users.find(u => u.id === enrollment.user_id);
        const course = courses.find(c => c.id === enrollment.course_id);
        console.log(`   ✅ Enrolled ${user?.full_name} in "${course?.title}" (${enrollment.progress}% progress)`);
      } else {
        console.log(`   ⚠️  Enrollment already exists for user ${enrollment.user_id} in course ${enrollment.course_id}`);
      }
    }
  }
  
  console.log('\n✅ Sample enrollments seeded successfully!');
};

// Function to add sample notes
const seedNotes = () => {
  console.log('\n📝 Adding sample notes...');
  
  const enrollments = db.prepare(`
    SELECT uc.user_id, uc.course_id, c.title as course_title, u.full_name
    FROM user_courses uc
    JOIN courses c ON uc.course_id = c.id
    JOIN users u ON uc.user_id = u.id
  `).all();
  
  const sampleNotes = [
    {
      title: 'Important Formulas',
      content: 'Key mathematical formulas to remember for the exam:\n\n1. Quadratic formula: x = (-b ± √(b²-4ac)) / 2a\n2. Area of circle: A = πr²\n3. Pythagorean theorem: a² + b² = c²',
    },
    {
      title: 'Study Tips',
      content: 'Effective study strategies:\n\n• Review material daily for 30 minutes\n• Practice problems regularly\n• Form study groups\n• Take breaks every hour',
    },
    {
      title: 'Exam Preparation',
      content: 'Things to remember for the exam:\n\n- Bring calculator and extra batteries\n- Review all practice tests\n- Get good sleep before exam day\n- Arrive early to the exam center',
    }
  ];
  
  const insertNoteStmt = db.prepare(`
    INSERT OR IGNORE INTO notes (id, user_id, title, content, course_id, course_title, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `);
  
  enrollments.forEach((enrollment, index) => {
    const note = sampleNotes[index % sampleNotes.length];
    const noteId = randomUUID();
    
    const result = insertNoteStmt.run(
      noteId,
      enrollment.user_id,
      note.title,
      note.content,
      enrollment.course_id,
      enrollment.course_title
    );
    
    if (result.changes > 0) {
      console.log(`   ✅ Added note "${note.title}" for ${enrollment.full_name} in ${enrollment.course_title}`);
    }
  });
  
  console.log('\n✅ Sample notes seeded successfully!');
};

// Main execution
try {
  seedEnrollments();
  seedNotes();
  
  // Show summary
  const totalEnrollments = db.prepare('SELECT COUNT(*) as count FROM user_courses').get().count;
  const totalNotes = db.prepare('SELECT COUNT(*) as count FROM notes').get().count;
  
  console.log('\n📊 Database Summary:');
  console.log(`   • Total enrollments: ${totalEnrollments}`);
  console.log(`   • Total notes: ${totalNotes}`);
  
  console.log('\n🎉 Enrollment seeding completed successfully!');
  
} catch (error) {
  console.error('❌ Error seeding enrollments:', error);
  process.exit(1);
} finally {
  db.close();
}