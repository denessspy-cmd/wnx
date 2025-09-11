import { NextRequest, NextResponse } from 'next/server'
import db from '@/lib/database'
import { safeParseJSON } from '@/lib/safe-json'

export async function POST(request: NextRequest) {
  try {
    const { data, error } = await safeParseJSON(request)
    if (error) return error
    
    const { sessionId } = data

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID is required' },
        { status: 400 }
      )
    }

    // Delete the session from the database
    const stmt = db.prepare('DELETE FROM sessions WHERE id = ?')
    stmt.run(sessionId)

    return NextResponse.json({
      success: true,
      message: 'Logged out successfully'
    })
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}