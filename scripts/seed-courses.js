import db from '../lib/database.js';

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
            description: 'Understanding the basics of algebra and variables',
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
            title: 'Triangle Properties',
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
    title: 'Verbal Abilities Course',
    description: 'Specialized course in the verbal section of the general aptitude test',
    category: 'qudurat',
    difficulty_level: 'intermediate',
    duration_hours: 30,
    units: [
      {
        title: 'Reading Comprehension',
        description: 'Developing text understanding and comprehension skills',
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

function seedCourses() {
  console.log('Starting to seed courses...');
  
  try {
    // TODO: Implement courses, units, and lessons tables
    console.log('⚠️  Course seeding skipped - tables not implemented yet');
    console.log('Sample courses data is ready for when tables are created:');
    
    for (const courseData of sampleCourses) {
      console.log(`- ${courseData.title} (${courseData.category})`);
      console.log(`  Units: ${courseData.units.length}`);
      const totalLessons = courseData.units.reduce((sum, unit) => sum + unit.lessons.length, 0);
      console.log(`  Lessons: ${totalLessons}`);
    }
    
    console.log('\n📝 To implement seeding:');
    console.log('1. Create courses table');
    console.log('2. Create units table');
    console.log('3. Create lessons table');
    console.log('4. Update this script to use direct database queries');
    
  } catch (error) {
    console.error('❌ Error in seed script:', error);
  }
}

// Run the seeding function
seedCourses();