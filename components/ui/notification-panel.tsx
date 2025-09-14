"use client"

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Bell, X, Check, AlertCircle, Info, CheckCircle, Clock, Trash2, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  timestamp: Date
  read: boolean
  actionUrl?: string
}

interface NotificationPanelProps {
  className?: string
}

// Mock notifications data
const getMockNotifications = (): Notification[] => [
  {
    id: '1',
    title: 'New Course Available',
    message: 'Advanced Mathematics course has been added to your curriculum.',
    type: 'info',
    timestamp: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
    read: false,
  },
  {
    id: '2',
    title: 'Assignment Submitted',
    message: 'Your Physics assignment has been successfully submitted.',
    type: 'success',
    timestamp: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
    read: false,
  },
  {
    id: '3',
    title: 'Upcoming Deadline',
    message: 'Chemistry lab report is due in 2 days.',
    type: 'warning',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    read: true,
  },
  {
    id: '4',
    title: 'System Maintenance',
    message: 'Platform will be under maintenance tonight from 2-4 AM.',
    type: 'info',
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
    read: true,
  },
]

const getNotificationIcon = (type: Notification['type']) => {
  switch (type) {
    case 'success':
      return <CheckCircle className="h-4 w-4 text-green-500" />
    case 'warning':
      return <AlertCircle className="h-4 w-4 text-yellow-500" />
    case 'error':
      return <AlertCircle className="h-4 w-4 text-red-500" />
    default:
      return <Info className="h-4 w-4 text-blue-500" />
  }
}

const getNotificationBadgeColor = (type: Notification['type']) => {
  switch (type) {
    case 'success':
      return 'bg-green-500/10 text-green-600 border-green-500/20'
    case 'warning':
      return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20'
    case 'error':
      return 'bg-red-500/10 text-red-600 border-red-500/20'
    default:
      return 'bg-blue-500/10 text-blue-600 border-blue-500/20'
  }
}

const formatTimestamp = (timestamp: Date) => {
  const now = new Date()
  const diff = now.getTime() - timestamp.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}

