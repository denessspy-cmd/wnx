'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSQLiteAuth } from '@/components/auth/sqlite-auth-context'
import { AdminProtectedRoute } from '@/components/auth/protected-route'
import { AdminHeader } from '@/components/layout/admin-header'
import { AdminSidebar } from '@/components/layout/admin-sidebar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Modal, ModalHeader, ModalTitle, ModalFooter } from '@/components/ui/modal'
import { useModalState } from '@/hooks/use-modal-state'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, Edit, Trash2, Search, BookOpen, PlayCircle } from 'lucide-react'
import { toast } from 'sonner'
import { AdminAPI } from '@/lib/admin-api'

interface Course {
  id: string
  title: string
}

interface Unit {
  id: string
  title: string
  course_id: string
  course_title: string
}

interface Lesson {
  id: string
  unit_id: string
  title: string
  description?: string
  content?: string
  order_index: number
  duration_minutes?: number
  is_active: boolean
  created_at: string
  updated_at: string
  unit_title: string
  course_title: string
  video_count: number
}

interface LessonFormData {
  title: string
  description: string
  content: string
  unit_id: string
  order_index: number
  duration_minutes: number
  is_active: boolean
}

export default function LessonsManagement() {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [filteredUnits, setFilteredUnits] = useState<Unit[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCourse, setSelectedCourse] = useState<string>('all')
  const [selectedUnit, setSelectedUnit] = useState<string>('all')
  const createModal = useModalState()
  const editModal = useModalState()
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null)
  const [formData, setFormData] = useState<LessonFormData>({
    title: '',
    description: '',
    content: '',
    unit_id: '',
    order_index: 1,
    duration_minutes: 0,
    is_active: true
  })

  // Fetch data
  useEffect(() => {
    fetchLessons()
    fetchCourses()
    fetchUnits()
  }, [])

  // Filter units based on selected course
  useEffect(() => {
    if (selectedCourse && selectedCourse !== 'all') {
      setFilteredUnits(units.filter(unit => unit.course_id === selectedCourse))
    } else {
      setFilteredUnits(units)
    }
  }, [selectedCourse, units])

  const fetchLessons = async () => {
    try {
      const params = new URLSearchParams()
      if (selectedUnit && selectedUnit !== 'all') params.append('unitId', selectedUnit)
      
      const data = await AdminAPI.get(`/api/admin/lessons?${params}`)
      
      if (data.success) {
        setLessons(data.lessons)
      } else {
        toast.error('Failed to fetch lessons')
      }
    } catch (error) {
      toast.error('Error fetching lessons')
    } finally {
      setLoading(false)
    }
  }

  const fetchCourses = async () => {
    try {
      const data = await AdminAPI.get('/api/admin/courses')
      
      if (data.success) {
        setCourses(data.courses)
      }
    } catch (error) {
      console.error('Error fetching courses:', error)
    }
  }

  const fetchUnits = async () => {
    try {
      const data = await AdminAPI.get('/api/admin/units')
      
      if (data.success) {
        setUnits(data.units)
      }
    } catch (error) {
      console.error('Error fetching units:', error)
    }
  }

  // Refetch lessons when filters change
  useEffect(() => {
    fetchLessons()
  }, [selectedUnit])

  const filteredLessons = lessons.filter(lesson => {
    const matchesSearch = lesson.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lesson.unit_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lesson.course_title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCourse = selectedCourse === 'all' || lesson.unit_id in units.filter(u => u.course_id === selectedCourse).map(u => u.id)
    const matchesUnit = selectedUnit === 'all' || lesson.unit_id === selectedUnit
    
    return matchesSearch && matchesCourse && matchesUnit
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title || !formData.unit_id) {
      toast.error('Title and unit are required')
      return
    }

    try {
      const data = editingLesson 
        ? await AdminAPI.put(`/api/admin/lessons/${editingLesson.id}`, formData)
        : await AdminAPI.post('/api/admin/lessons', formData)
      
      if (data.success) {
        toast.success(editingLesson ? 'Lesson updated successfully' : 'Lesson created successfully')
        editingLesson ? editModal.close() : createModal.close()
        resetForm()
        fetchLessons()
      } else {
        toast.error(data.error || 'Failed to save lesson')
      }
    } catch (error) {
      toast.error('Error saving lesson')
    }
  }

  const handleEdit = (lesson: Lesson) => {
    setEditingLesson(lesson)
    setFormData({
      title: lesson.title,
      description: lesson.description || '',
      content: lesson.content || '',
      unit_id: lesson.unit_id,
      order_index: lesson.order_index,
      duration_minutes: lesson.duration_minutes || 0,
      is_active: lesson.is_active
    })
    editModal.open()
  }

  const handleDelete = async (lesson: Lesson) => {
    if (!confirm(`Are you sure you want to delete "${lesson.title}"?`)) {
      return
    }

    try {
      const data = await AdminAPI.delete(`/api/admin/lessons/${lesson.id}`)
      
      if (data.success) {
        toast.success('Lesson deleted successfully')
        fetchLessons()
      } else {
        toast.error(data.error || 'Failed to delete lesson')
      }
    } catch (error) {
      toast.error('Error deleting lesson')
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      content: '',
      unit_id: '',
      order_index: 1,
      duration_minutes: 0,
      is_active: true
    })
    setEditingLesson(null)
  }

  const formatDuration = (minutes: number) => {
    if (!minutes) return 'N/A'
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading lessons...</div>
      </div>
    )
  }

  return (
    <AdminProtectedRoute>
      <div className="flex h-screen bg-background">
        <AdminSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background">
            <div className="container mx-auto px-6 py-8">
              <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Lessons Management</h1>
          <p className="text-muted-foreground">Manage lessons within course units</p>
        </div>
        
        <Button onClick={() => { resetForm(); createModal.open(); }}>
          <Plus className="mr-2 h-4 w-4" />
          Add Lesson
        </Button>
        
        <Modal isOpen={createModal.isOpen || editModal.isOpen} onClose={() => { editingLesson ? editModal.close() : createModal.close(); }}>
          <div className="max-w-2xl bg-white rounded-lg p-6">
            <ModalHeader>
              <ModalTitle>
                {editingLesson ? 'Edit Lesson' : 'Create New Lesson'}
              </ModalTitle>
            </ModalHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter lesson title"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="unit_id">Unit *</Label>
                  <Select
                    value={formData.unit_id}
                    onValueChange={(value) => setFormData({ ...formData, unit_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {unit.course_title} - {unit.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter lesson description"
                  rows={3}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Enter lesson content"
                  rows={5}
                />
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="order_index">Order</Label>
                  <Input
                    id="order_index"
                    type="number"
                    min="1"
                    value={formData.order_index}
                    onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) || 1 })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="0"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 0 })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="is_active">Status</Label>
                  <Select
                    value={formData.is_active.toString()}
                    onValueChange={(value) => setFormData({ ...formData, is_active: value === 'true' })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Active</SelectItem>
                      <SelectItem value="false">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <ModalFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => editingLesson ? editModal.close() : createModal.close()}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingLesson ? 'Update' : 'Create'} Lesson
                </Button>
              </ModalFooter>
            </form>
          </div>
        </Modal>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search lessons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Course</Label>
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="All courses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All courses</SelectItem>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Unit</Label>
              <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                <SelectTrigger>
                  <SelectValue placeholder="All units" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All units</SelectItem>
                  {filteredUnits.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lessons Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Lessons ({filteredLessons.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Videos</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLessons.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    No lessons found
                  </TableCell>
                </TableRow>
              ) : (
                filteredLessons.map((lesson) => (
                  <TableRow key={lesson.id}>
                    <TableCell className="font-medium">{lesson.title}</TableCell>
                    <TableCell>{lesson.course_title}</TableCell>
                    <TableCell>{lesson.unit_title}</TableCell>
                    <TableCell>{lesson.order_index}</TableCell>
                    <TableCell>{formatDuration(lesson.duration_minutes || 0)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <PlayCircle className="h-4 w-4" />
                        {lesson.video_count}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={lesson.is_active ? 'default' : 'secondary'}>
                        {lesson.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(lesson)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(lesson)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
              </div>
            </div>
          </main>
        </div>
      </div>
    </AdminProtectedRoute>
  )
}