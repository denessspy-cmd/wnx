import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { safeParseJSON } from '@/lib/safe-json';

export async function POST(request: NextRequest) {
  try {
    const { data, error } = await safeParseJSON(request)
    if (error) return error
    
    const { email, password } = data;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Get client IP and user agent for login history
    const clientIP = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    // Get user from database
    const userStmt = db.prepare('SELECT * FROM users WHERE email = ?');
    const user = userStmt.get(email) as any;
    
    if (!user) {
      // Record failed login attempt for non-existent user
      // We'll use a placeholder user_id or create a special record
      const loginHistoryStmt = db.prepare(`
        INSERT INTO login_history (user_id, login_time, ip_address, user_agent, success, failure_reason)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      loginHistoryStmt.run(
        'unknown', // user_id for non-existent user
        new Date().toISOString(), 
        clientIP, 
        userAgent, 
        0, // success = false
        `Invalid email: ${email}`
      );
      
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    
    // Record login attempt in login_history
    const loginHistoryStmt = db.prepare(`
      INSERT INTO login_history (user_id, login_time, ip_address, user_agent, success, failure_reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    if (!isValidPassword) {
      // Record failed login attempt
      loginHistoryStmt.run(
        user.id, 
        new Date().toISOString(), 
        clientIP, 
        userAgent, 
        0, // success = false
        'Invalid password'
      );
      
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }
    
    // Record successful login attempt
    loginHistoryStmt.run(
      user.id, 
      new Date().toISOString(), 
      clientIP, 
      userAgent, 
      1, // success = true
      null // no failure reason
    );

    // Create session
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    
    const sessionStmt = db.prepare(`
      INSERT INTO sessions (id, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `);
    sessionStmt.run(sessionId, user.id, expiresAt.toISOString(), new Date().toISOString());
    
    // Update last login
    const updateLoginStmt = db.prepare('UPDATE users SET last_login = ? WHERE id = ?');
    updateLoginStmt.run(new Date().toISOString(), user.id);
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        name: user.full_name,
        phone: user.phone,
        generation: user.generation,
        is_admin: user.is_admin,
        is_active: user.is_active,
        registration_date: user.registration_date,
        last_login: user.last_login
      },
      sessionId
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}