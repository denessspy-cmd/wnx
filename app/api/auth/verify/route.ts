import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/database'
import { safeParseJSON } from '@/lib/safe-json'

export async function POST(request: NextRequest) {
  try {
    const { data, error } = await safeParseJSON(request)
    if (error) return error
    
    const { sessionId, userId } = data

    if (!sessionId || !userId) {
      return NextResponse.json(
        { error: 'Session ID and User ID are required' },
        { status: 400 }
      )
    }

    // Verify session
    const sessionStmt = db.prepare(`
      SELECT s.*, u.id as user_id, u.email, u.full_name, u.is_admin
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ? AND s.user_id = ? AND s.expires_at > ?
    `)
    const session = sessionStmt.get(sessionId, userId, new Date().toISOString()) as any
    
    if (!session) {
      return NextResponse.json(
        { error: 'Invalid or expired session' },
        { status: 401 }
      )
    }

    const user = {
      id: session.user_id,
      email: session.email,
      full_name: session.full_name,
      is_admin: session.is_admin
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.full_name,
        is_admin: user.is_admin
      }
    })
  } catch (error) {
    console.error('Session verification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}