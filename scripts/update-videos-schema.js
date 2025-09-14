const Database = require('better-sqlite3');
const path = require('path');

// Database connection
const dbPath = path.join(__dirname, '..', 'data', 'wnx-platform.db');
const db = new Database(dbPath);

console.log('🔄 Updating videos table schema for Universal Player support...');

// Function to add missing columns to videos table
const updateVideosSchema = () => {
  console.log('Checking videos table structure...');
  
  try {
    // Get current columns in videos table
    const videosColumns = db.prepare("PRAGMA table_info(videos)").all();
    const videosColumnNames = videosColumns.map(col => col.name);
    
    console.log('Current videos table columns:', videosColumnNames);
    
    // Add video_type column
    if (!videosColumnNames.includes('video_type')) {
      console.log('Adding video_type column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN video_type TEXT DEFAULT "mp4"');
    }
    
    // Add bunny_token column for Bunny CDN authentication
    if (!videosColumnNames.includes('bunny_token')) {
      console.log('Adding bunny_token column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN bunny_token TEXT');
    }
    
    // Add vimeo_private_key column for Vimeo private videos
    if (!videosColumnNames.includes('vimeo_private_key')) {
      console.log('Adding vimeo_private_key column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN vimeo_private_key TEXT');
    }
    
    // Add video_quality column for quality settings
    if (!videosColumnNames.includes('video_quality')) {
      console.log('Adding video_quality column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN video_quality TEXT DEFAULT "auto"');
    }
    
    // Add autoplay column
    if (!videosColumnNames.includes('autoplay')) {
      console.log('Adding autoplay column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN autoplay BOOLEAN DEFAULT FALSE');
    }
    
    // Add controls column
    if (!videosColumnNames.includes('controls')) {
      console.log('Adding controls column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN controls BOOLEAN DEFAULT TRUE');
    }
    
    // Add muted column
    if (!videosColumnNames.includes('muted')) {
      console.log('Adding muted column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN muted BOOLEAN DEFAULT FALSE');
    }
    
    // Add playback_speed column
    if (!videosColumnNames.includes('playback_speed')) {
      console.log('Adding playback_speed column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN playback_speed REAL DEFAULT 1.0');
    }
    
    // Add subtitle_url column
    if (!videosColumnNames.includes('subtitle_url')) {
      console.log('Adding subtitle_url column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN subtitle_url TEXT');
    }
    
    // Add subtitle_language column
    if (!videosColumnNames.includes('subtitle_language')) {
      console.log('Adding subtitle_language column to videos table...');
      db.exec('ALTER TABLE videos ADD COLUMN subtitle_language TEXT DEFAULT "ar"');
    }
    
    console.log('✅ Videos table schema updated successfully');
    
  } catch (error) {
    console.error('❌ Error updating videos table schema:', error);
    throw error;
  }
};

// Function to update existing video records with detected types
const updateExistingVideoTypes = () => {
  console.log('\n🔍 Detecting and updating video types for existing records...');
  
  try {
    // Get all existing videos
    const videos = db.prepare('SELECT id, video_url FROM videos WHERE video_type IS NULL OR video_type = ?').all('mp4');
    
    console.log(`Found ${videos.length} videos to analyze`);
    
    const updateStmt = db.prepare('UPDATE videos SET video_type = ? WHERE id = ?');
    
    let updatedCount = 0;
    
    for (const video of videos) {
      let detectedType = 'mp4'; // default
      
      const url = video.video_url.toLowerCase();
      
      if (url.includes('youtube.com') || url.includes('youtu.be')) {
        detectedType = 'youtube';
      } else if (url.includes('vimeo.com')) {
        detectedType = 'vimeo';
      } else if (url.includes('.m3u8')) {
        detectedType = 'hls';
      } else if (url.includes('bunnycdn.com') || url.includes('b-cdn.net')) {
        detectedType = 'bunny_cdn';
      } else if (url.match(/\.(mp4|webm|ogg)$/i)) {
        detectedType = 'mp4';
      }
      
      if (detectedType !== 'mp4') {
        updateStmt.run(detectedType, video.id);
        updatedCount++;
        console.log(`   ✅ Updated video ${video.id}: ${detectedType}`);
      }
    }
    
    console.log(`✅ Updated ${updatedCount} video types`);
    
  } catch (error) {
    console.error('❌ Error updating existing video types:', error);
    throw error;
  }
};

