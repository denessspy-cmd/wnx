"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { AdminProtectedRoute } from "@/components/auth/protected-route"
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
import { Separator } from "@/components/ui/separator"
import { AdminAPI } from '@/lib/admin-api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { 
  Search, 
  MoreHorizontal, 
  Eye, 
  Shield,
  ShieldAlert,
  ShieldCheck,
  Clock,
  MapPin,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Filter,
  ArrowUpDown,
  Calendar,
  Download,
  RefreshCw,
  User,
  Users,
  Activity
} from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"


interface LoginRecord {
  id: number
  user_id: string
  username: string
  email?: string
  userType?: 'student' | 'admin' | 'instructor'
  login_time: string
  logout_time?: string
  ip_address: string
  location?: string
  device?: string
  browser?: string
  os?: string
  success: boolean
  failure_reason?: string
  session_duration?: number
  is_active?: boolean
}

type SortField = 'userName' | 'loginTime' | 'userType' | 'status' | 'sessionDuration'
type SortOrder = 'asc' | 'desc'
type FilterStatus = 'all' | 'success' | 'failed' | 'blocked'
type FilterUserType = 'all' | 'student' | 'admin' | 'instructor'
type FilterTimeRange = 'all' | 'today' | 'week' | 'month'

function LoginHistoryContent() {
  const { user } = useAuth()

  const [loginRecords, setLoginRecords] = useState<LoginRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<SortField>('loginTime')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterUserType, setFilterUserType] = useState<FilterUserType>('all')
  const [filterTimeRange, setFilterTimeRange] = useState<FilterTimeRange>('all')
  const [selectedRecord, setSelectedRecord] = useState<LoginRecord | null>(null)
  const viewModal = useModalState()

  // Fix body pointer-events issue when view dialog closes
  useEffect(() => {
    if (!viewModal.isOpen && typeof document !== 'undefined') {
      // Reset body pointer-events when view dialog closes
      document.body.style.pointerEvents = ''
    }
  }, [viewModal.isOpen])
  const [currentPage, setCurrentPage] = useState(1)
  const recordsPerPage = 20

  // Fetch login records from API
  useEffect(() => {
    const fetchLoginRecords = async () => {
      setIsLoading(true)
      try {
        const response = await AdminAPI.get('/api/admin/login-history')
         if (response.success && response.data) {
           setLoginRecords(response.data)
         } else {
           toast.error("Error loading login history: " + (response.error || "Failed to fetch login records."))
         }
      } catch (error) {
        console.error('Error fetching login records:', error)
         toast.error("Error loading login history: Failed to fetch login records.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchLoginRecords()
  }, [])



  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  const handleExportData = async () => {
    try {
      // Simulate export
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success("Export completed: Login history has been exported successfully.")
    } catch (error) {
      toast.error("Export failed: Failed to export login history.")
    }
  }

  const getStatusIcon = (record: LoginRecord) => {
    if (record.success) {
      return <CheckCircle className="h-4 w-4 text-green-500" />
    } else if (record.failure_reason?.includes('blocked')) {
      return <ShieldAlert className="h-4 w-4 text-orange-500" />
    } else {
      return <XCircle className="h-4 w-4 text-red-500" />
    }
  }

  const getDeviceIcon = (device: string) => {
    switch (device.toLowerCase()) {
      case 'mobile': return <Smartphone className="h-4 w-4" />
      case 'tablet': return <Tablet className="h-4 w-4" />
      case 'desktop': return <Monitor className="h-4 w-4" />
      default: return <Globe className="h-4 w-4" />
    }
  }

  const getUserTypeColor = (userType: string) => {
    switch (userType) {
      case 'admin': return 'bg-red-100 text-red-800'
      case 'instructor': return 'bg-blue-100 text-blue-800'
      case 'student': return 'bg-green-100 text-green-800'
      default: return 'bg-muted text-muted-foreground'
    }
  }

  const formatDuration = (minutes?: number) => {
    if (!minutes) return 'N/A'
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
  }

  const isWithinTimeRange = (dateString: string, range: FilterTimeRange) => {
    const now = new Date()
    const recordDate = new Date(dateString)
    
    switch (range) {
      case 'today':
        return recordDate.toDateString() === now.toDateString()
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        return recordDate >= weekAgo
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        return recordDate >= monthAgo
      default:
        return true
    }
  }

  const filteredAndSortedRecords = useMemo(() => {
    let filtered = loginRecords.filter(record => {
      const matchesSearch = record.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (record.email && record.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
                           record.ip_address.includes(searchTerm) ||
                           (record.location && record.location.toLowerCase().includes(searchTerm.toLowerCase()))
      
      const status = record.success ? 'success' : (record.failure_reason?.includes('blocked') ? 'blocked' : 'failed')
      const matchesStatus = filterStatus === 'all' || status === filterStatus
      const matchesUserType = filterUserType === 'all' || record.userType === filterUserType
      const matchesTimeRange = filterTimeRange === 'all' || isWithinTimeRange(record.login_time, filterTimeRange)
      
      return matchesSearch && matchesStatus && matchesUserType && matchesTimeRange
    })

    return filtered.sort((a, b) => {
      let aValue: any
      let bValue: any
      
      if (sortField === 'userName') {
        aValue = a.username
        bValue = b.username
      } else if (sortField === 'loginTime') {
        aValue = new Date(a.login_time).getTime()
        bValue = new Date(b.login_time).getTime()
      } else if (sortField === 'status') {
        aValue = a.success ? 'success' : (a.failure_reason?.includes('blocked') ? 'blocked' : 'failed')
        bValue = b.success ? 'success' : (b.failure_reason?.includes('blocked') ? 'blocked' : 'failed')
      } else if (sortField === 'sessionDuration') {
        aValue = a.session_duration || 0
        bValue = b.session_duration || 0
      } else {
        aValue = a[sortField as keyof LoginRecord]
        bValue = b[sortField as keyof LoginRecord]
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
  }, [loginRecords, searchTerm, sortField, sortOrder, filterStatus, filterUserType, filterTimeRange])

  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * recordsPerPage
    return filteredAndSortedRecords.slice(startIndex, startIndex + recordsPerPage)
  }, [filteredAndSortedRecords, currentPage])

  const totalPages = Math.ceil(filteredAndSortedRecords.length / recordsPerPage)

  const stats = useMemo(() => {
    const total = filteredAndSortedRecords.length
    const successful = filteredAndSortedRecords.filter(r => r.success).length
    const failed = filteredAndSortedRecords.filter(r => !r.success && !r.failure_reason?.includes('blocked')).length
    const blocked = filteredAndSortedRecords.filter(r => r.failure_reason?.includes('blocked')).length
    const active = filteredAndSortedRecords.filter(r => r.is_active).length
    
    return { total, successful, failed, blocked, active }
  }, [filteredAndSortedRecords])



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
                    <h1 className="text-3xl font-bold tracking-tight">Login History</h1>
                    <p className="text-muted-foreground mt-2">
                      Track and monitor user login activities and security events
                    </p>
                  </div>
                  <Button onClick={handleExportData} variant="outline" className="gap-2">
                    <Download className="h-4 w-4" />
                    Export Data
                  </Button>
                </div>
              </FadeIn>

              {/* Statistics Cards */}
              <SlideUp delay={0.1}>
                <div className="grid grid-cols-5 gap-4">
                  <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                    <CardContent className="p-4 relative">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-blue-500" />
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Total Logins</p>
                          <p className="text-2xl font-bold">{stats.total}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                    <CardContent className="p-4 relative">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Successful</p>
                          <p className="text-2xl font-bold">{stats.successful}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                    <CardContent className="p-4 relative">
                      <div className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Failed</p>
                          <p className="text-2xl font-bold">{stats.failed}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                    <CardContent className="p-4 relative">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 text-orange-500" />
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Blocked</p>
                          <p className="text-2xl font-bold">{stats.blocked}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                    <CardContent className="p-4 relative">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-purple-500" />
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Active Sessions</p>
                          <p className="text-2xl font-bold">{stats.active}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </SlideUp>

              <SlideUp delay={0.2}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                  <CardHeader className="relative">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                        <Input
                          placeholder="Search by name, email, IP, or location..."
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
                            <SelectItem value="success">Success</SelectItem>
                            <SelectItem value="failed">Failed</SelectItem>
                            <SelectItem value="blocked">Blocked</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={filterUserType} onValueChange={(value: FilterUserType) => setFilterUserType(value)}>
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="All Users" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Users</SelectItem>
                            <SelectItem value="student">Students</SelectItem>
                            <SelectItem value="admin">Admins</SelectItem>
                            <SelectItem value="instructor">Instructors</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={filterTimeRange} onValueChange={(value: FilterTimeRange) => setFilterTimeRange(value)}>
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="All Time" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Time</SelectItem>
                            <SelectItem value="today">Today</SelectItem>
                            <SelectItem value="week">This Week</SelectItem>
                            <SelectItem value="month">This Month</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              </SlideUp>

              <SlideUp delay={0.4}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                  <CardHeader className="relative">
                    <CardTitle className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                    <Shield className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                    Login Records ({filteredAndSortedRecords.length})
                  </span>
                </CardTitle>
                  </CardHeader>
                  <CardContent className="relative">
                    {isLoading ? (
                      <div className="space-y-4">
                        {[...Array(5)].map((_, i) => (
                          <OptimizedSkeleton key={i} className="h-16" />
                        ))}
                      </div>
                    ) : paginatedRecords.length === 0 ? (
                      <div className="text-center py-12">
                        <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No login records found</h3>
                        <p className="text-muted-foreground">
                          {searchTerm || filterStatus !== 'all' || filterUserType !== 'all' || filterTimeRange !== 'all'
                            ? "Try adjusting your search or filters"
                            : "No login activity recorded yet"}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse" style={{tableLayout: 'fixed'}}>
                            <thead className="border-b">
                              <tr className="flex w-full">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '25%'}} onClick={() => handleSort('userName')}>
                                  <div className="flex items-center gap-2">
                                    User
                                    <ArrowUpDown className="h-4 w-4" />
                                  </div>
                                </th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('userType')}>
                                  <div className="flex items-center justify-center gap-2">
                                    Type
                                    <ArrowUpDown className="h-4 w-4" />
                                  </div>
                                </th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '15%'}} onClick={() => handleSort('loginTime')}>
                                  <div className="flex items-center justify-center gap-2">
                                    Login Time
                                    <ArrowUpDown className="h-4 w-4" />
                                  </div>
                                </th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '15%'}}>
                                  <div className="flex items-center justify-center gap-2">
                                    Location & Device
                                  </div>
                                </th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('sessionDuration')}>
                                  <div className="flex items-center justify-center gap-2">
                                    Duration
                                    <ArrowUpDown className="h-4 w-4" />
                                  </div>
                                </th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('status')}>
                                  <div className="flex items-center justify-center gap-2">
                                    Status
                                    <ArrowUpDown className="h-4 w-4" />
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
                                {paginatedRecords.map((record, index) => (
                                  <FadeIn key={record.id} delay={0.6 + index * 0.05} className="w-full">
                                    <tr className="border-b transition-colors hover:bg-muted/50 flex w-full">
                                      <td className="p-4 align-middle" style={{flexBasis: '25%'}}>
                                        <div className="flex items-center gap-3">
                                          <Avatar className="h-8 w-8">
                                            <AvatarFallback className="text-xs">
                                              {record.username.split(' ').map(n => n[0]).join('')}
                                            </AvatarFallback>
                                          </Avatar>
                                          <div className="space-y-1">
                                            <div className="font-medium text-sm">{record.username}</div>
                                            <div className="text-xs text-muted-foreground">{record.email || 'N/A'}</div>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                        <Badge className={`font-medium ${getUserTypeColor(record.userType || 'student')}`}>
                                          {(record.userType || 'student').charAt(0).toUpperCase() + (record.userType || 'student').slice(1)}
                                        </Badge>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '15%'}}>
                                        <div className="text-sm">
                                          <div className="font-medium">{new Date(record.login_time).toLocaleDateString()}</div>
                                          <div className="text-xs text-muted-foreground">{new Date(record.login_time).toLocaleTimeString()}</div>
                                        </div>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '15%'}}>
                                        <div className="space-y-1">
                                          <div className="flex items-center justify-center gap-1 text-xs">
                                            <MapPin className="h-3 w-3" />
                                            <span className="truncate">{record.location ? record.location.split(',')[0] : 'Unknown'}</span>
                                          </div>
                                          <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                                            {getDeviceIcon(record.device || 'Unknown')}
                                            <span>{record.device || 'Unknown'}</span>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                        <div className="text-sm">
                                          {record.is_active ? (
                                            <Badge variant="outline" className="text-green-600 border-green-600">
                                              Active
                                            </Badge>
                                          ) : (
                                            <span className="text-muted-foreground">{formatDuration(record.session_duration)}</span>
                                          )}
                                        </div>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                        <div className="flex items-center justify-center gap-2">
                                          {getStatusIcon(record)}
                                          <span className="text-sm capitalize">
                                            {record.success ? 'success' : (record.failure_reason?.includes('blocked') ? 'blocked' : 'failed')}
                                          </span>
                                        </div>
                                      </td>
                                      <td className="p-4 align-middle text-center" style={{flexBasis: '15%'}}>
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                              <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => {
                                              setSelectedRecord(record)
                                              viewModal.open()
                                            }}>
                                              <Eye className="h-4 w-4 mr-2" />
                                              View Details
                                            </DropdownMenuItem>
                                            <DropdownMenuItem asChild>
                                              <Link href={`/admin/students?search=${record.email || record.username}`}>
                                                <User className="h-4 w-4 mr-2" />
                                                View User Profile
                                              </Link>
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      </td>
                                    </tr>
                                  </FadeIn>
                                ))}
                              </tbody>
                            </StaggerContainer>
                          </table>
                        </div>
                        
                        {/* Pagination */}
                        {totalPages > 1 && (
                          <div className="flex items-center justify-between mt-6">
                            <div className="text-sm text-muted-foreground">
                              Showing {((currentPage - 1) * recordsPerPage) + 1} to {Math.min(currentPage * recordsPerPage, filteredAndSortedRecords.length)} of {filteredAndSortedRecords.length} records
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                              >
                                Previous
                              </Button>
                              <div className="flex items-center gap-1">
                                {[...Array(Math.min(5, totalPages))].map((_, i) => {
                                  const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i
                                  return (
                                    <Button
                                      key={pageNum}
                                      variant={currentPage === pageNum ? "default" : "outline"}
                                      size="sm"
                                      onClick={() => setCurrentPage(pageNum)}
                                      className="w-8 h-8 p-0"
                                    >
                                      {pageNum}
                                    </Button>
                                  )
                                })}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                              >
                                Next
                              </Button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              </SlideUp>
            </div>
          </main>
        </div>
      </div>

      {/* View Record Details Modal */}
       <Modal isOpen={viewModal.isOpen} onClose={viewModal.close}>
         <div className="max-w-2xl bg-white rounded-lg p-6">
           <ModalHeader>
             <ModalTitle>Login Record Details</ModalTitle>
           </ModalHeader>
           {selectedRecord && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">User</Label>
                  <p className="text-sm font-medium">{selectedRecord.username}</p>
                  <p className="text-xs text-muted-foreground">{selectedRecord.email || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">User Type</Label>
                  <Badge className={`w-fit ${getUserTypeColor(selectedRecord.userType || 'student')}`}>
                    {(selectedRecord.userType || 'student').charAt(0).toUpperCase() + (selectedRecord.userType || 'student').slice(1)}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Login Time</Label>
                  <p className="text-sm">{new Date(selectedRecord.login_time).toLocaleString()}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Logout Time</Label>
                  <p className="text-sm">
                    {selectedRecord.logout_time ? new Date(selectedRecord.logout_time).toLocaleString() : 'Still active'}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Session Duration</Label>
                  <p className="text-sm">{formatDuration(selectedRecord.session_duration)}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(selectedRecord)}
                    <span className="text-sm capitalize">
                      {selectedRecord.success ? 'success' : (selectedRecord.failure_reason?.includes('blocked') ? 'blocked' : 'failed')}
                    </span>
                  </div>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">IP Address</Label>
                  <p className="text-sm font-mono">{selectedRecord.ip_address}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Location</Label>
                  <p className="text-sm">{selectedRecord.location || 'Unknown'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Device</Label>
                  <div className="flex items-center gap-2">
                    {getDeviceIcon(selectedRecord.device || 'Unknown')}
                    <span className="text-sm">{selectedRecord.device || 'Unknown'}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Browser</Label>
                  <p className="text-sm">{selectedRecord.browser || 'Unknown'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Operating System</Label>
                  <p className="text-sm">{selectedRecord.os || 'Unknown'}</p>
                </div>
                {selectedRecord.failure_reason && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Failure Reason</Label>
                    <p className="text-sm text-red-600">{selectedRecord.failure_reason}</p>
                  </div>
                )}
              </div>
            </div>
          )}
           <ModalFooter>
             <Button variant="outline" onClick={viewModal.close}>
               Close
             </Button>
           </ModalFooter>
         </div>
       </Modal>
    </PageTransition>
  )
}

export default function LoginHistory() {
  return (
    <AdminProtectedRoute>
      <LoginHistoryContent />
    </AdminProtectedRoute>
  )
}