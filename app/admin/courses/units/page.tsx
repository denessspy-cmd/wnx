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
  FolderOpen,
  BookOpen,
  ArrowUpDown,
  Eye,
} from "lucide-react"
import toast from "react-hot-toast"

interface Course {
  id: string
  title: string
}

interface Unit {
  id: string
  course_id: string
  title: string
  description: string
  order_index: number
  is_active: boolean
  created_at: string
  course_title?: string
  lesson_count?: number
}

export default function UnitsManagement() {
  const { user, userRole, loading } = useSQLiteAuth()
  const router = useRouter()
  const [units, setUnits] = useState<Unit[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [filteredUnits, setFilteredUnits] = useState<Unit[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCourse, setSelectedCourse] = useState<string>("all")
  const [isLoading, setIsLoading] = useState(true)
  const createUnit = useModalState()
  const editUnit = useModalState()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    course_id: "",
    order_index: 1,
  })

  useEffect(() => {
    if (!loading && (!user || userRole !== "admin")) {
      router.push("/admin/login")
      return
    }

    if (user && userRole === "admin") {
      fetchUnits()
      fetchCourses()
    }
  }, [user, userRole, loading, router])

  useEffect(() => {
    filterUnits()
  }, [units, searchTerm, selectedCourse])

  const fetchUnits = async () => {
    try {
      const data = await AdminAPI.get('/api/admin/units')
      setUnits(data.units)
    } catch (error) {
      console.error('Error fetching units:', error)
      toast.error('Failed to fetch units')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCourses = async () => {
    try {
      const data = await AdminAPI.get('/api/admin/courses')
      setCourses(data.courses)
    } catch (error) {
      console.error('Error fetching courses:', error)
      toast.error('Failed to fetch courses')
    }
  }

  const filterUnits = () => {
    let filtered = units

    if (searchTerm) {
      filtered = filtered.filter(unit =>
        unit.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        unit.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        unit.course_title?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedCourse !== "all") {
      filtered = filtered.filter(unit => unit.course_id === selectedCourse)
    }

    setFilteredUnits(filtered)
  }

  const handleCreateUnit = async () => {
    if (!formData.title || !formData.course_id) {
      toast.error('Please fill in all required fields')
      return
    }

    setIsSubmitting(true)
    try {
      await AdminAPI.post('/api/admin/units', formData)
      toast.success('Unit created successfully')
      createUnit.close()
      resetForm()
      fetchUnits()
    } catch (error) {
      console.error('Error creating unit:', error)
      toast.error('Failed to create unit')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditUnit = async () => {
    if (!formData.title || !formData.course_id || !editingUnit) {
      toast.error('Please fill in all required fields')
      return
    }

    setIsSubmitting(true)
    try {
      await AdminAPI.put(`/api/admin/units/${editingUnit.id}`, formData)
      toast.success('Unit updated successfully')
      editUnit.close()
      resetForm()
      setEditingUnit(null)
      fetchUnits()
    } catch (error) {
      console.error('Error updating unit:', error)
      toast.error('Failed to update unit')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteUnit = async (unitId: string) => {
    if (!confirm('Are you sure you want to delete this unit? This will also delete all lessons and videos in this unit.')) {
      return
    }

    try {
      await AdminAPI.delete(`/api/admin/units/${unitId}`)
      toast.success('Unit deleted successfully')
      fetchUnits()
    } catch (error) {
      console.error('Error deleting unit:', error)
      toast.error('Failed to delete unit')
    }
  }

  const openEditModal = (unit: Unit) => {
    setEditingUnit(unit)
    setFormData({
      title: unit.title,
      description: unit.description || "",
      course_id: unit.course_id,
      order_index: unit.order_index,
    })
    editUnit.open()
  }

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      course_id: "",
      order_index: 1,
    })
  }

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <AdminSidebar />
        <div className="flex-1 flex flex-col">
          <AdminHeader />
          <main className="flex-1 p-6">
            <OptimizedSkeleton className="h-8 w-64 mb-6" />
            <div className="grid gap-4">
              {[...Array(5)].map((_, i) => (
                <OptimizedSkeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="flex h-screen bg-background">
        <AdminSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-y-auto p-6">
            <StaggerContainer>
              <FadeIn>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-purple-600 to-orange-600 bg-clip-text text-transparent">
                      Units Management
                    </h1>
                    <p className="text-muted-foreground mt-2">
                      Manage course units and organize your content structure
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      resetForm()
                      createUnit.open()
                    }}
                    className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Unit
                  </Button>
                </div>
              </FadeIn>

              <SlideUp>
                <Card className="mb-6">
                  <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                        <Input
                          placeholder="Search units..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                        <SelectTrigger className="w-full sm:w-[200px]">
                          <SelectValue placeholder="Filter by course" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Courses</SelectItem>
                          {courses.map((course) => (
                            <SelectItem key={course.id} value={course.id}>
                              {course.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </SlideUp>

              <SlideUp>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FolderOpen className="h-5 w-5" />
                      Units ({filteredUnits.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="space-y-4">
                        {[...Array(5)].map((_, i) => (
                          <OptimizedSkeleton key={i} className="h-16 w-full" />
                        ))}
                      </div>
                    ) : filteredUnits.length === 0 ? (
                      <div className="text-center py-12">
                        <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No units found</h3>
                        <p className="text-muted-foreground mb-4">
                          {searchTerm || selectedCourse !== "all"
                            ? "Try adjusting your search or filter criteria"
                            : "Get started by creating your first unit"}
                        </p>
                        {!searchTerm && selectedCourse === "all" && (
                          <Button
                            onClick={() => {
                              resetForm()
                              createUnit.open()
                            }}
                            className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Create First Unit
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {filteredUnits.map((unit, index) => (
                          <FadeIn key={unit.id} delay={index * 0.1}>
                            <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-semibold">{unit.title}</h3>
                                  <Badge variant={unit.is_active ? "default" : "secondary"}>
                                    {unit.is_active ? "Active" : "Inactive"}
                                  </Badge>
                                  <Badge variant="outline">
                                    Order: {unit.order_index}
                                  </Badge>
                                  {unit.lesson_count !== undefined && (
                                    <Badge variant="outline">
                                      <BookOpen className="h-3 w-3 mr-1" />
                                      {unit.lesson_count} lessons
                                    </Badge>
                                  )}
                                </div>
                                {unit.description && (
                                  <p className="text-sm text-muted-foreground mb-2">
                                    {unit.description}
                                  </p>
                                )}
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                  <span>Course: {unit.course_title}</span>
                                  <span>Created: {new Date(unit.created_at).toLocaleDateString()}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => router.push(`/admin/courses/${unit.course_id}/units/${unit.id}`)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => openEditModal(unit)}>
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleDeleteUnit(unit.id)}
                                      className="text-destructive"
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          </FadeIn>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </SlideUp>
            </StaggerContainer>
          </main>
        </div>
      </div>

      {/* Create Unit Modal */}
      <Modal isOpen={createUnit.isOpen} onClose={createUnit.close}>
        <ModalHeader>
          <ModalTitle>Create New Unit</ModalTitle>
        </ModalHeader>
        <div className="space-y-4 p-6">
          <div>
            <Label htmlFor="course">Course *</Label>
            <Select value={formData.course_id} onValueChange={(value) => setFormData({ ...formData, course_id: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="title">Unit Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Enter unit title"
            />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter unit description"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="order">Order Index</Label>
            <Input
              id="order"
              type="number"
              min="1"
              value={formData.order_index}
              onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 1 })}
            />
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={createUnit.close}>
            Cancel
          </Button>
          <Button
            onClick={handleCreateUnit}
            disabled={isSubmitting}
            className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
          >
            {isSubmitting ? "Creating..." : "Create Unit"}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Edit Unit Modal */}
      <Modal isOpen={editUnit.isOpen} onClose={editUnit.close}>
        <ModalHeader>
          <ModalTitle>Edit Unit</ModalTitle>
        </ModalHeader>
        <div className="space-y-4 p-6">
          <div>
            <Label htmlFor="edit-course">Course *</Label>
            <Select value={formData.course_id} onValueChange={(value) => setFormData({ ...formData, course_id: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="edit-title">Unit Title *</Label>
            <Input
              id="edit-title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Enter unit title"
            />
          </div>
          <div>
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter unit description"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="edit-order">Order Index</Label>
            <Input
              id="edit-order"
              type="number"
              min="1"
              value={formData.order_index}
              onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 1 })}
            />
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={editUnit.close}>
            Cancel
          </Button>
          <Button
            onClick={handleEditUnit}
            disabled={isSubmitting}
            className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
          >
            {isSubmitting ? "Updating..." : "Update Unit"}
          </Button>
        </ModalFooter>
      </Modal>
    </PageTransition>
  )
}