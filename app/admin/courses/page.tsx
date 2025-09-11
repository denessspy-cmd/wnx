"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSQLiteAuth } from "@/components/auth/sqlite-auth-context"
import { AdminAPI } from "@/lib/admin-api"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { PageTransition } from "@/components/ui/optimized-animations"
import { FadeIn, SlideUp, StaggerContainer, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
// Removed shadcn table imports - using custom table
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Modal,
  ModalHeader,
  ModalTitle,
  ModalFooter,
} from "@/components/ui/modal"
import { useModalState } from "@/hooks/use-modal-state"
import { DeleteAlert } from "@/components/ui/delete-alert"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  BookOpen,
  Users,
  Clock,
  Play,
} from "lucide-react"

interface Course {
  id: string
  title: string
  description: string
  category: string
  difficultyLevel: string
  durationHours: number
  referrerUrl?: string
  isActive: boolean
  created_at: string
  enrolledStudents?: number
}

export default function CoursesManagement() {
  const { user, userRole, loading } = useSQLiteAuth()
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const createCourse = useModalState()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    difficultyLevel: "beginner",
    durationHours: 0,
    referrerUrl: "",
  })

  useEffect(() => {
    if (!loading && (!user || userRole !== "admin")) {
      router.push("/admin/login")
      return
    }

    if (user && userRole === "admin") {
      fetchCourses()
    }
  }, [user, userRole, loading, router])

  useEffect(() => {
    filterCourses()
  }, [courses, searchTerm])

  const fetchCourses = async () => {
    try {
      const data = await AdminAPI.get('/api/admin/courses');
      setCourses(data.courses);
      console.log(data.courses)
    } catch (error) {
      console.error("Error fetching courses:", error)
      // AdminAPI handles 401 errors and redirects automatically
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
          course.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
          course.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredCourses(filtered)
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (isSubmitting) return
    
    setIsSubmitting(true)
    try {
      const payload = editingCourse 
        ? { ...formData, id: editingCourse.id }
        : formData;
      
      if (editingCourse) {
        await AdminAPI.put('/api/admin/courses', payload);
      } else {
        await AdminAPI.post('/api/admin/courses', payload);
      }
      
      await fetchCourses()
      createCourse.close()
      resetForm()
    } catch (error) {
      console.error('Error saving course:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteCourse = async (courseId: string, courseTitle: string) => {
    try {
      await AdminAPI.delete(`/api/admin/courses?id=${courseId}`);
      setCourses(courses.filter(course => course.id !== courseId))
      toast.success(`Course ${courseTitle} has been deleted successfully`)
    } catch (error) {
      console.error('Error deleting course:', error)
      toast.error("Failed to delete course")
    }
  }

  const toggleCourseStatus = async (courseId: string) => {
    try {
      const course = courses.find(c => c.id === courseId)
      if (!course) return
      
      await AdminAPI.put('/api/admin/courses', {
        id: courseId,
        isActive: !course.isActive
      });
      
      setCourses(
        courses.map(c => c.id === courseId ? { ...c, isActive: !c.isActive } : c)
      )
    } catch (error) {
      console.error('Error updating course status:', error)
    }
  }

  const openEditModal = (course: Course) => {
    setEditingCourse(course)
    setFormData({
      title: course.title,
      description: course.description,
      category: course.category,
      difficultyLevel: course.difficultyLevel,
      durationHours: course.durationHours,
      referrerUrl: course.referrerUrl || "",
    })
    createCourse.open()
  }

  const resetForm = () => {
    setEditingCourse(null)
    setFormData({
      title: "",
      description: "",
      category: "",
      difficultyLevel: "beginner",
      durationHours: 0,
      referrerUrl: "",
    })
  }

  if (loading || isLoading) {
    return (
      <div className="flex h-screen bg-background">
        <AdminSidebar className="hidden lg:flex" />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <div className="flex-1 overflow-auto p-6">
            <FadeIn>
              <div className="space-y-6">
                <OptimizedSkeleton className="h-8 w-1/3" />
                <OptimizedSkeleton className="h-96" />
              </div>
            </FadeIn>
          </div>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="flex h-screen bg-background">
        <AdminSidebar className="hidden lg:flex" />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-auto p-6">
          {/* Header */}
          <FadeIn>
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-foreground mb-2">Course Management</h1>
              <p className="text-muted-foreground">Manage Tahseli and Qudurat courses, content, and enrollment.</p>
            </div>
          </FadeIn>

          {/* Controls */}
          <SlideUp delay={0.2}>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Search & Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search courses by title, category, or description..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button onClick={() => { resetForm(); createCourse.open(); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Course
                  </Button>
                  <Modal isOpen={createCourse.isOpen} onClose={createCourse.close} className="max-w-md">
                    <ModalHeader>
                      <ModalTitle>
                        {editingCourse ? "Edit Course" : "Add New Course"}
                      </ModalTitle>
                    </ModalHeader>
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                          <Label htmlFor="title">Course Title</Label>
                          <Input
                            id="title"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="description">Description</Label>
                          <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            rows={3}
                          />
                        </div>
                        <div>
                          <Label htmlFor="category">Category</Label>
                          <Select
                            value={formData.category}
                            onValueChange={(value) => setFormData({ ...formData, category: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="tahseli">Tahseli</SelectItem>
                              <SelectItem value="qudurat">Qudurat</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="difficulty">Difficulty Level</Label>
                          <Select
                            value={formData.difficultyLevel}
                            onValueChange={(value) => setFormData({ ...formData, difficultyLevel: value })}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="beginner">Beginner</SelectItem>
                              <SelectItem value="intermediate">Intermediate</SelectItem>
                              <SelectItem value="advanced">Advanced</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="duration">Duration (Hours)</Label>
                          <Input
                            id="duration"
                            type="number"
                            value={formData.durationHours}
                            onChange={(e) => setFormData({ ...formData, durationHours: parseInt(e.target.value) || 0 })}
                            min="0"
                          />
                        </div>
                        <div>
                          <Label htmlFor="referrerUrl">Referrer URL (for Vimeo protection)</Label>
                          <Input
                            id="referrerUrl"
                            type="url"
                            value={formData.referrerUrl}
                            onChange={(e) => setFormData({ ...formData, referrerUrl: e.target.value })}
                            placeholder="https://example.com"
                          />
                          <p className="text-sm text-muted-foreground mt-1">
                            Enter the domain that will be used as referrer for Vimeo video protection
                          </p>
                        </div>
                      </form>
                      <ModalFooter>
                        <Button 
                          type="submit" 
                          className="flex-1"
                          disabled={isSubmitting}
                          onClick={handleSubmit}
                        >
                          {isSubmitting ? "Saving..." : editingCourse ? "Update" : "Create"} Course
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => createCourse.close()}
                          disabled={isSubmitting}
                        >
                          Cancel
                        </Button>
                      </ModalFooter>
                  </Modal>
                </div>
              </CardContent>
            </Card>
          </SlideUp>

          {/* Courses Table */}
          <SlideUp delay={0.4}>
            <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
              <CardHeader className="relative">
                <CardTitle className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                    <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                    Courses ({filteredCourses.length})
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse" style={{tableLayout: 'fixed'}}>
                    <thead className="border-b">
                      <tr className="flex w-full">
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '20%'}}>
                          <div className="flex items-center gap-2">
                            Title
                          </div>
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '12%'}}>
                          <div className="flex items-center gap-2">
                            Category
                          </div>
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '12%'}}>
                          <div className="flex items-center gap-2">
                            Difficulty
                          </div>
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                          <div className="flex items-center justify-center gap-2">
                            Duration
                          </div>
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                          <div className="flex items-center justify-center gap-2">
                            Status
                          </div>
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                          <div className="flex items-center justify-center gap-2">
                            Students
                          </div>
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '16%'}}>
                          <div className="flex items-center gap-2">
                            Created
                          </div>
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                          <div className="flex items-center justify-center gap-2">
                            Actions
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <StaggerContainer>
                      <tbody className="w-full flex flex-1 flex-col">
                        {filteredCourses.map((course, index) => (
                          <FadeIn key={course.id} delay={0.6 + index * 0.05} className="w-full">
                            <tr className="border-b transition-colors hover:bg-muted/50 flex w-full">
                              <td className="p-4 align-middle font-medium" style={{flexBasis: '20%'}}>
                                <div className="flex items-center gap-2">
                                  <BookOpen className="h-4 w-4 text-primary flex-shrink-0" />
                                  <span className="truncate">{course.title}</span>
                                </div>
                              </td>
                              <td className="p-4 align-middle" style={{flexBasis: '12%'}}>
                                <Badge variant={course.category === 'tahseli' ? 'default' : 'secondary'}>
                                  {course.category.charAt(0).toUpperCase() + course.category.slice(1)}
                                </Badge>
                              </td>
                              <td className="p-4 align-middle" style={{flexBasis: '12%'}}>
                                <Badge variant="outline">
                                  {course.difficultyLevel ? course.difficultyLevel.charAt(0).toUpperCase() + course.difficultyLevel.slice(1) : 'N/A'}
                                </Badge>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                <div className="flex items-center justify-center gap-1">
                                  <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <span>{course.durationHours} h</span>
                                </div>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                <Badge variant={course.isActive ? "default" : "secondary"}>
                                  {course.isActive ? "Active" : "Inactive"}
                                </Badge>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                <div className="flex items-center justify-center gap-1">
                                  <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <span>{course.enrolledStudents || 0}</span>
                                </div>
                              </td>
                              <td className="p-4 align-middle" style={{flexBasis: '16%'}}>
                                <span className="text-sm">{new Date(course.created_at).toLocaleDateString()}</span>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => openEditModal(course)}>
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit Course
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => router.push(`/admin/courses/${course.id}/videos`)}>
                                      <Play className="h-4 w-4 mr-2" />
                                      Manage Videos
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => toggleCourseStatus(course.id)}>
                                      {course.isActive ? "Deactivate" : "Activate"}
                                    </DropdownMenuItem>
                                    <DeleteAlert
                                      onConfirm={() => deleteCourse(course.id, course.title)}
                                      title="Delete Course"
                                       description={`Are you sure you want to delete course ${course.title}? This action cannot be undone.`}
                                      trigger={
                                        <DropdownMenuItem
                                          className="text-destructive focus:text-destructive hover:bg-gradient-to-r hover:from-red-100 hover:to-red-50 dark:hover:from-red-900/30 dark:hover:to-red-800/20 transition-all duration-200"
                                          onSelect={(e) => e.preventDefault()}
                                        >
                                          <Trash2 className="h-4 w-4 mr-2" />
                                          Delete
                                        </DropdownMenuItem>
                                      }
                                    />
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

                {filteredCourses.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No courses found matching your search criteria.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </SlideUp>
          </main>
        </div>
      </div>
    </PageTransition>
  )
}