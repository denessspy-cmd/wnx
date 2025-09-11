"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useSQLiteAuth } from "@/components/auth/sqlite-auth-context"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
// Removed shadcn table imports - using custom table
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DeleteAlert } from "@/components/ui/delete-alert"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { 
  Search, 
  Download, 
  MoreHorizontal, 
  Eye, 
  Edit,
  UserCheck, 
  UserX, 
  Trash2, 
  Shield, 
  Plus,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Users,
  Mail,
  Phone,
  Calendar,
  BookOpen,
  Activity,
  AlertTriangle
} from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import toast from "react-hot-toast"
import { AdminAPI } from "@/lib/admin-api"
import Link from "next/link"

interface Student {
  id: string
  fullName: string
  email: string
  phone: string
  generation: number
  registrationDate: Date
  isActive: boolean
  isAdmin: boolean
  coursesEnrolled: number
  lastLogin?: Date
}

type SortField = 'fullName' | 'email' | 'generation' | 'registrationDate' | 'coursesEnrolled' | 'lastLogin'
type SortOrder = 'asc' | 'desc'
type FilterStatus = 'all' | 'active' | 'inactive'
type FilterRole = 'all' | 'admin' | 'student'

export default function StudentsManagement() {
  const { user, userRole, loading, getToken } = useSQLiteAuth()
  const router = useRouter()

  const [students, setStudents] = useState<Student[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [sortField, setSortField] = useState<SortField>('registrationDate')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterRole, setFilterRole] = useState<FilterRole>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  // Removed deleteModal state - using DeleteAlert component instead
  
  // Modal states
  const viewStudent = useModalState()
  
  // Modal states
  const createStudent = useModalState()
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Form data
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    generation: new Date().getFullYear(),
    password: ''
  })

  useEffect(() => {
    if (!loading && (!user || userRole !== "admin")) {
      router.push("/admin/login")
      return
    }

    if (user && userRole === "admin") {
      fetchStudents()
    }
  }, [user, userRole, loading, router])

  // Filtered and sorted students with pagination
  const filteredAndSortedStudents = useMemo(() => {
    let filtered = students

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (student) =>
          student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          student.phone.includes(searchTerm)
      )
    }

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(student => 
        filterStatus === 'active' ? student.isActive : !student.isActive
      )
    }

    // Apply role filter
    if (filterRole !== 'all') {
      filtered = filtered.filter(student => 
        filterRole === 'admin' ? student.isAdmin : !student.isAdmin
      )
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortField]
      let bValue: any = b[sortField]

      if (sortField === 'registrationDate' || sortField === 'lastLogin') {
        aValue = aValue ? new Date(aValue).getTime() : 0
        bValue = bValue ? new Date(bValue).getTime() : 0
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase()
        bValue = bValue.toLowerCase()
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

    return filtered
  }, [students, searchTerm, filterStatus, filterRole, sortField, sortOrder])

  // Paginated students
  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    return filteredAndSortedStudents.slice(startIndex, startIndex + itemsPerPage)
  }, [filteredAndSortedStudents, currentPage, itemsPerPage])

  // console.log(paginatedStudents)
  const totalPages = Math.ceil(filteredAndSortedStudents.length / itemsPerPage)

  const fetchStudents = async () => {
    try {
      setIsLoading(true)
      
      const data = await AdminAPI.get('/api/admin/students');
      const studentsWithDates = data.students.map((student: any) => ({
        ...student,
        registrationDate: new Date(student.registrationDate),
        lastLogin: student.lastLogin ? new Date(student.lastLogin) : undefined,
      }));
      
      setStudents(studentsWithDates);
      toast.success(`Loaded ${studentsWithDates.length} students successfully.`)
    } catch (error) {
      console.error("Error fetching students:", error);
      toast.error("Failed to fetch students. Please try again.")
    } finally {
      setIsLoading(false);
    }
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
    setCurrentPage(1) // Reset to first page when sorting
  }

  const resetFilters = () => {
    setSearchTerm('')
    setFilterStatus('all')
    setFilterRole('all')
    setSortField('registrationDate')
    setSortOrder('desc')
    setCurrentPage(1)
  }

  const toggleStudentStatus = async (studentId: string) => {
    try {
      const student = students.find(s => s.id === studentId);
      if (!student) return;
      
      await AdminAPI.put('/api/admin/students', {
        studentId,
        field: 'is_active',
        value: !student.isActive
      });
      
      setStudents(
        students.map((s) => (s.id === studentId ? { ...s, isActive: !s.isActive } : s))
      );
      toast.success(`Student ${student.isActive ? 'deactivated' : 'activated'} successfully.`)
    } catch (error) {
      console.error('Error updating student status:', error);
      toast.error("Failed to update student status. Please try again.")
    }
  }

  const toggleAdminStatus = async (studentId: string) => {
    try {
      const student = students.find(s => s.id === studentId);
      if (!student) return;
      
      await AdminAPI.put('/api/admin/students', {
        studentId,
        field: 'is_admin',
        value: !student.isAdmin
      });
      
      setStudents(
        students.map((s) => (s.id === studentId ? { ...s, isAdmin: !s.isAdmin } : s))
      );
      toast.success(`${student.isAdmin ? 'Removed admin privileges from' : 'Granted admin privileges to'} ${student.fullName}.`)
    } catch (error) {
      console.error('Error updating admin status:', error);
      toast.error("Failed to update admin status. Please try again.")
    }
  }

  const deleteStudent = async (studentId: string, studentName: string) => {
    try {
      await AdminAPI.delete(`/api/admin/students?id=${studentId}`);
      
      setStudents(students.filter(s => s.id !== studentId))
      toast.success(`Student ${studentName} has been deleted successfully`)
    } catch (error) {
      console.error('Error deleting student:', error)
      toast.error("Failed to delete student. Please try again.")
    }
  }

  const handleViewDetails = (student: Student) => {
    setSelectedStudent(student)
    viewStudent.open()
  }

  const exportStudents = () => {
    const csvContent = [
      "Name,Email,Phone,Generation,Registration Date,Status,Admin,Courses,Last Login",
      ...filteredAndSortedStudents.map((student) =>
        [
          student.fullName,
          student.email,
          student.phone,
          student.generation,
          student.registrationDate.toLocaleDateString(),
          student.isActive ? "Active" : "Inactive",
          student.isAdmin ? "Yes" : "No",
          student.coursesEnrolled,
          student.lastLogin ? student.lastLogin.toLocaleDateString() : "Never",
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `students-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
    
    toast.success(`Exported ${filteredAndSortedStudents.length} students to CSV.`)
  }

  // Form handling functions
  const resetForm = () => {
    setFormData({
      fullName: '',
      email: '',
      phone: '',
      generation: new Date().getFullYear(),
      password: ''
    })
    setEditingStudent(null)
  }

  const openEditModal = (student: Student) => {
    setFormData({
      fullName: student.fullName,
      email: student.email,
      phone: student.phone,
      generation: student.generation,
      password: ''
    })
    setEditingStudent(student)
    createStudent.open()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      if (editingStudent) {
        // Update existing student
        const updateData: any = {
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          generation: formData.generation
        }
        
        if (formData.password) {
          updateData.password = formData.password
        }

        await AdminAPI.put(`/api/admin/students/${editingStudent.id}`, updateData)
        
        setStudents(students.map(student => 
          student.id === editingStudent.id 
            ? { ...student, ...updateData }
            : student
        ))
        
        toast.success(`Student ${formData.fullName} updated successfully.`)
      } else {
        // Create new student
        const response = await AdminAPI.post('/api/admin/students', formData)
        const newStudent = response.data
        
        setStudents([...students, newStudent])
        toast.success(`Student ${formData.fullName} created successfully.`)
      }
      
      resetForm()
      createStudent.close()
    } catch (error) {
      console.error('Error saving student:', error)
      toast.error(editingStudent ? 'Failed to update student.' : 'Failed to create student.')
    } finally {
      setIsSubmitting(false)
    }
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
              <h1 className="text-3xl font-bold text-foreground mb-2">Student Management</h1>
              <p className="text-muted-foreground">Manage student accounts, permissions, and enrollment status ({students.length} total students).</p>
            </div>
          </FadeIn>

          {/* Controls */}
          <SlideUp delay={0.2}>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Search & Filters</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-normal text-muted-foreground">
                      {filteredAndSortedStudents.length} of {students.length} students
                    </span>
                    <Button onClick={exportStudents} variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-2" />
                      Export CSV
                    </Button>
                    <Button onClick={() => { resetForm(); createStudent.open(); }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Student
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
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
                    <Select value={filterStatus} onValueChange={(value: FilterStatus) => setFilterStatus(value)}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={filterRole} onValueChange={(value: FilterRole) => setFilterRole(value)}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Roles</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="student">Student</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={resetFilters} size="sm">
                      <Filter className="h-4 w-4" />
                      Reset
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Items per page:</span>
                      <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                        setItemsPerPage(Number(value))
                        setCurrentPage(1)
                      }}>
                        <SelectTrigger className="w-20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5</SelectItem>
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="25">25</SelectItem>
                          <SelectItem value="50">50</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </SlideUp>

          {/* Students Table */}
          <SlideUp delay={0.4}>
            <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
              <CardHeader className="relative">
                <CardTitle className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                    <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                    Students ({filteredAndSortedStudents.length})
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse" style={{tableLayout: 'fixed'}}>
                    <thead className="border-b">
                      <tr className="flex w-full">
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '20%'}} onClick={() => handleSort('fullName')}>
                          <div className="flex items-center gap-2">
                            Name
                            <ArrowUpDown className="h-4 w-4" />
                          </div>
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '20%'}} onClick={() => handleSort('email')}>
                          <div className="flex items-center gap-2">
                            Email
                            <ArrowUpDown className="h-4 w-4" />
                          </div>
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground" style={{flexBasis: '15%'}}>
                          <div className="flex items-center gap-2">
                            Phone
                          </div>
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('generation')}>
                          <div className="flex items-center justify-center gap-2">
                            Generation
                            <ArrowUpDown className="h-4 w-4" />
                          </div>
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '15%'}} onClick={() => handleSort('registrationDate')}>
                          <div className="flex items-center gap-2">
                            Registration
                            <ArrowUpDown className="h-4 w-4" />
                          </div>
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground" style={{flexBasis: '10%'}}>
                          <div className="flex items-center justify-center gap-2">
                            Status
                          </div>
                        </th>
                        <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '10%'}} onClick={() => handleSort('coursesEnrolled')}>
                          <div className="flex items-center justify-center gap-2">
                            Courses
                            <ArrowUpDown className="h-4 w-4" />
                          </div>
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer" style={{flexBasis: '15%'}} onClick={() => handleSort('lastLogin')}>
                          <div className="flex items-center gap-2">
                            Last Login
                            <ArrowUpDown className="h-4 w-4" />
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
                        {paginatedStudents.map((student, index) => (
                          <FadeIn key={student.id} delay={0.6 + index * 0.05} className="w-full">
                            <tr className="border-b transition-colors hover:bg-muted/50 flex w-full">
                              <td className="p-4 align-middle font-medium" style={{flexBasis: '20%'}}>
                                 <div className="flex flex-col">
                                   <span className="truncate">{student.fullName}</span>
                                   {student.isAdmin && <span className="text-xs text-primary font-medium">Admin</span>}
                                 </div>
                               </td>
                               <td className="p-4 align-middle" style={{flexBasis: '20%'}}>
                                 <div className="flex items-center gap-2">
                                   <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                   <span className="truncate">{student.email}</span>
                                 </div>
                               </td>
                               <td className="p-4 align-middle" style={{flexBasis: '15%'}}>
                                 <div className="flex items-center gap-2">
                                   <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                   <span>{student.phone}</span>
                                 </div>
                               </td>
                               <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                 <Badge variant="outline" className="font-medium">
                                   {student.generation}
                                 </Badge>
                               </td>
                               <td className="p-4 align-middle" style={{flexBasis: '15%'}}>
                                 <div className="flex items-center gap-2">
                                   <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                   <span className="text-sm">{student.registrationDate.toLocaleDateString()}</span>
                                 </div>
                               </td>
                               <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                 <Badge variant={student.isActive ? "default" : "secondary"} className="font-medium">
                                   {student.isActive ? "Active" : "Inactive"}
                                 </Badge>
                               </td>
                               <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                 <div className="flex items-center justify-center gap-2">
                                   <BookOpen className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                   <span className="font-medium">{student.coursesEnrolled}</span>
                                 </div>
                               </td>
                               <td className="p-4 align-middle" style={{flexBasis: '15%'}}>
                                 <div className="flex items-center gap-2">
                                   <Activity className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                   <span className="text-sm">
                                     {student.lastLogin ? student.lastLogin.toLocaleDateString() : "Never"}
                                   </span>
                                 </div>
                               </td>
                               <td className="p-4 align-middle text-center" style={{flexBasis: '10%'}}>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleViewDetails(student)}>
                                      <Eye className="h-4 w-4 mr-2" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => openEditModal(student)}>
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => toggleStudentStatus(student.id)}>
                                      {student.isActive ? (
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
                                    <DropdownMenuItem onClick={() => toggleAdminStatus(student.id)}>
                                      <Shield className="h-4 w-4 mr-2" />
                                      {student.isAdmin ? "Remove Admin" : "Make Admin"}
                                    </DropdownMenuItem>
                                    <Separator />
                                    <DeleteAlert
                                      onConfirm={() => deleteStudent(student.id, student.fullName)}
                                      title="Delete Student"
                                      description={`Are you sure you want to delete student ${student.fullName}? This action cannot be undone.`}
                                      trigger={
                                        <DropdownMenuItem
                                          className="text-destructive focus:text-destructive"
                                          onSelect={(e) => e.preventDefault()}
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

                {filteredAndSortedStudents.length === 0 && (
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg font-medium text-muted-foreground mb-2">No students found</p>
                    <p className="text-sm text-muted-foreground">Try adjusting your search criteria or filters.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </SlideUp>

          {/* Student Details Modal */}
          <Modal 
            isOpen={viewStudent.isOpen}
            onClose={viewStudent.close}
            className="max-w-2xl bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
            <ModalHeader className="relative">
              <ModalTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Student Details
              </ModalTitle>
            </ModalHeader>
            {selectedStudent && (
              <div className="space-y-6 relative">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Full Name</Label>
                    <p className="text-sm font-medium text-foreground">{selectedStudent.fullName}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Email</Label>
                    <p className="text-sm text-foreground">{selectedStudent.email}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Phone</Label>
                    <p className="text-sm text-foreground">{selectedStudent.phone}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Generation</Label>
                    <p className="text-sm text-foreground">{selectedStudent.generation}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Registration Date</Label>
                    <p className="text-sm text-foreground">{selectedStudent.registrationDate.toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Last Login</Label>
                    <p className="text-sm text-foreground">{selectedStudent.lastLogin ? selectedStudent.lastLogin.toLocaleDateString() : "Never"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Status</Label>
                    <Badge className={`w-fit font-medium ${
                      selectedStudent.isActive 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white' 
                        : 'bg-gradient-to-r from-gray-500 to-gray-600 text-white'
                    }`}>
                      {selectedStudent.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Role</Label>
                    <Badge className={`w-fit font-medium ${
                      selectedStudent.isAdmin 
                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white' 
                        : 'bg-gradient-to-r from-gray-400 to-gray-500 text-white'
                    }`}>
                      {selectedStudent.isAdmin ? "Admin" : "Student"}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Courses Enrolled</Label>
                    <p className="text-sm text-foreground">{selectedStudent.coursesEnrolled}</p>
                  </div>
                </div>
              </div>
            )}
          </Modal>



          {/* Add/Edit Student Modal */}
          <Modal isOpen={createStudent.isOpen} onClose={createStudent.close} className="max-w-md">
            <ModalHeader>
              <ModalTitle>
                {editingStudent ? "Edit Student" : "Add New Student"}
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
                  {editingStudent ? "New Password (leave blank to keep current)" : "Password"}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!editingStudent}
                />
              </div>
              <ModalFooter className="flex gap-2 pt-4">
                <Button 
                  type="submit" 
                  className="flex-1"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Saving..." : editingStudent ? "Update" : "Create"} Student
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => createStudent.close()}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </ModalFooter>
            </form>
          </Modal>
          </main>
        </div>
      </div>
    </PageTransition>
  )
}
