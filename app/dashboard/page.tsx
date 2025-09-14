"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { StudentHeader } from "@/components/layout/student-header"
import { StatsCard } from "@/components/dashboard/stats-card"
import { CourseProgressCard } from "@/components/dashboard/course-progress-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, GraduationCap, StickyNote, Users, TrendingUp, Clock, Sparkles, Target, Calendar, Award, Bell } from "lucide-react"
import { useNotifications } from "@/contexts/NotificationContext"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { RecentNotifications } from "@/components/dashboard/recent-notifications"
import Link from "next/link"
import { userSafeGet, userSafePost, userSafePut, handleApiError, type StudentDashboardData } from "@/lib/user-safe-api"

interface StudentData {
  fullName: string
  courses: string[]
  notes: any[]
  lastLogin: Date
}

interface CourseData {
  id: string
  title: string
  description: string
  type: "tahseli" | "qudurat"
  totalLessons: number
  completedLessons: number
  progress: number
  lastAccessed: Date
}

function StudentDashboardContent() {
  const { user, loading, getToken } = useAuth()
  const router = useRouter()
  const [studentData, setStudentData] = useState<StudentData | null>(null)
  const [courses, setCourses] = useState<CourseData[]>([])
  const [dashboardStats, setDashboardStats] = useState({
    totalProgress: 0,
    totalNotes: 0,
    studyTime: 0
  })
  const [isLoading, setIsLoading] = useState(true)
  const [enrollingCourses, setEnrollingCourses] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (user) {
      fetchStudentData()
    }
  }, [user, router])

  const fetchStudentData = async () => {
    if (loading) return
    if (!user) {
      router.push('/login')
      return
    }

    try {
      // Use UserSafeApiRequest for secure API call
      const response = await userSafeGet<StudentDashboardData>('/api/student/dashboard')
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to fetch dashboard data', router)
        throw new Error(response.error || 'Failed to fetch dashboard data')
      }

      const data = response.data!
      
      // Set student data from API response
      setStudentData({
        fullName: data.student.fullName,
        courses: data.student.courses,
        notes: data.student.notes,
        lastLogin: new Date(data.student.lastLogin),
      })

      // Set courses with real progress data
      setCourses(data.courses.map((course: any) => ({
        ...course,
        lastAccessed: new Date(course.lastAccessed)
      })))
      
      // Set dashboard stats from API
      setDashboardStats({
        totalProgress: data.stats.totalProgress,
        totalNotes: data.stats.totalNotes,
        studyTime: data.stats.studyTime
      })
      
    } catch (error: any) {
      console.error("Error fetching student data:", error)
      // Fallback to basic user data if API fails
      setStudentData({
        fullName: user.full_name || "Student",
        courses: [],
        notes: [],
        lastLogin: user.last_login ? new Date(user.last_login) : new Date(),
      })
      setCourses([])
    } finally {
      setIsLoading(false)
    }
  }

  const enrollInCourse = async (courseId: string) => {
    try {
      setEnrollingCourses(prev => new Set(prev).add(courseId))
      
      const response = await userSafePost('/api/student/enroll', {
        courseId
      })
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to enroll in course', router)
        return
      }
      
      // Refresh dashboard data to show new enrollment
      await fetchStudentData()
      
    } catch (error: any) {
      console.error('Error enrolling in course:', error)
      handleApiError('Failed to enroll in course', router)
    } finally {
      setEnrollingCourses(prev => {
        const newSet = new Set(prev)
        newSet.delete(courseId)
        return newSet
      })
    }
  }

  const updateCourseProgress = async (courseId: string, progress: number, completed: boolean = false) => {
    try {
      const response = await userSafePut('/api/student/enroll', {
        courseId,
        progress,
        completed
      })
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to update progress', router)
        return
      }
      
      // Update local state
      setCourses(prev => prev.map(course => 
        course.id === courseId 
          ? { ...course, progress, completed }
          : course
      ))
      
    } catch (error: any) {
      console.error('Error updating course progress:', error)
      handleApiError('Failed to update progress', router)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <StudentHeader />
        <div className="container mx-auto px-4 py-8">
          <FadeIn>
            <div className="space-y-8">
              {/* Loading Header */}
              <div className="space-y-4">
                <OptimizedSkeleton className="h-10 w-1/2" />
                <OptimizedSkeleton className="h-6 w-1/3" />
              </div>
              
              {/* Loading Stats */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                  <OptimizedSkeleton key={i} className="h-32 card-modern" />
                ))}
              </div>
              
              {/* Loading Content */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <OptimizedSkeleton className="h-96 card-modern" />
                </div>
                <div className="space-y-6">
                  <OptimizedSkeleton className="h-64 card-modern" />
                  <OptimizedSkeleton className="h-48 card-modern" />
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    )
  }

  // Use stats from API instead of calculating locally
  const { totalProgress, totalNotes, studyTime } = dashboardStats

  return (
    <PageTransition>
      <div className="min-h-screen bg-background relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-accent/2 to-secondary/3"></div>
        <div className="absolute top-20 right-20 w-96 h-96 bg-gradient-primary rounded-full blur-3xl opacity-10 animate-pulse"></div>
        <div className="absolute bottom-20 left-20 w-72 h-72 bg-gradient-accent rounded-full blur-3xl opacity-10 animate-pulse" style={{animationDelay: '2s'}}></div>
        
        <StudentHeader />

        <main className="container mx-auto px-4 py-8 relative z-10">
          {/* Logo Welcome Banner */}
          <FadeIn>
            <div className="flex flex-col items-center justify-center mb-12 p-6 rounded-2xl bg-gradient-to-r from-yellow-500/10 via-orange-500/10 to-red-500/10 border border-yellow-500/20 shadow-xl relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/5 to-red-500/5 blur-xl"></div>
              <div className="flex flex-col md:flex-row items-center justify-center gap-8 z-10">
                <div className="relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-yellow-500 to-red-500 rounded-xl blur-xl opacity-70 group-hover:opacity-90 transition duration-1000"></div>
                  <div className="relative h-40 w-40 md:h-48 md:w-48 bg-[url('/book-image-new.jpg?t=1234')] bg-cover bg-center rounded-xl border-4 border-yellow-500 shadow-2xl shadow-yellow-500/30 group-hover:shadow-yellow-500/50 transition-all duration-500 group-hover:scale-110" style={{ filter: 'brightness(1.1) contrast(1.1) saturate(1.2)', transform: 'rotate(0deg)' }}>
                    <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/30 to-red-500/30 rounded-xl opacity-70 group-hover:opacity-90 transition duration-500"></div>
                  </div>
                </div>
                <div className="text-center md:text-left">
                  <h2 className="text-3xl md:text-4xl font-bold mb-2">
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500">WNX Platform</span>
                  </h2>
                  <p className="text-xl md:text-2xl font-medium mb-4">
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-red-500">Educational Excellence</span>
                  </p>
                  <p className="text-lg text-muted-foreground max-w-md">Your journey to academic success starts here. Explore our courses and resources designed for your educational growth.</p>
                </div>
              </div>
            </div>
          </FadeIn>
          
          {/* Modern Welcome Section */}
          <FadeIn>
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-primary rounded-xl blur-lg opacity-30"></div>
              <div className="relative bg-gradient-primary rounded-xl p-3">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="inline-flex items-center gap-2 bg-gradient-primary/10 border border-primary/20 rounded-full px-4 py-2">
              <span className="text-sm font-medium text-primary">Student Dashboard</span>
            </div>
          </div>
          
          <SlideUp>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Welcome back, <span className="text-gradient-primary">{studentData?.fullName || "Student"}</span>!
          </h1>
          </SlideUp>
          <SlideUp>
          <p className="text-xl text-muted-foreground max-w-2xl">
            Continue your learning journey and track your progress across all courses with our modern learning platform.
          </p>
          </SlideUp>
        </div>

        {/* Modern Stats Overview */}
        <StaggerContainer className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-12">
          <StatsCard
            title="Enrolled Courses"
            value={courses.length}
            description="Active learning paths"
            icon={BookOpen}
          />
          <StatsCard
            title="Overall Progress"
            value={`${Math.round(totalProgress)}%`}
            description="Across all courses"
            icon={TrendingUp}
            trend={{ value: 12, isPositive: true }}
          />
          <StatsCard 
            title="My Notes" 
            value={totalNotes} 
            description="Personal study notes" 
            icon={StickyNote} 
          />
          <StatsCard
            title="Study Time"
            value={`${studyTime}h`}
            description="This month"
            icon={Clock}
            trend={{ value: 8, isPositive: true }}
          />
        </StaggerContainer>

        {/* Recent Notifications */}
         <SlideUp className="mb-12">
           <Card className="card-modern border-0 bg-gradient-to-br from-card to-card/50">
             <CardHeader>
               <div className="flex items-center gap-3">
                 <div className="relative">
                   <div className="absolute inset-0 bg-gradient-accent rounded-lg blur-sm opacity-30"></div>
                   <div className="relative bg-gradient-accent rounded-lg p-2">
                     <Bell className="h-5 w-5 text-white" />
                   </div>
                 </div>
                 <CardTitle className="text-xl text-gradient-accent">Recent Notifications</CardTitle>
               </div>
             </CardHeader>
             <CardContent>
               <RecentNotifications />
             </CardContent>
           </Card>
         </SlideUp>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Modern Current Courses */}
          <SlideUp className="lg:col-span-2">
            <Card className="card-modern border-0 bg-gradient-to-br from-card to-card/50">
              <CardHeader className="pb-6">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-primary rounded-lg blur-sm opacity-30"></div>
                    <div className="relative bg-gradient-primary rounded-lg p-2">
                      <GraduationCap className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl text-gradient-primary">Continue Learning</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {courses.length > 0 ? (
                  <StaggerContainer>
                  <div className="grid gap-6 md:grid-cols-2">
                    {courses.map((course, index) => (
                      <FadeIn key={course.id}>
                        <CourseProgressCard 
                          {...course} 
                          onProgressUpdate={updateCourseProgress}
                        />
                      </FadeIn>
                    ))}
                  </div>
                  </StaggerContainer>
                ) : (
                  <div className="text-center py-12">
                    <div className="relative mx-auto mb-6 w-fit">
                      <div className="absolute inset-0 bg-gradient-primary rounded-full blur-xl opacity-20"></div>
                      <div className="relative bg-gradient-primary/10 rounded-full p-8">
                        <BookOpen className="h-16 w-16 text-primary mx-auto" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold mb-3 text-gradient-primary">No courses enrolled</h3>
                    <p className="text-muted-foreground mb-8 text-lg">Start your learning journey today and unlock your potential!</p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <Link href="/courses/tahseli">
                        <Button className="bg-gradient-primary hover:opacity-90 transition-all hover:scale-105 px-6 py-3">
                          <Target className="mr-2 h-4 w-4" />
                          Browse Tahseli Courses
                        </Button>
                      </Link>
                      <Link href="/courses/qudurat">
                        <Button variant="outline" className="hover:bg-primary/5 transition-all hover:scale-105 px-6 py-3">
                          <Award className="mr-2 h-4 w-4" />
                          Browse Qudurat Courses
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            </SlideUp>

          {/* Modern Quick Actions & Activity */}
          <div className="space-y-8">
            <SlideUp>
              <Card className="card-modern border-0 bg-gradient-to-br from-card to-card/50">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-accent rounded-lg blur-sm opacity-30"></div>
                      <div className="relative bg-gradient-accent rounded-lg p-2">
                        <Sparkles className="h-5 w-5 text-white" />
                      </div>
                    </div>
                    <CardTitle className="text-xl text-gradient-accent">Quick Actions</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 flex flex-col gap-0.5">
                  <Link href="/courses/tahseli">
                    <Button variant="outline" className="w-full justify-start bg-transparent hover:bg-primary/5 transition-all hover:scale-105 group border-primary/20">
                      <div className="relative mr-3">
                        <div className="absolute inset-0 bg-gradient-primary rounded blur-sm opacity-30 group-hover:opacity-50 transition-opacity"></div>
                        <GraduationCap className="relative h-4 w-4 text-primary" />
                      </div>
                      Tahseli Courses
                    </Button>
                  </Link>
                  <Link href="/courses/qudurat">
                    <Button variant="outline" className="w-full justify-start bg-transparent hover:bg-accent/5 transition-all hover:scale-105 group border-accent/20">
                      <div className="relative mr-3">
                        <div className="absolute inset-0 bg-gradient-accent rounded blur-sm opacity-30 group-hover:opacity-50 transition-opacity"></div>
                        <Award className="relative h-4 w-4 text-accent" />
                      </div>
                      Qudurat Courses
                    </Button>
                  </Link>
                  <Link href="/notes">
                    <Button variant="outline" className="w-full justify-start bg-transparent hover:bg-primary/5 transition-all hover:scale-105 group border-primary/20">
                      <div className="relative mr-3">
                        <div className="absolute inset-0 bg-gradient-primary rounded blur-sm opacity-30 group-hover:opacity-50 transition-opacity"></div>
                        <StickyNote className="relative h-4 w-4 text-primary" />
                      </div>
                      My Notes
                    </Button>
                  </Link>
                  <Link href="/groups">
                    <Button variant="outline" className="w-full justify-start bg-transparent hover:bg-accent/5 transition-all hover:scale-105 group border-accent/20">
                      <div className="relative mr-3">
                        <div className="absolute inset-0 bg-gradient-accent rounded blur-sm opacity-30 group-hover:opacity-50 transition-opacity"></div>
                        <Users className="relative h-4 w-4 text-accent" />
                      </div>
                      Study Groups
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </SlideUp>

            <SlideUp>
              <Card className="card-modern border-0 bg-gradient-to-br from-card to-card/50">
                <CardHeader className="pb-6">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-primary rounded-lg blur-sm opacity-30"></div>
                      <div className="relative bg-gradient-primary rounded-lg p-2">
                        <Calendar className="h-5 w-5 text-white" />
                      </div>
                    </div>
                    <CardTitle className="text-xl text-gradient-primary">Recent Activity</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-transparent border border-primary/10 transition-all hover:scale-105">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-primary rounded-full blur-sm opacity-50"></div>
                        <div className="relative w-3 h-3 bg-gradient-primary rounded-full"></div>
                      </div>
                      <div>
                        <p className="font-medium text-sm">Completed lesson: Algebra Basics</p>
                        <p className="text-xs text-muted-foreground">2 hours ago</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-3 rounded-lg bg-gradient-to-r from-accent/5 to-transparent border border-accent/10 transition-all hover:scale-105">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-accent rounded-full blur-sm opacity-50"></div>
                        <div className="relative w-3 h-3 bg-gradient-accent rounded-full"></div>
                      </div>
                      <div>
                        <p className="font-medium text-sm">Added note: Quadratic Equations</p>
                        <p className="text-xs text-muted-foreground">1 day ago</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-transparent border border-primary/10 transition-all hover:scale-105">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-primary rounded-full blur-sm opacity-50"></div>
                        <div className="relative w-3 h-3 bg-gradient-primary rounded-full"></div>
                      </div>
                      <div>
                        <p className="font-medium text-sm">Joined study group: Math Masters</p>
                        <p className="text-xs text-muted-foreground">3 days ago</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </SlideUp>
          </div>
        </div>
        
      </FadeIn>
      
      </main>
    </div>
    </PageTransition>
  )
}

export default function StudentDashboard() {
  return (
    <ProtectedRoute>
      <StudentDashboardContent />
    </ProtectedRoute>
  )
}