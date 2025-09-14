/**
 * UserSafeApiRequest - Utility function for making secure API requests for student users
 * This function handles authentication, session management, and error handling consistently
 * across all student pages.
 */

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  body?: any
  headers?: Record<string, string>
}

interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  status: number
}

/**
 * Makes a secure API request with automatic session handling
 * @param endpoint - The API endpoint to call (e.g., '/api/student/dashboard')
 * @param options - Request options including method, body, and additional headers
 * @returns Promise with standardized response format
 */
export async function userSafeApiRequest<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<ApiResponse<T>> {
  try {
    // Get session data from localStorage
    const sessionId = localStorage.getItem('sessionId')
    const userId = localStorage.getItem('userId')
    
    if (!sessionId || !userId) {
      return {
        success: false,
        error: 'No valid session found. Please log in again.',
        status: 401
      }
    }

    // Prepare headers with authentication
    const headers: Record<string, string> = {
      'x-session-id': sessionId,
      'x-user-id': userId,
      'Content-Type': 'application/json',
      ...options.headers
    }

    // Prepare request configuration
    const requestConfig: RequestInit = {
      method: options.method || 'GET',
      headers,
    }

    // Add body for non-GET requests
    if (options.body && options.method !== 'GET') {
      requestConfig.body = typeof options.body === 'string' 
        ? options.body 
        : JSON.stringify(options.body)
    }

    // Make the API request
    const response = await fetch(endpoint, requestConfig)
    
    // Handle different response statuses
    if (response.status === 401) {
      // Session expired or invalid
      localStorage.removeItem('sessionId')
      localStorage.removeItem('userId')
      return {
        success: false,
        error: 'Session expired. Please log in again.',
        status: 401
      }
    }

    if (response.status === 403) {
      return {
        success: false,
        error: 'Access denied. You do not have permission to access this resource.',
        status: 403
      }
    }

    if (response.status === 404) {
      return {
        success: false,
        error: 'Resource not found.',
        status: 404
      }
    }

    if (response.status >= 500) {
      return {
        success: false,
        error: 'Server error. Please try again later.',
        status: response.status
      }
    }

    // Parse response data
    let data: T
    try {
      data = await response.json()
    } catch (parseError) {
      return {
        success: false,
        error: 'Invalid response format from server.',
        status: response.status
      }
    }

    if (!response.ok) {
      return {
        success: false,
        error: (data as any)?.error || `Request failed with status ${response.status}`,
        status: response.status
      }
    }

    return {
      success: true,
      data,
      status: response.status
    }

  } catch (error) {
    console.error('API Request Error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error occurred',
      status: 0
    }
  }
}

/**
 * Convenience function for GET requests
 */
export async function userSafeGet<T = any>(endpoint: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
  return userSafeApiRequest<T>(endpoint, { method: 'GET', headers })
}

/**
 * Convenience function for POST requests
 */
export async function userSafePost<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
  return userSafeApiRequest<T>(endpoint, { method: 'POST', body, headers })
}

/**
 * Convenience function for PUT requests
 */
export async function userSafePut<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
  return userSafeApiRequest<T>(endpoint, { method: 'PUT', body, headers })
}

/**
 * Convenience function for DELETE requests
 */
export async function userSafeDelete<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
  return userSafeApiRequest<T>(endpoint, { method: 'DELETE', body, headers })
}

/**
 * Helper function to handle common error scenarios
 * @param error - The error from API response
 * @param router - Next.js router instance for navigation
 */
export function handleApiError(error: string, router?: any) {
  if (error.includes('Session expired') || error.includes('No valid session')) {
    if (router) {
      router.push('/login')
    } else if (typeof window !== 'undefined') {
      window.location.href = '/login'
    }
  }
  console.error('API Error:', error)
}

/**
 * Type definitions for common API responses
 */
export interface StudentDashboardData {
  student: {
    fullName: string
    courses: string[]
    notes: any[]
    lastLogin: string
  }
  courses: any[]
  stats: {
    totalProgress: number
    totalNotes: number
    studyTime: number
  }
}

export interface NotesData {
  notes: Array<{
    id: string
    lessonId: string
    lessonTitle: string
    courseTitle: string
    content: string
    timestamp: string
  }>
}

export interface LinksData {
  links: Array<{
    id: string
    title: string
    url: string
    category: string
    description?: string
    imageUrl?: string
  }>
}

export interface GroupsData {
  groups: Array<{
    id: string
    title: string
    description: string
    imageUrl?: string
    memberCount: number
    maxMembers?: number
    category: string
    groupLink: string
    isJoined: boolean
    createdDate: string
    lastActivity: string
  }>
}

export interface CoursesData {
  courses: Array<{
    id: string
    title: string
    description: string
    image_url?: string
    total_lessons?: number
    duration?: string
    instructor?: string
    difficulty?: string
    category?: string
    isEnrolled?: boolean
    progress?: number
    completedLessons?: number
  }>
}