"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { AdminProtectedRoute } from "@/components/auth/protected-route"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Modal, ModalHeader, ModalTitle, ModalFooter } from "@/components/ui/modal"
import { useModalState } from "@/hooks/use-modal-state"
import { DeleteAlert } from "@/components/ui/delete-alert"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { 
  Search, 
  Plus,
  MoreHorizontal, 
  Eye, 
  EyeOff,
  Edit, 
  Trash2, 
  Link as LinkIcon,
  ExternalLink,
  BookOpen,
  Video,
  FileText,
  Globe,
  Filter,
  ArrowUpDown,
  Copy,
  Share,
  Hash,
  Tag
} from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import toast from "react-hot-toast"
import Link from "next/link"
import { AdminAPI } from "@/lib/admin-api"

interface EducationalLink {
  id: string
  title: string
  description: string
  url: string
  category: string
  type: 'article' | 'video' | 'course' | 'tool' | 'website'
  tags: string[]
  isActive: boolean
  createdDate: Date
  lastUpdated: Date
  clickCount: number
  addedBy: string
}

type SortField = 'title' | 'category' | 'type' | 'createdDate' | 'clickCount'
type SortOrder = 'asc' | 'desc'
type FilterStatus = 'all' | 'active' | 'inactive'
type FilterType = 'all' | 'article' | 'video' | 'course' | 'tool' | 'website'

