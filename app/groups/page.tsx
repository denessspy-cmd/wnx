"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { StudentHeader } from "@/components/layout/student-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Users, MessageSquare, Calendar, UserPlus, Sparkles, Globe, Shield, Zap } from "lucide-react"
import Link from "next/link"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { userSafeGet, userSafePost, handleApiError, type GroupsData } from "@/lib/user-safe-api"

interface StudyGroup {
  id: string
  title: string
  description: string
  imageUrl?: string
  memberCount: number
  maxMembers?: number
  category: string
  groupLink: string
  isJoined: boolean
  createdDate: Date
  lastActivity: Date
}

export default function StudyGroupsPage() {
  const { user, userRole, loading } = useAuth()
  const router = useRouter()
  const [groups, setGroups] = useState<StudyGroup[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!loading && (!user)) {
      router.push("/login")
      return
    }

    if (user) {
      fetchGroups()
    }
  }, [user, userRole, loading, router])

  const fetchGroups = async () => {
    try {
      // Use UserSafeApiRequest for secure API call
      const response = await userSafeGet<GroupsData>('/api/groups')
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to fetch groups', router)
        throw new Error(response.error || 'Failed to fetch groups')
      }

      setGroups((response.data?.groups || []).map(group => ({
        ...group,
        createdDate: new Date(group.createdDate),
        lastActivity: new Date(group.lastActivity)
      })))
    } catch (error) {
      console.error("Error fetching study groups:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const toggleGroupMembership = async (groupId: string) => {
    try {
      const group = groups.find(g => g.id === groupId);
      if (!group) return;

      const action = group.isJoined ? 'leave' : 'join';
      
      // Use UserSafeApiRequest for secure API call
      const response = await userSafePost('/api/groups', { groupId, action })
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to toggle membership', router)
        return
      }

      const data = response.data;
      
      // Update local state
      setGroups(
        groups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                isJoined: data.isJoined,
                memberCount: data.isJoined ? g.memberCount + 1 : g.memberCount - 1,
              }
            : g,
        ),
      );
    } catch (error) {
      console.error('Error toggling group membership:', error);
    }
  }

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <StudentHeader />
        <div className="container mx-auto px-4 py-8">
          <FadeIn>
          <div className="space-y-6">
            <OptimizedSkeleton className="h-8 w-1/3" />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <OptimizedSkeleton key={i} className="h-64" />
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
        <div className="absolute top-1/3 -left-1/4 w-96 h-96 bg-gradient-accent rounded-full blur-3xl opacity-5 animate-pulse"></div>
        <div className="absolute bottom-1/3 -right-1/4 w-96 h-96 bg-gradient-primary rounded-full blur-3xl opacity-5 animate-pulse" style={{animationDelay: '2s'}}></div>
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
                <div className="absolute inset-0 bg-gradient-accent rounded-lg blur-sm opacity-75"></div>
                <Users className="relative h-8 w-8 text-white" />
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground via-accent to-foreground bg-clip-text text-transparent">
                Study Groups
              </h1>
              <Sparkles className="h-6 w-6 text-accent animate-pulse" />
            </div>
            <p className="text-muted-foreground text-lg">Join collaborative learning communities and study with peers</p>
            
            {/* Stats */}
            <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4 text-accent" />
                <span>{groups.length} Groups</span>
              </div>
              <div className="flex items-center gap-1">
                <Globe className="h-4 w-4 text-blue-500" />
                <span>Global Community</span>
              </div>
              <div className="flex items-center gap-1">
                <Shield className="h-4 w-4 text-green-500" />
                <span>Verified</span>
              </div>
            </div>
          </div>
        </div>
        </SlideUp>

        {/* Modern Study Groups Grid */}
        <StaggerContainer>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group, index) => (
            <FadeIn key={group.id}>
            <Card className="group card-modern border-0 bg-gradient-to-br from-card to-card/50 hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between mb-3">
                  <Badge variant="outline" className="bg-accent/10 text-accent border-accent/20">
                    {group.category}
                  </Badge>
                  {group.isJoined && (
                    <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0 shadow-lg">
                      <Zap className="h-3 w-3 mr-1" />
                      Joined
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg group-hover:text-accent transition-colors mb-2">{group.title}</CardTitle>
                <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">{group.description}</p>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Enhanced Group Stats */}
                <div className="grid grid-cols-2 gap-4 p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-accent" />
                    <span className="font-medium">
                      {group.memberCount}
                      {group.maxMembers && ` / ${group.maxMembers}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{group.lastActivity.toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Enhanced Progress Bar */}
                {group.maxMembers && (
                  <div className="space-y-2">
                    <div className="w-full bg-muted/50 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-accent to-accent/80 h-3 rounded-full transition-all duration-500 shadow-sm"
                        style={{ width: `${(group.memberCount / group.maxMembers) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground font-medium">
                      {group.maxMembers - group.memberCount} spots remaining
                    </p>
                  </div>
                )}

                {/* Enhanced Action Buttons */}
                <div className="flex gap-3 pt-2">
                  <a href={group.groupLink} target="_blank" rel="noopener noreferrer" className="flex-1">
                    <Button variant="outline" className="w-full bg-transparent hover:bg-accent/5 border-accent/20 hover:border-accent/40 transition-all hover:scale-105">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Visit Group
                    </Button>
                  </a>
                  <Button
                    onClick={() => toggleGroupMembership(group.id)}
                    variant={group.isJoined ? "secondary" : "default"}
                    className={`flex-1 transition-all hover:scale-105 ${
                      group.isJoined 
                        ? "bg-muted hover:bg-muted/80" 
                        : "bg-gradient-accent hover:opacity-90"
                    }`}
                    // disabled={!group.isJoined && group.maxMembers && group.memberCount >= group.maxMembers}
                  >
                    {group.isJoined ? (
                      <>
                        <Users className="h-4 w-4 mr-2" />
                        Leave
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Join
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
            </FadeIn>
          ))}
        </div>
        </StaggerContainer>

        {groups.length === 0 && (
          <FadeIn>
          <Card className="backdrop-blur-sm bg-card/50 border shadow-lg">
            <CardContent className="text-center py-16">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-gradient-accent rounded-full blur-2xl opacity-20 w-32 h-32 mx-auto"></div>
                <div className="relative bg-gradient-to-br from-muted/50 to-muted/30 rounded-full p-8 w-32 h-32 mx-auto flex items-center justify-center">
                  <Users className="h-16 w-16 text-muted-foreground" />
                </div>
              </div>
              
              <h3 className="text-2xl font-bold mb-4 text-gradient-accent">No study groups available</h3>
              <p className="text-muted-foreground mb-8 text-lg max-w-md mx-auto">
                Study groups will appear here when they become available. Check back soon for exciting learning communities!
              </p>
              <Link href="/dashboard">
                <Button className="bg-gradient-accent hover:opacity-90 transition-all hover:scale-105">
                  <Users className="h-4 w-4 mr-2" />
                  Return to Dashboard
                </Button>
              </Link>
            </CardContent>
          </Card>
          </FadeIn>
        )}
      </main>
    </div>
    </PageTransition>
  )
}
