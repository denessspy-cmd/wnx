import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import db from './database';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'student';
  name: string;
}

export function generateToken(user: AuthUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
    return decoded;
  } catch (error) {
    return null;
  }
}

export function getTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  // Also check cookies as fallback
  const tokenFromCookie = request.cookies.get('auth-token')?.value;
  return tokenFromCookie || null;
}

interface SessionData {
  id: string;
  email: string;
  full_name: string;
  is_admin: number;
}

export function getUserFromRequest(request: NextRequest): AuthUser | null {
  // First try JWT token approach
  const token = getTokenFromRequest(request);
  if (token) {
    const jwtUser = verifyToken(token);
    if (jwtUser) return jwtUser;
  }
  
  // Fallback to session-based authentication
  let sessionId = request.headers.get('x-session-id') || request.cookies.get('sessionId')?.value;
  let userId = request.headers.get('x-user-id') || request.cookies.get('userId')?.value;
  
  // If no session ID found in headers/cookies, try using the Bearer token as session ID
  if (!sessionId && token) {
    sessionId = token;
  }
  
  if (!sessionId) return null;
  
  try {
    // If we have both sessionId and userId, validate the session
    if (userId) {
      // Validate session using direct database query
      const sessionStmt = db.prepare(`
        SELECT u.id, u.email, u.full_name, u.is_admin
        FROM sessions s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ? AND s.user_id = ? AND s.expires_at > ?
      `);
      const sessionData = sessionStmt.get(sessionId, userId, new Date().toISOString()) as SessionData;
      
      if (!sessionData) return null;
      
      return {
        id: sessionData.id, 
        email: sessionData.email,
        role: sessionData.is_admin ? 'admin' : 'student',
        name: sessionData.full_name
      };
    } else {
      // If we only have sessionId, get the session and user data
      const sessionStmt = db.prepare(`
        SELECT u.id, u.email, u.full_name, u.is_admin
        FROM sessions s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ? AND s.expires_at > ?
      `);
      const sessionData = sessionStmt.get(sessionId, new Date().toISOString()) as SessionData;
      
      if (!sessionData) return null;
      
      return {
        id: sessionData.id,
        email: sessionData.email,
        role: sessionData.is_admin ? 'admin' : 'student',
        name: sessionData.full_name
      };
    }
  } catch (error) {
    console.error('Session validation error:', error);
    return null;
  }
}

export function requireAuth(request: NextRequest): AuthUser {
  const user = getUserFromRequest(request);
  if (!user) {
    throw new Error('Authentication required');
  }
  return user;
}

export function requireAdmin(request: NextRequest): AuthUser {
  const user = requireAuth(request);
  if (user.role !== 'admin') {
    throw new Error('Admin access required');
  }
  return user;
}

export function requireStudent(request: NextRequest): AuthUser {
  const user = requireAuth(request);
  if (user.role !== 'student') {
    throw new Error('Student access required');
  }
  return user;
}