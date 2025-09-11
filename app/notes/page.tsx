"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { StudentHeader } from "@/components/layout/student-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Search, StickyNote, Trash2, Calendar, Sparkles, BookOpen, Filter, Grid3X3, Play } from "lucide-react"
import Link from "next/link"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { userSafeGet, userSafeDelete, handleApiError, type NotesData } from "@/lib/user-safe-api"

interface Note {
  id: string
  lessonId: string
  lessonTitle: string
  courseTitle: string
  content: string
  timestamp: Date
}

function NotesPageContent() {
  const { user, getToken } = useAuth()
  const router = useRouter()
  const [notes, setNotes] = useState<Note[]>([])
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      fetchNotes()
    }
  }, [user, router])

  useEffect(() => {
    filterNotes()
  }, [notes, searchTerm])

  const fetchNotes = async () => {
    try {
      // Use UserSafeApiRequest for secure API call
      const response = await userSafeGet<NotesData>('/api/student/notes')
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to fetch notes', router)
        throw new Error(response.error || 'Failed to fetch notes')
      }

      // Transform API data to match Note interface
      const transformedNotes: Note[] = (response.data?.notes || []).map((note: any) => ({
        id: note.id,
        lessonId: note.lessonId,
        lessonTitle: note.lessonTitle,
        courseTitle: note.courseTitle,
        content: note.content,
        timestamp: new Date(note.timestamp),
      }));

      setNotes(transformedNotes)
    } catch (error) {
      console.error("Error fetching notes:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterNotes = () => {
    let filtered = notes

    if (searchTerm) {
      filtered = filtered.filter(
        (note) =>
          note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
          note.lessonTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
          note.courseTitle.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Sort by timestamp (newest first)
    filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())

    setFilteredNotes(filtered)
  }

  const deleteNote = async (noteId: string) => {
    try {
      // Use UserSafeApiRequest for secure API call
      const response = await userSafeDelete(`/api/student/notes/${noteId}`)
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to delete note', router)
        return
      }

      // Remove from local state
      setNotes(notes.filter((note) => note.id !== noteId));
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <StudentHeader />
        <div className="container mx-auto px-4 py-8">
          <FadeIn>
            <div className="space-y-6">
              <OptimizedSkeleton className="h-8 w-1/3" />
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <OptimizedSkeleton key={i} className="h-32" />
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
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        {/* Background Elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 -left-1/4 w-96 h-96 bg-gradient-primary rounded-full blur-3xl opacity-5 animate-pulse"></div>
          <div className="absolute bottom-1/4 -right-1/4 w-96 h-96 bg-gradient-accent rounded-full blur-3xl opacity-5 animate-pulse" style={{animationDelay: '2s'}}></div>
        </div>

        <StudentHeader />

        <main className="relative container mx-auto px-4 py-8">
          {/* Modern Header */}
          <SlideUp>
            <div className="flex items-start gap-4 mb-8 flex-col">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="hover:bg-primary/10 transition-all hover:scale-105">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-primary rounded-lg blur-sm opacity-75"></div>
                <StickyNote className="relative h-8 w-8 text-white" />
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
                My Notes
              </h1>
              <Sparkles className="h-6 w-6 text-primary animate-pulse" />
            </div>
            <p className="text-muted-foreground text-lg">All your personal study notes organized beautifully</p>
            
            {/* Stats */}
            <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <BookOpen className="h-4 w-4 text-primary" />
                <span>{filteredNotes.length} Notes</span>
              </div>
              <div className="flex items-center gap-1">
                <Grid3X3 className="h-4 w-4 text-blue-500" />
                <span>Organized</span>
              </div>
              <div className="flex items-center gap-1">
                <Filter className="h-4 w-4 text-green-500" />
                <span>Searchable</span>
              </div>
            </div>
          </div>
        </div>

          </SlideUp>

        {/* Modern Search */}
        <SlideUp delay={0.1}>
          <Card className="mb-8 backdrop-blur-sm bg-card/50 border shadow-lg">
            <CardContent className="pt-6">
              <div className="relative">
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                  <Search className="h-5 w-5 text-primary" />
                </div>
                <Input
                  placeholder="Search your notes by content, lesson, or course..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-12 text-base bg-background/50 border-primary/20 focus:border-primary/50 transition-all"
                />
              </div>
            </CardContent>
          </Card>
        </SlideUp>

        {/* Modern Notes Grid */}
        {filteredNotes.length > 0 ? (
          <StaggerContainer>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredNotes.map((note, index) => (
                <SlideUp key={note.id} delay={index * 0.05}>
                  <Card className="group card-modern border-0 bg-gradient-to-br from-card to-card/50 hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] cursor-pointer"
                        onClick={() => {
                          // Navigate to the lesson video when clicking on the note
                          const courseId = note.courseTitle.toLowerCase().includes('math') ? 'tahseli-math-2024' : 'qudurat-verbal-2024';
                          router.push(`/courses/${courseId}?lesson=${note.lessonId}`);
                        }}>
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <CardTitle className="text-lg group-hover:text-primary transition-colors line-clamp-2">{note.lessonTitle}</CardTitle>
                      <div className="flex flex-col gap-2">
                        <Badge variant="outline" className="w-fit bg-primary/10 text-primary border-primary/20">
                          {note.courseTitle}
                        </Badge>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>{note.timestamp.toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          const courseId = note.courseTitle.toLowerCase().includes('math') ? 'tahseli-math-2024' : 'qudurat-verbal-2024';
                          router.push(`/courses/${courseId}?lesson=${note.lessonId}`);
                        }}
                        className="text-primary hover:text-primary/80 hover:bg-primary/10 transition-all opacity-0 group-hover:opacity-100"
                        title="Go to lesson video"
                      >
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNote(note.id);
                        }}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">{note.content}</p>
                  <div className="mt-3 pt-3 border-t border-border/50">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Play className="h-3 w-3" />
                      <span>Click to watch lesson video</span>
                    </div>
                  </div>
                  </CardContent>
                  </Card>
                </SlideUp>
              ))}
            </div>
          </StaggerContainer>
        ) : (
          <FadeIn delay={0.2}>
            <Card className="backdrop-blur-sm bg-card/50 border shadow-lg">
            <CardContent className="text-center py-16">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-gradient-primary rounded-full blur-2xl opacity-20 w-32 h-32 mx-auto"></div>
                <div className="relative bg-gradient-to-br from-muted/50 to-muted/30 rounded-full p-8 w-32 h-32 mx-auto flex items-center justify-center">
                  <StickyNote className="h-16 w-16 text-muted-foreground" />
                </div>
              </div>
              
              <h3 className="text-2xl font-bold mb-4 text-gradient-primary">{searchTerm ? "No notes found" : "No notes yet"}</h3>
              <p className="text-muted-foreground mb-8 text-lg max-w-md mx-auto">
                {searchTerm
                  ? "Try adjusting your search terms or browse all your notes."
                  : "Start taking notes during your lessons to keep track of important concepts and insights."}
              </p>
              {!searchTerm && (
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/courses/tahseli">
                    <Button className="bg-gradient-primary hover:opacity-90 transition-all hover:scale-105">
                      <BookOpen className="h-4 w-4 mr-2" />
                      Browse Achievement Test Courses
                    </Button>
                  </Link>
                  <Link href="/courses/qudurat">
                    <Button variant="outline" className="bg-transparent hover:bg-primary/5 transition-all hover:scale-105">
                      <BookOpen className="h-4 w-4 mr-2" />
                      Browse Aptitude Test Courses
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
            </Card>
          </FadeIn>
        )}
        </main>
      </div>
    </PageTransition>
  )
}

export default function NotesPage() {
  return (
      <ProtectedRoute>
      <NotesPageContent />
    </ProtectedRoute>
  )
}
