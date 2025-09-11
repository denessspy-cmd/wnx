import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const user = getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    let query = `
      SELECT 
        id, title, url, description, category, type, is_active,
        created_at, updated_at
      FROM links 
      WHERE is_active = 1
    `;
    const params: any[] = [];

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    query += ' ORDER BY created_at DESC';

    const stmt = db.prepare(query);
    const links = stmt.all(...params) as any[];

    // Transform links to match frontend interface
    const transformedLinks = links.map(link => ({
      id: link.id,
      title: link.title,
      url: link.url,
      description: link.description || '',
      category: link.category || 'General',
      type: link.type || 'website'
    }));

    return NextResponse.json({ links: transformedLinks });
  } catch (error) {
    console.error('Error fetching links:', error);
    return NextResponse.json(
      { error: 'Failed to fetch links' },
      { status: 500 }
    );
  }
}