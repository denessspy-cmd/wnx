import { toast } from '@/hooks/use-toast';

/**
 * Safe Admin API function that handles authentication and error handling
 * for admin-only API endpoints
 */
export class AdminAPI {
  /**
   * Makes an authenticated request to admin API endpoints
   * @param endpoint - The API endpoint (e.g., '/api/admin/courses')
   * @param options - Fetch options (method, body, etc.)
   * @returns Promise with the response data or throws an error
   */
  static async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    try {
      // Get session data from localStorage
      const sessionId = localStorage.getItem('sessionId');
      const userId = localStorage.getItem('userId');
      
      if (!sessionId || !userId) {
        throw new Error('No authentication session found. Please login again.');
      }

      // Prepare headers with authentication
      const headers = {
        'Content-Type': 'application/json',
        'x-session-id': sessionId,
        'x-user-id': userId,
        ...options.headers,
      };

      // Make the request
      const response = await fetch(endpoint, {
        ...options,
        headers,
      });

      // Handle different response statuses
      if (response.status === 401) {
        // Clear invalid session data
        localStorage.removeItem('sessionId');
        localStorage.removeItem('userId');
        localStorage.removeItem('isAdmin');
        
        throw new Error('Authentication failed. Please login again.');
      }

      if (response.status === 403) {
        throw new Error('Access denied. Admin privileges required.');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed with status ${response.status}`);
      }

      // Parse and return the response data
      const data = await response.json();
      return data;
    } catch (error) {
      // Log error for debugging
      console.error('Admin API request failed:', error);
      
      // Show user-friendly error message
      toast({
        title: 'Request Failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
      
      throw error;
    }
  }

  /**
   * GET request to admin API
   */
  static async get<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  /**
   * POST request to admin API
   */
  static async post<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * PUT request to admin API
   */
  static async put<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * DELETE request to admin API
   */
  static async delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  /**
   * Check if user has valid admin session
   */
  static hasValidSession(): boolean {
    const sessionId = localStorage.getItem('sessionId');
    const userId = localStorage.getItem('userId');
    const isAdmin = localStorage.getItem('isAdmin');
    
    return !!(sessionId && userId && isAdmin === 'true');
  }

  /**
   * Clear authentication session
   */
  static clearSession(): void {
    localStorage.removeItem('sessionId');
    localStorage.removeItem('userId');
    localStorage.removeItem('isAdmin');
  }

  /**
   * Get video by ID
   */
  static async getVideoById(videoId: string): Promise<any> {
    return this.get(`/api/admin/videos/${videoId}`);
  }

  /**
   * Get videos by lesson ID
   */
  static async getVideosByLessonId(lessonId: string): Promise<any[]> {
    return this.get(`/api/admin/lessons/${lessonId}/videos`);
  }

  /**
   * Get all videos
   */
  static async getVideos(): Promise<any[]> {
    return this.get('/api/admin/videos');
  }

  /**
   * Create new video
   */
  static async createVideo(videoData: any): Promise<any> {
    return this.post('/api/admin/videos', videoData);
  }

  /**
   * Update video
   */
  static async updateVideo(videoId: string, videoData: any): Promise<any> {
    return this.put(`/api/admin/videos/${videoId}`, videoData);
  }

  /**
   * Delete video
   */
  static async deleteVideo(videoId: string): Promise<any> {
    return this.delete(`/api/admin/videos/${videoId}`);
  }
}

/**
 * Hook for using AdminAPI in React components
 */
export function useAdminAPI() {
  const makeRequest = async <T = any>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> => {
    return AdminAPI.request<T>(endpoint, options);
  };

  return {
    get: <T = any>(endpoint: string) => AdminAPI.get<T>(endpoint),
    post: <T = any>(endpoint: string, data?: any) => AdminAPI.post<T>(endpoint, data),
    put: <T = any>(endpoint: string, data?: any) => AdminAPI.put<T>(endpoint, data),
    delete: <T = any>(endpoint: string) => AdminAPI.delete<T>(endpoint),
    request: makeRequest,
    hasValidSession: AdminAPI.hasValidSession,
    clearSession: AdminAPI.clearSession,
  };
}

// Export default for convenience
export default AdminAPI;