// Function to create indexes for better performance
const createIndexes = () => {
  console.log('\n📊 Creating database indexes for better performance...');
  
  try {
    // Index on video_type for filtering
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_videos_type 
      ON videos(video_type)
    `);
    
    // Index on lesson_id and order_index for lesson video queries
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_videos_lesson_order 
      ON videos(lesson_id, order_index)
    `);
    
    // Index on is_active for filtering active videos
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_videos_active 
      ON videos(is_active)
    `);
    
    console.log('✅ Database indexes created successfully');
    
  } catch (error) {
    console.error('❌ Error creating indexes:', error);
    throw error;
  }
};

// Function to add sample video data for testing
const addSampleVideoData = () => {
  console.log('\n🎬 Adding sample video data for testing...');
  
  try {
    // Check if we have any lessons to attach videos to
    const lessons = db.prepare('SELECT id, title FROM course_lessons LIMIT 3').all();
    
    if (lessons.length === 0) {
      console.log('⚠️  No lessons found. Skipping sample video data.');
      return;
    }
    
    const sampleVideos = [
      {
        id: require('crypto').randomUUID(),
        lesson_id: lessons[0]?.id,
        title: 'مقدمة - فيديو YouTube',
        description: 'فيديو تجريبي من YouTube',
        video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        video_type: 'youtube',
        duration_minutes: 5,
        order_index: 1,
        controls: true,
        autoplay: false,
        muted: false
      },
      {
        id: require('crypto').randomUUID(),
        lesson_id: lessons[1]?.id || lessons[0]?.id,
        title: 'شرح متقدم - فيديو Vimeo',
        description: 'فيديو تجريبي من Vimeo',
        video_url: 'https://vimeo.com/148751763',
        video_type: 'vimeo',
        duration_minutes: 8,
        order_index: 1,
        controls: true,
        autoplay: false,
        muted: false
      },
      {
        id: require('crypto').randomUUID(),
        lesson_id: lessons[2]?.id || lessons[0]?.id,
        title: 'تطبيق عملي - فيديو MP4',
        description: 'فيديو تجريبي بصيغة MP4',
        video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
        video_type: 'mp4',
        duration_minutes: 3,
        order_index: 1,
        controls: true,
        autoplay: false,
        muted: false
      }
    ];
    
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO videos (
        id, lesson_id, title, description, video_url, video_type,
        duration_minutes, order_index, controls, autoplay, muted, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    let addedCount = 0;
    
    for (const video of sampleVideos) {
      const result = insertStmt.run(
        video.id,
        video.lesson_id,
        video.title,
        video.description,
        video.video_url,
        video.video_type,
        video.duration_minutes,
        video.order_index,
        video.controls ? 1 : 0,
        video.autoplay ? 1 : 0,
        video.muted ? 1 : 0,
        1
      );
      
      if (result.changes > 0) {
        addedCount++;
        console.log(`   ✅ Added sample video: ${video.title}`);
      }
    }
    
    console.log(`✅ Added ${addedCount} sample videos`);
    
  } catch (error) {
    console.error('❌ Error adding sample video data:', error);
    throw error;
  }
};

// Main function to run all updates
async function updateDatabase() {
  console.log('🚀 Starting videos table schema update...');
  
  try {
    // Update schema
    updateVideosSchema();
    
    // Update existing data
    updateExistingVideoTypes();
    
    // Create indexes
    createIndexes();
    
    // Add sample data
    addSampleVideoData();
    
    console.log('\n🎉 Videos table update completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   • Added video_type, bunny_token, vimeo_private_key columns');
    console.log('   • Added video quality and playback control columns');
    console.log('   • Added subtitle support columns');
    console.log('   • Updated existing video types automatically');
    console.log('   • Created performance indexes');
    console.log('   • Added sample video data for testing');
    console.log('   • Database ready for Universal Player');
    
  } catch (error) {
    console.error('❌ Videos table update failed:', error);
    process.exit(1);
  } finally {
    db.close();
  }
}

// Run the update
updateDatabase();