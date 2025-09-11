import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/database'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'crypto'
import { safeParseJSON } from '@/lib/safe-json'

export async function POST(request: NextRequest) {
  try {
    const { data, error } = await safeParseJSON(request)
    if (error) return error
    
    const { email, password, full_name, phone, generation } = data

    // Validate required fields
    if (!email || !password || !full_name) {
      return NextResponse.json(
        { success: false, error: 'Email, password, and full name are required' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const checkStmt = db.prepare('SELECT id FROM users WHERE email = ?')
    const existingUser = checkStmt.get(email)
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create new user (fix column names to match schema)
    const insertStmt = db.prepare(`
      INSERT INTO users (
        id, email, password_hash, full_name, phone, generation,
        is_admin, is_active, registration_date, last_login
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    
    const id = crypto.randomUUID()
    insertStmt.run(
      id,
      email,
      hashedPassword,
      full_name,
      phone || null,
      generation || null,
      0, // is_admin
      1, // is_active
      new Date().toISOString(),
      null // last_login
    )

    const user = {
      id,
      email,
      full_name,
      phone: phone || null,
      generation: generation || null,
      is_admin: false
    }

    // Get client IP and user agent for login history
    const clientIP = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    // Create session for the new user
    const sessionId = randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    
    const sessionStmt = db.prepare(`
      INSERT INTO sessions (id, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `)
    sessionStmt.run(sessionId, user.id, expiresAt.toISOString(), new Date().toISOString())

    // Record successful login history for registration (auto-login)
    const loginHistoryStmt = db.prepare(`
      INSERT INTO login_history (user_id, login_time, ip_address, user_agent, success, failure_reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    loginHistoryStmt.run(
      user.id, 
      new Date().toISOString(), 
      clientIP, 
      userAgent, 
      1, // success = true
      null // no failure reason
    );

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        name: user.full_name,
        phone: user.phone,
        generation: user.generation,
        is_admin: user.is_admin
      },
      sessionId
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}