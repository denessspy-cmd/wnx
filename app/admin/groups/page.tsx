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
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DeleteAlert } from "@/components/ui/delete-alert"

import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { 
  Search, 
  Plus,
  MoreHorizontal, 
  Eye, 
  Edit, 
  Trash2, 
  Users,
  MessageSquare,
  Calendar,
  BookOpen,
  UserPlus,
  UserMinus,
  Filter,
  ArrowUpDown
} from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import toast from "react-hot-toast"
import { AdminAPI } from "@/lib/admin-api"
import Link from "next/link"

interface StudyGroup {
  id: string
  name: string
  description: string
  course: string
  instructor: string
  members: number
  maxMembers: number
  createdDate: Date
  isActive: boolean
  meetingSchedule: string
}

type SortField = 'name' | 'course' | 'instructor' | 'members' | 'createdDate'
type SortOrder = 'asc' | 'desc'
type FilterStatus = 'all' | 'active' | 'inactive'

function GroupsManagementContent() {
  const { user } = useAuth()
  const router = useRouter()

  const [groups, setGroups] = useState<StudyGroup[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterCourse, setFilterCourse] = useState<string>('all')
  const [selectedGroup, setSelectedGroup] = useState<StudyGroup | null>(null)
  const createGroup = useModalState()
  const editGroup = useModalState()
  const viewGroup = useModalState()
  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    course: '',
    instructor: '',
    maxMembers: 20,
    meetingSchedule: ''
  })
  const [editGroupData, setEditGroupData] = useState({
    name: '',
    description: '',
    course: '',
    instructor: '',
    maxMembers: 20,
    meetingSchedule: ''
  })

  // Fetch real data from API
  useEffect(() => {
    const fetchGroups = async () => {
      setIsLoading(true)
      try {
        const data = await AdminAPI.get('/api/admin/groups')
        
        // Validate API response structure
        if (!data || !Array.isArray(data.groups)) {
          throw new Error('Invalid API response structure')
        }
        
        const formattedGroups: StudyGroup[] = data.groups.map((group: any) => {
          // Validate required fields from API response
          if (!group.id || !group.title) {
            console.warn('Group missing required fields:', group)
          }
          
          return {
            id: group.id || '',
            name: group.title || 'Untitled Group',
            description: group.description || '',
            course: group.category || 'No Category',
            instructor: 'Admin', // API doesn't provide instructor, using default
            members: group.memberCount || 0,
            maxMembers: group.maxMembers || 50,
            createdDate: group.createdDate ? new Date(group.createdDate) : new Date(),
            isActive: Boolean(group.isActive),
            meetingSchedule: 'TBD' // API doesn't provide meeting schedule, using default
          }
        })
        
        console.log('Formatted groups:', formattedGroups)

        setGroups(formattedGroups)
      } catch (error) {
        console.error('Error fetching groups:', error)
        // AdminAPI handles 401 errors and redirects automatically
        toast.error("Error loading groups: Failed to load study groups. Please check the console for details.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchGroups()
  }, [router])



  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  const handleCreateGroup = async () => {
    try {
      // Validate form data before sending
      if (!newGroup.name.trim()) {
        toast.error("Validation Error: Group name is required.")
        return
      }
      
      if (newGroup.maxMembers < 1 || newGroup.maxMembers > 100) {
        toast.error("Validation Error: Max members must be between 1 and 100.")
        return
      }
      
      // Transform frontend data to match API structure
      const apiData = {
        title: newGroup.name.trim(),
        description: newGroup.description.trim(),
        category: newGroup.course.trim(),
        maxMembers: newGroup.maxMembers,
        groupLink: newGroup.meetingSchedule.trim() // Using meetingSchedule as groupLink for now
      }
      
      const result = await AdminAPI.post('/api/admin/groups', apiData)
      
      // Validate API response
      if (!result || !result.group) {
        throw new Error('Invalid API response')
      }
      
      // Transform API response to match frontend structure
      const group: StudyGroup = {
        id: result.group.id,
        name: result.group.title || 'Untitled Group',
        description: result.group.description || '',
        course: result.group.category || 'No Category',
        instructor: 'Admin', // API doesn't provide instructor
        members: result.group.memberCount || 0,
        maxMembers: result.group.maxMembers || 50,
        createdDate: result.group.createdDate ? new Date(result.group.createdDate) : new Date(),
        isActive: Boolean(result.group.isActive),
        meetingSchedule: result.group.groupLink || 'TBD'
      }
      
      setGroups([...groups, group])
      createGroup.close()
      setNewGroup({
        name: '',
        description: '',
        course: '',
        instructor: '',
        maxMembers: 20,
        meetingSchedule: ''
      })
      toast.success("Group created: Study group has been created successfully.")
    } catch (error) {
      console.error('Error creating group:', error)
      toast.error("Error creating group: Failed to create study group. Please check the console for details.")
    }
  }

  const handleDeleteGroup = async (groupId: string, groupName: string) => {
    try {
      // Validate group ID
      if (!groupId || typeof groupId !== 'string') {
        throw new Error('Invalid group ID')
      }
      
      // API expects query parameter for DELETE
      await AdminAPI.delete(`/api/admin/groups?id=${encodeURIComponent(groupId)}`)
      
      // AdminAPI handles 401 errors and redirects automatically
      setGroups(groups.filter(g => g.id !== groupId))
      toast.success(`Group ${groupName} has been deleted successfully`)
    } catch (error) {
      console.error('Error deleting group:', error)
      toast.error("Failed to delete group. Please try again.")
    }
  }

  const toggleGroupStatus = async (groupId: string) => {
    try {
      const group = groups.find(g => g.id === groupId)
      if (!group) {
        throw new Error('Group not found')
      }
      
      // Validate group ID
      if (!groupId || typeof groupId !== 'string') {
        throw new Error('Invalid group ID')
      }
      
      // API expects 'is_active' field and group ID in body
      const updateData = {
        id: groupId,
        is_active: !group.isActive
      }
      
      const result = await AdminAPI.put('/api/admin/groups', updateData)
      
      // Validate API response
      if (!result || !result.group) {
        throw new Error('Invalid API response')
      }
      
      // Update local state with validated response
      setGroups(groups.map(g => 
        g.id === groupId ? { ...g, isActive: Boolean(result.group.isActive) } : g
      ))
      toast.success("Group status updated: Study group status has been updated successfully.")
    } catch (error) {
      console.error('Error updating group status:', error)
      toast.error("Error updating group: Failed to update group status. Please check the console for details.")
    }
  }

  const openEditDialog = (group: StudyGroup) => {
    setSelectedGroup(group)
    setEditGroupData({
      name: group.name || '',
      description: group.description || '',
      course: group.course || '',
      instructor: group.instructor || '',
      maxMembers: group.maxMembers || 20,
      meetingSchedule: group.meetingSchedule || ''
    })
    editGroup.open()
  }

  const handleUpdateGroup = async () => {
    if (!selectedGroup || isUpdating) return
    
    setIsUpdating(true)
    try {
      // Validate form data
      if (!editGroupData.name?.trim()) {
        throw new Error('Group name is required')
      }
      
      if (editGroupData.maxMembers < 1 || editGroupData.maxMembers > 100) {
        throw new Error('Max members must be between 1 and 100')
      }
      
      // Transform frontend data to match API structure
      const updateData = {
        id: selectedGroup.id,
        title: editGroupData.name,
      description: editGroupData.description || '',
      category: editGroupData.course || '',
      instructor: editGroupData.instructor || '',
      max_members: editGroupData.maxMembers,
      meeting_schedule: editGroupData.meetingSchedule || ''
      }
      
      const result = await AdminAPI.put('/api/admin/groups', updateData)
      
      // Validate API response
      if (!result || !result.group) {
        throw new Error('Invalid API response')
      }
      
      // Transform response to match frontend structure
      const updatedGroup: StudyGroup = {
        id: result.group.id || selectedGroup.id,
        name: result.group.title || editGroupData.name,
        description: result.group.description || '',
        course: result.group.category || '',
        instructor: result.group.instructor || 'N/A',
        members: result.group.member_count || selectedGroup.members || 0,
        maxMembers: result.group.max_members || editGroupData.maxMembers,
        createdDate: selectedGroup.createdDate,
        isActive: Boolean(result.group.is_active ?? selectedGroup.isActive),
        meetingSchedule: result.group.meeting_schedule || 'TBD'
      }
      
      // Update local state
      setGroups(groups.map(g => g.id === selectedGroup.id ? updatedGroup : g))
      editGroup.close()
      setSelectedGroup(null)
      
      toast.success("Group updated: Study group has been updated successfully.")
    } catch (error) {
      console.error('Error updating group:', error)
      toast.error(`Error updating group: ${error instanceof Error ? error.message : "Failed to update group. Please check the console for details."}`)
    } finally {
      setIsUpdating(false)
    }
  }

  // console.log(groups)
  const filteredAndSortedGroups = useMemo(() => {
    let filtered = groups.filter(group => {
      const matchesSearch = (group.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                           (group.course?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                           (group.instructor?.toLowerCase() || '').includes(searchTerm.toLowerCase())
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'active' && group.isActive) ||
                           (filterStatus === 'inactive' && !group.isActive)
      const matchesCourse = filterCourse === 'all' || group.course === filterCourse
      
      return matchesSearch && matchesStatus && matchesCourse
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
  }, [groups, searchTerm, sortField, sortOrder, filterStatus, filterCourse])

  const courses = useMemo(() => {
    const uniqueCourses = [...new Set(groups.map(g => g.course))]
    return uniqueCourses
  }, [groups])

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
                    <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                      Study Groups
                    </h1>
                    <p className="text-muted-foreground mt-2">
                      Manage and organize study groups for collaborative learning
                    </p>
                  </div>
                  <Button 
                    onClick={createGroup.open}
                    className="gap-2 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    <Plus className="h-4 w-4" />
                    Create Group
                  </Button>
                  
                  <Modal 
                     isOpen={createGroup.isOpen}
        onClose={createGroup.close}
                     className="max-w-sm bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl relative overflow-hidden"
                   >
                     <div className="absolute inset-0 bg-gradient-to-br from-blue-500/3 via-transparent to-purple-600/3" />
                     <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                     <ModalHeader className="relative pb-3">
                       <ModalTitle className="text-lg font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                         Create New Group
                       </ModalTitle>
                     </ModalHeader>
                      <div className="space-y-3 px-1">
                        <div>
                          <Label htmlFor="name" className="text-xs font-semibold text-muted-foreground block mb-1">Group Name</Label>
                          <Input
                            id="name"
                            value={newGroup.name}
                            onChange={(e) => setNewGroup({...newGroup, name: e.target.value})}
                            placeholder="Enter group name"
                            className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                          />
                        </div>
                        <div>
                          <Label htmlFor="description" className="text-xs font-semibold text-muted-foreground block mb-1">Description</Label>
                          <Textarea
                            id="description"
                            value={newGroup.description}
                            onChange={(e) => setNewGroup({...newGroup, description: e.target.value})}
                            placeholder="Enter group description"
                            className="text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200 resize-none"
                            rows={2}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="course" className="text-xs font-semibold text-muted-foreground block mb-1">Course</Label>
                            <Input
                              id="course"
                              value={newGroup.course}
                              onChange={(e) => setNewGroup({...newGroup, course: e.target.value})}
                              placeholder="Course name"
                              className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                            />
                          </div>
                          <div>
                            <Label htmlFor="maxMembers" className="text-xs font-semibold text-muted-foreground block mb-1">Max Members</Label>
                            <Input
                              id="maxMembers"
                              type="number"
                              value={newGroup.maxMembers}
                              onChange={(e) => setNewGroup({...newGroup, maxMembers: parseInt(e.target.value) || 20})}
                              placeholder="20"
                              className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="instructor" className="text-xs font-semibold text-muted-foreground block mb-1">Instructor</Label>
                          <Input
                            id="instructor"
                            value={newGroup.instructor}
                            onChange={(e) => setNewGroup({...newGroup, instructor: e.target.value})}
                            placeholder="Instructor name"
                            className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                          />
                        </div>
                        <div>
                          <Label htmlFor="schedule" className="text-xs font-semibold text-muted-foreground block mb-1">Meeting Schedule</Label>
                          <Input
                            id="schedule"
                            value={newGroup.meetingSchedule}
                            onChange={(e) => setNewGroup({...newGroup, meetingSchedule: e.target.value})}
                            placeholder="e.g. Sunday 2:00 PM"
                            className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                          />
                        </div>
                        <div className="flex gap-2 pt-3">
                          <Button onClick={handleCreateGroup} className="flex-1 h-8 text-sm bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white transition-all duration-300">
                            Create Group
                          </Button>
                          <Button
                            variant="outline"
                            onClick={createGroup.close}
                            className="flex-1 h-8 text-sm hover:bg-muted/50 transition-colors"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </Modal>
                </div>
              </FadeIn>

              <SlideUp delay={0.2}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                  <CardHeader className="relative">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                        <Input
                          placeholder="Search groups, courses, or instructors..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10 bg-gradient-to-r from-background to-muted/10 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Select value={filterStatus} onValueChange={(value: FilterStatus) => setFilterStatus(value)}>
                          <SelectTrigger className="w-32 bg-gradient-to-r from-background to-muted/10 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={filterCourse} onValueChange={setFilterCourse}>
                          <SelectTrigger className="w-40 bg-gradient-to-r from-background to-muted/10 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300">
                            <SelectValue placeholder="All Courses" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Courses</SelectItem>
                            {courses.map(course => (
                              <SelectItem key={course} value={course}>{course}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              </SlideUp>

              <SlideUp delay={0.4}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                  <CardHeader className="relative">
                    <CardTitle className="flex items-center gap-2 text-xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                      <MessageSquare className="h-5 w-5 text-blue-600" />
                      Study Groups ({filteredAndSortedGroups.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="relative">
                    {isLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <OptimizedSkeleton key={i} className="h-24" />
                        ))}
                      </div>
                    ) : filteredAndSortedGroups.length === 0 ? (
                      <div className="text-center py-12">
                        <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No study groups found</h3>
                        <p className="text-muted-foreground mb-4">
                          {searchTerm || filterStatus !== 'all' || filterCourse !== 'all'
                            ? "Try adjusting your search or filters"
                            : "Create your first study group to get started"}
                        </p>
                        <Button onClick={() => createGroup.open()}>
                          <Plus className="h-4 w-4 mr-2" />
                          Create Group
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse" style={{tableLayout: 'fixed'}}>
                          <thead className="border-b">
                            <tr className="flex w-full">
                              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '25%'}} onClick={() => handleSort('name')}>
                                <div className="flex items-center gap-2">
                                  Group Name
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '20%'}} onClick={() => handleSort('course')}>
                                <div className="flex items-center gap-2">
                                  Course
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '20%'}} onClick={() => handleSort('instructor')}>
                                <div className="flex items-center gap-2">
                                  Instructor
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '15%'}} onClick={() => handleSort('members')}>
                                <div className="flex items-center justify-center gap-2">
                                  Members
                                  <ArrowUpDown className="h-4 w-4" />
                                </div>
                              </th>
                              <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                                <div className="flex items-center justify-center gap-2">
                                  Status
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
                              {filteredAndSortedGroups.map((group, index) => (
                                <FadeIn key={group.id} delay={0.6 + index * 0.05} className="w-full">
                                  <tr className="border-b transition-colors hover:bg-muted/50 flex w-full">
                                    <td className="p-4 align-middle" style={{flexBasis: '25%'}}>
                                      <div className="space-y-1">
                                        <div className="font-medium">
                                          {(group.name?.length || 0) > 30 ? `${group.name?.substring(0, 30)}...` : (group.name || 'N/A')}
                                        </div>
                                        <div className="text-sm text-muted-foreground truncate">
                                          {(group.description?.length || 0) > 30 ? `${group.description?.substring(0, 30)}...` : (group.description || 'No description')}
                                        </div>
                                      </div>
                                    </td>
                                    <td className="p-4 align-middle" style={{flexBasis: '20%'}}>
                                      <div className="flex items-center gap-2">
                                        <BookOpen className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                        <span>{group.course || 'N/A'}</span>
                                      </div>
                                    </td>
                                    <td className="p-4 align-middle" style={{flexBasis: '20%'}}>
                                      <div className="flex items-center gap-2">
                                        <Avatar className="h-6 w-6">
                                          <AvatarFallback className="text-xs">
                                            {(group.instructor || '').split(' ').map(n => n[0]).join('')}
                                          </AvatarFallback>
                                        </Avatar>
                                        <span className="text-sm">{group.instructor || 'N/A'}</span>
                                      </div>
                                    </td>
                                    <td className="p-4 align-middle text-center" style={{flexBasis: '15%'}}>
                                      <div className="flex items-center justify-center gap-2">
                                        <Users className="h-4 w-4 text-muted-foreground" />
                                        <span className="font-medium">{group.members || 0}/{group.maxMembers || 0}</span>
                                      </div>
                                    </td>
                                    <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                      <Badge className={`font-medium ${
                                        group.isActive 
                                          ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white' 
                                          : 'bg-gradient-to-r from-gray-500 to-gray-600 text-white'
                                      }`}>
                                        {group.isActive ? "Active" : "Inactive"}
                                      </Badge>
                                    </td>
                                    <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button variant="ghost" size="sm">
                                            <MoreHorizontal className="h-4 w-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem onClick={() => {
                                            setSelectedGroup(group)
                                            viewGroup.open()
                                          }}>
                                            <Eye className="h-4 w-4 mr-2" />
                                            View Details
                                          </DropdownMenuItem>
                                          <DropdownMenuItem onClick={() => openEditDialog(group)}>
                                            <Edit className="h-4 w-4 mr-2" />
                                            Edit Group
                                          </DropdownMenuItem>
                                          <DropdownMenuItem onClick={() => toggleGroupStatus(group.id)}>
                                            {group.isActive ? (
                                              <>
                                                <UserMinus className="h-4 w-4 mr-2" />
                                                Deactivate
                                              </>
                                            ) : (
                                              <>
                                                <UserPlus className="h-4 w-4 mr-2" />
                                                Activate
                                              </>
                                            )}
                                          </DropdownMenuItem>
                                          <Separator />
                                          <DeleteAlert
                            onConfirm={() => handleDeleteGroup(group.id, group.name)}
                            title="Delete Group"
                            description={`Are you sure you want to delete group ${group.name}? This action cannot be undone.`}
                            trigger={
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onSelect={(e) => e.preventDefault()}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Group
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
                    )}
                  </CardContent>
                </Card>
              </SlideUp>
            </div>
          </main>
        </div>
      </div>

      {/* View Group Modal */}
      <Modal 
        isOpen={viewGroup.isOpen}
        onClose={viewGroup.close}
        className="max-w-lg bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/3 via-transparent to-purple-600/3" />
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
        <ModalHeader className="relative pb-3">
          <ModalTitle className="text-lg font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
            Group Details
          </ModalTitle>
        </ModalHeader>
          {selectedGroup && (
            <div className="space-y-4 relative px-1">
              <div className="grid grid-cols-1 gap-3">
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <Label className="text-xs font-semibold text-muted-foreground">Group Name</Label>
                  <p className="text-sm font-medium text-foreground">{selectedGroup.name}</p>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <Label className="text-xs font-semibold text-muted-foreground">Course</Label>
                  <p className="text-sm text-foreground">{selectedGroup.course}</p>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <Label className="text-xs font-semibold text-muted-foreground">Instructor</Label>
                  <p className="text-sm text-foreground">{selectedGroup.instructor}</p>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <Label className="text-xs font-semibold text-muted-foreground">Members</Label>
                  <p className="text-sm text-foreground">{selectedGroup.members}/{selectedGroup.maxMembers}</p>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <Label className="text-xs font-semibold text-muted-foreground">Status</Label>
                  <Badge className={`text-xs px-2 py-1 ${
                    selectedGroup.isActive 
                      ? 'bg-green-100 text-green-800 border-green-200' 
                      : 'bg-gray-100 text-gray-800 border-gray-200'
                  }`}>
                    {selectedGroup.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <Label className="text-xs font-semibold text-muted-foreground">Meeting Schedule</Label>
                  <p className="text-sm text-foreground">{selectedGroup.meetingSchedule}</p>
                </div>
                <div className="py-2">
                  <Label className="text-xs font-semibold text-muted-foreground block mb-2">Description</Label>
                  <p className="text-sm text-foreground bg-muted/30 p-2 rounded-md border border-border/20 max-h-20 overflow-y-auto">
                    {selectedGroup.description || 'No description'}
                  </p>
                </div>
                <div className="flex justify-between items-center py-2">
                  <Label className="text-xs font-semibold text-muted-foreground">Created Date</Label>
                  <p className="text-sm text-foreground">{selectedGroup.createdDate.toLocaleDateString('en-US')}</p>
                </div>
              </div>
            </div>
          )}
        </Modal>

      {/* Edit Group Modal */}
      <Modal 
        isOpen={editGroup.isOpen}
        onClose={editGroup.close}
        className="max-w-sm bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/3 via-transparent to-purple-600/3" />
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
        <ModalHeader className="relative pb-3">
          <ModalTitle className="text-lg font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
            Edit Group
          </ModalTitle>
        </ModalHeader>
          {selectedGroup && (
            <div className="space-y-3 px-1">
              <div>
                <Label htmlFor="edit-name" className="text-xs font-semibold text-muted-foreground block mb-1">Group Name</Label>
                <Input
                  id="edit-name"
                  value={editGroupData.name}
                  onChange={(e) => setEditGroupData({...editGroupData, name: e.target.value})}
                  className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                  placeholder="Enter group name"
                />
              </div>
              <div>
                <Label htmlFor="edit-description" className="text-xs font-semibold text-muted-foreground block mb-1">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editGroupData.description}
                  onChange={(e) => setEditGroupData({...editGroupData, description: e.target.value})}
                  className="text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200 resize-none"
                  placeholder="Enter group description"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="edit-course" className="text-xs font-semibold text-muted-foreground block mb-1">Course</Label>
                  <Input
                    id="edit-course"
                    value={editGroupData.course}
                    onChange={(e) => setEditGroupData({...editGroupData, course: e.target.value})}
                    className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                    placeholder="Course name"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-maxMembers" className="text-xs font-semibold text-muted-foreground block mb-1">Max Members</Label>
                  <Input
                    id="edit-maxMembers"
                    type="number"
                    min="1"
                    max="100"
                    value={editGroupData.maxMembers}
                    onChange={(e) => setEditGroupData({...editGroupData, maxMembers: parseInt(e.target.value) || 20})}
                    className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-instructor" className="text-xs font-semibold text-muted-foreground block mb-1">Instructor</Label>
                <Input
                  id="edit-instructor"
                  value={editGroupData.instructor}
                  onChange={(e) => setEditGroupData({...editGroupData, instructor: e.target.value})}
                  className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                  placeholder="Instructor name"
                />
              </div>
              <div>
                <Label htmlFor="edit-meetingSchedule" className="text-xs font-semibold text-muted-foreground block mb-1">Meeting Schedule</Label>
                <Input
                  id="edit-meetingSchedule"
                  value={editGroupData.meetingSchedule}
                  onChange={(e) => setEditGroupData({...editGroupData, meetingSchedule: e.target.value})}
                  className="h-8 text-sm bg-background border border-border/30 focus:border-blue-500/50 transition-all duration-200"
                  placeholder="e.g. Monday 7:00 PM"
                />
              </div>
              <div className="flex gap-2 pt-3">
                <Button
                  onClick={handleUpdateGroup}
                  disabled={isUpdating}
                  className="flex-1 h-8 text-sm bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdating ? "Updating..." : "Update"}
                </Button>
                <Button
                  variant="outline"
                  onClick={editGroup.close}
                  className="flex-1 h-8 text-sm hover:bg-muted/50 transition-colors"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </Modal>
    </PageTransition>
  )
}

export default function GroupsManagement() {
  return (
    <AdminProtectedRoute>
      <GroupsManagementContent />
    </AdminProtectedRoute>
  )
}