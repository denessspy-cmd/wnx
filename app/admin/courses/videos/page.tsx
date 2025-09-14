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
import { Switch } from '@/components/ui/switch'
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
import { Plus, Edit, Trash2, Search, Video, Play, Clock, Eye, EyeOff } from 'lucide-react'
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
  title: string
  unit_id: string
  unit_title: string
  course_title: string
}

interface VideoItem {
  id: string
  lesson_id: string
  title: string
  description?: string
  video_url: string
  duration_minutes?: number
  order_index: number
  thumbnail_url?: string
  use_custom_headers: boolean
  custom_referer?: string
  custom_origin?: string
  is_active: boolean
  created_at: string
  updated_at: string
  lesson_title: string
  unit_title: string
  course_title: string
  video_type?: 'youtube' | 'vimeo' | 'bunny_cdn' | 'mp4' | 'hls'
  video_quality?: string
  autoplay?: boolean
  controls?: boolean
  muted?: boolean
  playback_speed?: number
  subtitle_url?: string
  subtitle_language?: string
}

interface VideoFormData {
  title: string
  description: string
  video_url: string
  lesson_id: string
  duration_minutes: number
  order_index: number
  thumbnail_url: string
  use_custom_headers: boolean
  custom_referer: string
  custom_origin: string
  is_active: boolean
  video_type: 'youtube' | 'vimeo' | 'bunny_cdn' | 'mp4' | 'hls'
  bunny_token: string
  vimeo_private_key: string
  video_quality: string
  autoplay: boolean
  controls: boolean
  muted: boolean
  playback_speed: number
  subtitle_url: string
  subtitle_language: string
}

