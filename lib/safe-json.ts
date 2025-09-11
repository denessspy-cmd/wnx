import { NextRequest, NextResponse } from 'next/server';

/**
 * Safely parse JSON from a NextRequest
 * @param request - The NextRequest object
 * @returns Promise<{data: any, error: NextResponse | null}>
 */
export async function safeParseJSON(request: NextRequest): Promise<{data: any, error: NextResponse | null}> {
  try {
    // Check if request has body
    const body = await request.text();
    if (!body || body.trim() === '') {
      return {
        data: null,
        error: NextResponse.json(
          { error: 'Request body is required' },
          { status: 400 }
        )
      };
    }
    
    let parsedBody;
    try {
      parsedBody = JSON.parse(body);
    } catch (parseError) {
      return {
        data: null,
        error: NextResponse.json(
          { error: 'Invalid JSON format' },
          { status: 400 }
        )
      };
    }
    
    return {
      data: parsedBody,
      error: null
    };
  } catch (error) {
    return {
      data: null,
      error: NextResponse.json(
        { error: 'Failed to parse request body' },
        { status: 400 }
      )
    };
  }
}