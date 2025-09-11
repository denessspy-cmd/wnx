import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const limit = searchParams.get('limit') || '50';
    const offset = searchParams.get('offset') || '0';

    let query = `
      SELECT 
        lh.id,
        lh.user_id,
        u.full_name as username,
        u.email,
        u.is_admin,
        lh.login_time,
        lh.ip_address,
        lh.user_agent,
        lh.success,
        lh.failure_reason
      FROM login_history lh
      JOIN users u ON lh.user_id = u.id
      WHERE 1=1
    `;
    
    const params: any[] = [];

    if (userId) {
      query += ' AND lh.user_id = ?';
      params.push(userId);
    }

    query += ' ORDER BY lh.login_time DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const stmt = db.prepare(query);
    const loginHistory = stmt.all(...params);

    // Helper function to parse user agent
    const parseUserAgent = (userAgent: string) => {
      const ua = userAgent || '';
      
      // Detect device type
      let device = 'desktop';
      if (/Mobile|Android|iPhone|iPad/.test(ua)) {
        device = /iPad/.test(ua) ? 'tablet' : 'mobile';
      }
      
      // Detect browser
      let browser = 'Unknown';
      if (/Chrome/.test(ua) && !/Edge/.test(ua)) browser = 'Chrome';
      else if (/Firefox/.test(ua)) browser = 'Firefox';
      else if (/Safari/.test(ua) && !/Chrome/.test(ua)) browser = 'Safari';
      else if (/Edge/.test(ua)) browser = 'Edge';
      else if (/Opera/.test(ua)) browser = 'Opera';
      
      // Detect OS
      let os = 'Unknown';
      if (/Windows/.test(ua)) os = 'Windows';
      else if (/Mac OS/.test(ua)) os = 'macOS';
      else if (/Linux/.test(ua)) os = 'Linux';
      else if (/Android/.test(ua)) os = 'Android';
      else if (/iOS/.test(ua)) os = 'iOS';
      
      return { device, browser, os };
    };

    // Helper function to get location from IP (simplified)
    const getLocationFromIP = (ip: string) => {
      // In a real app, you'd use a geolocation service
      // For now, return a placeholder
      if (ip === '127.0.0.1' || ip === '::1') return 'Local';
      return 'Unknown Location';
    };

    // Transform data to match expected format
    const transformedHistory = loginHistory.map((record: any) => {
      const { device, browser, os } = parseUserAgent(record.user_agent);
      const location = getLocationFromIP(record.ip_address);
      
      return {
        id: record.id,
        user_id: record.user_id,
        username: record.username,
        email: record.email,
        userType: record.is_admin ? 'admin' : 'student', // Determine from user data
        loginTime: record.login_time, // Frontend expects camelCase
        login_time: record.login_time, // Keep original for compatibility
        logout_time: null, // Not tracked in current schema
        ip_address: record.ip_address,
        ipAddress: record.ip_address, // Frontend expects camelCase
        location: location,
        device: device,
        browser: browser,
        os: os,
        user_agent: record.user_agent,
        userAgent: record.user_agent, // Frontend expects camelCase
        success: Boolean(record.success),
        failure_reason: record.failure_reason,
        session_duration: null, // Not tracked in current schema
        is_active: false // Session tracking not implemented
      };
    });

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM login_history lh
      JOIN users u ON lh.user_id = u.id
      WHERE 1=1
    `;
    const countParams: any[] = [];

    if (userId) {
      countQuery += ' AND lh.user_id = ?';
      countParams.push(userId);
    }

    const countStmt = db.prepare(countQuery);
    const { total } = countStmt.get(...countParams) as { total: number };

    return NextResponse.json({ 
      success: true,
      data: transformedHistory,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Error fetching login history:', error);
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
    const id = searchParams.get('id');
    const olderThan = searchParams.get('olderThan');

    if (id) {
      // Delete specific record
      const deleteStmt = db.prepare('DELETE FROM login_history WHERE id = ?');
      const result = deleteStmt.run(id);
      
      if (result.changes === 0) {
        return NextResponse.json(
          { error: 'Login record not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ 
        success: true,
        message: 'Login record deleted successfully'
      });
    }

    if (olderThan) {
      // Delete records older than specified date
      const deleteStmt = db.prepare('DELETE FROM login_history WHERE login_time < ?');
      const result = deleteStmt.run(olderThan);

      return NextResponse.json({ 
        success: true,
        message: `${result.changes} login records deleted successfully`
      });
    }

    return NextResponse.json(
      { error: 'Either id or olderThan parameter is required' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error deleting login history:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Helper endpoint to get login statistics
export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { startDate, endDate } = body;

    let query = `
      SELECT 
        COUNT(*) as totalLogins,
        SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) as successfulLogins,
        SUM(CASE WHEN success = 0 THEN 1 ELSE 0 END) as failedLogins,
        COUNT(DISTINCT user_id) as uniqueUsers,
        DATE(login_time) as loginDate
      FROM login_history
      WHERE 1=1
    `;
    
    const params: any[] = [];

    if (startDate) {
      query += ' AND login_time >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND login_time <= ?';
      params.push(endDate);
    }

    query += ' GROUP BY DATE(login_time) ORDER BY loginDate DESC';

    const stmt = db.prepare(query);
    const statistics = stmt.all(...params);

    return NextResponse.json({ statistics });
  } catch (error) {
    console.error('Error fetching login statistics:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}