function LinksManagementContent() {
  const { user } = useAuth()
  const router = useRouter()

  const [links, setLinks] = useState<EducationalLink[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<SortField>('title')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [selectedLink, setSelectedLink] = useState<EducationalLink | null>(null)
  const create = useModalState()
  const edit = useModalState()
  const view = useModalState()
  const [newLink, setNewLink] = useState({
    title: '',
    description: '',
    url: '',
    category: '',
    type: 'article' as const,
    tags: [] as string[],
    tagInput: ''
  })

  // Fetch real data from API
  useEffect(() => {
    const fetchLinks = async () => {
      setIsLoading(true)
      try {
        const data = await AdminAPI.get('/api/admin/links');
        const formattedLinks: EducationalLink[] = data.links.map((link: any) => ({
          id: link.id,
          title: link.title,
          description: link.description,
          url: link.url,
          category: link.category,
          type: link.type,
          tags: link.tags ? link.tags.split(',').map((tag: string) => tag.trim()) : [],
          isActive: link.is_active,
          createdDate: new Date(link.created_at),
          lastUpdated: new Date(link.updated_at),
          clickCount: link.click_count || 0,
          addedBy: link.added_by || 'Admin'
        }));
        
        setLinks(formattedLinks)
      } catch (error) {
        toast.error("Failed to fetch educational links data.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchLinks()
  }, [router])



  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  const handleCreateLink = async () => {
    try {
      const result = await AdminAPI.post('/api/admin/links', {
        title: newLink.title,
        description: newLink.description,
        url: newLink.url,
        category: newLink.category,
        type: newLink.type,
        tags: newLink.tagInput,
        is_active: true
      })
      const link: EducationalLink = {
        id: result.id,
        title: result.title,
        description: result.description,
        url: result.url,
        category: result.category,
        type: result.type,
        tags: result.tags ? result.tags.split(',').map((tag: string) => tag.trim()) : [],
        isActive: result.is_active,
        createdDate: new Date(result.created_at),
        lastUpdated: new Date(result.updated_at),
        clickCount: 0,
        addedBy: result.added_by || user?.name || 'Admin'
      }
      
      setLinks([...links, link])
      create.close()
      setNewLink({
        title: '',
        description: '',
        url: '',
        category: '',
        type: 'article',
        tags: [],
        tagInput: ''
      })
      toast.success("Educational link has been created successfully.")
    } catch (error) {
      toast.error("Failed to create educational link.")
    }
  }

  const handleDeleteLink = async (linkId: string, linkTitle: string) => {
    try {
      await AdminAPI.delete(`/api/admin/links/${linkId}`)
      
      setLinks(links.filter(l => l.id !== linkId))
      toast.success(`Link ${linkTitle} has been deleted successfully`)
    } catch (error) {
      toast.error("Failed to delete educational link")
    }
  }

  const toggleLinkStatus = async (linkId: string) => {
    try {
      const link = links.find(l => l.id === linkId)
      if (!link) return
      
      const result = await AdminAPI.put(`/api/admin/links/${linkId}/toggle`, {
        is_active: !link.isActive
      })
      setLinks(links.map(l => 
        l.id === linkId ? { ...l, isActive: result.is_active } : l
      ))
      toast.success("Educational link status has been updated successfully.")
    } catch (error) {
      toast.error("Failed to update link status.")
    }
  }

  const copyLinkUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link URL has been copied to clipboard.")
    } catch (error) {
      toast.error("Failed to copy link URL.")
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'article': return <FileText className="h-4 w-4" />
      case 'video': return <Video className="h-4 w-4" />
      case 'course': return <BookOpen className="h-4 w-4" />
      case 'tool': return <LinkIcon className="h-4 w-4" />
      case 'website': return <Globe className="h-4 w-4" />
      default: return <LinkIcon className="h-4 w-4" />
    }
  }

  const filteredAndSortedLinks = useMemo(() => {
    let filtered = links.filter(link => {
      const matchesSearch = (link.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (link.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (link.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (link.tags || []).some(tag => (tag || '').toLowerCase().includes(searchTerm.toLowerCase()))
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'active' && link.isActive) ||
                           (filterStatus === 'inactive' && !link.isActive)
      const matchesType = filterType === 'all' || link.type === filterType
      const matchesCategory = filterCategory === 'all' || link.category === filterCategory
      
      return matchesSearch && matchesStatus && matchesType && matchesCategory
    })

    return filtered.sort((a, b) => {
      let aValue: any = a[sortField]
      let bValue: any = b[sortField]
      
      if (sortField === 'createdDate') {
        aValue = aValue.getTime()
        bValue = bValue.getTime()
      }
      
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase()
        bValue = bValue.toLowerCase()
      }
      
      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      }
    })
  }, [links, searchTerm, sortField, sortOrder, filterStatus, filterType, filterCategory])

  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(links.map(l => l.category))]
    return uniqueCategories
  }, [links])

  if (!user) {
    return (
      <div className="flex h-screen">
        <AdminSidebar />
        <div className="flex-1 flex flex-col">
          <AdminHeader />
          <main className="flex-1 p-6">
            <OptimizedSkeleton className="h-8 w-64 mb-6" />
            <div className="grid gap-4">
              <OptimizedSkeleton className="h-32" />
              <OptimizedSkeleton className="h-32" />
              <OptimizedSkeleton className="h-32" />
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="flex h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <AdminSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-7xl mx-auto space-y-6">
              <FadeIn>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">Educational Links</h1>
                    <p className="text-muted-foreground mt-2">
                      Manage and organize educational resources and links
                    </p>
                  </div>
                  <Button onClick={() => create.open()} className="gap-2 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-blue-500/30 transition-all duration-300">
                    <Plus className="h-4 w-4" />
                    Add Link
                  </Button>
                
                <Modal isOpen={create.isOpen} onClose={create.close} className="max-w-2xl bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-2xl backdrop-blur-sm">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/3 to-indigo-600/5 rounded-lg" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <div className="relative">
                        <ModalHeader className="space-y-4 pb-6">
                          <div className="flex items-center gap-4">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-100 via-blue-50 to-indigo-100 dark:from-blue-900/30 dark:via-blue-800/20 dark:to-indigo-900/30 shadow-lg">
                              <Plus className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <ModalTitle className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Add New Educational Link</ModalTitle>
                              <p className="text-sm text-muted-foreground mt-1">Share valuable educational resources with your users</p>
                            </div>
                          </div>
                        </ModalHeader>
                      </div>
                      <div className="space-y-6 relative z-50">
                        <div className="space-y-2">
                          <Label htmlFor="title" className="text-sm font-medium flex items-center gap-2">
                            <LinkIcon className="h-4 w-4 text-blue-500" />
                            Title
                          </Label>
                          <div className="relative">
                            <Input
                              id="title"
                              value={newLink.title}
                              onChange={(e) => setNewLink({...newLink, title: e.target.value})}
                              placeholder="Enter a compelling title for your link..."
                              className="pl-4 pr-4 py-3 bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 rounded-lg"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="url" className="text-sm font-medium flex items-center gap-2">
                            <Globe className="h-4 w-4 text-green-500" />
                            URL
                          </Label>
                          <div className="relative">
                            <Input
                              id="url"
                              value={newLink.url}
                              onChange={(e) => setNewLink({...newLink, url: e.target.value})}
                              placeholder="https://example.com"
                              className="pl-4 pr-4 py-3 bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-green-500/50 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 rounded-lg"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="description" className="text-sm font-medium flex items-center gap-2">
                            <FileText className="h-4 w-4 text-purple-500" />
                            Description
                          </Label>
                          <div className="relative">
                            <Textarea
                              id="description"
                              value={newLink.description}
                              onChange={(e) => setNewLink({...newLink, description: e.target.value})}
                              placeholder="Brief description of the link"
                              rows={4}
                              className="pl-4 pr-4 py-3 bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-purple-500/50 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 rounded-lg resize-none"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="category" className="text-sm font-medium flex items-center gap-2">
                            <Tag className="h-4 w-4 text-orange-500" />
                            Category
                          </Label>
                          <Select
                            value={newLink.category}
                            onValueChange={(value) => setNewLink({...newLink, category: value})}
                          >
                            <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-orange-500/50 focus:ring-2 focus:ring-orange-500/20 transition-all duration-200 rounded-lg">
                              <SelectValue placeholder="Choose a category..." />
                            </SelectTrigger>
                            <SelectContent className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                              <SelectItem value="Mathematics" className="hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 dark:hover:from-orange-900/30 dark:hover:to-orange-800/20 rounded-md">Mathematics</SelectItem>
                              <SelectItem value="Physics" className="hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 dark:hover:from-orange-900/30 dark:hover:to-orange-800/20 rounded-md">Physics</SelectItem>
                              <SelectItem value="Chemistry" className="hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 dark:hover:from-orange-900/30 dark:hover:to-orange-800/20 rounded-md">Chemistry</SelectItem>
                              <SelectItem value="Biology" className="hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 dark:hover:from-orange-900/30 dark:hover:to-orange-800/20 rounded-md">Biology</SelectItem>
                              <SelectItem value="General" className="hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 dark:hover:from-orange-900/30 dark:hover:to-orange-800/20 rounded-md">General</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="type" className="text-sm font-medium flex items-center gap-2">
                            <FileText className="h-4 w-4 text-green-500" />
                            Type
                          </Label>
                          <Select value={newLink.type} onValueChange={(value: any) => setNewLink({...newLink, type: value})}>
                            <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-green-500/50 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 rounded-lg">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                              <SelectItem value="article" className="hover:bg-gradient-to-r hover:from-green-100 hover:to-green-50 dark:hover:from-green-900/30 dark:hover:to-green-800/20 rounded-md">Article</SelectItem>
                              <SelectItem value="video" className="hover:bg-gradient-to-r hover:from-green-100 hover:to-green-50 dark:hover:from-green-900/30 dark:hover:to-green-800/20 rounded-md">Video</SelectItem>
                              <SelectItem value="course" className="hover:bg-gradient-to-r hover:from-green-100 hover:to-green-50 dark:hover:from-green-900/30 dark:hover:to-green-800/20 rounded-md">Course</SelectItem>
                              <SelectItem value="tool" className="hover:bg-gradient-to-r hover:from-green-100 hover:to-green-50 dark:hover:from-green-900/30 dark:hover:to-green-800/20 rounded-md">Tool</SelectItem>
                              <SelectItem value="website" className="hover:bg-gradient-to-r hover:from-green-100 hover:to-green-50 dark:hover:from-green-900/30 dark:hover:to-green-800/20 rounded-md">Website</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="tags" className="text-sm font-medium flex items-center gap-2">
                            <Hash className="h-4 w-4 text-pink-500" />
                            Tags
                          </Label>
                          <div className="relative">
                            <Input
                              id="tags"
                              value={newLink.tagInput}
                              onChange={(e) => setNewLink({...newLink, tagInput: e.target.value})}
                              placeholder="e.g., math, free, interactive"
                              className="pl-4 pr-4 py-3 bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-pink-500/50 focus:ring-2 focus:ring-pink-500/20 transition-all duration-200 rounded-lg"
                            />
                          </div>
                        </div>
                        <ModalFooter className="pt-4">
                          <Button 
                            onClick={handleCreateLink} 
                            className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-blue-500/30 transition-all duration-300 rounded-lg"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Link
                          </Button>
                        </ModalFooter>
                      </div>
                </Modal>
                </div>
              </FadeIn>

              <SlideUp delay={0.2}>
                <Card className="border-2 border-border/50 bg-gradient-to-br from-background via-background to-muted/20 shadow-xl hover:shadow-2xl transition-all duration-300">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">Search & Filter</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="search" className="text-sm font-medium flex items-center gap-2">
                          <Search className="h-4 w-4 text-blue-500" />
                          Search
                        </Label>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="search"
                            placeholder="Search links, categories, or tags..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 rounded-lg"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="category-filter" className="text-sm font-medium flex items-center gap-2">
                          <Filter className="h-4 w-4 text-orange-500" />
                          Category
                        </Label>
                        <Select value={filterCategory} onValueChange={setFilterCategory}>
                          <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-orange-500/50 focus:ring-2 focus:ring-orange-500/20 transition-all duration-200 rounded-lg">
                            <SelectValue placeholder="All Categories" />
                          </SelectTrigger>
                          <SelectContent className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                            <SelectItem value="all" className="hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 dark:hover:from-orange-900/30 dark:hover:to-orange-800/20 rounded-md">All Categories</SelectItem>
                            {categories.map(category => (
                              <SelectItem key={category} value={category} className="hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 dark:hover:from-orange-900/30 dark:hover:to-orange-800/20 rounded-md">{category}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="status-filter" className="text-sm font-medium flex items-center gap-2">
                          <Eye className="h-4 w-4 text-purple-500" />
                          Status
                        </Label>
                        <Select value={filterStatus} onValueChange={(value: FilterStatus) => setFilterStatus(value)}>
                          <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-purple-500/50 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200 rounded-lg">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                            <SelectItem value="all" className="hover:bg-gradient-to-r hover:from-purple-100 hover:to-purple-50 dark:hover:from-purple-900/30 dark:hover:to-purple-800/20 rounded-md">All Status</SelectItem>
                            <SelectItem value="active" className="hover:bg-gradient-to-r hover:from-purple-100 hover:to-purple-50 dark:hover:from-purple-900/30 dark:hover:to-purple-800/20 rounded-md">Active</SelectItem>
                            <SelectItem value="inactive" className="hover:bg-gradient-to-r hover:from-purple-100 hover:to-purple-50 dark:hover:from-purple-900/30 dark:hover:to-purple-800/20 rounded-md">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="type-filter" className="text-sm font-medium flex items-center gap-2">
                          <FileText className="h-4 w-4 text-indigo-500" />
                          Type
                        </Label>
                        <Select value={filterType} onValueChange={(value: FilterType) => setFilterType(value)}>
                          <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200 rounded-lg">
                            <SelectValue placeholder="All Types" />
                          </SelectTrigger>
                          <SelectContent className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                            <SelectItem value="all" className="hover:bg-gradient-to-r hover:from-indigo-100 hover:to-indigo-50 dark:hover:from-indigo-900/30 dark:hover:to-indigo-800/20 rounded-md">All Types</SelectItem>
                            <SelectItem value="article" className="hover:bg-gradient-to-r hover:from-indigo-100 hover:to-indigo-50 dark:hover:from-indigo-900/30 dark:hover:to-indigo-800/20 rounded-md">Article</SelectItem>
                            <SelectItem value="video" className="hover:bg-gradient-to-r hover:from-indigo-100 hover:to-indigo-50 dark:hover:from-indigo-900/30 dark:hover:to-indigo-800/20 rounded-md">Video</SelectItem>
                            <SelectItem value="course" className="hover:bg-gradient-to-r hover:from-indigo-100 hover:to-indigo-50 dark:hover:from-indigo-900/30 dark:hover:to-indigo-800/20 rounded-md">Course</SelectItem>
                            <SelectItem value="tool" className="hover:bg-gradient-to-r hover:from-indigo-100 hover:to-indigo-50 dark:hover:from-indigo-900/30 dark:hover:to-indigo-800/20 rounded-md">Tool</SelectItem>
                            <SelectItem value="website" className="hover:bg-gradient-to-r hover:from-indigo-100 hover:to-indigo-50 dark:hover:from-indigo-900/30 dark:hover:to-indigo-800/20 rounded-md">Website</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </SlideUp>

              <SlideUp delay={0.4}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                  <CardHeader className="relative">
                    <CardTitle className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                        <LinkIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                        Educational Links ({filteredAndSortedLinks.length})
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="relative">
                    {isLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <OptimizedSkeleton key={i} className="h-24" />
                        ))}
                      </div>
                    ) : filteredAndSortedLinks.length === 0 ? (
                      <div className="text-center py-12">
                        <LinkIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No educational links found</h3>
                        <p className="text-muted-foreground mb-4">
                          {searchTerm || filterStatus !== 'all' || filterType !== 'all' || filterCategory !== 'all'
                            ? "Try adjusting your search or filters"
                            : "Add your first educational link to get started"}
                        </p>
                        <Button onClick={() => create.open()}>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Link
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse" style={{tableLayout: 'fixed'}}>
                          <thead className="border-b">
                            <tr className="flex w-full">
                              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '30%'}} onClick={() => handleSort('title')}>
                                <div className="flex items-center gap-2">
                                  Title
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '15%'}} onClick={() => handleSort('category')}>
                                <div className="flex items-center gap-2">
                                  Category
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '15%'}} onClick={() => handleSort('type')}>
                                <div className="flex items-center gap-2">
                                  Type
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('clickCount')}>
                                <div className="flex items-center justify-center gap-2">
                                  Clicks
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                                <div className="flex items-center justify-center gap-2">
                                  Status
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '20%'}}>
                                <div className="flex items-center justify-center gap-2">
                                  Actions
                                </div>
                              </th>
                            </tr>
                          </thead>
                          <StaggerContainer>
                            <tbody className="w-full flex flex-1 flex-col">
                              {filteredAndSortedLinks.map((link, index) => (
                                <FadeIn key={link.id} delay={0.6 + index * 0.05} className="w-full">
                                  <tr className="border-b transition-colors hover:bg-muted/50 flex w-full">
                                    <td className="p-4 align-middle" style={{flexBasis: '30%'}}>
                                      <div className="space-y-1">
                                        <div className="font-medium">
                                          {(link.title?.length || 0) > 40 ? `${link.title?.substring(0, 40)}...` : (link.title || 'N/A')}
                                        </div>
                                        <div className="text-sm text-muted-foreground truncate">
                                          {(link.description?.length || 0) > 50 ? `${link.description?.substring(0, 50)}...` : (link.description || 'No description')}
                                        </div>
                                        {link.tags && link.tags.length > 0 && (
                                          <div className="flex flex-wrap gap-1 mt-1">
                                            {link.tags.slice(0, 2).map((tag, tagIndex) => (
                                              <Badge key={tagIndex} variant="outline" className="text-xs px-2 py-0">
                                                {tag}
                                              </Badge>
                                            ))}
                                            {link.tags.length > 2 && (
                                              <Badge variant="outline" className="text-xs px-2 py-0">+{link.tags.length - 2}</Badge>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </td>
                                    <td className="p-4 align-middle" style={{flexBasis: '15%'}}>
                                      <div className="flex items-center gap-2">
                                        <BookOpen className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                        <span className="text-sm">{link.category || 'N/A'}</span>
                                      </div>
                                    </td>
                                    <td className="p-4 align-middle" style={{flexBasis: '15%'}}>
                                      <div className="flex items-center gap-2">
                                        {getTypeIcon(link.type)}
                                        <span className="text-sm capitalize">{link.type || 'N/A'}</span>
                                      </div>
                                    </td>
                                    <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                      <span className="text-sm font-medium">{link.clickCount || 0}</span>
                                    </td>
                                    <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                      <Badge 
                                        variant={link.isActive ? "default" : "secondary"}
                                        className={link.isActive 
                                          ? "bg-gradient-to-r from-green-500 to-emerald-500 text-white" 
                                          : "bg-gradient-to-r from-gray-500 to-gray-600 text-gray-100"
                                        }
                                      >
                                        {link.isActive ? "Active" : "Inactive"}
                                      </Badge>
                                    </td>
                                    <td className="p-4 align-middle" style={{flexBasis: '20%'}}>
                                      <div className="flex items-center justify-center gap-2">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => typeof window !== 'undefined' && window.open(link.url, '_blank')}
                                          className="h-8 w-8 p-0 hover:bg-blue-100 dark:hover:bg-blue-900/20"
                                        >
                                          <ExternalLink className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => copyLinkUrl(link.url)}
                                          className="h-8 w-8 p-0 hover:bg-green-100 dark:hover:bg-green-900/20"
                                        >
                                          <Copy className="h-4 w-4" />
                                        </Button>
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-purple-100 dark:hover:bg-purple-900/20">
                                              <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent align="end" className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                                            <DropdownMenuItem onClick={() => {
                                              setSelectedLink(link)
                                              view.open()
                                            }} className="hover:bg-gradient-to-r hover:from-purple-100 hover:to-purple-50 dark:hover:from-purple-900/30 dark:hover:to-purple-800/20 transition-all duration-200">
                                              <Eye className="h-4 w-4 mr-2" />
                                              View Details
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => {
                                              setSelectedLink(link)
                                              edit.open()
                                            }} className="hover:bg-gradient-to-r hover:from-blue-100 hover:to-blue-50 dark:hover:from-blue-900/30 dark:hover:to-blue-800/20 transition-all duration-200">
                                              <Edit className="h-4 w-4 mr-2" />
                                              Edit Link
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => toggleLinkStatus(link.id)} className="hover:bg-gradient-to-r hover:from-green-100 hover:to-green-50 dark:hover:from-green-900/30 dark:hover:to-green-800/20 transition-all duration-200">
                                               {link.isActive ? (
                                                 <>
                                                   <EyeOff className="h-4 w-4 mr-2" />
                                                   Deactivate
                                                 </>
                                               ) : (
                                                 <>
                                                   <Eye className="h-4 w-4 mr-2" />
                                                   Activate
                                                 </>
                                               )}
                                             </DropdownMenuItem>
                                             <Separator />
                                             <DeleteAlert
                                               onConfirm={() => handleDeleteLink(link.id, link.title)}
                                               title="Delete Link"
                                                description={`Are you sure you want to delete link ${link.title}? This action cannot be undone.`}
                                               trigger={
                                                 <DropdownMenuItem
                                                   className="text-destructive focus:text-destructive hover:bg-gradient-to-r hover:from-red-100 hover:to-red-50 dark:hover:from-red-900/30 dark:hover:to-red-800/20 transition-all duration-200"
                                                   onSelect={(e) => e.preventDefault()}
                                                 >
                                                   <Trash2 className="h-4 w-4 mr-2" />
                                                   Delete Link
                                                 </DropdownMenuItem>
                                               }
                                             />
                                           </DropdownMenuContent>
                                         </DropdownMenu>
                                       </div>
                                     </td>
                                   </tr>
                                 </FadeIn>
                               ))}
                             </tbody>
                           </StaggerContainer>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </SlideUp>
            </div>
          </main>
        </div>
      </div>

      {/* View Link Modal */}
      <Modal isOpen={view.isOpen} onClose={view.close} className="max-w-2xl">
        <ModalHeader>
          <ModalTitle>Link Details</ModalTitle>
        </ModalHeader>
          {selectedLink && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Title</Label>
                  <p className="text-sm font-medium">{selectedLink.title}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Category</Label>
                  <p className="text-sm">{selectedLink.category}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Type</Label>
                  <div className="flex items-center gap-2">
                    {getTypeIcon(selectedLink.type)}
                    <span className="text-sm capitalize">{selectedLink.type}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                  <Badge variant={selectedLink.isActive ? "default" : "secondary"} className="w-fit">
                    {selectedLink.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Click Count</Label>
                  <p className="text-sm">{selectedLink.clickCount}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Added By</Label>
                  <p className="text-sm">{selectedLink.addedBy}</p>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                <p className="text-sm mt-1">{selectedLink.description}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">URL</Label>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-sm font-mono bg-muted px-2 py-1 rounded flex-1 truncate">{selectedLink.url}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => typeof window !== 'undefined' && window.open(selectedLink.url, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Tags</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {selectedLink.tags.map(tag => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Created Date</Label>
                  <p className="text-sm">{selectedLink.createdDate.toLocaleDateString()}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Last Updated</Label>
                  <p className="text-sm">{selectedLink.lastUpdated.toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          )}
      </Modal>
    </PageTransition>
  )
}

export default function LinksManagement() {
  return (
    <AdminProtectedRoute>
      <LinksManagementContent />
    </AdminProtectedRoute>
  )
}