export function NotificationPanel({ className }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())

  const unreadCount = notifications.filter(n => !n.read).length

  // Initialize notifications on client side to avoid hydration mismatch
  useEffect(() => {
    setNotifications(getMockNotifications())
  }, [])

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate receiving a new notification occasionally
      if (Math.random() < 0.1) { // 10% chance every 30 seconds
        const newNotification: Notification = {
          id: Date.now().toString(),
          title: 'New Update Available',
          message: 'A new feature has been added to your dashboard.',
          type: 'info',
          timestamp: new Date(),
          read: false,
        }
        setNotifications(prev => [newNotification, ...prev].slice(0, 10)) // Keep only 10 most recent
      }
    }, 30000) // Check every 30 seconds

    return () => clearInterval(interval)
  }, [])

  const markAsRead = async (id: string) => {
    // Optimistic update
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true }
          : notification
      )
    )
    
    // Simulate API call
    try {
      await new Promise(resolve => setTimeout(resolve, 300))
      // API call would go here
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
      // Revert on error
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === id 
            ? { ...notification, read: false }
            : notification
        )
      )
    }
  }

  const markAllAsRead = async () => {
    setIsLoading(true)
    
    // Optimistic update
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    )
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      // API call would go here
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
      // Revert on error
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, read: false }))
      )
    } finally {
      setIsLoading(false)
    }
  }

  const deleteNotification = async (id: string) => {
    setDeletingIds(prev => new Set([...prev, id]))
    
    try {
      await new Promise(resolve => setTimeout(resolve, 300))
      setNotifications(prev => prev.filter(notification => notification.id !== id))
      // API call would go here
    } catch (error) {
      console.error('Failed to delete notification:', error)
    } finally {
      setDeletingIds(prev => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    }
  }

  const clearAll = async () => {
    setIsLoading(true)
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      setNotifications([])
      // API call would go here
    } catch (error) {
      console.error('Failed to clear all notifications:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <div 
          className={cn(
            "h-9 w-9 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-200 relative cursor-pointer inline-flex items-center justify-center",
            className
          )}
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <div className="absolute -top-1 -right-1 flex items-center justify-center">
              <div className="w-5 h-5 bg-red-500 rounded-full border-2 border-background flex items-center justify-center">
                <span className="text-xs font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              </div>
              <div className="absolute inset-0 w-5 h-5 bg-red-500 rounded-full animate-ping opacity-30" />
            </div>
          )}
        </div>
      </SheetTrigger>
      <SheetContent side="right" className="w-[500px] sm:w-[600px] p-0">
        <SheetHeader className="p-6 pb-4 border-b">
          <SheetTitle className="text-xl font-semibold flex items-center gap-3">
            <Bell className="h-6 w-6 text-primary" />
            Notifications
            {unreadCount > 0 && (
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                {unreadCount} new
              </Badge>
            )}
          </SheetTitle>
          <div className="flex items-center gap-2 mt-4">
            {unreadCount > 0 && (
              <div
                onClick={isLoading ? undefined : markAllAsRead}
                className={cn(
                  "h-8 px-3 rounded-md border border-input bg-background hover:bg-primary/10 hover:text-primary cursor-pointer inline-flex items-center justify-center text-sm font-medium transition-colors",
                  isLoading && "opacity-50 cursor-not-allowed"
                )}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 mr-2" />
                )}
                Mark all read
              </div>
            )}
            {notifications.length > 0 && (
              <div
                onClick={isLoading ? undefined : clearAll}
                className={cn(
                  "h-8 px-3 rounded-md border border-input bg-background hover:bg-destructive/10 hover:text-destructive cursor-pointer inline-flex items-center justify-center text-sm font-medium transition-colors",
                  isLoading && "opacity-50 cursor-not-allowed"
                )}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Clear all
              </div>
            )}
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-hidden">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-20 px-6 text-center">
              <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
                <Bell className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">No notifications</h3>
              <p className="text-muted-foreground max-w-sm">You're all caught up! Check back later for updates and new announcements.</p>
            </div>
          ) : (
            <ScrollArea className="h-full">
              <div className="space-y-3 p-6">
                {notifications.map((notification) => {
                  const isDeleting = deletingIds.has(notification.id)
                  return (
                    <div
                      key={notification.id}
                      className={cn(
                        "group relative p-4 rounded-xl border transition-all duration-300 hover:bg-accent/30 cursor-pointer transform hover:scale-[1.02]",
                        notification.read 
                          ? "bg-muted/10 border-border/50" 
                          : "bg-primary/5 border-primary/20 shadow-lg",
                        isDeleting && "opacity-50 scale-95 pointer-events-none",
                        "animate-in slide-in-from-right-2 fade-in-0 duration-500"
                      )}
                      onClick={() => markAsRead(notification.id)}
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 mt-1">
                          <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center",
                            notification.type === 'success' && "bg-green-100 dark:bg-green-900/20",
                            notification.type === 'warning' && "bg-yellow-100 dark:bg-yellow-900/20",
                            notification.type === 'error' && "bg-red-100 dark:bg-red-900/20",
                            notification.type === 'info' && "bg-blue-100 dark:bg-blue-900/20"
                          )}>
                            {getNotificationIcon(notification.type)}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <h4 className={cn(
                              "font-semibold text-base leading-tight",
                              notification.read ? "text-muted-foreground" : "text-foreground"
                            )}>
                              {notification.title}
                            </h4>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Badge 
                                variant="outline" 
                                className={cn(
                                  "text-xs px-2 py-1 transition-colors duration-200",
                                  getNotificationBadgeColor(notification.type)
                                )}
                              >
                                {notification.type}
                              </Badge>
                              <div
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (!isDeleting) deleteNotification(notification.id)
                                }}
                                className={cn(
                                  "h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-destructive/10 hover:text-destructive hover:scale-110 cursor-pointer rounded flex items-center justify-center",
                                  isDeleting && "opacity-50 cursor-not-allowed"
                                )}
                              >
                                {isDeleting ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <X className="h-4 w-4" />
                                )}
                              </div>
                            </div>
                          </div>
                          <p className={cn(
                            "text-sm leading-relaxed mb-3",
                            notification.read ? "text-muted-foreground" : "text-foreground/80"
                          )}>
                            {notification.message}
                          </p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="h-4 w-4" />
                              {formatTimestamp(notification.timestamp)}
                            </div>
                            {!notification.read && (
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                                <span className="text-xs text-primary font-medium">New</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default NotificationPanel