"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { useSQLiteAuth } from "@/components/auth/sqlite-auth-context"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { PageTransition } from "@/components/ui/optimized-animations"
import { FadeIn, SlideUp, StaggerContainer } from "@/components/ui/optimized-animations"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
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
  ArrowLeft,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Play,
  Clock,
  Eye,
  EyeOff,
  Settings,
} from "lucide-react"

interface Video {
  id: string
  lesson_id: string
  title: string
  description: string
  video_url: string
  duration_minutes: number
  order_index: number
  thumbnail_url: string
  use_custom_headers: boolean
  custom_referer: string
  custom_origin: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Lesson {
  id: string
  title: string
  course_id: string
}

export default function CourseVideosManagement() {
  const router = useRouter()
  const params = useParams()
  const courseId = params.id as string
  const { user } = useSQLiteAuth()
  
  const [videos, setVideos] = useState<Video[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [selectedLesson, setSelectedLesson] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [courseTitle, setCourseTitle] = useState('')
  
  // Modal states
  const addVideoModal = useModalState()
  const editVideoModal = useModalState()
  const [editingVideo, setEditingVideo] = useState<Video | null>(null)
  
  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    video_url: '',
    duration_minutes: '',
    order_index: '',
    thumbnail_url: '',
    use_custom_headers: false,
    custom_referer: '',
    custom_origin: ''
  })

  useEffect(() => {
    if (!user || !user.is_admin) {
      router.push('/login')
      return
    }
    fetchCourseData()
    fetchLessons()
  }, [user, router, courseId])

  useEffect(() => {
    if (selectedLesson) {
      fetchVideos(selectedLesson)
    }
  }, [selectedLesson])

  const fetchCourseData = async () => {
    try {
      const response = await fetch(`/api/admin/courses/${courseId}`)
      if (response.ok) {
        const data = await response.json()
        setCourseTitle(data.course.title)
      }
    } catch (error) {
      console.error('Error fetching course:', error)
    }
  }

