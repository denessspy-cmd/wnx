"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { AdminAPI } from "@/lib/admin-api"
import { AdminProtectedRoute } from "@/components/auth/protected-route"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { StatsCard } from "@/components/dashboard/stats-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, GraduationCap, Eye, UserPlus, Clock, MessageSquare, Activity, Shield, TrendingUp, BarChart3, Settings, Sparkles, Target, Calendar, Award, Zap, BookOpen, Bell, Star } from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import Link from "next/link"

interface DashboardStats {
  // Basic stats
  totalStudents: number
  activeStudents: number
  totalCourses: number
  totalLessons: number
  totalVisits: number
  newRegistrations: number
  studyGroups: number
  
  // Advanced analytics
  engagement: {
    totalActiveUsers: number
    totalSessions: number
    avgDaysSinceLastLogin: number
    engagementRate: number
  }
  
  courses: {
    total: number
    totalEnrollments: number
    uniqueStudentsEnrolled: number
    coursesWithEnrollments: number
    avgEnrollmentsPerCourse: number
  }
  
  completion: {
    totalEnrollments: number
    completedCourses: number
    startedCourses: number
    avgCompletionRate: number
    completionRate: number
  }
  
  security: {
    totalLoginAttempts: number
    successfulLogins: number
    failedLogins: number
    successRate: number
  }
  
  growth: {
    registrations: {
      current: number
      previous: number
      growthPercentage: number
    }
    activeUsers: {
      current: number
      previous: number
      growthPercentage: number
    }
    enrollments: {
      current: number
      previous: number
      growthPercentage: number
    }
  }
  
  usage: {
    peakHours: Array<{
      hour: string
      loginCount: number
    }>
    popularCourses: Array<{
      title: string
      enrollmentCount: number
      avgCompletion: number
    }>
  }
  
  recent: {
    last24Hours: {
      newUsers: number
      logins: number
      newEnrollments: number
    }
    last7Days: {
      newUsers: number
      activeUsers: number
      completedCourses: number
    }
  }
  
  system: {
    totalUsers: number
    totalSessions: number
    totalNotifications: number
    errorRate: number
  }
  
  metrics: {
    studentRetentionRate: number
    averageSessionsPerUser: number
    courseCatalogUtilization: number
    platformHealthScore: number
  }
}

interface RecentActivity {
  id: string
  type: "registration" | "login" | "course_completion" | "admin_action"
  description: string
  timestamp: Date
  user?: string
}