export default function VideosManagement() {
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [filteredUnits, setFilteredUnits] = useState<Unit[]>([])
  const [filteredLessons, setFilteredLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCourse, setSelectedCourse] = useState<string>('all')
  const [selectedUnit, setSelectedUnit] = useState<string>('all')
  const [selectedLesson, setSelectedLesson] = useState<string>('all')
  const createModal = useModalState()
  const editModal = useModalState()
  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null)
  const [formData, setFormData] = useState<VideoFormData>({
    title: '',
    description: '',
    video_url: '',
    lesson_id: '',
    duration_minutes: 0,
    order_index: 1,
    thumbnail_url: '',
    use_custom_headers: false,
    custom_referer: '',
    custom_origin: '',
    is_active: true,
    video_type: 'mp4',
    bunny_token: '',
    vimeo_private_key: '',
    video_quality: 'auto',
    autoplay: false,
    controls: true,
    muted: false,
    playback_speed: 1.0,
    subtitle_url: '',
    subtitle_language: 'ar'
  })

  // Fetch data
  useEffect(() => {
    fetchVideos()
    fetchCourses()
    fetchUnits()
    fetchLessons()
  }, [])

  // Filter units based on selected course
  useEffect(() => {
    if (selectedCourse && selectedCourse !== 'all') {
      setFilteredUnits(units.filter(unit => unit.course_id === selectedCourse))
    } else {
      setFilteredUnits(units)
    }
  }, [selectedCourse, units])

  // Filter lessons based on selected unit
  useEffect(() => {
    if (selectedUnit && selectedUnit !== 'all') {
      setFilteredLessons(lessons.filter(lesson => lesson.unit_id === selectedUnit))
    } else if (selectedCourse && selectedCourse !== 'all') {
      const courseUnits = units.filter(unit => unit.course_id === selectedCourse)
      const unitIds = courseUnits.map(unit => unit.id)
      setFilteredLessons(lessons.filter(lesson => unitIds.includes(lesson.unit_id)))
    } else {
      setFilteredLessons(lessons)
    }
  }, [selectedUnit, selectedCourse, units, lessons])

  const fetchVideos = async () => {
    try {
      const params = new URLSearchParams()
      if (selectedLesson && selectedLesson !== 'all') params.append('lessonId', selectedLesson)
      
      const data = await AdminAPI.get(`/api/admin/videos?${params}`)
      
      if (data.success) {
        setVideos(data.videos)
      } else {
        toast.error('Failed to fetch videos')
      }
    } catch (error) {
      toast.error('Error fetching videos')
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

  const fetchLessons = async () => {
    try {
      const data = await AdminAPI.get('/api/admin/lessons')
      
      if (data.success) {
        setLessons(data.lessons)
      }
    } catch (error) {
      console.error('Error fetching lessons:', error)
    }
  }

  // Refetch videos when filters change
  useEffect(() => {
    fetchVideos()
  }, [selectedLesson])

  const filteredVideos = videos.filter(video => {
    const matchesSearch = video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         video.lesson_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         video.unit_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         video.course_title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCourse = selectedCourse === 'all' || lessons.find(l => l.id === video.lesson_id && units.find(u => u.id === l.unit_id && u.course_id === selectedCourse))
    const matchesUnit = selectedUnit === 'all' || lessons.find(l => l.id === video.lesson_id && l.unit_id === selectedUnit)
    const matchesLesson = selectedLesson === 'all' || video.lesson_id === selectedLesson
    
    return matchesSearch && matchesCourse && matchesUnit && matchesLesson
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title || !formData.video_url || !formData.lesson_id) {
      toast.error('Title, video URL, and lesson are required')
      return
    }

    try {
      const data = editingVideo 
        ? await AdminAPI.put(`/api/admin/videos/${editingVideo.id}`, formData)
        : await AdminAPI.post('/api/admin/videos', formData)
      
      if (data.success) {
        toast.success(editingVideo ? 'Video updated successfully' : 'Video created successfully')
        editingVideo ? editModal.close() : createModal.close()
        resetForm()
        fetchVideos()
      } else {
        toast.error(data.error || 'Failed to save video')
      }
    } catch (error) {
      toast.error('Error saving video')
    }
  }

  const handleEdit = (video: VideoItem) => {
    setEditingVideo(video)
    setFormData({
      title: video.title,
      description: video.description || '',
      video_url: video.video_url,
      lesson_id: video.lesson_id,
      duration_minutes: video.duration_minutes || 0,
      order_index: video.order_index,
      thumbnail_url: video.thumbnail_url || '',
      use_custom_headers: video.use_custom_headers,
      custom_referer: video.custom_referer || '',
      custom_origin: video.custom_origin || '',
      is_active: video.is_active,
      video_type: video.video_type || 'mp4',
      bunny_token: '',
      vimeo_private_key: '',
      video_quality: video.video_quality || 'auto',
      autoplay: video.autoplay ?? false,
      controls: video.controls ?? true,
      muted: video.muted ?? false,
      playback_speed: video.playback_speed || 1.0,
      subtitle_url: video.subtitle_url || '',
      subtitle_language: video.subtitle_language || 'ar'
    })
    editModal.open()
  }

  const handleDelete = async (video: VideoItem) => {
    if (!confirm(`Are you sure you want to delete "${video.title}"?`)) {
      return
    }

    try {
      const data = await AdminAPI.delete(`/api/admin/videos/${video.id}`)
      
      if (data.success) {
        toast.success('Video deleted successfully')
        fetchVideos()
      } else {
        toast.error(data.error || 'Failed to delete video')
      }
    } catch (error) {
      toast.error('Error deleting video')
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      video_url: '',
      lesson_id: '',
      duration_minutes: 0,
      order_index: 1,
      thumbnail_url: '',
      use_custom_headers: false,
      custom_referer: '',
      custom_origin: '',
      is_active: true,
      video_type: 'mp4',
      bunny_token: '',
      vimeo_private_key: '',
      video_quality: 'auto',
      autoplay: false,
      controls: true,
      muted: false,
      playback_speed: 1.0,
      subtitle_url: '',
      subtitle_language: 'ar'
    })
    setEditingVideo(null)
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
        <div className="text-lg" suppressHydrationWarning>
          Loading videos...
        </div>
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
          <h1 className="text-3xl font-bold">Videos Management</h1>
          <p className="text-muted-foreground">Manage videos within course lessons</p>
        </div>
        
        <Button onClick={() => { resetForm(); createModal.open(); }}>
          <Plus className="mr-2 h-4 w-4" />
          Add Video
        </Button>
        
        <Modal isOpen={createModal.isOpen || editModal.isOpen} onClose={() => { editingVideo ? editModal.close() : createModal.close(); }}>
          <div className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-lg p-6">
            <ModalHeader>
              <ModalTitle>
                {editingVideo ? 'Edit Video' : 'Create New Video'}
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
                    placeholder="Enter video title"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="lesson_id">Lesson *</Label>
                  <Select
                    value={formData.lesson_id}
                    onValueChange={(value) => setFormData({ ...formData, lesson_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select lesson" />
                    </SelectTrigger>
                    <SelectContent>
                      {lessons.map((lesson) => (
                        <SelectItem key={lesson.id} value={lesson.id}>
                          {lesson.course_title} - {lesson.unit_title} - {lesson.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="video_url">Video URL *</Label>
                <Input
                  id="video_url"
                  value={formData.video_url}
                  onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                  placeholder="https://example.com/video.mp4"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter video description"
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-4 gap-4">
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
                  <Label htmlFor="duration_minutes">Duration (minutes)</Label>
                  <Input
                    id="duration_minutes"
                    type="number"
                    min="0"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 0 })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="thumbnail_url">Thumbnail URL</Label>
                  <Input
                    id="thumbnail_url"
                    value={formData.thumbnail_url}
                    onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
                    placeholder="https://example.com/thumb.jpg"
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
              
              {/* Custom Headers Section */}
              <div className="border-t pt-4">
                <div className="flex items-center space-x-2 mb-4">
                  <Switch
                    id="use_custom_headers"
                    checked={formData.use_custom_headers}
                    onCheckedChange={(checked) => setFormData({ ...formData, use_custom_headers: checked })}
                  />
                  <Label htmlFor="use_custom_headers">Use Custom Headers</Label>
                </div>
                
                {formData.use_custom_headers && (
                  <div className="space-y-4 bg-muted p-4 rounded-lg">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="custom_referer">Custom Referer</Label>
                        <Input
                          id="custom_referer"
                          value={formData.custom_referer}
                          onChange={(e) => setFormData({ ...formData, custom_referer: e.target.value })}
                          placeholder="https://example.com"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="custom_origin">Custom Origin</Label>
                        <Input
                          id="custom_origin"
                          value={formData.custom_origin}
                          onChange={(e) => setFormData({ ...formData, custom_origin: e.target.value })}
                          placeholder="https://example.com"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Video Type and Settings Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium mb-4">Video Type & Settings</h3>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2">
                    <Label htmlFor="video_type">Video Type</Label>
                    <Select
                      value={formData.video_type}
                      onValueChange={(value) => setFormData({ ...formData, video_type: value as any })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mp4">MP4 Direct Link</SelectItem>
                        <SelectItem value="youtube">YouTube</SelectItem>
                        <SelectItem value="vimeo">Vimeo</SelectItem>
                        <SelectItem value="bunny_cdn">Bunny CDN</SelectItem>
                        <SelectItem value="hls">HLS Stream (m3u8)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="video_quality">Video Quality</Label>
                    <Select
                      value={formData.video_quality}
                      onValueChange={(value) => setFormData({ ...formData, video_quality: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto</SelectItem>
                        <SelectItem value="1080p">1080p</SelectItem>
                        <SelectItem value="720p">720p</SelectItem>
                        <SelectItem value="480p">480p</SelectItem>
                        <SelectItem value="360p">360p</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Conditional fields based on video type */}
                {formData.video_type === 'bunny_cdn' && (
                  <div className="space-y-2 mb-4">
                    <Label htmlFor="bunny_token">Bunny CDN Token</Label>
                    <Input
                      id="bunny_token"
                      value={formData.bunny_token}
                      onChange={(e) => setFormData({ ...formData, bunny_token: e.target.value })}
                      placeholder="Enter Bunny CDN security token"
                    />
                  </div>
                )}
                
                {formData.video_type === 'vimeo' && (
                  <div className="space-y-2 mb-4">
                    <Label htmlFor="vimeo_private_key">Vimeo Private Key</Label>
                    <Input
                      id="vimeo_private_key"
                      value={formData.vimeo_private_key}
                      onChange={(e) => setFormData({ ...formData, vimeo_private_key: e.target.value })}
                      placeholder="Enter Vimeo private access key"
                    />
                  </div>
                )}
                
                {/* Playback Controls */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="autoplay"
                      checked={formData.autoplay}
                      onCheckedChange={(checked) => setFormData({ ...formData, autoplay: checked })}
                    />
                    <Label htmlFor="autoplay">Autoplay</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="controls"
                      checked={formData.controls}
                      onCheckedChange={(checked) => setFormData({ ...formData, controls: checked })}
                    />
                    <Label htmlFor="controls">Show Controls</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="muted"
                      checked={formData.muted}
                      onCheckedChange={(checked) => setFormData({ ...formData, muted: checked })}
                    />
                    <Label htmlFor="muted">Muted</Label>
                  </div>
                </div>
                
                {/* Subtitles */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2">
                    <Label htmlFor="subtitle_url">Subtitle URL (VTT)</Label>
                    <Input
                      id="subtitle_url"
                      value={formData.subtitle_url}
                      onChange={(e) => setFormData({ ...formData, subtitle_url: e.target.value })}
                      placeholder="https://example.com/subtitles.vtt"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="subtitle_language">Subtitle Language</Label>
                    <Select
                      value={formData.subtitle_language}
                      onValueChange={(value) => setFormData({ ...formData, subtitle_language: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ar">Arabic</SelectItem>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="playback_speed">Default Playback Speed</Label>
                  <Select
                    value={formData.playback_speed.toString()}
                    onValueChange={(value) => setFormData({ ...formData, playback_speed: parseFloat(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0.5">0.5x</SelectItem>
                      <SelectItem value="0.75">0.75x</SelectItem>
                      <SelectItem value="1.0">1.0x (Normal)</SelectItem>
                      <SelectItem value="1.25">1.25x</SelectItem>
                      <SelectItem value="1.5">1.5x</SelectItem>
                      <SelectItem value="2.0">2.0x</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <ModalFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { editingVideo ? editModal.close() : createModal.close(); }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingVideo ? 'Update' : 'Create'} Video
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search videos..."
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
            
            <div className="space-y-2">
              <Label>Lesson</Label>
              <Select value={selectedLesson} onValueChange={setSelectedLesson}>
                <SelectTrigger>
                  <SelectValue placeholder="All lessons" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All lessons</SelectItem>
                  {filteredLessons.map((lesson) => (
                    <SelectItem key={lesson.id} value={lesson.id}>
                      {lesson.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Videos Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5" />
            Videos ({filteredVideos.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Lesson</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Custom Headers</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVideos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    No videos found
                  </TableCell>
                </TableRow>
              ) : (
                filteredVideos.map((video) => (
                  <TableRow key={video.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Play className="h-4 w-4" />
                        <a 
                          href={video.video_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
                          {video.title}
                        </a>
                      </div>
                    </TableCell>
                    <TableCell>{video.course_title}</TableCell>
                    <TableCell>{video.unit_title}</TableCell>
                    <TableCell>{video.lesson_title}</TableCell>
                    <TableCell>{video.order_index}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {formatDuration(video.duration_minutes || 0)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {video.use_custom_headers ? (
                        <Badge variant="secondary">Yes</Badge>
                      ) : (
                        <Badge variant="outline">No</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={video.is_active ? 'default' : 'secondary'}>
                        {video.is_active ? (
                          <><Eye className="h-3 w-3 mr-1" />Active</>
                        ) : (
                          <><EyeOff className="h-3 w-3 mr-1" />Inactive</>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(video)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(video)}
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