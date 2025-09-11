'use client'

import { useNotifications } from '@/contexts/NotificationContext'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Bell, Clock, CheckCircle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

export function RecentNotifications() {
  const { notifications, markAsRead, unreadCount } = useNotifications()
  
  // Get the 5 most recent notifications
  const recentNotifications = notifications.slice(0, 5)

  if (notifications.length === 0) {
    return (
      <div className="text-center py-8">
        <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No notifications yet</p>
        <p className="text-sm text-muted-foreground mt-1">
          You'll see important updates and announcements here
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {recentNotifications.map((notification) => (
        <Card 
          key={notification.id} 
          className={`transition-all hover:shadow-md ${
            !notification.read ? 'border-primary/20 bg-primary/5' : 'border-border'
          }`}
        >
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                {!notification.read ? (
                  <div className="w-2 h-2 bg-primary rounded-full mt-2" />
                ) : (
                  <CheckCircle className="h-4 w-4 text-muted-foreground mt-1" />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-sm leading-tight">
                      {notification.title}
                    </h4>
                    {notification.message && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {notification.message}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {notification.priority === 'high' && (
                      <Badge variant="destructive" className="text-xs">
                        High
                      </Badge>
                    )}
                    {notification.priority === 'medium' && (
                      <Badge variant="secondary" className="text-xs">
                        Medium
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {(() => {
                      const date = new Date(notification.created_at);
                      return isNaN(date.getTime()) ? 'Invalid date' : formatDistanceToNow(date, { addSuffix: true });
                    })()}
                  </div>
                  
                  {!notification.read && (
                    <div
                      className="h-6 px-2 text-xs hover:bg-accent hover:text-accent-foreground cursor-pointer rounded inline-flex items-center justify-center transition-colors"
                      onClick={() => markAsRead(notification.id)}
                    >
                      Mark as read
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      
      {notifications.length > 5 && (
        <div className="text-center pt-2">
          <div className="text-xs hover:bg-accent hover:text-accent-foreground cursor-pointer rounded px-3 py-1 inline-flex items-center justify-center transition-colors">
            View all notifications ({notifications.length})
          </div>
        </div>
      )}
      
      {unreadCount > 0 && (
        <div className="text-center pt-2">
          <Badge variant="secondary" className="text-xs">
            {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </Badge>
        </div>
      )}
    </div>
  )
}