  const fetchLessons = async () => {
    try {
      const response = await fetch(`/api/admin/courses/${courseId}/lessons`)
      if (response.ok) {
        const data = await response.json()
        setLessons(data.lessons)
        if (data.lessons.length > 0) {
          setSelectedLesson(data.lessons[0].id)
        }
      }
    } catch (error) {
      console.error('Error fetching lessons:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchVideos = async (lessonId: string) => {
    try {
      const response = await fetch(`/api/videos?lesson_id=${lessonId}`)
      if (response.ok) {
        const data = await response.json()
        setVideos(data.videos)
      }
    } catch (error) {
      console.error('Error fetching videos:', error)
    }
  }

  const handleAddVideo = async () => {
    try {
      const response = await fetch('/api/videos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          lesson_id: selectedLesson,
          duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
          order_index: formData.order_index ? parseInt(formData.order_index) : 0,
        }),
      })

      if (response.ok) {
        fetchVideos(selectedLesson)
        addVideoModal.close()
        resetForm()
      }
    } catch (error) {
      console.error('Error adding video:', error)
    }
  }

  const handleEditVideo = async () => {
    if (!editingVideo) return

    try {
      const response = await fetch('/api/videos', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          id: editingVideo.id,
          duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
          order_index: formData.order_index ? parseInt(formData.order_index) : 0,
        }),
      })

      if (response.ok) {
        fetchVideos(selectedLesson)
        editVideoModal.close()
        resetForm()
        setEditingVideo(null)
      }
    } catch (error) {
      console.error('Error updating video:', error)
    }
  }

  const handleDeleteVideo = async (videoId: string) => {
    if (!confirm('Are you sure you want to delete this video?')) return

    try {
      const response = await fetch(`/api/videos/${videoId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchVideos(selectedLesson)
      }
    } catch (error) {
      console.error('Error deleting video:', error)
    }
  }

  const openEditModal = (video: Video) => {
    setEditingVideo(video)
    setFormData({
      title: video.title,
      description: video.description || '',
      video_url: video.video_url,
      duration_minutes: video.duration_minutes?.toString() || '',
      order_index: video.order_index?.toString() || '0',
      thumbnail_url: video.thumbnail_url || '',
      use_custom_headers: video.use_custom_headers,
      custom_referer: video.custom_referer || '',
      custom_origin: video.custom_origin || ''
    })
    editVideoModal.open()
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      video_url: '',
      duration_minutes: '',
      order_index: '',
      thumbnail_url: '',
      use_custom_headers: false,
      custom_referer: '',
      custom_origin: ''
    })
  }

  if (loading) {
    return (
      <PageTransition>
        <div className="flex h-screen bg-background">
          <AdminSidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <AdminHeader />
            <main className="flex-1 overflow-y-auto p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-8 bg-muted rounded w-1/4"></div>
                <div className="h-64 bg-muted rounded"></div>
              </div>
            </main>
          </div>
        </div>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <div className="flex h-screen bg-background">
        <AdminSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-y-auto p-6">
            <SlideUp>
              <div className="flex items-center gap-4 mb-6">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push('/admin/courses')}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  العودة للكورسات
                </Button>
                <div>
                  <h1 className="text-2xl font-bold">إدارة فيديوهات الكورس</h1>
                  <p className="text-muted-foreground">{courseTitle}</p>
                </div>
              </div>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Play className="h-5 w-5" />
                      فيديوهات الدروس
                    </CardTitle>
                    <div className="flex items-center gap-4">
                      <Select value={selectedLesson} onValueChange={setSelectedLesson}>
                        <SelectTrigger className="w-64">
                          <SelectValue placeholder="اختر الدرس" />
                        </SelectTrigger>
                        <SelectContent>
                          {lessons.map((lesson) => (
                            <SelectItem key={lesson.id} value={lesson.id}>
                              {lesson.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        onClick={() => {
                          resetForm()
                          addVideoModal.open()
                        }}
                        disabled={!selectedLesson}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        إضافة فيديو
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedLesson ? (
                    <div className="space-y-4">
                      {videos.length > 0 ? (
                        <StaggerContainer className="space-y-4">
                          {videos.map((video, index) => (
                            <FadeIn key={video.id} delay={index * 0.1}>
                              <div className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                      <Badge variant="outline">#{video.order_index}</Badge>
                                      <h3 className="font-medium">{video.title}</h3>
                                      {video.use_custom_headers && (
                                        <Badge variant="secondary">
                                          <Settings className="h-3 w-3 mr-1" />
                                          Custom Headers
                                        </Badge>
                                      )}
                                      <Badge variant={video.is_active ? "default" : "secondary"}>
                                        {video.is_active ? (
                                          <><Eye className="h-3 w-3 mr-1" />نشط</>
                                        ) : (
                                          <><EyeOff className="h-3 w-3 mr-1" />غير نشط</>
                                        )}
                                      </Badge>
                                    </div>
                                    {video.description && (
                                      <p className="text-sm text-muted-foreground mb-2">
                                        {video.description}
                                      </p>
                                    )}
                                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                      <div className="flex items-center gap-1">
                                        <Clock className="h-4 w-4" />
                                        {video.duration_minutes ? `${video.duration_minutes} دقيقة` : 'غير محدد'}
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Play className="h-4 w-4" />
                                        <a 
                                          href={video.video_url} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="hover:underline"
                                        >
                                          رابط الفيديو
                                        </a>
                                      </div>
                                    </div>
                                    {video.use_custom_headers && (
                                      <div className="mt-2 p-2 bg-muted rounded text-xs">
                                        <div className="grid grid-cols-2 gap-2">
                                          {video.custom_referer && (
                                            <div>
                                              <span className="font-medium">Referer:</span> {video.custom_referer}
                                            </div>
                                          )}
                                          {video.custom_origin && (
                                            <div>
                                              <span className="font-medium">Origin:</span> {video.custom_origin}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="sm">
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => openEditModal(video)}>
                                        <Edit className="h-4 w-4 mr-2" />
                                        تعديل
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() => handleDeleteVideo(video.id)}
                                        className="text-destructive focus:text-destructive"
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
                        </StaggerContainer>
                      ) : (
                        <div className="text-center py-8">
                          <Play className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                          <p className="text-muted-foreground">لا توجد فيديوهات في هذا الدرس</p>
                          <Button
                            onClick={() => {
                              resetForm()
                              addVideoModal.open()
                            }}
                            className="mt-4"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            إضافة أول فيديو
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">اختر درساً لعرض الفيديوهات</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </SlideUp>
          </main>
        </div>
      </div>

      {/* Add Video Modal */}
      <Modal isOpen={addVideoModal.isOpen} onClose={addVideoModal.close}>
        <ModalHeader>
          <ModalTitle>إضافة فيديو جديد</ModalTitle>
        </ModalHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="title">عنوان الفيديو *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="أدخل عنوان الفيديو"
            />
          </div>
          <div>
            <Label htmlFor="description">الوصف</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="وصف الفيديو (اختياري)"
            />
          </div>
          <div>
            <Label htmlFor="video_url">رابط الفيديو *</Label>
            <Input
              id="video_url"
              value={formData.video_url}
              onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
              placeholder="https://example.com/video.mp4"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="duration_minutes">المدة (بالدقائق)</Label>
              <Input
                id="duration_minutes"
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                placeholder="30"
              />
            </div>
            <div>
              <Label htmlFor="order_index">ترتيب الفيديو</Label>
              <Input
                id="order_index"
                type="number"
                value={formData.order_index}
                onChange={(e) => setFormData({ ...formData, order_index: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="thumbnail_url">رابط الصورة المصغرة</Label>
            <Input
              id="thumbnail_url"
              value={formData.thumbnail_url}
              onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
              placeholder="https://example.com/thumbnail.jpg"
            />
          </div>
          
          {/* Custom Headers Section */}
          <div className="border-t pt-4">
            <div className="flex items-center space-x-2 mb-4">
              <Switch
                id="use_custom_headers"
                checked={formData.use_custom_headers}
                onCheckedChange={(checked) => setFormData({ ...formData, use_custom_headers: checked })}
              />
              <Label htmlFor="use_custom_headers">استخدام Custom Headers</Label>
            </div>
            
            {formData.use_custom_headers && (
              <div className="space-y-4 bg-muted p-4 rounded-lg">
                <div>
                  <Label htmlFor="custom_referer">Custom Referer</Label>
                  <Input
                    id="custom_referer"
                    value={formData.custom_referer}
                    onChange={(e) => setFormData({ ...formData, custom_referer: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="custom_origin">Custom Origin</Label>
                  <Input
                    id="custom_origin"
                    value={formData.custom_origin}
                    onChange={(e) => setFormData({ ...formData, custom_origin: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={addVideoModal.close}>
            إلغاء
          </Button>
          <Button onClick={handleAddVideo} disabled={!formData.title || !formData.video_url}>
            إضافة الفيديو
          </Button>
        </ModalFooter>
      </Modal>

      {/* Edit Video Modal */}
      <Modal isOpen={editVideoModal.isOpen} onClose={editVideoModal.close}>
        <ModalHeader>
          <ModalTitle>تعديل الفيديو</ModalTitle>
        </ModalHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="edit_title">عنوان الفيديو *</Label>
            <Input
              id="edit_title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="أدخل عنوان الفيديو"
            />
          </div>
          <div>
            <Label htmlFor="edit_description">الوصف</Label>
            <Textarea
              id="edit_description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="وصف الفيديو (اختياري)"
            />
          </div>
          <div>
            <Label htmlFor="edit_video_url">رابط الفيديو *</Label>
            <Input
              id="edit_video_url"
              value={formData.video_url}
              onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
              placeholder="https://example.com/video.mp4"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit_duration_minutes">المدة (بالدقائق)</Label>
              <Input
                id="edit_duration_minutes"
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                placeholder="30"
              />
            </div>
            <div>
              <Label htmlFor="edit_order_index">ترتيب الفيديو</Label>
              <Input
                id="edit_order_index"
                type="number"
                value={formData.order_index}
                onChange={(e) => setFormData({ ...formData, order_index: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="edit_thumbnail_url">رابط الصورة المصغرة</Label>
            <Input
              id="edit_thumbnail_url"
              value={formData.thumbnail_url}
              onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
              placeholder="https://example.com/thumbnail.jpg"
            />
          </div>
          
          {/* Custom Headers Section */}
          <div className="border-t pt-4">
            <div className="flex items-center space-x-2 mb-4">
              <Switch
                id="edit_use_custom_headers"
                checked={formData.use_custom_headers}
                onCheckedChange={(checked) => setFormData({ ...formData, use_custom_headers: checked })}
              />
              <Label htmlFor="edit_use_custom_headers">استخدام Custom Headers</Label>
            </div>
            
            {formData.use_custom_headers && (
              <div className="space-y-4 bg-muted p-4 rounded-lg">
                <div>
                  <Label htmlFor="edit_custom_referer">Custom Referer</Label>
                  <Input
                    id="edit_custom_referer"
                    value={formData.custom_referer}
                    onChange={(e) => setFormData({ ...formData, custom_referer: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="edit_custom_origin">Custom Origin</Label>
                  <Input
                    id="edit_custom_origin"
                    value={formData.custom_origin}
                    onChange={(e) => setFormData({ ...formData, custom_origin: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={editVideoModal.close}>
            إلغاء
          </Button>
          <Button onClick={handleEditVideo} disabled={!formData.title || !formData.video_url}>
            حفظ التغييرات
          </Button>
        </ModalFooter>
      </Modal>
    </PageTransition>
  )
}