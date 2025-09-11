"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { StudentHeader } from "@/components/layout/student-header"
import { CourseCard } from "@/components/courses/course-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Brain, Zap, BookOpen, Users, Clock, Award, Sparkles, Filter, Grid3X3 } from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { userSafeGet, handleApiError, type CoursesData } from "@/lib/user-safe-api"

interface Course {
  id: string
  title: string
  description: string
  imageUrl?: string
  totalLessons: number
  duration: string
  instructor: string
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  subject: string
  isEnrolled?: boolean
  progress?: number
  completedLessons?: number
}

function QuduratCoursesContent() {
  const { user, getToken } = useAuth()
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedSubject, setSelectedSubject] = useState("all")
  const [selectedDifficulty, setSelectedDifficulty] = useState("all")

  useEffect(() => {
    if (user) {
      fetchCourses()
    }
  }, [user, router])

  useEffect(() => {
    filterCourses()
  }, [courses, searchTerm, selectedSubject, selectedDifficulty])

  const fetchCourses = async () => {
    try {
      // Use UserSafeApiRequest for secure API call
      const response = await userSafeGet<CoursesData>('/api/courses?type=qudurat')
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to fetch courses', router)
        throw new Error(response.error || 'Failed to fetch courses')
      }

      const data = response.data
      
      // Transform API data to match component interface
      const transformedCourses: Course[] = (data?.courses || []).map((course: any) => ({
        id: course.id,
        title: course.title,
        description: course.description,
        imageUrl: course.image_url,
        totalLessons: course.total_lessons || 12,
        duration: course.duration || "4 weeks",
        instructor: course.instructor || "Instructor",
        difficulty: course.difficulty || "Intermediate",
        subject: course.category || "Qudurat",
        isEnrolled: course.isEnrolled || false,
        progress: course.progress || 0,
        completedLessons: course.completedLessons || 0
      }))

      setCourses(transformedCourses)
    } catch (error) {
      console.error("Error fetching courses:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterCourses = () => {
    let filtered = courses

    if (searchTerm) {
      filtered = filtered.filter(
        (course) =>
          course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          course.instructor.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (selectedSubject !== "all") {
      filtered = filtered.filter((course) => course.subject === selectedSubject)
    }

    if (selectedDifficulty !== "all") {
      filtered = filtered.filter((course) => course.difficulty === selectedDifficulty)
    }

    setFilteredCourses(filtered)
  }

  const subjects = Array.from(new Set(courses.map((course) => course.subject)))

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <StudentHeader />
        <div className="container mx-auto px-4 py-8">
          <FadeIn>
            <div className="space-y-8">
              {/* Loading Header */}
              <div className="space-y-4">
                <OptimizedSkeleton className="h-12 w-1/2" />
                <OptimizedSkeleton className="h-6 w-2/3" />
              </div>
              
              {/* Loading Filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                <OptimizedSkeleton className="h-12 flex-1" />
                <OptimizedSkeleton className="h-12 w-48" />
                <OptimizedSkeleton className="h-12 w-48" />
              </div>
              
              {/* Loading Course Grid */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                  <OptimizedSkeleton key={i} className="h-96" />
                ))}
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-accent/3 via-primary/2 to-secondary/3"></div>
        <div className="absolute top-20 right-20 w-96 h-96 bg-gradient-accent rounded-full blur-3xl opacity-10 animate-pulse"></div>
        <div className="absolute bottom-20 left-20 w-72 h-72 bg-gradient-primary rounded-full blur-3xl opacity-10 animate-pulse" style={{animationDelay: '2s'}}></div>
        
        <StudentHeader />

        <main className="container mx-auto px-4 py-8 relative z-10">
          {/* Modern Header */}
          <FadeIn>
            <div className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-accent rounded-xl blur-lg opacity-30"></div>
              <div className="relative bg-gradient-accent rounded-xl p-3">
                <Zap className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="inline-flex items-center gap-2 bg-gradient-accent/10 border border-accent/20 rounded-full px-4 py-2">
              <span className="text-sm font-medium text-accent">Cognitive Abilities</span>
            </div>
          </div>
          
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                <span className="text-gradient-accent">Qudurat</span> Courses
              </h1>
              <p className="text-xl text-muted-foreground max-w-3xl">
                Cognitive ability courses designed to enhance your reasoning skills and mental agility for the Qudurat test with cutting-edge training methods.
              </p>
              
              {/* Stats Section */}
              <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
                <FadeIn delay={0.1}>
                  <div className="text-center p-4 rounded-xl bg-gradient-to-br from-accent/10 to-accent/5 border border-accent/20">
                    <div className="flex items-center justify-center mb-2">
                      <BookOpen className="h-5 w-5 text-accent" />
                    </div>
                    <div className="text-2xl font-bold text-accent">{courses.length}</div>
                    <div className="text-sm text-muted-foreground">Courses</div>
                  </div>
                </FadeIn>
                <FadeIn delay={0.2}>
                  <div className="text-center p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
                    <div className="flex items-center justify-center mb-2">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-2xl font-bold text-primary">30K+</div>
                    <div className="text-sm text-muted-foreground">Students</div>
                  </div>
                </FadeIn>
                <FadeIn delay={0.3}>
                  <div className="text-center p-4 rounded-xl bg-gradient-to-br from-accent/10 to-accent/5 border border-accent/20">
                    <div className="flex items-center justify-center mb-2">
                      <Clock className="h-5 w-5 text-accent" />
                    </div>
                    <div className="text-2xl font-bold text-accent">150+</div>
                    <div className="text-sm text-muted-foreground">Hours</div>
                  </div>
                </FadeIn>
                <FadeIn delay={0.4}>
                  <div className="text-center p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
                    <div className="flex items-center justify-center mb-2">
                      <Award className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-2xl font-bold text-primary">92%</div>
                    <div className="text-sm text-muted-foreground">Success Rate</div>
                  </div>
                </FadeIn>
              </StaggerContainer>
            </div>
          </FadeIn>

          {/* Modern Filters */}
          <SlideUp delay={0.6}>
            <div className="mb-12">
          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-primary rounded-lg blur-sm opacity-30"></div>
                <div className="relative bg-gradient-primary rounded-lg p-2">
                  <Filter className="h-4 w-4 text-white" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gradient-primary">Find Your Cognitive Training</h3>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Search courses, instructors, or topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-12 bg-background/50 border-border/50 focus:border-accent/50 transition-all"
                />
              </div>
              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger className="w-full sm:w-52 h-12 bg-background/50 border-border/50 focus:border-accent/50">
                  <SelectValue placeholder="Subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {subjects.map((subject) => (
                    <SelectItem key={subject} value={subject}>
                      {subject}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                <SelectTrigger className="w-full sm:w-52 h-12 bg-background/50 border-border/50 focus:border-accent/50">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
            </div>
          </SlideUp>

          {/* Modern Course Grid */}
          {filteredCourses.length > 0 ? (
            <SlideUp delay={0.8}>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-accent rounded-lg blur-sm opacity-30"></div>
                    <div className="relative bg-gradient-accent rounded-lg p-2">
                      <Grid3X3 className="h-4 w-4 text-white" />
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold text-gradient-accent">
                    {filteredCourses.length} Course{filteredCourses.length !== 1 ? 's' : ''} Available
                  </h3>
                </div>
              </div>
              
              <StaggerContainer className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map((course, index) => (
                  <FadeIn key={course.id} delay={1 + index * 0.1}>
                    <CourseCard {...course} type="qudurat" />
                  </FadeIn>
                ))}
              </StaggerContainer>
            </SlideUp>
          ) : (
            <FadeIn delay={0.8}>
              <div className="text-center py-16">
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-gradient-accent rounded-full blur-2xl opacity-20 w-32 h-32 mx-auto"></div>
              <div className="relative bg-gradient-to-br from-muted/50 to-muted/30 rounded-full p-8 w-32 h-32 mx-auto flex items-center justify-center">
                <Brain className="h-16 w-16 text-muted-foreground" />
              </div>
            </div>
            
            <h3 className="text-2xl font-bold mb-4 text-gradient-accent">No courses found</h3>
            <p className="text-muted-foreground mb-8 text-lg max-w-md mx-auto">
              Try adjusting your search criteria or browse all available courses to enhance your cognitive abilities.
            </p>
            
                <Button
                  onClick={() => {
                    setSearchTerm("")
                    setSelectedSubject("all")
                    setSelectedDifficulty("all")
                  }}
                  className="bg-gradient-accent hover:opacity-90 transition-all hover:scale-105 px-8 py-3"
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  Clear Filters
                </Button>
              </div>
            </FadeIn>
          )}
        </main>
      </div>
    </PageTransition>
  )
}

export default function QuduratCoursesPage() {
  return (
    <ProtectedRoute requireAuth={true}>
      <QuduratCoursesContent />
    </ProtectedRoute>
  )
}
