"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { StudentHeader } from "@/components/layout/student-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, ExternalLink, Link2, BookOpen, FileText, Video, Users, Sparkles, Globe, Shield, Zap } from "lucide-react"
import Link from "next/link"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { userSafeGet, handleApiError, type LinksData } from "@/lib/user-safe-api"

interface ImportantLink {
  id: string
  title: string
  url: string
  category: string
  description?: string
  imageUrl?: string
}

export default function LinksPage() {
  const { user, userRole, loading } = useAuth()
  const router = useRouter()
  const [links, setLinks] = useState<ImportantLink[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [activeCategory, setActiveCategory] = useState("all")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!loading && (!user)) {
      router.push("/login")
      return
    }

    if (user) {
      fetchLinks()
    }
  }, [user, userRole, loading, router])

  const fetchLinks = async () => {
    try {
      // Use UserSafeApiRequest for secure API call
      const response = await userSafeGet<LinksData>('/api/links')
      
      if (!response.success) {
        handleApiError(response.error || 'Failed to fetch links', router)
        throw new Error(response.error || 'Failed to fetch links')
      }

      const fetchedLinks = response.data?.links || [];
      
      setLinks(fetchedLinks);

      // Extract unique categories
      const uniqueCategories = Array.from(new Set(fetchedLinks.map((link: ImportantLink) => link.category))) as string[]
      setCategories(uniqueCategories)
    } catch (error) {
      console.error("Error fetching links:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case "official resources":
        return <FileText className="h-5 w-5" />
      case "study materials":
        return <BookOpen className="h-5 w-5" />
      case "video resources":
        return <Video className="h-5 w-5" />
      case "practice tests":
        return <FileText className="h-5 w-5" />
      case "community":
        return <Users className="h-5 w-5" />
      default:
        return <Link2 className="h-5 w-5" />
    }
  }

  const getFilteredLinks = () => {
    if (activeCategory === "all") {
      return links
    }
    return links.filter((link) => link.category === activeCategory)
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
          <div className="absolute top-1/4 -left-1/4 w-96 h-96 bg-gradient-accent rounded-full blur-3xl opacity-5 animate-pulse"></div>
          <div className="absolute bottom-1/4 -right-1/4 w-96 h-96 bg-gradient-primary rounded-full blur-3xl opacity-5 animate-pulse" style={{animationDelay: '2s'}}></div>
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
                <Link2 className="relative h-8 w-8 text-white" />
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground via-accent to-foreground bg-clip-text text-transparent">
                Important Links
              </h1>
              <Sparkles className="h-6 w-6 text-accent animate-pulse" />
            </div>
            <p className="text-muted-foreground text-lg">Curated resources to support your learning journey</p>
            
            {/* Stats */}
            <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Link2 className="h-4 w-4 text-accent" />
                <span>{links.length} Resources</span>
              </div>
              <div className="flex items-center gap-1">
                <Globe className="h-4 w-4 text-blue-500" />
                <span>Verified Links</span>
              </div>
              <div className="flex items-center gap-1">
                <Shield className="h-4 w-4 text-green-500" />
                <span>Trusted Sources</span>
              </div>
            </div>
            </div>
          </div>
        </SlideUp>

        {/* Modern Enhanced Category Tabs */}
        <SlideUp delay={0.1}>
          <Tabs value={activeCategory} onValueChange={setActiveCategory} className="mb-8">
            {/* Custom Modern Tab List */}
            <div className="relative mb-8">
              {/* Background Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-primary/10 to-accent/10 rounded-2xl blur-xl opacity-50"></div>
              
              {/* Main Tab Container */}
               <div className="relative bg-card/80 backdrop-blur-xl border border-border/30 rounded-2xl p-2 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
                  {/* All Links Tab */}
                  <button
                    onClick={() => setActiveCategory("all")}
                    className={`group relative flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium text-sm tab-glow tab-hover-scale tab-responsive transition-all duration-300 overflow-hidden ${
                      activeCategory === "all"
                        ? "bg-gradient-to-r from-accent via-primary to-accent text-white shadow-lg scale-105 tab-active-glow"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50 tab-glass"
                    }`}
                  >
                    {/* Active Tab Glow */}
                    {activeCategory === "all" && (
                      <div className="absolute inset-0 bg-gradient-to-r from-accent/20 via-primary/20 to-accent/20 rounded-xl blur-sm"></div>
                    )}
                    
                    {/* Tab Content */}
                    <div className="relative flex items-center gap-2">
                      <Zap className={`h-4 w-4 transition-all duration-300 ${
                        activeCategory === "all" ? "text-white" : "text-accent group-hover:text-accent"
                      }`} />
                      <span className="font-semibold">All Links</span>
                      <Badge variant="secondary" className={`ml-1 text-xs ${
                        activeCategory === "all" 
                          ? "bg-white/20 text-white border-white/30" 
                          : "bg-accent/10 text-accent border-accent/20"
                      }`}>
                        {links.length}
                      </Badge>
                    </div>
                  </button>
                  
                  {/* Category Tabs */}
                  {categories.slice(0, 5).map((category) => {
                    const categoryLinks = links.filter(link => link.category === category);
                    return (
                      <button
                        key={category}
                        onClick={() => setActiveCategory(category)}
                        className={`group relative flex items-center justify-center gap-2 px-3 py-3 rounded-xl font-medium text-sm tab-glow tab-hover-scale tab-responsive transition-all duration-300 overflow-hidden ${
                          activeCategory === category
                            ? "bg-gradient-to-r from-primary via-accent to-primary text-white shadow-lg scale-105 tab-active-glow"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50 tab-glass"
                        }`}
                      >
                        {/* Active Tab Glow */}
                        {activeCategory === category && (
                          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20 rounded-xl blur-sm"></div>
                        )}
                        
                        {/* Tab Content */}
                        <div className="relative flex items-center gap-1.5">
                          <span className={`transition-all duration-300 ${
                            activeCategory === category ? "text-white" : "text-primary group-hover:text-primary"
                          }`}>
                            {getCategoryIcon(category)}
                          </span>
                          <span className="font-medium text-xs lg:text-sm truncate max-w-20 lg:max-w-none">
                            {category}
                          </span>
                          <Badge variant="secondary" className={`ml-1 text-xs ${
                            activeCategory === category 
                              ? "bg-white/20 text-white border-white/30" 
                              : "bg-primary/10 text-primary border-primary/20"
                          }`}>
                            {categoryLinks.length}
                          </Badge>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              
              {/* Bottom Accent Line */}
               <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1/3 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent opacity-50 animate-pulse"></div>
               
               {/* Corner Decorations */}
               <div className="absolute top-2 left-2 w-2 h-2 bg-accent/30 rounded-full animate-pulse"></div>
               <div className="absolute top-2 right-2 w-2 h-2 bg-primary/30 rounded-full animate-pulse" style={{animationDelay: '1s'}}></div>
            </div>

            <TabsContent value={activeCategory} className="mt-8 tab-content-fade">
              {getFilteredLinks().length > 0 ? (
                <StaggerContainer>
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {getFilteredLinks().map((link, index) => (
                      <SlideUp key={link.id} delay={index * 0.05}>
                        <Card className="group card-modern border-0 bg-gradient-to-br from-card to-card/50 hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]">
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="p-2 bg-accent/10 rounded-lg">
                            {getCategoryIcon(link.category)}
                          </div>
                          <Badge variant="outline" className="bg-accent/10 text-accent border-accent/20 text-xs">
                            {link.category}
                          </Badge>
                        </div>
                        <div className="p-2 bg-muted/30 rounded-lg group-hover:bg-accent/20 transition-all">
                          <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-accent transition-colors" />
                        </div>
                      </div>
                      <CardTitle className="text-lg group-hover:text-accent transition-colors mb-2">{link.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {link.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{link.description}</p>
                      )}
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className="block">
                        <Button className="w-full bg-gradient-accent hover:opacity-90 transition-all hover:scale-105 border-0 text-white shadow-lg">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Visit Link
                        </Button>
                      </a>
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
                    <div className="absolute inset-0 bg-gradient-accent rounded-full blur-2xl opacity-20 w-32 h-32 mx-auto"></div>
                    <div className="relative bg-gradient-to-br from-muted/50 to-muted/30 rounded-full p-8 w-32 h-32 mx-auto flex items-center justify-center">
                      <Link2 className="h-16 w-16 text-muted-foreground" />
                    </div>
                  </div>
                  
                  <h3 className="text-2xl font-bold mb-4 text-gradient-accent">No links in this category</h3>
                  <p className="text-muted-foreground text-lg max-w-md mx-auto">
                    Check other categories or browse all available links to discover valuable resources.
                  </p>
                </CardContent>
                  </Card>
                </FadeIn>
              )}
            </TabsContent>
          </Tabs>
        </SlideUp>
        </main>
      </div>
    </PageTransition>
  )
}
