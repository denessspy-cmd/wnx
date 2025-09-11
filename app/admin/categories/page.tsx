'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Modal, ModalHeader, ModalTitle, ModalFooter } from "@/components/ui/modal"
import { useModalState } from "@/hooks/use-modal-state"
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, Search, Filter, FileText, Eye, EyeOff, MoreHorizontal, ToggleLeft, ToggleRight } from 'lucide-react'
import { AdminAPI } from '@/lib/admin-api'
import { AdminProtectedRoute } from '@/components/auth/protected-route'
import { useAuth } from '@/components/auth/sqlite-auth-context'
import { AdminSidebar } from '@/components/layout/admin-sidebar'
import { AdminHeader } from '@/components/layout/admin-header'
import { PageTransition, FadeIn, SlideUp, OptimizedSkeleton } from '@/components/ui/optimized-animations'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DeleteAlert } from '@/components/ui/delete-alert'

interface Category {
  id: string
  name: string
  description: string
  type: string
  is_active: boolean
  created_at: string
  updated_at: string
}

type FilterStatus = 'all' | 'active' | 'inactive'
type FilterType = 'all' | 'general' | 'course' | 'study_group' | 'link'

function CategoriesManagementContent() {
  const { user } = useAuth()
  const router = useRouter()

  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const create = useModalState()
  const edit = useModalState()
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [newCategory, setNewCategory] = useState({
    name: '',
    description: '',
    type: 'general'
  })
  const [editCategory, setEditCategory] = useState({
    name: '',
    description: '',
    type: 'general'
  })

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }

    const fetchCategories = async () => {
      try {
        setIsLoading(true)
        const response = await AdminAPI.get('/api/admin/categories')
        // Ensure response is an array or get the categories array from the response object
        const categoriesData = Array.isArray(response) ? response : (response.categories || [])
        const formattedCategories = categoriesData.map((category: any) => ({
          id: category.id,
          name: category.name,
          description: category.description,
          type: category.type,
          is_active: Boolean(category.is_active),
          created_at: category.created_at,
          updated_at: category.updated_at
        }))
        
        setCategories(formattedCategories)
      } catch (error) {
        toast.error("Failed to fetch categories data.")
        console.log(error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchCategories()
  }, [router, user])

  const handleCreateCategory = async () => {
    if (!newCategory.name.trim()) {
      toast.error('Category name is required')
      return
    }

    // Check if category name already exists
    const existingCategory = categories.find(cat => 
      cat.name && cat.name.toLowerCase() === newCategory.name.trim().toLowerCase()
    )
    
    if (existingCategory) {
      toast.error('Category name already exists. Please choose a different name.')
      return
    }

    try {
      const result = await AdminAPI.post('/api/admin/categories', {
        name: newCategory.name,
        description: newCategory.description,
        type: newCategory.type
      })
      
      // Validate the response data before creating category object
      if (!result || !result.category || !result.category.id) {
        console.error('Invalid response from API:', result)
        toast.error('Failed to create category: Invalid response')
        return
      }
      
      const category: Category = {
        id: result.category.id,
        name: result.category.name,
        description: result.category.description,
        type: result.category.type,
        is_active: Boolean(result.category.is_active),
        created_at: result.category.created_at,
        updated_at: result.category.updated_at
      }
      
      // Double check that the category object is valid before adding
      if (category.id && category.name) {
        const updatedCategories = [...categories, category]
        setCategories(updatedCategories)
      } else {
        console.error('Invalid category object:', category)
        toast.error('Failed to create category: Invalid data')
        return
      }
      create.close()
      setNewCategory({
        name: '',
        description: '',
        type: 'general'
      })
      toast.success("Category has been created successfully.")
    } catch (error: any) {
      console.error('Error creating category:', error)
      
      // Handle specific database constraint errors
      if (error?.message?.includes('UNIQUE constraint failed') || 
          error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        toast.error('Category name already exists. Please choose a different name.')
      } else {
        toast.error('Failed to create category. Please try again.')
      }
    }
  }

  const handleDeleteCategory = async (categoryId: string) => {
    try {
      await AdminAPI.delete(`/api/admin/categories?id=${categoryId}`)
      
      setCategories(categories.filter(c => c.id !== categoryId))
      toast.success("Category has been deleted successfully")
    } catch (error) {
      toast.error("Failed to delete category")
    }
  }

  const handleEditCategory = async () => {
    if (!selectedCategory) return
    
    try {
      const result = await AdminAPI.put('/api/admin/categories', {
        id: selectedCategory.id,
        name: editCategory.name,
        description: editCategory.description,
        type: editCategory.type
      })
      
      setCategories(categories.map(c => 
        c.id === selectedCategory.id 
          ? { ...c, name: result.category.name, description: result.category.description, type: result.category.type, updated_at: result.category.updated_at }
          : c
      ))
      
      edit.close()
      setSelectedCategory(null)
      toast.success("Category has been updated successfully.")
    } catch (error) {
      toast.error("Failed to update category.")
    }
  }

  const toggleCategoryStatus = async (categoryId: string) => {
    try {
      const category = categories.find(c => c.id === categoryId)
      if (!category) return
      
      const result = await AdminAPI.put(`/api/admin/categories`, {
        id: categoryId,
        is_active: !category.is_active
      })
      setCategories(categories.map(c => 
        c.id === categoryId ? { ...c, is_active: Boolean(result.category.is_active) } : c
      ))
      toast.success("Category status has been updated successfully.")
    } catch (error) {
      toast.error("Failed to update category status.")
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'course': return <FileText className="h-4 w-4" />
      case 'study_group': return <FileText className="h-4 w-4" />
      case 'link': return <FileText className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const filteredAndSortedCategories = useMemo(() => {
    // First filter out any invalid/undefined categories
    const validCategories = categories.filter(category => 
      category && 
      category.id !== undefined && 
      category.id !== null && 
      category.name !== undefined && 
      category.name !== null
    )
    
    const filtered = validCategories.filter(category => {
      const matchesSearch = (category.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                           (category.description?.toLowerCase() || '').includes(searchTerm.toLowerCase())
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'active' && category.is_active) ||
                           (filterStatus === 'inactive' && !category.is_active)
      const matchesType = filterType === 'all' || category.type === filterType
      
      return matchesSearch && matchesStatus && matchesType
    })
    
    return filtered
  }, [categories, searchTerm, filterStatus, filterType])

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
                    <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">Categories</h1>
                    <p className="text-muted-foreground mt-2">
                      Manage and organize content categories
                    </p>
                  </div>
                  <Button onClick={() => create.open()} className="gap-2 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-blue-500/30 transition-all duration-300">
                    <Plus className="h-4 w-4" />
                    Add Category
                  </Button>
                  
                  <Modal isOpen={create.isOpen} onClose={create.close} className="max-w-md bg-white border border-gray-200 shadow-lg">
                      <div className="p-4">
                        <ModalHeader className="pb-3">
                          <ModalTitle className="text-lg font-semibold text-gray-800">Add New Category</ModalTitle>
                        </ModalHeader>
                        <div className="space-y-3">
                          <div>
                            <Label htmlFor="name" className="text-xs font-medium text-gray-700 mb-1 block">
                              Name
                            </Label>
                            <Input
                              id="name"
                              value={newCategory.name}
                              onChange={(e) => setNewCategory({...newCategory, name: e.target.value})}
                              placeholder="Enter category name"
                              className="h-8 text-sm border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <Label htmlFor="description" className="text-xs font-medium text-gray-700 mb-1 block">
                              Description
                            </Label>
                            <Textarea
                              id="description"
                              value={newCategory.description}
                              onChange={(e) => setNewCategory({...newCategory, description: e.target.value})}
                              placeholder="Brief description"
                              rows={2}
                              className="text-sm border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
                            />
                          </div>
                          <div>
                            <Label htmlFor="type" className="text-xs font-medium text-gray-700 mb-1 block">
                              Type
                            </Label>
                            <Select value={newCategory.type} onValueChange={(value) => setNewCategory({...newCategory, type: value})}>
                              <SelectTrigger className="h-8 text-sm border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem key="general" value="general">General</SelectItem>
                                <SelectItem key="course" value="course">Course</SelectItem>
                                <SelectItem key="study_group" value="study_group">Study Group</SelectItem>
                                <SelectItem key="link" value="link">Link</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <ModalFooter className="flex justify-end gap-2 pt-4">
                          <Button variant="outline" size="sm" onClick={() => create.close()}>
                            Cancel
                          </Button>
                          <Button size="sm" onClick={handleCreateCategory} className="bg-blue-600 hover:bg-blue-700">
                            Create
                          </Button>
                        </ModalFooter>
                      </div>
                  </Modal>
                </div>
              </FadeIn>

              <SlideUp delay={0.2}>
                <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                  <CardHeader className="relative">
                    <CardTitle className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20">
                        <Search className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <span className="text-xl font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        Search & Filter
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="relative">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="search" className="text-sm font-medium flex items-center gap-2">
                          <Search className="h-4 w-4 text-blue-500" />
                          Search
                        </Label>
                        <Input
                          id="search"
                          placeholder="Search categories..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 rounded-lg"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="type-filter" className="text-sm font-medium flex items-center gap-2">
                          <FileText className="h-4 w-4 text-green-500" />
                          Type
                        </Label>
                        <Select value={filterType} onValueChange={(value: FilterType) => setFilterType(value)}>
                          <SelectTrigger className="bg-gradient-to-r from-background to-muted/20 border-2 border-border/50 focus:border-green-500/50 focus:ring-2 focus:ring-green-500/20 transition-all duration-200 rounded-lg">
                            <SelectValue placeholder="All Types" />
                          </SelectTrigger>
                          <SelectContent className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                            <SelectItem key="all-types" value="all">All Types</SelectItem>
                            <SelectItem key="general-filter" value="general">General</SelectItem>
                            <SelectItem key="course-filter" value="course">Course</SelectItem>
                            <SelectItem key="study_group-filter" value="study_group">Study Group</SelectItem>
                            <SelectItem key="link-filter" value="link">Link</SelectItem>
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
                            <SelectItem key="all-status" value="all">All Status</SelectItem>
                            <SelectItem key="active-status" value="active">Active</SelectItem>
                            <SelectItem key="inactive-status" value="inactive">Inactive</SelectItem>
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
                        <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                        Categories ({filteredAndSortedCategories.length})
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
                    ) : filteredAndSortedCategories.length === 0 ? (
                      <div className="text-center py-12">
                        <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No categories found</h3>
                        <p className="text-muted-foreground mb-4">
                          {searchTerm || filterStatus !== 'all' || filterType !== 'all'
                            ? "Try adjusting your search or filters"
                            : "Add your first category to get started"}
                        </p>
                        <Button onClick={() => create.open()}>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Category
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {filteredAndSortedCategories.map((category, index) => {
                          return (
                          <FadeIn key={category.id} delay={0.6 + index * 0.05}>
                            <Card className="border-2 border-border/50 bg-gradient-to-br from-background via-background to-muted/20 shadow-xl hover:shadow-2xl hover:scale-[1.01] transition-all duration-300 relative overflow-hidden">
                              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                              <CardContent className="p-4 relative">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                      <h3 className="font-semibold text-lg bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">{category.name}</h3>
                                      <Badge 
                                        variant={category.is_active ? "default" : "secondary"}
                                        className={category.is_active ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400" : ""}
                                      >
                                        {category.is_active ? "Active" : "Inactive"}
                                      </Badge>
                                      <Badge variant="outline" className="flex items-center gap-1">
                                        {getTypeIcon(category.type)}
                                        {category.type}
                                      </Badge>
                                    </div>
                                    <p className="text-muted-foreground text-sm mb-2">{category.description}</p>
                                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                      <span>Created: {new Date(category.created_at).toLocaleDateString()}</span>
                                      <span>Updated: {new Date(category.updated_at).toLocaleDateString()}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => toggleCategoryStatus(category.id)}
                                      className={`transition-all duration-200 ${
                                        category.is_active 
                                          ? "hover:bg-green-50 hover:border-green-200 dark:hover:bg-green-900/20 text-green-600 border-green-200" 
                                          : "hover:bg-red-50 hover:border-red-200 dark:hover:bg-red-900/20 text-red-600 border-red-200"
                                      }`}
                                      title={category.is_active ? "Click to deactivate" : "Click to activate"}
                                    >
                                      {category.is_active ? (
                                        <ToggleRight className="h-4 w-4" />
                                      ) : (
                                        <ToggleLeft className="h-4 w-4" />
                                      )}
                                    </Button>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="sm" className="hover:bg-gray-50 dark:hover:bg-gray-800">
                                          <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl">
                                        <DropdownMenuItem key={`edit-${category.id}`} onClick={() => {
                                          setSelectedCategory(category)
                                          setEditCategory({
                                            name: category.name,
                                            description: category.description,
                                            type: category.type
                                          })
                                          edit.open()
                                        }}>
                                          <Edit className="h-4 w-4 mr-2" />
                                          Edit
                                        </DropdownMenuItem>
                                        <DeleteAlert
                                          key={`delete-${category.id}`}
                                          itemName={category.name}
                                          onConfirm={() => handleDeleteCategory(category.id)}
                                          triggerSize="sm"
                                          triggerVariant="ghost"
                                          triggerClassName="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 px-2 py-1.5 text-sm"
                                        />
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          </FadeIn>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </SlideUp>
              
              {/* Edit Category Modal */}
              <Modal isOpen={edit.isOpen} onClose={edit.close} className="max-w-md bg-white border border-gray-200 shadow-lg">
                <div className="p-4">
                  <ModalHeader className="pb-3">
                    <ModalTitle className="text-lg font-semibold text-gray-800">Edit Category</ModalTitle>
                  </ModalHeader>
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="edit-name" className="text-xs font-medium text-gray-700 mb-1 block">
                        Name
                      </Label>
                      <Input
                        id="edit-name"
                        value={editCategory.name}
                        onChange={(e) => setEditCategory({...editCategory, name: e.target.value})}
                        placeholder="Enter category name"
                        className="h-8 text-sm border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-description" className="text-xs font-medium text-gray-700 mb-1 block">
                        Description
                      </Label>
                      <Textarea
                        id="edit-description"
                        value={editCategory.description}
                        onChange={(e) => setEditCategory({...editCategory, description: e.target.value})}
                        placeholder="Brief description"
                        rows={2}
                        className="text-sm border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-type" className="text-xs font-medium text-gray-700 mb-1 block">
                        Type
                      </Label>
                      <Select value={editCategory.type} onValueChange={(value) => setEditCategory({...editCategory, type: value})}>
                        <SelectTrigger className="h-8 text-sm border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem key="edit-general" value="general">General</SelectItem>
                          <SelectItem key="edit-course" value="course">Course</SelectItem>
                          <SelectItem key="edit-study_group" value="study_group">Study Group</SelectItem>
                          <SelectItem key="edit-link" value="link">Link</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <ModalFooter className="flex justify-end gap-2 pt-4">
                    <Button variant="outline" size="sm" onClick={() => edit.close()}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleEditCategory} className="bg-blue-600 hover:bg-blue-700">
                      Update
                    </Button>
                  </ModalFooter>
                </div>
              </Modal>
            </div>
          </main>
        </div>
      </div>
    </PageTransition>
  )
}

export default function CategoriesManagement() {
  return (
    <AdminProtectedRoute>
      <CategoriesManagementContent />
    </AdminProtectedRoute>
  )
}