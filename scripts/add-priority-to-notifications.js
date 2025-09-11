const Database = require('better-sqlite3');
const path = require('path');

// Initialize database connection
const dbPath = path.join(__dirname, '..', 'data', 'wnx-platform.db');
const db = new Database(dbPath);

console.log('🔄 Adding priority field to notifications table...');

try {
  // Check if priority column already exists
  const columns = db.prepare("PRAGMA table_info(notifications)").all();
  const columnNames = columns.map(col => col.name);
  
  if (!columnNames.includes('priority')) {
    console.log('Adding priority column to notifications table...');
    db.exec('ALTER TABLE notifications ADD COLUMN priority TEXT DEFAULT \'medium\' CHECK (priority IN (\'low\', \'medium\', \'high\', \'urgent\'))');
    
    // Update existing notifications to have medium priority
    const updateStmt = db.prepare('UPDATE notifications SET priority = \'medium\' WHERE priority IS NULL');
    const result = updateStmt.run();
    
    console.log(`✅ Priority column added successfully. Updated ${result.changes} existing notifications.`);
  } else {
    console.log('✅ Priority column already exists.');
  }
  
} catch (error) {
  console.error('❌ Error adding priority column:', error);
  process.exit(1);
} finally {
  db.close();
  console.log('🔒 Database connection closed.');
}

console.log('✅ Migration completed successfully!');