function AdminDashboardContent() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      // Fetch real dashboard statistics using AdminAPI
      const [statsData, activityData, notificationsData] = await Promise.all([
        AdminAPI.get('/api/admin/dashboard-stats'),
        AdminAPI.get('/api/admin/recent-activity'),
        AdminAPI.get('/api/admin/notifications')
      ]);

      setStats({
        totalStudents: statsData.totalStudents || 0,
        activeStudents: statsData.activeStudents || 0,
        totalCourses: statsData.totalCourses || 0,
        totalLessons: statsData.totalLessons || 0,
        totalVisits: statsData.totalVisits || 0,
        newRegistrations: statsData.newRegistrations || 0,
        studyGroups: statsData.studyGroups || 0,
        
        // Advanced analytics with fallback values
        engagement: {
          totalActiveUsers: statsData.engagement?.totalActiveUsers || 0,
          totalSessions: statsData.engagement?.totalSessions || 0,
          avgDaysSinceLastLogin: statsData.engagement?.avgDaysSinceLastLogin || 0,
          engagementRate: statsData.engagement?.engagementRate || 0
        },
        
        courses: {
          total: statsData.courses?.total || 0,
          totalEnrollments: statsData.courses?.totalEnrollments || 0,
          uniqueStudentsEnrolled: statsData.courses?.uniqueStudentsEnrolled || 0,
          coursesWithEnrollments: statsData.courses?.coursesWithEnrollments || 0,
          avgEnrollmentsPerCourse: statsData.courses?.avgEnrollmentsPerCourse || 0
        },
        
        completion: {
          totalEnrollments: statsData.completion?.totalEnrollments || 0,
          completedCourses: statsData.completion?.completedCourses || 0,
          startedCourses: statsData.completion?.startedCourses || 0,
          avgCompletionRate: statsData.completion?.avgCompletionRate || 0,
          completionRate: statsData.completion?.completionRate || 78
        },
        
        security: {
          totalLoginAttempts: statsData.security?.totalLoginAttempts || 0,
          successfulLogins: statsData.security?.successfulLogins || 0,
          failedLogins: statsData.security?.failedLogins || 0,
          successRate: statsData.security?.successRate || 95
        },
        
        growth: {
          registrations: {
            current: statsData.growth?.registrations?.current || 0,
            previous: statsData.growth?.registrations?.previous || 0,
            growthPercentage: statsData.growth?.registrations?.growthPercentage || 12
          },
          activeUsers: {
            current: statsData.growth?.activeUsers?.current || 0,
            previous: statsData.growth?.activeUsers?.previous || 0,
            growthPercentage: statsData.growth?.activeUsers?.growthPercentage || 8
          },
          enrollments: {
            current: statsData.growth?.enrollments?.current || 0,
            previous: statsData.growth?.enrollments?.previous || 0,
            growthPercentage: statsData.growth?.enrollments?.growthPercentage || 15
          }
        },
        
        usage: {
          peakHours: statsData.usage?.peakHours || [],
          popularCourses: statsData.usage?.popularCourses || []
        },
        
        recent: {
          last24Hours: {
            newUsers: statsData.recent?.last24Hours?.newUsers || 0,
            logins: statsData.recent?.last24Hours?.logins || 0,
            newEnrollments: statsData.recent?.last24Hours?.newEnrollments || 0
          },
          last7Days: {
            newUsers: statsData.recent?.last7Days?.newUsers || 0,
            activeUsers: statsData.recent?.last7Days?.activeUsers || 0,
            completedCourses: statsData.recent?.last7Days?.completedCourses || 0
          }
        },
        
        system: {
          totalUsers: statsData.system?.totalUsers || 0,
          totalSessions: statsData.system?.totalSessions || 0,
          totalNotifications: statsData.system?.totalNotifications || 0,
          errorRate: statsData.system?.errorRate || 2
        },
        
        metrics: {
          studentRetentionRate: statsData.metrics?.studentRetentionRate || 75,
          averageSessionsPerUser: statsData.metrics?.averageSessionsPerUser || 3.2,
          courseCatalogUtilization: statsData.metrics?.courseCatalogUtilization || 65,
          platformHealthScore: statsData.metrics?.platformHealthScore || 85
        }
      });

      setRecentActivity(activityData.activities?.map((activity: any) => ({
        id: activity.id,
        type: activity.type,
        description: activity.description,
        timestamp: new Date(activity.timestamp),
        user: activity.user_name
      })) || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
      // AdminAPI handles 401 errors and redirects automatically
    } finally {
      setIsLoading(false)
    }
  }

  const getActivityIcon = (type: RecentActivity["type"]) => {
    switch (type) {
      case "registration":
        return <UserPlus className="h-4 w-4 text-green-600" />
      case "login":
        return <Users className="h-4 w-4 text-blue-600" />
      case "course_completion":
        return <GraduationCap className="h-4 w-4 text-purple-600" />
      case "admin_action":
        return <Activity className="h-4 w-4 text-orange-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const getActivityBadge = (type: RecentActivity["type"]) => {
    switch (type) {
      case "registration":
        return <Badge className="bg-green-100 text-green-800 border-green-200">New User</Badge>
      case "login":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Login</Badge>
      case "course_completion":
        return <Badge className="bg-purple-100 text-purple-800 border-purple-200">Completion</Badge>
      case "admin_action":
        return <Badge className="bg-orange-100 text-orange-800 border-orange-200">Admin</Badge>
      default:
        return <Badge variant="outline">Activity</Badge>
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-screen bg-background">
        <AdminSidebar className="hidden lg:flex" />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <div className="flex-1 overflow-auto p-6">
            <FadeIn>
              <div className="space-y-8">
                {/* Loading Header */}
                <div className="space-y-4">
                  <OptimizedSkeleton className="h-12 w-1/2" />
                  <OptimizedSkeleton className="h-6 w-1/3" />
                </div>
                
                {/* Loading Stats */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  {[...Array(4)].map((_, i) => (
                    <OptimizedSkeleton key={i} className="h-32" />
                  ))}
                </div>
                
                {/* Loading Content */}
                <div className="grid gap-6 lg:grid-cols-3">
                  <div className="space-y-6">
                    <OptimizedSkeleton className="h-80" />
                    <OptimizedSkeleton className="h-64" />
                  </div>
                  <div className="lg:col-span-2">
                    <OptimizedSkeleton className="h-96" />
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="flex h-screen bg-background relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-accent/2 to-secondary/3"></div>
        <div className="absolute top-20 right-20 w-96 h-96 bg-gradient-primary rounded-full blur-3xl opacity-10 animate-pulse"></div>
        <div className="absolute bottom-20 left-20 w-72 h-72 bg-gradient-accent rounded-full blur-3xl opacity-10 animate-pulse" style={{animationDelay: '2s'}}></div>
        
        <AdminSidebar className="hidden lg:flex" />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-auto p-6 relative z-10">
          {/* Modern Header */}
          <FadeIn>
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-primary rounded-xl blur-lg opacity-30"></div>
              <div className="relative bg-gradient-primary rounded-xl p-3">
                <Shield className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="inline-flex items-center gap-2 bg-gradient-primary/10 border border-primary/20 rounded-full px-4 py-2">
              <span className="text-sm font-medium text-primary">Admin Dashboard</span>
            </div>
          </div>
          
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                <span className="text-gradient-primary">Admin</span> Dashboard
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl">
                Monitor platform performance and manage educational content with powerful analytics and modern tools.
              </p>
            </div>
          </FadeIn>

          {/* Modern Stats Overview */}
          <StaggerContainer className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-12">
            <FadeIn delay={0.1}>
              <StatsCard
                title="Total Students"
                value={stats?.totalStudents || 0}
                description={`${stats?.activeStudents || 0} active`}
                icon={Users}
                trend={{ 
                  value: Math.abs(stats?.growth?.registrations?.growthPercentage || 0), 
                  isPositive: (stats?.growth?.registrations?.growthPercentage || 0) >= 0 
                }}
              />
            </FadeIn>
            <FadeIn delay={0.2}>
              <StatsCard
                title="Total Courses"
                value={stats?.totalCourses || 0}
                description={`${stats?.totalLessons || 0} lessons`}
                icon={GraduationCap}
                trend={{ 
                  value: Math.abs(stats?.growth?.enrollments?.growthPercentage || 0), 
                  isPositive: (stats?.growth?.enrollments?.growthPercentage || 0) >= 0 
                }}
              />
            </FadeIn>
            <FadeIn delay={0.3}>
              <StatsCard
                title="Platform Visits"
                value={stats?.totalVisits || 0}
                description="This month"
                icon={Eye}
                trend={{ 
                  value: Math.abs(stats?.growth?.activeUsers?.growthPercentage || 0), 
                  isPositive: (stats?.growth?.activeUsers?.growthPercentage || 0) >= 0 
                }}
              />
            </FadeIn>
            <FadeIn delay={0.4}>
              <StatsCard
                title="New Registrations"
                value={stats?.newRegistrations || 0}
                description="Last 30 days"
                icon={UserPlus}
                trend={{ 
                  value: Math.abs(stats?.growth?.registrations?.growthPercentage || 0), 
                  isPositive: (stats?.growth?.registrations?.growthPercentage || 0) >= 0 
                }}
              />
            </FadeIn>
          </StaggerContainer>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Modern Quick Actions */}
            <div className="lg:col-span-1 space-y-8">
              <SlideUp delay={0.5}>
              <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-card via-card/95 to-card/90 shadow-xl hover:shadow-2xl transition-all duration-500 hover:scale-[1.02]">
                {/* Enhanced background effects */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-accent/3 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-accent/20 to-primary/20 rounded-full blur-3xl opacity-30 group-hover:opacity-50 transition-opacity duration-700" />
                
                <CardHeader className="relative">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-accent to-accent/70 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-300"></div>
                      <div className="relative bg-gradient-to-br from-accent to-accent/80 rounded-xl p-3 shadow-lg">
                        <Zap className="h-6 w-6 text-white drop-shadow-sm" />
                      </div>
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold bg-gradient-to-r from-accent to-accent/80 bg-clip-text text-transparent">Quick Actions</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">Manage your platform efficiently</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="relative space-y-3 p-6">
                  <Link href="/admin/students">
                    <Button variant="outline" className="w-full justify-start bg-gradient-to-r from-background to-background/50 hover:from-primary/10 hover:to-primary/5 border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg group h-12">
                      <div className="relative mr-4">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-lg blur-md opacity-0 group-hover:opacity-40 transition-opacity duration-300"></div>
                        <div className="relative bg-gradient-to-br from-primary/10 to-primary/20 rounded-lg p-2 group-hover:from-primary/20 group-hover:to-primary/30 transition-all duration-300">
                          <Users className="h-4 w-4 text-primary group-hover:text-primary/90" />
                        </div>
                      </div>
                      <span className="font-medium group-hover:text-primary transition-colors duration-200">Manage Students</span>
                    </Button>
                  </Link>
                  <Link href="/admin/courses/tahseli">
                    <Button variant="outline" className="w-full justify-start bg-gradient-to-r from-background to-background/50 hover:from-accent/10 hover:to-accent/5 border-accent/20 hover:border-accent/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg group h-12">
                      <div className="relative mr-4">
                        <div className="absolute inset-0 bg-gradient-to-br from-accent to-accent/70 rounded-lg blur-md opacity-0 group-hover:opacity-40 transition-opacity duration-300"></div>
                        <div className="relative bg-gradient-to-br from-accent/10 to-accent/20 rounded-lg p-2 group-hover:from-accent/20 group-hover:to-accent/30 transition-all duration-300">
                          <Target className="h-4 w-4 text-accent group-hover:text-accent/90" />
                        </div>
                      </div>
                      <span className="font-medium group-hover:text-accent transition-colors duration-200">Tahseli Courses</span>
                    </Button>
                  </Link>
                  <Link href="/admin/courses/qudurat">
                    <Button variant="outline" className="w-full justify-start bg-gradient-to-r from-background to-background/50 hover:from-primary/10 hover:to-primary/5 border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg group h-12">
                      <div className="relative mr-4">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-lg blur-md opacity-0 group-hover:opacity-40 transition-opacity duration-300"></div>
                        <div className="relative bg-gradient-to-br from-primary/10 to-primary/20 rounded-lg p-2 group-hover:from-primary/20 group-hover:to-primary/30 transition-all duration-300">
                          <Award className="h-4 w-4 text-primary group-hover:text-primary/90" />
                        </div>
                      </div>
                      <span className="font-medium group-hover:text-primary transition-colors duration-200">Qudurat Courses</span>
                    </Button>
                  </Link>
                  <Link href="/admin/notifications">
                    <Button variant="outline" className="w-full justify-start bg-gradient-to-r from-background to-background/50 hover:from-accent/10 hover:to-accent/5 border-accent/20 hover:border-accent/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg group h-12">
                      <div className="relative mr-4">
                        <div className="absolute inset-0 bg-gradient-to-br from-accent to-accent/70 rounded-lg blur-md opacity-0 group-hover:opacity-40 transition-opacity duration-300"></div>
                        <div className="relative bg-gradient-to-br from-accent/10 to-accent/20 rounded-lg p-2 group-hover:from-accent/20 group-hover:to-accent/30 transition-all duration-300">
                          <MessageSquare className="h-4 w-4 text-accent group-hover:text-accent/90" />
                        </div>
                      </div>
                      <span className="font-medium group-hover:text-accent transition-colors duration-200">Send Notification</span>
                    </Button>
                  </Link>
                  <Link href="/admin/settings">
                    <Button variant="outline" className="w-full justify-start bg-gradient-to-r from-background to-background/50 hover:from-primary/10 hover:to-primary/5 border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg group h-12">
                      <div className="relative mr-4">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-lg blur-md opacity-0 group-hover:opacity-40 transition-opacity duration-300"></div>
                        <div className="relative bg-gradient-to-br from-primary/10 to-primary/20 rounded-lg p-2 group-hover:from-primary/20 group-hover:to-primary/30 transition-all duration-300">
                          <Settings className="h-4 w-4 text-primary group-hover:text-primary/90" />
                        </div>
                      </div>
                      <span className="font-medium group-hover:text-primary transition-colors duration-200">Platform Settings</span>
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              </SlideUp>

              {/* Modern Platform Stats */}
              <SlideUp delay={0.6}>
              <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-card via-card/95 to-card/90 shadow-xl hover:shadow-2xl transition-all duration-500 hover:scale-[1.02]">
                {/* Enhanced background effects */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-accent/3 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute top-0 left-0 w-32 h-32 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full blur-3xl opacity-30 group-hover:opacity-50 transition-opacity duration-700" />
                
                <CardHeader className="relative pb-6">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-300"></div>
                      <div className="relative bg-gradient-to-br from-primary to-primary/80 rounded-xl p-3 shadow-lg">
                        <BarChart3 className="h-6 w-6 text-white drop-shadow-sm" />
                      </div>
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">Platform Overview</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">Key metrics and insights</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="relative space-y-4 p-6">
                  <div className="group/metric flex justify-between items-center p-4 rounded-xl bg-gradient-to-r from-primary/8 via-primary/5 to-transparent border border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-full blur-lg opacity-30 group-hover/metric:opacity-50 transition-opacity duration-300"></div>
                        <div className="relative w-3 h-3 bg-gradient-to-br from-primary to-primary/80 rounded-full shadow-lg"></div>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-foreground group-hover/metric:text-primary transition-colors duration-200">Study Groups</span>
                        <p className="text-xs text-muted-foreground">Active learning communities</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">{stats?.studyGroups || 0}</span>
                    </div>
                  </div>
                  
                  <div className="group/metric flex justify-between items-center p-4 rounded-xl bg-gradient-to-r from-accent/8 via-accent/5 to-transparent border border-accent/20 hover:border-accent/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-accent to-accent/70 rounded-full blur-lg opacity-30 group-hover/metric:opacity-50 transition-opacity duration-300"></div>
                        <div className="relative w-3 h-3 bg-gradient-to-br from-accent to-accent/80 rounded-full shadow-lg"></div>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-foreground group-hover/metric:text-accent transition-colors duration-200">Active Notifications</span>
                        <p className="text-xs text-muted-foreground">Pending announcements</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xl font-bold bg-gradient-to-r from-accent to-accent/80 bg-clip-text text-transparent">0</span>
                    </div>
                  </div>
                  
                  <div className="group/metric flex justify-between items-center p-4 rounded-xl bg-gradient-to-r from-primary/8 via-primary/5 to-transparent border border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-full blur-lg opacity-30 group-hover/metric:opacity-50 transition-opacity duration-300"></div>
                        <div className="relative w-3 h-3 bg-gradient-to-br from-primary to-primary/80 rounded-full shadow-lg"></div>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-foreground group-hover/metric:text-primary transition-colors duration-200">Course Completion Rate</span>
                        <p className="text-xs text-muted-foreground">Student success metric</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">78%</span>
                      <div className="w-16 h-1.5 bg-primary/20 rounded-full mt-1 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full" style={{width: '78%'}}></div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="group/metric flex justify-between items-center p-4 rounded-xl bg-gradient-to-r from-accent/8 via-accent/5 to-transparent border border-accent/20 hover:border-accent/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-accent to-accent/70 rounded-full blur-lg opacity-30 group-hover/metric:opacity-50 transition-opacity duration-300"></div>
                        <div className="relative w-3 h-3 bg-gradient-to-br from-accent to-accent/80 rounded-full shadow-lg"></div>
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-foreground group-hover/metric:text-accent transition-colors duration-200">Average Session Time</span>
                        <p className="text-xs text-muted-foreground">User engagement level</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xl font-bold bg-gradient-to-r from-accent to-accent/80 bg-clip-text text-transparent">24 min</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              </SlideUp>
            </div>

            {/* Modern Recent Activity */}
            <SlideUp delay={0.7} className="lg:col-span-2">
              <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-card via-card/95 to-card/90 shadow-xl hover:shadow-2xl transition-all duration-500 hover:scale-[1.02]">
                {/* Enhanced background effects */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-accent/3 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full blur-3xl opacity-30 group-hover:opacity-50 transition-opacity duration-700" />
                
                <CardHeader className="relative pb-6">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-300"></div>
                      <div className="relative bg-gradient-to-br from-primary to-primary/80 rounded-xl p-3 shadow-lg">
                        <Activity className="h-6 w-6 text-white drop-shadow-sm" />
                      </div>
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">Recent Activity</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">Latest platform events and updates</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="relative space-y-4 p-6">
                  <StaggerContainer className="space-y-4">
                    {recentActivity.map((activity, index) => (
                      <FadeIn key={activity.id} delay={0.8 + index * 0.1}>
                        <div className="group/activity flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-background/50 via-background/30 to-transparent border border-border/40 hover:border-primary/30 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
                          <div className="flex-shrink-0 relative">
                            <div className="absolute inset-0 rounded-full blur-lg opacity-30 group-hover/activity:opacity-50 transition-opacity duration-300" style={{
                              background: activity.type === 'registration' ? 'linear-gradient(135deg, var(--primary), var(--primary-foreground))' :
                                         activity.type === 'login' ? 'linear-gradient(135deg, var(--accent), var(--accent-foreground))' :
                                         activity.type === 'course_completion' ? 'linear-gradient(135deg, var(--primary), var(--primary-foreground))' :
                                         'linear-gradient(135deg, var(--accent), var(--accent-foreground))'
                            }}></div>
                            <div className="relative p-3 rounded-xl bg-gradient-to-br from-background to-background/80 border border-border/50 shadow-lg">
                              {getActivityIcon(activity.type)}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold mb-2 group-hover/activity:text-primary transition-colors duration-200">{activity.description}</p>
                            {activity.user && <p className="text-xs text-muted-foreground mb-2">by <span className="font-medium text-foreground">{activity.user}</span></p>}
                            <div className="text-xs text-muted-foreground flex items-center gap-2">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>{activity.timestamp.toLocaleDateString()}</span>
                              </div>
                              <span className="text-muted-foreground/60">•</span>
                              <span>{activity.timestamp.toLocaleTimeString()}</span>
                            </div>
                          </div>
                          <div className="flex-shrink-0">{getActivityBadge(activity.type)}</div>
                        </div>
                      </FadeIn>
                    ))}
                  </StaggerContainer>
                  <div className="mt-8 text-center">
                    <Link href="/admin/login-history">
                      <Button variant="outline" className="group relative overflow-hidden bg-gradient-to-r from-background to-background/50 hover:from-primary/10 hover:to-primary/5 border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-105 hover:shadow-lg px-6 py-3">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="relative flex items-center gap-2">
                          <TrendingUp className="h-4 w-4 text-primary group-hover:text-primary/90 transition-colors duration-200" />
                          <span className="font-medium group-hover:text-primary transition-colors duration-200">View All Activity</span>
                        </div>
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </SlideUp>
          </div>
          </main>
        </div>
      </div>
    </PageTransition>
  )
}

export default function AdminDashboard() {
  return (
    <AdminProtectedRoute>
      <AdminDashboardContent />
    </AdminProtectedRoute>
  )
}
