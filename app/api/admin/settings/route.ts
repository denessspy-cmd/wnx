import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

// Cache for settings to reduce database queries
let settingsCache: any = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check cache first
    const now = Date.now();
    if (settingsCache && (now - cacheTimestamp) < CACHE_DURATION) {
      return NextResponse.json({ settings: settingsCache });
    }

    // Fetch all settings from database
    const stmt = db.prepare('SELECT * FROM settings ORDER BY key');
    const settings = stmt.all();

    // Transform settings to key-value pairs
    const settingsMap: any = {};
    settings.forEach((setting: any) => {
      let value = setting.value;
      
      // Parse JSON values
      if (setting.type === 'json' && typeof value === 'string') {
        try {
          value = JSON.parse(value);
        } catch (e) {
          console.error(`Failed to parse JSON setting ${setting.key}:`, e);
        }
      }
      
      // Parse boolean values
      if (setting.type === 'boolean') {
        value = value === 'true' || value === '1';
      }
      
      // Parse numeric values
      if (setting.type === 'number') {
        value = parseFloat(value) || 0;
      }

      settingsMap[setting.key] = {
        value,
        type: setting.type,
        description: setting.description,
        updatedAt: new Date(setting.updated_at),
        updatedBy: setting.updated_by
      };
    });

    // Cache the settings
    settingsCache = settingsMap;
    cacheTimestamp = now;

    return NextResponse.json({ settings: settingsMap });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { key, value, description } = body;

    if (!key) {
      return NextResponse.json({ error: 'Setting key is required' }, { status: 400 });
    }

    // Determine type based on value
    let type = 'string';
    let stringValue = String(value);
    
    if (typeof value === 'boolean') {
      type = 'boolean';
      stringValue = String(value);
    } else if (typeof value === 'number') {
      type = 'number';
      stringValue = String(value);
    } else if (typeof value === 'object') {
      type = 'json';
      stringValue = JSON.stringify(value);
    }

    const now = new Date().toISOString();

    // Check if setting exists
    const checkStmt = db.prepare('SELECT id FROM settings WHERE key = ?');
    const existing = checkStmt.get(key);

    if (existing) {
      // Update existing setting
      const updateStmt = db.prepare(`
        UPDATE settings 
        SET value = ?, type = ?, description = ?, updated_at = ?, updated_by = ?
        WHERE key = ?
      `);
      
      try {
        updateStmt.run(stringValue, type, description || null, now, user.id, key);
      } catch (error) {
        console.error('Database error:', error);
        return NextResponse.json(
          { error: 'Failed to update setting' },
          { status: 500 }
        );
      }
    } else {
      // Create new setting
      const insertStmt = db.prepare(`
        INSERT INTO settings (key, value, type, description, updated_at, updated_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      try {
        insertStmt.run(key, stringValue, type, description || null, now, user.id);
      } catch (error) {
        console.error('Database error:', error);
        return NextResponse.json(
          { error: 'Failed to create setting' },
          { status: 500 }
        );
      }
    }

    // Clear cache
    settingsCache = null;
    cacheTimestamp = 0;

    // Return updated setting
    const selectStmt = db.prepare('SELECT * FROM settings WHERE key = ?');
    const setting = selectStmt.get(key) as any;

    if (!setting) {
      return NextResponse.json(
        { error: 'Setting not found after update' },
        { status: 404 }
      );
    }

    let parsedValue = setting.value;
    
    // Parse JSON values
    if (setting.type === 'json' && typeof parsedValue === 'string') {
      try {
        parsedValue = JSON.parse(parsedValue);
      } catch (e) {
        console.error(`Failed to parse JSON setting ${setting.key}:`, e);
      }
    }
    
    // Parse boolean values
    if (setting.type === 'boolean') {
      parsedValue = parsedValue === 'true' || parsedValue === '1';
    }
    
    // Parse numeric values
    if (setting.type === 'number') {
      parsedValue = parseFloat(parsedValue) || 0;
    }

    const responseSetting = {
      key: setting.key,
      value: parsedValue,
      type: setting.type,
      description: setting.description,
      updatedAt: new Date(setting.updated_at),
      updatedBy: setting.updated_by
    };

    return NextResponse.json({ setting: responseSetting });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');

    if (!key) {
      return NextResponse.json({ error: 'Setting key is required' }, { status: 400 });
    }

    // Prevent deletion of critical settings
    const protectedSettings = ['site_name', 'site_url', 'admin_email'];
    if (protectedSettings.includes(key)) {
      return NextResponse.json(
        { error: 'Cannot delete protected setting' },
        { status: 400 }
      );
    }

    const deleteStmt = db.prepare('DELETE FROM settings WHERE key = ?');
    
    try {
      const result = deleteStmt.run(key);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Setting not found' },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to delete setting' },
        { status: 500 }
      );
    }

    // Clear cache
    settingsCache = null;
    cacheTimestamp = 0;

    return NextResponse.json({ 
      success: true,
      message: 'Setting deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Endpoint to reset settings to defaults
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { resetToDefaults } = body;

    if (!resetToDefaults) {
      return NextResponse.json({ error: 'resetToDefaults is required' }, { status: 400 });
    }

    const defaultSettings = [
      { key: 'site_name', value: 'WNX Platform', type: 'string', description: 'Name of the website' },
      { key: 'site_url', value: 'http://localhost:3000', type: 'string', description: 'Base URL of the website' },
      { key: 'admin_email', value: 'admin@example.com', type: 'string', description: 'Administrator email address' },
      { key: 'max_file_size', value: '10', type: 'number', description: 'Maximum file upload size in MB' },
      { key: 'enable_registration', value: 'true', type: 'boolean', description: 'Allow new user registration' },
      { key: 'require_email_verification', value: 'false', type: 'boolean', description: 'Require email verification for new accounts' },
      { key: 'session_timeout', value: '30', type: 'number', description: 'Session timeout in minutes' },
      { key: 'max_login_attempts', value: '5', type: 'number', description: 'Maximum login attempts before lockout' },
      { key: 'lockout_duration', value: '15', type: 'number', description: 'Account lockout duration in minutes' },
      { key: 'enable_2fa', value: 'false', type: 'boolean', description: 'Enable two-factor authentication' }
    ];

    const now = new Date().toISOString();

    // Delete all existing settings
    const deleteStmt = db.prepare('DELETE FROM settings');
    deleteStmt.run();

    // Insert default settings
    const insertStmt = db.prepare(`
      INSERT INTO settings (key, value, type, description, updated_at, updated_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    defaultSettings.forEach(setting => {
      insertStmt.run(setting.key, setting.value, setting.type, setting.description, now, user.id);
    });

    // Clear cache
    settingsCache = null;
    cacheTimestamp = 0;

    return NextResponse.json({ 
      success: true,
      message: 'Settings reset to defaults successfully',
      settings: defaultSettings
    });
  } catch (error) {
    console.error('Error resetting settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}