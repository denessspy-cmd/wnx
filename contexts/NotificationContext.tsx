'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/auth/sqlite-auth-context';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  target_audience: 'all' | 'students' | 'admins' | 'instructors';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (notificationId: string) => void;
  clearAllNotifications: () => void;
  addNotification: (notification: Notification) => void;
  sendNotification: (notification: Omit<Notification, 'id' | 'created_at' | 'updated_at' | 'is_active'>) => Promise<void>;
  updateNotification: (notificationId: string, notification: Partial<Notification>) => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const { user, getToken } = useAuth();

  // Ensure component is mounted before accessing localStorage
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Fetch initial notifications
  const fetchNotifications = useCallback(async () => {
    const sessionId = getToken();
    if (!user || !sessionId) return;

    try {
      const endpoint = user.is_admin
        ? '/api/admin/notifications'
        : '/api/student/notifications';
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user.is_admin) {
        // Use session-based auth for admin endpoints
        headers['x-session-id'] = sessionId;
        headers['x-user-id'] = user.id;
      } else {
        // Use JWT token for student endpoints
        headers['Authorization'] = `Bearer ${sessionId}`;
      }
      
      const response = await fetch(endpoint, { headers });

      if (response.ok) {
        const data = await response.json();
        const allNotifications = data.notifications || [];
        
        // Filter out notifications that were cleared locally (with hydration safety)
        let clearedNotificationIds: string[] = [];
        if (typeof window !== 'undefined' && isMounted) {
          try {
            clearedNotificationIds = JSON.parse(localStorage.getItem('clearedNotifications') || '[]');
          } catch (error) {
            console.warn('Error parsing cleared notifications from localStorage:', error);
            clearedNotificationIds = [];
          }
        }
        const filteredNotifications = allNotifications.filter(
          (notif: Notification) => !clearedNotificationIds.includes(notif.id)
        );
        
        // Clean up localStorage - remove IDs that no longer exist in the database
        if (typeof window !== 'undefined' && isMounted) {
          try {
            const currentNotificationIds = allNotifications.map((notif: Notification) => notif.id);
            const validClearedIds = clearedNotificationIds.filter((id: string) => 
              currentNotificationIds.includes(id)
            );
            localStorage.setItem('clearedNotifications', JSON.stringify(validClearedIds));
          } catch (error) {
            console.warn('Error updating cleared notifications in localStorage:', error);
          }
        }
        
        setNotifications(filteredNotifications);
        setUnreadCount(filteredNotifications.length);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  }, [user, getToken, isMounted]);

  // Polling-based notification fetching
  useEffect(() => {
    if (!user) return;

    // Initial fetch
    fetchNotifications();

    // Set up polling interval (every 30 seconds)
    const pollInterval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => {
      clearInterval(pollInterval);
    };
  }, [user, fetchNotifications]);

  const markAsRead = useCallback(async (notificationId: string) => {
    const sessionId = getToken();
    if (!user || !sessionId) return;

    try {
      const endpoint = user.is_admin
        ? '/api/admin/notifications/mark-read'
        : '/api/student/notifications';
      
      const method = 'POST';
      const body = JSON.stringify({ notification_id: notificationId });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user.is_admin) {
        headers['x-session-id'] = sessionId;
        headers['x-user-id'] = user.id;
      } else {
        headers['Authorization'] = `Bearer ${sessionId}`;
      }

      const response = await fetch(endpoint, {
        method,
        headers,
        body,
      });

      if (response.ok) {
        // Add to cleared notifications in localStorage (with hydration safety)
        if (typeof window !== 'undefined' && isMounted) {
          try {
            const existingCleared = JSON.parse(localStorage.getItem('clearedNotifications') || '[]');
            const updatedCleared = [...new Set([...existingCleared, notificationId])];
            localStorage.setItem('clearedNotifications', JSON.stringify(updatedCleared));
          } catch (error) {
            console.warn('Error updating cleared notifications in localStorage:', error);
          }
        }
        
        // Remove the notification from the local state (it's now marked as read)
        setNotifications(prev => 
          prev.filter(notif => notif.id !== notificationId)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, [user, getToken, isMounted]);

  const clearAllNotifications = useCallback(() => {
    // Store cleared notification IDs in localStorage (with hydration safety)
    if (typeof window !== 'undefined' && isMounted) {
      try {
        const clearedNotificationIds = notifications.map(notif => notif.id);
        const existingCleared = JSON.parse(localStorage.getItem('clearedNotifications') || '[]');
        const updatedCleared = [...new Set([...existingCleared, ...clearedNotificationIds])];
        localStorage.setItem('clearedNotifications', JSON.stringify(updatedCleared));
      } catch (error) {
        console.warn('Error storing cleared notifications in localStorage:', error);
      }
    }
    
    // Clear notifications locally only, without affecting the database
    setNotifications([]);
    setUnreadCount(0);
  }, [notifications, isMounted]);

  const addNotification = useCallback((notification: Notification) => {
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);
  }, []);

  const sendNotification = useCallback(async (notification: Omit<Notification, 'id' | 'created_at' | 'updated_at' | 'is_active'>) => {
    const sessionId = getToken();
    if (!user || !sessionId) return;

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (user.is_admin) {
        headers['x-session-id'] = sessionId;
        headers['x-user-id'] = user.id;
      } else {
        headers['Authorization'] = `Bearer ${sessionId}`;
      }

      const response = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers,
        body: JSON.stringify(notification),
      });

      if (response.ok) {
        // Refresh notifications after sending
        await fetchNotifications();
      }
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }, [user, getToken, fetchNotifications]);

  const updateNotification = useCallback(async (notificationId: string, notification: Partial<Notification>) => {
    // Update notification in local state
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, ...notification } : n)
    );
  }, []);

  const deleteNotification = useCallback(async (notificationId: string) => {
    // Remove notification from local state
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  }, []);

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    markAsRead,
    clearAllNotifications,
    addNotification,
    sendNotification,
    updateNotification,
    deleteNotification,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};