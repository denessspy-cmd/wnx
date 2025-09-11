"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSQLiteAuth } from "@/components/auth/sqlite-auth-context"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { PageTransition } from "@/components/ui/optimized-animations"
import { FadeIn, SlideUp, StaggerContainer } from "@/components/ui/optimized-animations"
import { OptimizedSkeleton } from "@/components/ui/optimized-animations"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
// Using custom table structure instead of shadcn table components
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DeleteAlert } from "@/components/ui/delete-alert"
import { useModalState } from "@/hooks/use-modal-state"
import { Label } from "@/components/ui/label"
import {
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Shield,
  UserCheck,
  UserX,
  Eye,
} from "lucide-react"
import { AdminAPI } from "@/lib/admin-api"
import toast from "react-hot-toast"

interface Admin {
  id: string
  fullName: string
  email: string
  phone: string
  generation: number
  registrationDate: Date
  isActive: boolean
  lastLogin?: Date
}

export default function AdminsManagement() {
  const { user, userRole, loading } = useSQLiteAuth()
  const router = useRouter()
  const [admins, setAdmins] = useState<Admin[]>([])
  const [filteredAdmins, setFilteredAdmins] = useState<Admin[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const createAdmin = useModalState()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null)
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    generation: new Date().getFullYear(),
    password: "",
  })

  useEffect(() => {
    if (!loading && (!user || userRole !== "admin")) {
      router.push("/admin/login")
      return
    }

    if (user && userRole === "admin") {
      fetchAdmins()
    }
  }, [user, userRole, loading, router])

  useEffect(() => {
    filterAdmins()
  }, [admins, searchTerm])

  const fetchAdmins = async () => {
    try {
      const data = await AdminAPI.get('/api/admin/admins')
      
      // AdminAPI handles 401 errors and redirects automatically
      const adminsWithDates = data.admins.map((admin: any) => {
        const registrationDate = admin.registrationDate ? new Date(admin.registrationDate) : new Date()
        const lastLogin = admin.lastLogin ? new Date(admin.lastLogin) : undefined
        
        return {
          ...admin,
          registrationDate: isNaN(registrationDate.getTime()) ? new Date() : registrationDate,
          lastLogin: lastLogin && !isNaN(lastLogin.getTime()) ? lastLogin : undefined,
        }
      })
      
      setAdmins(adminsWithDates)
    } catch (error) {
      console.error("Error fetching admins:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterAdmins = () => {
    let filtered = admins

    if (searchTerm) {
      filtered = filtered.filter(
        (admin) =>
          admin.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          admin.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          admin.phone.includes(searchTerm)
      )
    }

    setFilteredAdmins(filtered)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (isSubmitting) return
    
    setIsSubmitting(true)
    try {
      const body = editingAdmin 
        ? { ...formData, id: editingAdmin.id }
        : { ...formData, isAdmin: true }
      
      if (editingAdmin) {
        await AdminAPI.put('/api/admin/admins', body)
        toast.success("Admin updated successfully")
      } else {
        await AdminAPI.post('/api/admin/admins', body)
        toast.success("Admin created successfully")
      }
      
      // AdminAPI handles 401 errors and redirects automatically
      await fetchAdmins()
      createAdmin.close()
      resetForm()
    } catch (error) {
      console.error('Error saving admin:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteAdmin = async (adminId: string, adminName: string) => {
    try {
      await AdminAPI.delete(`/api/admin/admins?id=${adminId}`)
      
      // AdminAPI handles 401 errors and redirects automatically
      setAdmins(admins.filter(admin => admin.id !== adminId))
      toast.success(`Admin ${adminName} has been deleted successfully`)
    } catch (error) {
      console.error('Error deleting admin:', error)
      toast.error("Failed to delete admin")
    }
  }

  const toggleAdminStatus = async (adminId: string) => {
    try {
      const admin = admins.find(a => a.id === adminId)
      if (!admin) return
      
      await AdminAPI.put('/api/admin/admins', {
        id: adminId,
        is_active: !admin.isActive
      })
      
      // AdminAPI handles 401 errors and redirects automatically
      setAdmins(
        admins.map(a => a.id === adminId ? { ...a, isActive: !a.isActive } : a)
      )
    } catch (error) {
      console.error('Error updating admin status:', error)
    }
  }

  const openEditModal = (admin: Admin) => {
    setEditingAdmin(admin)
    setFormData({
      fullName: admin.fullName,
      email: admin.email,
      phone: admin.phone,
      generation: admin.generation,
      password: "", // Don't pre-fill password
    })
    createAdmin.open()
  }

  const resetForm = () => {
    setEditingAdmin(null)
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      generation: new Date().getFullYear(),
      password: "",
    })
  }

  if (loading || isLoading) {
    return (
      <div className="flex h-screen bg-background">
        <AdminSidebar className="hidden lg:flex" />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <div className="flex-1 overflow-auto p-6">
            <FadeIn>
              <div className="space-y-6">
                <OptimizedSkeleton className="h-8 w-1/3" />
                <OptimizedSkeleton className="h-96" />
              </div>
            </FadeIn>
          </div>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="flex h-screen bg-background">
        <AdminSidebar className="hidden lg:flex" />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-auto p-6">
          {/* Header */}
          <FadeIn>
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-foreground mb-2">Admin Management</h1>
              <p className="text-muted-foreground">Manage administrator accounts and permissions.</p>
            </div>
          </FadeIn>

          {/* Controls */}
          <SlideUp delay={0.2}>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Search & Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name, email, or phone..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button onClick={() => { resetForm(); createAdmin.open(); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Admin
                  </Button>
                  
                  <Modal isOpen={createAdmin.isOpen} onClose={createAdmin.close} className="max-w-md">
                    <ModalHeader>
                      <ModalTitle>
                        {editingAdmin ? "Edit Admin" : "Add New Admin"}
                      </ModalTitle>
                    </ModalHeader>
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                          <Label htmlFor="fullName">Full Name</Label>
                          <Input
                            id="fullName"
                            value={formData.fullName}
                            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="email">Email</Label>
                          <Input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="phone">Phone</Label>
                          <Input
                            id="phone"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label htmlFor="generation">Generation</Label>
                          <Input
                            id="generation"
                            type="number"
                            value={formData.generation}
                            onChange={(e) => setFormData({ ...formData, generation: parseInt(e.target.value) || new Date().getFullYear() })}
                          />
                        </div>
                        <div>
                          <Label htmlFor="password">
                            {editingAdmin ? "New Password (leave blank to keep current)" : "Password"}
                          </Label>
                          <Input
                            id="password"
                            type="password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            required={!editingAdmin}
                          />
                        </div>
                        <ModalFooter className="flex gap-2 pt-4">
                          <Button 
                            type="submit" 
                            className="flex-1"
                            disabled={isSubmitting}
                          >
                            {isSubmitting ? "Saving..." : editingAdmin ? "Update" : "Create"} Admin
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => createAdmin.close()}
                            disabled={isSubmitting}
                          >
                            Cancel
                          </Button>
                        </ModalFooter>
                      </form>
                  </Modal>
                </div>
              </CardContent>
            </Card>
          </SlideUp>

          {/* Admins Table */}
          <SlideUp delay={0.4}>
            <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
              <CardHeader className="relative">
                <CardTitle className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                    <Shield className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                    Administrators ({filteredAdmins.length})
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse" style={{tableLayout: 'fixed'}}>
                    <thead className="border-b">
                      <tr className="flex w-full">
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '20%'}}>
                          Name
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '20%'}}>
                          Email
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '15%'}}>
                          Phone
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                          Generation
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '12%'}}>
                          Registration
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '8%'}}>
                          Status
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                          Last Login
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '5%'}}>
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <StaggerContainer>
                      <tbody className="w-full flex flex-1">
                        {filteredAdmins.map((admin, index) => (
                          <FadeIn key={admin.id} delay={0.6 + index * 0.05} className="w-full">
                            <tr className="border-b transition-colors hover:bg-muted/50 flex w-full">
                              <td className="p-4 align-middle" style={{flexBasis: '20%'}}>
                                <div className="flex items-center gap-2">
                                  <Shield className="h-4 w-4 text-primary" />
                                  <span className="font-medium">{admin.fullName}</span>
                                </div>
                              </td>
                              <td className="p-4 align-middle" style={{flexBasis: '20%'}}>
                                <span className="text-sm">{admin.email}</span>
                              </td>
                              <td className="p-4 align-middle" style={{flexBasis: '15%'}}>
                                <span className="text-sm">{admin.phone}</span>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                <span className="font-medium">{admin.generation}</span>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '12%'}}>
                                <span className="text-sm">{admin.registrationDate.toLocaleDateString()}</span>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '8%'}}>
                                <Badge variant={admin.isActive ? "default" : "secondary"} className="font-medium">
                                  {admin.isActive ? "Active" : "Inactive"}
                                </Badge>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                <span className="text-sm">{admin.lastLogin ? admin.lastLogin.toLocaleDateString() : "Never"}</span>
                              </td>
                              <td className="p-4 align-middle text-center" style={{flexBasis: '5%'}}>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => openEditModal(admin)}>
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit Admin
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => toggleAdminStatus(admin.id)}>
                                      {admin.isActive ? (
                                        <>
                                          <UserX className="h-4 w-4 mr-2" />
                                          Deactivate
                                        </>
                                      ) : (
                                        <>
                                          <UserCheck className="h-4 w-4 mr-2" />
                                          Activate
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                    <DeleteAlert
                      onConfirm={() => deleteAdmin(admin.id, admin.fullName)}
                      title="Delete Admin"
                                      description={`Are you sure you want to delete admin ${admin.name}? This action cannot be undone.`}
                      trigger={
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={(e) => e.preventDefault()}
                          disabled={admin.id === user?.id}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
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

                {filteredAdmins.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No administrators found matching your search criteria.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </SlideUp>
          </main>
        </div>
      </div>
    </PageTransition>
  )
}