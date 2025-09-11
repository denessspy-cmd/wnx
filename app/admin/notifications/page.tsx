"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { AdminProtectedRoute } from "@/components/auth/protected-route"
import { useNotifications } from "@/contexts/NotificationContext"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Modal, ModalHeader, ModalTitle, ModalFooter } from "@/components/ui/modal"
import { useModalState } from "@/hooks/use-modal-state"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { 
  Search, 
  Plus,
  MoreHorizontal, 
  Eye, 
  Edit, 
  Trash2, 
  Bell,
  BellRing,
  Send,
  Users,
  AlertCircle,
  Info,
  CheckCircle,
  XCircle,
  Filter,
  ArrowUpDown,
  Calendar,
  Clock
} from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import toast from 'react-hot-toast'
import { AdminAPI } from "@/lib/admin-api"
import Link from "next/link"

interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  targetAudience: 'all' | 'students' | 'admins' | 'instructors'
  isActive: boolean
  isScheduled: boolean
  scheduledDate?: Date
  createdDate: Date
  sentDate?: Date

  createdBy: string
}

type SortField = 'title' | 'type' | 'priority' | 'createdDate'
type SortOrder = 'asc' | 'desc'
type FilterStatus = 'all' | 'active' | 'inactive' | 'sent' | 'scheduled'
type FilterType = 'all' | 'info' | 'success' | 'warning' | 'error'
type FilterPriority = 'all' | 'low' | 'medium' | 'high' | 'urgent'

