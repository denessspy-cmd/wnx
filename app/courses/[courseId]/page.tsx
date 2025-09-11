"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams, useSearchParams } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { StudentHeader } from "@/components/layout/student-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, ChevronLeft, ChevronRight, Play, BookOpen, Save, Trash2, ExternalLink, ChevronDown, ChevronUp } from "lucide-react"
import Link from "next/link"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { VideoPlayer } from "@/components/video/video-player"

interface Video {
  id: string
  title: string
  description?: string
  videoUrl: string
  duration: string
  thumbnailUrl?: string
  orderIndex: number
  use_custom_headers?: boolean
  custom_referer?: string
  custom_origin?: string
}

interface Lesson {
  id: string
  title: string
  videoUrl: string
  duration: string
  isCompleted: boolean
  unitId: string
  description?: string
  videos: Video[]
  videoCount: number
  use_custom_headers?: boolean
  custom_referer?: string
  custom_origin?: string
}

interface Unit {
  id: string
  title: string
  lessons: Lesson[]
}

interface Course {
  id: string
  title: string
  description: string
  type: "tahseli" | "qudurat"
  instructor: string
  telegramLink?: string
  units: Unit[]
  totalLessons: number
  completedLessons: number
  progress: number
  referrer?: string
}

interface Note {
  id: string
  lessonId: string
  content: string
  timestamp: Date
}

