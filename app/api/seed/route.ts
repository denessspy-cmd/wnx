import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';

// Sample course data
const sampleCourses = [
  {
    id: 'tahseli-math-2024',
    title: 'Achievement Test Mathematics Course',
    description: 'Comprehensive mathematics course for the achievement test covering all required topics',
    category: 'tahseli',
    difficulty_level: 'intermediate',
    duration_hours: 40,
    units: [
      {
        title: 'Algebra and Equations',
        description: 'Fundamentals of algebra and solving equations',
        order_index: 1,
        lessons: [
          {
            title: 'Introduction to Algebra',
            description: 'Learning the basics of algebra and variables',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 25,
            order_index: 1
          },
          {
            title: 'Solving Linear Equations',
            description: 'Methods for solving simple and complex linear equations',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 30,
            order_index: 2
          },
          {
            title: 'Quadratic Equations',
            description: 'Solving quadratic equations using different methods',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 35,
            order_index: 3
          }
        ]
      },
      {
        title: 'Geometry and Trigonometry',
        description: 'Fundamentals of plane geometry and trigonometry',
        order_index: 2,
        lessons: [
          {
            title: 'Properties of Triangles',
            description: 'Study of triangle types and their properties',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 28,
            order_index: 1
          },
          {
            title: 'Pythagorean Theorem',
            description: 'Applications of the Pythagorean theorem in problem solving',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 22,
            order_index: 2
          }
        ]
      }
    ]
  },
  {
    id: 'qudurat-verbal-2024',
    title: 'Verbal Aptitude Course',
    description: 'Specialized course in the verbal section of the general aptitude test',
    category: 'qudurat',
    difficulty_level: 'intermediate',
    duration_hours: 30,
    units: [
      {
        title: 'Reading Comprehension',
        description: 'Developing text comprehension and understanding skills',
        order_index: 1,
        lessons: [
          {
            title: 'Speed Reading Strategies',
            description: 'Learning fast and effective reading techniques',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 20,
            order_index: 1
          },
          {
            title: 'Text Analysis',
            description: 'How to analyze texts and extract meanings',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 25,
            order_index: 2
          }
        ]
      },
      {
        title: 'Verbal Analogies',
        description: 'Mastering verbal analogy and relationship skills',
        order_index: 2,
        lessons: [
          {
            title: 'Types of Verbal Relationships',
            description: 'Understanding the types of relationships in verbal analogies',
            video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            duration_minutes: 30,
            order_index: 1
          }
        ]
      }
    ]
  }
];

export async function POST(request: NextRequest) {
  try {
    console.log('Starting to seed courses...');
    
    const results = [];
    
    for (const courseData of sampleCourses) {
      // Check if course already exists
      const checkStmt = db.prepare('SELECT id FROM courses WHERE id = ?');
      const existingCourse = checkStmt.get(courseData.id);
      if (existingCourse) {
        console.log(`Course ${courseData.title} already exists, skipping...`);
        results.push({ course: courseData.title, status: 'skipped', reason: 'already exists' });
        continue;
      }
      
      // Create course
      console.log(`Creating course: ${courseData.title}`);
      const insertStmt = db.prepare(`
        INSERT INTO courses (id, title, description, category, level, duration_hours, is_published, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'))
      `);
      
      insertStmt.run(
        courseData.id,
        courseData.title,
        courseData.description,
        courseData.category,
        courseData.difficulty_level,
        courseData.duration_hours
      );
      
      // TODO: Create units and lessons when tables are implemented
      console.log(`  Skipping units and lessons for ${courseData.title} - tables not implemented yet`);
      
      results.push({ course: courseData.title, status: 'created' });
    }
    
    console.log('✅ Course seeding completed successfully!');
    
    return NextResponse.json({ 
      message: 'Course seeding completed successfully!', 
      results 
    });
  } catch (error) {
    console.error('❌ Error seeding courses:', error);
    return NextResponse.json({ 
      error: 'Failed to seed courses', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}