function NotificationsManagementContent() {
  const { user } = useAuth()
  const router = useRouter()

  const { notifications: liveNotifications, sendNotification, updateNotification, deleteNotification } = useNotifications()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<SortField>('createdDate')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [filterPriority, setFilterPriority] = useState<FilterPriority>('all')
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const create = useModalState()
  const edit = useModalState()
  const view = useModalState()
  const deleteModal = useModalState()
  const [notificationToDelete, setNotificationToDelete] = useState<Notification | null>(null)
  const [newNotification, setNewNotification] = useState({
    title: '',
    message: '',
    type: 'info' as const,
    priority: 'medium' as const,
    targetAudience: 'all' as const,
    isScheduled: false,
    scheduledDate: ''
  })

  // Fetch notifications from API
  useEffect(() => {
    const fetchNotifications = async () => {
      setIsLoading(true)
      try {
        const data = await AdminAPI.get('/api/admin/notifications')
        // Map API response to frontend interface
        const mappedNotifications = (data.notifications || []).map((notification: any) => ({
          ...notification,
          createdDate: notification.created_at ? new Date(notification.created_at) : new Date(),
          targetAudience: notification.target_audience,
          isActive: Boolean(notification.is_active),
          createdBy: notification.created_by || 'System',
          priority: notification.priority || 'medium',
          isScheduled: Boolean(notification.scheduled_date),
          scheduledDate: notification.scheduled_date ? new Date(notification.scheduled_date) : undefined,
          sentDate: notification.sent_date ? new Date(notification.sent_date) : undefined
        }))
        setNotifications(mappedNotifications)
      } catch (error) {
        console.error('Error fetching notifications:', error)
        // AdminAPI handles 401 errors and redirects automatically
        toast.error("Error loading notifications: Failed to fetch notifications data.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchNotifications()
  }, [router])



  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  const handleCreateNotification = async () => {
    if (isCreating) return
    
    setIsCreating(true)
    try {
      const data = await AdminAPI.post('/api/admin/notifications', {
        ...newNotification,
        target_audience: newNotification.targetAudience,
        scheduled_date: newNotification.isScheduled ? newNotification.scheduledDate : null
      })

      setNotifications([data.notification, ...notifications])
      
      create.close()
      setNewNotification({
        title: '',
        message: '',
        type: 'info',
        priority: 'medium',
        targetAudience: 'all',
        isScheduled: false,
        scheduledDate: ''
      })
      toast.success(`Notification created: ${newNotification.isScheduled ? "Notification has been scheduled successfully." : "Notification has been sent successfully."}`)
    } catch (error) {
      console.error('Error creating notification:', error)
      // AdminAPI handles 401 errors and redirects automatically
      toast.error("Error creating notification: Failed to create notification.")
    } finally {
      setIsCreating(false)
    }
  }

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      await AdminAPI.delete(`/api/admin/notifications?id=${notificationId}`)

      setNotifications(notifications.filter(n => n.id !== notificationId))
      await deleteNotification(notificationId)
      
      toast.success("Notification deleted: Notification has been deleted successfully.")
    } catch (error) {
      console.error('Error deleting notification:', error)
      // AdminAPI handles 401 errors and redirects automatically
      toast.error("Error deleting notification: Failed to delete notification.")
    }
  }

  const confirmDeleteNotification = (notification: Notification) => {
    setNotificationToDelete(notification)
    deleteModal.open()
  }

  const executeDelete = async () => {
    if (notificationToDelete) {
      await handleDeleteNotification(notificationToDelete.id)
      deleteModal.close()
      setNotificationToDelete(null)
    }
  }

  const toggleNotificationStatus = async (notificationId: string) => {
    try {
      const notification = notifications.find(n => n.id === notificationId)
      if (!notification) return

      await AdminAPI.put('/api/admin/notifications', {
        id: notificationId,
        is_active: !notification.isActive
      })

      const updatedNotification = { ...notification, isActive: !notification.isActive }
      setNotifications(notifications.map(n => 
        n.id === notificationId ? updatedNotification : n
      ))
      
      await updateNotification(notificationId, updatedNotification)
      
      toast.success("Notification status updated: Notification status has been updated successfully.")
    } catch (error) {
      console.error('Error updating notification:', error)
      // AdminAPI handles 401 errors and redirects automatically
      toast.error("Error updating notification: Failed to update notification status.")
    }
  }

  const sendNotificationNow = async (notificationId: string) => {
    try {
      const notification = notifications.find(n => n.id === notificationId)
      if (!notification) return

      await AdminAPI.post(`/api/admin/notifications/${notificationId}/send`)

      const updatedNotification = { ...notification, sentDate: new Date(), isScheduled: false }
      setNotifications(notifications.map(n => 
        n.id === notificationId ? updatedNotification : n
      ))
      
      // Note: No need to call sendNotification here as the API already handles
      // sending and broadcasting the notification to live users
      
      toast.success("Notification sent: Notification has been sent immediately.")
    } catch (error) {
      console.error('Error sending notification:', error)
      // AdminAPI handles 401 errors and redirects automatically
      toast.error("Error sending notification: Failed to send notification.")
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'info': return <Info className="h-4 w-4 text-blue-500" />
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'warning': return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case 'error': return <XCircle className="h-4 w-4 text-red-500" />
      default: return <Bell className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'bg-gray-100 text-gray-800'
      case 'medium': return 'bg-blue-100 text-blue-800'
      case 'high': return 'bg-orange-100 text-orange-800'
      case 'urgent': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getNotificationStatus = (notification: Notification) => {
    if (notification.isScheduled && notification.scheduledDate && notification.scheduledDate > new Date()) {
      return 'scheduled'
    }
    if (notification.sentDate) {
      return 'sent'
    }
    return notification.isActive ? 'active' : 'inactive'
  }

  const filteredAndSortedNotifications = useMemo(() => {
    let filtered = notifications.filter(notification => {
      const matchesSearch = notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           notification.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           notification.createdBy.toLowerCase().includes(searchTerm.toLowerCase())
      
      const status = getNotificationStatus(notification)
      const matchesStatus = filterStatus === 'all' || status === filterStatus
      const matchesType = filterType === 'all' || notification.type === filterType
      const matchesPriority = filterPriority === 'all' || notification.priority === filterPriority
      
      return matchesSearch && matchesStatus && matchesType && matchesPriority
    })

    return filtered.sort((a, b) => {
      let aValue: any = a[sortField]
      let bValue: any = b[sortField]
      
      if (sortField === 'createdDate') {
        // Handle invalid dates by treating them as very old dates
        aValue = aValue && !isNaN(aValue.getTime()) ? aValue.getTime() : 0
        bValue = bValue && !isNaN(bValue.getTime()) ? bValue.getTime() : 0
      }
      
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase()
        bValue = bValue.toLowerCase()
      }
      
      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      }
    })
  }, [notifications, searchTerm, sortField, sortOrder, filterStatus, filterType, filterPriority])



  return (
    <PageTransition>
      <div className="flex h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <AdminSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-7xl mx-auto space-y-6">
              <FadeIn>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
                    <p className="text-muted-foreground mt-2">
                      Manage and send system notifications to users
                    </p>
                  </div>
                  <Button onClick={() => create.open()} className="gap-2 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 hover:from-blue-700 hover:via-blue-800 hover:to-indigo-800 shadow-lg hover:shadow-blue-500/25 transition-all duration-300 transform hover:scale-105 border-0 text-white font-medium">
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent rounded-md opacity-0 hover:opacity-100 transition-opacity duration-300" />
                    <Plus className="h-4 w-4 relative z-10" />
                    <span className="relative z-10">Create New Notification</span>
                  </Button>
                  
                  <Modal isOpen={create.isOpen} onClose={create.close} className="max-w-2xl bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-2xl backdrop-blur-sm">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/3 to-indigo-600/5 rounded-lg" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <div className="relative">
                        <ModalHeader className="space-y-4 pb-6">
                          <div className="flex items-center gap-4">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-100 via-blue-50 to-indigo-100 dark:from-blue-900/30 dark:via-blue-800/20 dark:to-indigo-900/30 shadow-lg">
                              <Plus className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <ModalTitle className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Create New Notification</ModalTitle>
                              <p className="text-sm text-muted-foreground mt-1">Send targeted notifications to your users</p>
                            </div>
                          </div>
                        </ModalHeader>
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <Label htmlFor="title" className="text-sm font-medium flex items-center gap-2">
                            <Bell className="h-4 w-4 text-blue-500" />
                            Title
                          </Label>
                          <div className="relative">
                            <Input
                              id="title"
                              value={newNotification.title}
                              onChange={(e) => setNewNotification({...newNotification, title: e.target.value})}
                              placeholder="Enter a compelling notification title..."
                              className="pl-4 pr-4 py-3 bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 rounded-lg"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="message" className="text-sm font-medium flex items-center gap-2">
                            <Send className="h-4 w-4 text-green-500" />
                            Message
                          </Label>
                          <div className="relative">
                            <Textarea
                              id="message"
                              value={newNotification.message}
                              onChange={(e) => setNewNotification({...newNotification, message: e.target.value})}
                              placeholder="Write your notification message here. Be clear and concise..."
                              rows={4}
                              className="pl-4 pr-4 py-3 bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-green-500/50 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 rounded-lg resize-none"
                            />
                            <div className="absolute bottom-2 right-2 text-xs text-muted-foreground">
                              {newNotification.message.length}/500
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="type" className="text-sm font-medium flex items-center gap-2">
                              <Info className="h-4 w-4 text-purple-500" />
                              Type
                            </Label>
                            <Select value={newNotification.type} onValueChange={(value: any) => setNewNotification({...newNotification, type: value})}>
                              <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-purple-500/50 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 rounded-lg h-12">
                                <SelectValue placeholder="Select notification type" />
                              </SelectTrigger>
                              <SelectContent className="bg-background/95 backdrop-blur-sm border border-border/50">
                                <SelectItem value="info" className="flex items-center gap-2">
                                  <div className="flex items-center gap-2">
                                    <Info className="h-4 w-4 text-blue-500" />
                                    Info
                                  </div>
                                </SelectItem>
                                <SelectItem value="success" className="flex items-center gap-2">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                    Success
                                  </div>
                                </SelectItem>
                                <SelectItem value="warning" className="flex items-center gap-2">
                                  <div className="flex items-center gap-2">
                                    <AlertCircle className="h-4 w-4 text-yellow-500" />
                                    Warning
                                  </div>
                                </SelectItem>
                                <SelectItem value="error" className="flex items-center gap-2">
                                  <div className="flex items-center gap-2">
                                    <XCircle className="h-4 w-4 text-red-500" />
                                    Error
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="priority" className="text-sm font-medium flex items-center gap-2">
                              <ArrowUpDown className="h-4 w-4 text-orange-500" />
                              Priority
                            </Label>
                            <Select value={newNotification.priority} onValueChange={(value: any) => setNewNotification({...newNotification, priority: value})}>
                              <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-orange-500/50 focus:ring-2 focus:ring-orange-500/20 transition-all duration-200 rounded-lg h-12">
                                <SelectValue placeholder="Select priority level" />
                              </SelectTrigger>
                              <SelectContent className="bg-background/95 backdrop-blur-sm border border-border/50">
                                <SelectItem value="low">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                    Low
                                  </div>
                                </SelectItem>
                                <SelectItem value="medium">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                                    Medium
                                  </div>
                                </SelectItem>
                                <SelectItem value="high">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                                    High
                                  </div>
                                </SelectItem>
                                <SelectItem value="urgent">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                                    Urgent
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="audience" className="text-sm font-medium flex items-center gap-2">
                            <Users className="h-4 w-4 text-indigo-500" />
                            Target Audience
                          </Label>
                          <Select value={newNotification.targetAudience} onValueChange={(value: any) => setNewNotification({...newNotification, targetAudience: value})}>
                            <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200 rounded-lg h-12">
                              <SelectValue placeholder="Choose your audience" />
                            </SelectTrigger>
                            <SelectContent className="bg-background/95 backdrop-blur-sm border border-border/50">
                              <SelectItem value="all">
                                <div className="flex items-center gap-2">
                                  <Users className="h-4 w-4 text-blue-500" />
                                  All Users
                                  <Badge variant="secondary" className="ml-auto text-xs">Everyone</Badge>
                                </div>
                              </SelectItem>
                              <SelectItem value="students">
                                <div className="flex items-center gap-2">
                                  <Users className="h-4 w-4 text-green-500" />
                                  Students Only
                                  <Badge variant="outline" className="ml-auto text-xs">Students</Badge>
                                </div>
                              </SelectItem>
                              <SelectItem value="admins">
                                <div className="flex items-center gap-2">
                                  <Users className="h-4 w-4 text-purple-500" />
                                  Admins Only
                                  <Badge variant="outline" className="ml-auto text-xs">Admins</Badge>
                                </div>
                              </SelectItem>
                              <SelectItem value="instructors">
                                <div className="flex items-center gap-2">
                                  <Users className="h-4 w-4 text-orange-500" />
                                  Instructors Only
                                  <Badge variant="outline" className="ml-auto text-xs">Teachers</Badge>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="bg-gradient-to-r from-muted/20 to-muted/10 p-4 rounded-xl border border-border/30">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20">
                                <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                              </div>
                              <div>
                                <Label htmlFor="scheduled" className="text-sm font-medium cursor-pointer">Schedule for later</Label>
                                <p className="text-xs text-muted-foreground">Send this notification at a specific time</p>
                              </div>
                            </div>
                            <Switch
                              id="scheduled"
                              checked={newNotification.isScheduled}
                              onCheckedChange={(checked) => setNewNotification({...newNotification, isScheduled: checked})}
                              className="data-[state=checked]:bg-blue-600"
                            />
                          </div>
                          {newNotification.isScheduled && (
                            <div className="mt-4 space-y-2">
                              <Label htmlFor="scheduledDate" className="text-sm font-medium flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-blue-500" />
                                Scheduled Date & Time
                              </Label>
                              <Input
                                id="scheduledDate"
                                type="datetime-local"
                                value={newNotification.scheduledDate}
                                onChange={(e) => setNewNotification({...newNotification, scheduledDate: e.target.value})}
                                className="bg-background border-2 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 rounded-lg"
                              />
                            </div>
                          )}
                        </div>
                        <div className="pt-4 border-t border-border/30">
                          <Button 
                            onClick={handleCreateNotification} 
                            disabled={isCreating}
                            className="w-full h-12 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 hover:from-blue-700 hover:via-blue-800 hover:to-indigo-800 shadow-xl hover:shadow-blue-500/30 transition-all duration-300 transform hover:scale-[1.02] border-0 text-white font-semibold text-base relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                            <div className="flex items-center gap-2 relative z-10">
                              {isCreating ? (
                                <>
                                  <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                  <span>Creating...</span>
                                </>
                              ) : newNotification.isScheduled ? (
                                <>
                                  <Calendar className="h-5 w-5" />
                                  <span>Schedule Notification</span>
                                </>
                              ) : (
                                <>
                                  <Send className="h-5 w-5" />
                                  <span>Send Notification</span>
                                </>
                              )}
                            </div>
                          </Button>
                        </div>
                      </div>
                      </div>
                  </Modal>
                </div>
              </FadeIn>

              <SlideUp delay={0.2}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                  <CardHeader className="relative">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                        <Input
                          placeholder="Search notifications..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Select value={filterStatus} onValueChange={(value: FilterStatus) => setFilterStatus(value)}>
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                            <SelectItem value="sent">Sent</SelectItem>
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={filterType} onValueChange={(value: FilterType) => setFilterType(value)}>
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="All Types" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="info">Info</SelectItem>
                            <SelectItem value="success">Success</SelectItem>
                            <SelectItem value="warning">Warning</SelectItem>
                            <SelectItem value="error">Error</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={filterPriority} onValueChange={(value: FilterPriority) => setFilterPriority(value)}>
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="All Priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Priority</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              </SlideUp>

              <SlideUp delay={0.4}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-blue-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-blue-500 to-purple-500" />
                  <CardHeader className="relative">
                    <CardTitle className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                        <BellRing className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                        Notifications ({filteredAndSortedNotifications.length})
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="relative">
                    {isLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <OptimizedSkeleton key={i} className="h-24" />
                        ))}
                      </div>
                    ) : filteredAndSortedNotifications.length === 0 ? (
                      <div className="text-center py-12">
                        <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No notifications found</h3>
                        <p className="text-muted-foreground mb-4">
                          {searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterPriority !== 'all'
                            ? "Try adjusting your search or filters"
                            : "Create your first notification to get started"}
                        </p>
                        <Button onClick={() => create.open()}>
                          <Plus className="h-4 w-4 mr-2" />
                          Create Notification
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse" style={{tableLayout: 'fixed'}}>
                          <thead className="border-b">
                            <tr className="flex w-full">
                              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '30%'}} onClick={() => handleSort('title')}>
                                <div className="flex items-center gap-2">
                                  Title
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('type')}>
                                <div className="flex items-center justify-center gap-2">
                                  Type
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('priority')}>
                                <div className="flex items-center justify-center gap-2">
                                  Priority
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '15%'}}>
                                <div className="flex items-center justify-center gap-2">
                                  Audience
                                </div>
                              </th>

                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                                <div className="flex items-center justify-center gap-2">
                                  Status
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '15%'}}>
                                <div className="flex items-center justify-center gap-2">
                                  Actions
                                </div>
                              </th>
                            </tr>
                          </thead>
                          <StaggerContainer>
                            <tbody className="w-full flex flex-1 flex-col">
                              {filteredAndSortedNotifications.map((notification, index) => {
                                const status = getNotificationStatus(notification)
                                return (
                                  <FadeIn key={notification.id} delay={0.6 + index * 0.05} className="w-full">
                                    <tr className="border-b transition-colors hover:bg-muted/50 flex w-full">
                                      <td className="p-4 align-middle" style={{flexBasis: '30%'}}>
                                        <div className="space-y-1">
                                          <div className="font-medium truncate">
                                            {notification.title.length > 30 ? `${notification.title.substring(0, 30)}...` : notification.title}
                                          </div>
                                          <div className="text-sm text-muted-foreground truncate">
                                            {notification.message.length > 30 ? `${notification.message.substring(0, 30)}...` : notification.message}
                                          </div>
                                          <div className="text-xs text-muted-foreground">
                                            By {notification.createdBy} • {notification.createdDate ? new Date(notification.createdDate).toLocaleDateString() : 'No date'}
                                          </div>
                                        </div>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                        <div className="flex items-center justify-center gap-2">
                                          {getTypeIcon(notification.type)}
                                          <span className="text-sm capitalize">{notification.type}</span>
                                        </div>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                        <Badge className={`font-medium ${getPriorityColor(notification.priority || 'medium')}`}>
                                          {(notification.priority || 'medium').toUpperCase()}
                                        </Badge>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '15%'}}>
                                        <div className="flex items-center justify-center gap-2">
                                          <Users className="h-4 w-4 text-muted-foreground" />
                                          <span className="text-sm capitalize">{notification.targetAudience || null}</span>
                                        </div>
                                      </td>

                                      <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                        <Badge 
                                          variant={
                                            status === 'sent' ? 'default' : 
                                            status === 'scheduled' ? 'secondary' : 
                                            status === 'active' ? 'default' : 'outline'
                                          } 
                                          className="font-medium"
                                        >
                                          {status === 'scheduled' && notification.scheduledDate && (
                                            <Clock className="h-3 w-3 mr-1" />
                                          )}
                                          {status.charAt(0).toUpperCase() + status.slice(1)}
                                        </Badge>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '15%'}}>
                                        <div className="flex items-center justify-center gap-1">
                                          {status === 'scheduled' && (
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => sendNotificationNow(notification.id)}
                                              className="h-8 w-8 p-0"
                                            >
                                              <Send className="h-4 w-4" />
                                            </Button>
                                          )}
                                          <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                <MoreHorizontal className="h-4 w-4" />
                                              </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                              <DropdownMenuItem onClick={() => {
                                                setSelectedNotification(notification)
                                                view.open()
                                              }}>
                                                <Eye className="h-4 w-4 mr-2" />
                                                View Details
                                              </DropdownMenuItem>
                                              <DropdownMenuItem onClick={() => {
                                                setSelectedNotification(notification)
                                                edit.open()
                                              }}>
                                                <Edit className="h-4 w-4 mr-2" />
                                                Edit Notification
                                              </DropdownMenuItem>
                                              <DropdownMenuItem onClick={() => toggleNotificationStatus(notification.id)}>
                                                {notification.isActive ? (
                                                  <>
                                                    <XCircle className="h-4 w-4 mr-2" />
                                                    Deactivate
                                                  </>
                                                ) : (
                                                  <>
                                                    <CheckCircle className="h-4 w-4 mr-2" />
                                                    Activate
                                                  </>
                                                )}
                                              </DropdownMenuItem>
                                              <Separator />
                                              <DropdownMenuItem
                                                onClick={() => confirmDeleteNotification(notification)}
                                                className="text-destructive focus:text-destructive"
                                              >
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                Delete Notification
                                              </DropdownMenuItem>
                                            </DropdownMenuContent>
                                          </DropdownMenu>
                                        </div>
                                      </td>
                                    </tr>
                                  </FadeIn>
                                )
                              })}
                            </tbody>
                          </StaggerContainer>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </SlideUp>
            </div>
          </main>
        </div>
      </div>

      {/* View Notification Modal */}
      <Modal isOpen={view.isOpen} onClose={view.close} className="max-w-2xl bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-indigo-600/5 rounded-lg" />
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-t-lg" />
          <div className="relative">
            <ModalHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20">
                  <Eye className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <ModalTitle className="text-lg font-semibold">Notification Details</ModalTitle>
              </div>
            </ModalHeader>
          {selectedNotification && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Title</Label>
                  <p className="text-sm font-medium">{selectedNotification.title}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Type</Label>
                  <div className="flex items-center gap-2">
                    {getTypeIcon(selectedNotification.type)}
                    <span className="text-sm capitalize">{selectedNotification.type}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Priority</Label>
                  <Badge className={`w-fit ${getPriorityColor(selectedNotification.priority)}`}>
                    {selectedNotification.priority.toUpperCase()}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Target Audience</Label>
                  <p className="text-sm capitalize">{selectedNotification.targetAudience}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Created By</Label>
                  <p className="text-sm">{selectedNotification.createdBy}</p>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Message</Label>
                <p className="text-sm mt-1">{selectedNotification.message}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Created Date</Label>
                  <p className="text-sm">{selectedNotification.createdDate ? new Date(selectedNotification.createdDate).toLocaleDateString() : 'No date'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Sent Date</Label>
                  <p className="text-sm">
                    {selectedNotification.sentDate ? new Date(selectedNotification.sentDate).toLocaleDateString() : 'Not sent yet'}
                  </p>
                </div>
              </div>
              {selectedNotification.isScheduled && selectedNotification.scheduledDate && (
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Scheduled Date</Label>
                  <p className="text-sm">{selectedNotification.scheduledDate.toLocaleString()}</p>
                </div>
              )}
            </div>
          )}
          </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={deleteModal.isOpen} onClose={deleteModal.close} className="max-w-md bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-transparent to-red-600/5 rounded-lg" />
          <div className="relative">
            <ModalHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-red-100 dark:bg-red-900/20">
                  <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <ModalTitle className="text-lg font-semibold">Confirm Deletion</ModalTitle>
              </div>
            </ModalHeader>
            <div className="space-y-4 pt-4">
              <p className="text-sm text-muted-foreground">
                Are you sure you want to delete the notification 
                <span className="font-medium text-foreground">"{notificationToDelete?.title}"</span>?
              </p>
              <p className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg border border-border/50">
                This action cannot be undone. The notification will be permanently removed from the system.
              </p>
              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => deleteModal.close()}
                  className="flex-1 hover:bg-muted/50 transition-colors"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={executeDelete}
                  className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-red-500/25 transition-all duration-200"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
               </div>
             </div>
           </div>
       </Modal>
    </PageTransition>
  )
}

export default function NotificationsManagement() {
  return (
    <AdminProtectedRoute>
      <NotificationsManagementContent />
    </AdminProtectedRoute>
  )
}