export default function CoursePage() {
  const { user, userRole, loading, getToken } = useAuth()
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const courseId = params.courseId as string
  const courseType = searchParams.get('type') as 'tahseli' | 'qudurat' | null
  const lessonIdFromUrl = searchParams.get('lesson')

  const [course, setCourse] = useState<Course | null>(null)
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null)
  const [currentVideoID, setCurrentVideoID] = useState<string | null>(null)
  const [currentVideo, setCurrentVideo] = useState<Video | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [currentNote, setCurrentNote] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isPlaying, setIsPlaying] = useState(false)
  const [collapsedUnits, setCollapsedUnits] = useState<Set<string>>(new Set())
  const [collapsedLessons, setCollapsedLessons] = useState<Set<string>>(new Set())

  const toggleUnitCollapse = (unitId: string) => {
    setCollapsedUnits(prev => {
      const newSet = new Set(prev)
      if (newSet.has(unitId)) {
        newSet.delete(unitId)
      } else {
        newSet.add(unitId)
      }
      return newSet
    })
  }

  const toggleLessonCollapse = (lessonId: string) => {
    setCollapsedLessons(prev => {
      const newSet = new Set(prev)
      if (newSet.has(lessonId)) {
        newSet.delete(lessonId)
      } else {
        newSet.add(lessonId)
      }
      return newSet
    })
  }

  const handleLessonClick = (lesson: Lesson) => {
    setCurrentLesson(lesson)
    if (lesson.videos && lesson.videos.length > 0) {
      setCurrentVideo(lesson.videos[0])
      setCurrentVideoID(lesson.videos[0].id)
    }
  }

  const handleVideoClick = (video: Video) => {
    setCurrentVideo(video)
  }

  const getNextVideo = () => {
    if (!currentLesson || !currentVideo || !currentLesson.videos) return null
    
    const currentIndex = currentLesson.videos.findIndex(video => video.id === currentVideo.id)
    if (currentIndex !== -1 && currentIndex < currentLesson.videos.length - 1) {
      return currentLesson.videos[currentIndex + 1]
    }
    return null
  }

  const getPreviousVideo = () => {
    if (!currentLesson || !currentVideo || !currentLesson.videos) return null
    
    const currentIndex = currentLesson.videos.findIndex(video => video.id === currentVideo.id)
    if (currentIndex > 0) {
      return currentLesson.videos[currentIndex - 1]
    }
    return null
  }

  const getNextContent = () => {
    // First try to get next video in current lesson
    const nextVideo = getNextVideo()
    if (nextVideo) return { type: 'video', content: nextVideo }
    
    // If no next video, get next lesson
    const nextLesson = getNextLesson()
    if (nextLesson) return { type: 'lesson', content: nextLesson }
    
    return null
  }

  const getPreviousContent = () => {
    // First try to get previous video in current lesson
    const prevVideo = getPreviousVideo()
    if (prevVideo) return { type: 'video', content: prevVideo }
    
    // If no previous video, get previous lesson
    const prevLesson = getPreviousLesson()
    if (prevLesson) return { type: 'lesson', content: prevLesson }
    
    return null
  }

  useEffect(() => {
    if (!loading && (!user)) {
      // router.push("/login")
      return
    }

    if (user && courseId) {
      fetchCourseData()
    }
  }, [user, userRole, loading, router, courseId])

  const fetchCourseData = async () => {
    try {
      setIsLoading(true);
      const sessionId = localStorage.getItem('sessionId');
      const userId = localStorage.getItem('userId');
      
      if (!sessionId || !userId) {
        router.push('/login');
        return;
      }

      const response = await fetch(`/api/courses/${courseId}`, {
        headers: {
          'Authorization': `Bearer ${sessionId}`,
          'X-User-ID': userId,
        },
      });

      if (!response.ok) {
         if (response.status === 404) {
           console.error('Course not found');
           return;
         }
         throw new Error('Failed to fetch course data');
       }

      const courseData = await response.json();
      setCourse(courseData);
      
      // Set current lesson based on URL parameter or default to first lesson
      if (courseData.units && courseData.units.length > 0) {
        let targetLesson = null;
        
        // If lesson ID is provided in URL, find that lesson
        if (lessonIdFromUrl) {
          for (const unit of courseData.units) {
            const foundLesson = unit.lessons.find((lesson: any) => lesson.id === lessonIdFromUrl);
            if (foundLesson) {
              targetLesson = foundLesson;
              break;
            }
          }
        }
        
        // If no specific lesson found or no lesson ID in URL, use first lesson
        if (!targetLesson && courseData.units[0].lessons && courseData.units[0].lessons.length > 0) {
          targetLesson = courseData.units[0].lessons[0];
        }
        
        if (targetLesson) {
          setCurrentLesson(targetLesson);
          // Set the first video of the lesson as current video
          if (targetLesson.videos && targetLesson.videos.length > 0) {
            setCurrentVideo(targetLesson.videos[0]);
            setCurrentVideoID(targetLesson.videos[0].id)
          }
        }
      }

      // Fetch notes data from API
      const notesResponse = await fetch('/api/student/notes', {
        headers: {
          'Authorization': `Bearer ${sessionId}`,
          'X-User-ID': userId,
        },
      });

      if (notesResponse.ok) {
        const notesData = await notesResponse.json();
        // Filter notes for this course's lessons
        const courseNotes = notesData.notes.filter((note: any) => {
          return courseData.units.some((unit: any) => 
            unit.lessons.some((lesson: any) => lesson.id === note.lessonId)
          );
        }).map((note: any) => ({
          id: note.id,
          lessonId: note.lessonId,
          content: note.content,
          timestamp: new Date(note.timestamp),
        }));
        setNotes(courseNotes);
      }
    } catch (error) {
      console.error("Error fetching course data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const saveNote = async () => {
    if (!currentNote.trim() || !currentLesson || !course) return

    try {
      const sessionId = localStorage.getItem('sessionId');
      const userId = localStorage.getItem('userId');
      
      if (!sessionId || !userId) {
        console.error('No session found');
        router.push('/login');
        return;
      }

      const response = await fetch('/api/student/notes', {
        method: 'POST',
        headers: {
          'x-session-id': sessionId,
          'x-user-id': userId,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lessonId: currentLesson.id,
          lessonTitle: currentLesson.title,
          courseTitle: course.title,
          content: currentNote,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save note');
      }

      const data = await response.json();
      const newNote: Note = {
        id: data.note.id,
        lessonId: data.note.lessonId,
        content: data.note.content,
        timestamp: new Date(data.note.timestamp),
      };

      setNotes([...notes, newNote]);
      setCurrentNote("");
    } catch (error) {
      console.error('Error saving note:', error);
    }
  }

  const deleteNote = async (noteId: string) => {
    try {
      const sessionId = localStorage.getItem('sessionId');
      const userId = localStorage.getItem('userId');
      
      if (!sessionId || !userId) {
        console.error('No session found');
        router.push('/login');
        return;
      }

      const response = await fetch(`/api/student/notes?id=${noteId}`, {
        method: 'DELETE',
        headers: {
          'x-session-id': sessionId,
          'x-user-id': userId,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete note');
      }

      setNotes(notes.filter((note) => note.id !== noteId));
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  }

  const getCurrentLessonNotes = () => {
    return notes.filter((note) => note.lessonId === currentLesson?.id)
  }

  const getNextLesson = () => {
    if (!course || !currentLesson) return null

    for (const unit of course.units) {
      const currentIndex = unit.lessons.findIndex((lesson) => lesson.id === currentLesson.id)
      if (currentIndex !== -1) {
        if (currentIndex < unit.lessons.length - 1) {
          return unit.lessons[currentIndex + 1]
        }
        // Check next unit
        const unitIndex = course.units.findIndex((u) => u.id === unit.id)
        if (unitIndex < course.units.length - 1) {
          return course.units[unitIndex + 1].lessons[0]
        }
      }
    }
    return null
  }

  const getPreviousLesson = () => {
    if (!course || !currentLesson) return null

    for (const unit of course.units) {
      const currentIndex = unit.lessons.findIndex((lesson) => lesson.id === currentLesson.id)
      if (currentIndex !== -1) {
        if (currentIndex > 0) {
          return unit.lessons[currentIndex - 1]
        }
        // Check previous unit
        const unitIndex = course.units.findIndex((u) => u.id === unit.id)
        if (unitIndex > 0) {
          const prevUnit = course.units[unitIndex - 1]
          return prevUnit.lessons[prevUnit.lessons.length - 1]
        }
      }
    }
    return null
  }

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <StudentHeader />
        <div className="container mx-auto px-4 py-8">
          <FadeIn>
          <div className="space-y-6">
            <OptimizedSkeleton className="h-8 w-1/3" />
            <OptimizedSkeleton className="h-96" />
          </div>
          </FadeIn>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background">
        <StudentHeader />
        <div className="container mx-auto px-4 py-8 text-center">
          <h1 className="text-2xl font-bold mb-4">Course not found</h1>
          <Link href="/dashboard">
            <Button>Return to Dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
    <div className="min-h-screen bg-background">
      <StudentHeader />

      <main className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Link href={course.type === "tahseli" ? "/courses/tahseli" : "/courses/qudurat"}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Courses
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground">{course.title}</h1>
            <p className="text-muted-foreground">by {course.instructor}</p>
          </div>
          {course.telegramLink && (
            <Link href={course.telegramLink} target="_blank">
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-2" />
                Telegram Channel
              </Button>
            </Link>
          )}
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span>Course Progress</span>
            <span>{course.progress}%</span>
          </div>
          <Progress value={course.progress} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            {course.completedLessons} of {course.totalLessons} lessons completed
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Video Player */}
          <div className="lg:col-span-2 space-y-6">
            {/* Lesson Navigation */}
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const prev = getPreviousContent()
                  if (prev) {
                    if (prev.type === 'video') {
                      setCurrentVideo(prev.content as Video)
                    } else {
                      handleLessonClick(prev.content as Lesson)
                    }
                  }
                }}
                disabled={!getPreviousContent()}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              <div className="text-center">
                <h2 className="font-semibold">
                  {currentVideo ? currentVideo.title : currentLesson?.title}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {currentVideo ? currentVideo.duration : currentLesson?.duration}
                  {currentLesson && currentLesson.videoCount > 1 && currentVideo && (
                    <span className="ml-2">
                      ({currentLesson.videos.findIndex(v => v.id === currentVideo.id) + 1}/{currentLesson.videoCount})
                    </span>
                  )}
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const next = getNextContent()
                  if (next) {
                    if (next.type === 'video') {
                      setCurrentVideo(next.content as Video)
                    } else {
                      handleLessonClick(next.content as Lesson)
                    }
                  }
                }}
                disabled={!getNextContent()}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>

            {/* Video Player */}
            <Card>
              <CardContent className="p-0">
                {currentVideo && currentLesson && (
                console.log('currentVideo:', currentVideo),
                  <VideoPlayer
                    video={{
                      id: currentVideo.id,
                      title: currentVideo.title || '',
                      description: currentVideo.description || '',
                      video_url: currentVideo.videoUrl,
                      duration_minutes: typeof currentVideo.duration === 'string' ? parseInt(currentVideo.duration) : parseInt(currentVideo.duration),
                      use_custom_headers: currentVideo.use_custom_headers || false,
                      custom_referer: currentVideo.custom_referer,
                      custom_origin: currentVideo.custom_origin
                    }}
                    courseReferrer={course?.referrer}
                    onProgress={async (progress) => {
                      // تتبع تقدم المشاهدة
                      try {
                        const sessionId = localStorage.getItem('sessionId');
                        const userId = localStorage.getItem('userId');
                        
                        if (sessionId && userId && currentLesson) {
                          await fetch('/api/videos/progress', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${sessionId}`,
                              'X-User-ID': userId,
                            },
                            body: JSON.stringify({
                              video_id: currentVideoID,
                              user_id: userId,
                              watch_time_seconds: progress.watchTime,
                              last_position_seconds: progress.lastPosition,
                              completed: progress.completed
                            })
                          });
                        }
                      } catch (error) {
                        console.error('Error tracking video progress:', error);
                      }
                    }}
                  />
                )}
              </CardContent>
            </Card>

            {/* Notes Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Lesson Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Textarea
                    placeholder="Add your notes for this lesson..."
                    value={currentNote}
                    onChange={(e) => setCurrentNote(e.target.value)}
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button onClick={saveNote} disabled={!currentNote.trim()}>
                      <Save className="h-4 w-4 mr-2" />
                      Save Note
                    </Button>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-medium">Your Notes ({getCurrentLessonNotes().length})</h4>
                  {getCurrentLessonNotes().length > 0 ? (
                    getCurrentLessonNotes().map((note) => (
                      <div key={note.id} className="bg-muted p-3 rounded-lg">
                        <p className="text-sm mb-2">{note.content}</p>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">
                            {note.timestamp.toLocaleDateString()} at {note.timestamp.toLocaleTimeString()}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteNote(note.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-sm">No notes for this lesson yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Lessons List */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Course Content</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {course.units.map((unit) => (
                  <div key={unit.id} className="space-y-2">
                    {/* Unit Header with Collapse Toggle */}
                    <button
                      onClick={() => toggleUnitCollapse(unit.id)}
                      className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-muted transition-colors"
                    >
                      <h4 className="font-medium text-sm">{unit.title}</h4>
                      {collapsedUnits.has(unit.id) ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    
                    {/* Unit Content - Lessons */}
                    {!collapsedUnits.has(unit.id) && (
                      <div className="space-y-1 ml-2">
                        {unit.lessons.map((lesson) => (
                          <div key={lesson.id} className="space-y-1">
                            {/* Lesson Header */}
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleLessonClick(lesson)}
                                className={`flex-1 text-left p-3 rounded-lg border transition-colors ${
                                  currentLesson?.id === lesson.id
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "bg-card hover:bg-muted border-border"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{lesson.title}</p>
                                    <p className="text-xs opacity-70">
                                      {lesson.duration} • {lesson.videoCount} video{lesson.videoCount !== 1 ? 's' : ''}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {lesson.isCompleted && (
                                      <Badge variant="secondary" className="text-xs">
                                        ✓
                                      </Badge>
                                    )}
                                    <Play className="h-4 w-4" />
                                  </div>
                                </div>
                              </button>
                              
                              {/* Videos Dropdown Toggle */}
                              {lesson.videos && lesson.videos.length > 1 && (
                                <button
                                  onClick={() => toggleLessonCollapse(lesson.id)}
                                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                                >
                                  {collapsedLessons.has(lesson.id) ? (
                                    <ChevronRight className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </button>
                              )}
                            </div>
                            
                            {/* Videos List */}
                            {lesson.videos && lesson.videos.length > 1 && !collapsedLessons.has(lesson.id) && (
                              <div className="ml-4 space-y-1">
                                {lesson.videos.map((video, index) => (
                                  <button
                                    key={video.id}
                                    onClick={() => handleVideoClick(video)}
                                    className={`w-full text-left p-2 rounded-lg border transition-colors ${
                                      currentVideo?.id === video.id
                                        ? "bg-secondary text-secondary-foreground border-secondary"
                                        : "bg-card hover:bg-muted border-border"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex-1 min-w-0">
                                        <p className="text-xs font-medium truncate">
                                          {index + 1}. {video.title}
                                        </p>
                                        <p className="text-xs opacity-70">{video.duration}</p>
                                      </div>
                                      <Play className="h-3 w-3" />
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
    </PageTransition>
  )
}
