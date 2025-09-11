"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"

import { useSQLiteAuth } from "@/components/auth/sqlite-auth-context"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Shield,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCheck,
  MessageSquare,
  Link2,
  Settings,
  History,
  LogOut,
  Crown,
  User,
  Bell,
  HelpCircle,
  Palette,
  Lock,
  Activity,
  FileText,
  BookOpen,
  PlayCircle,
  Video,
  FolderOpen,
} from "lucide-react"
import toast from 'react-hot-toast'
import { ThemeToggle } from "@/components/theme/theme-toggle"
import NotificationPanel from "@/components/notifications/NotificationPanel"
import { GlobalSearch } from "@/components/ui/global-search"
import { cn } from "@/lib/utils"

interface AdminSidebarProps {
  className?: string
}

export function AdminSidebar({ className }: AdminSidebarProps) {
  const { user, logout } = useSQLiteAuth()
  const router = useRouter()
  const pathname = usePathname()

  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isCoursesExpanded, setIsCoursesExpanded] = useState(false)

  const handleSignOut = async () => {
    try {
      await logout()
    } catch (error) {
      toast.error("Error signing out: Please try again.")
    }
  }

  const navigationItems = [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/students", label: "Students", icon: Users },
    { href: "/admin/admins", label: "Admins", icon: UserCheck },
    { href: "/admin/groups", label: "Study Groups", icon: MessageSquare },
    { href: "/admin/links", label: "Links", icon: Link2 },
    { href: "/admin/categories", label: "Categories", icon: FileText },
    { href: "/admin/notifications", label: "Notifications", icon: Bell },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/admin/login-history", label: "Login History", icon: History },
  ]

  const courseSubItems = [
    { href: "/admin/courses", label: "All Courses", icon: GraduationCap },
    { href: "/admin/courses/units", label: "Units", icon: FolderOpen },
    { href: "/admin/courses/lessons", label: "Lessons", icon: BookOpen },
    { href: "/admin/courses/videos", label: "Videos", icon: Video },
  ]

  return (
    <div
      className={cn(
        "flex h-screen flex-col border-r border-border/50 bg-background/80 backdrop-blur-xl transition-all duration-300",
        isCollapsed ? "w-16" : "w-64",
        className
      )}
    >
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-purple-500/5 to-orange-500/5 pointer-events-none" />
      
      {/* Header */}
      <div className="relative p-4 border-b border-border/50">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <Link href="/admin/dashboard" className="group flex items-center gap-3 transition-all duration-200 hover:scale-105">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-primary to-purple-500 rounded-xl blur-lg opacity-20 group-hover:opacity-40 transition-opacity duration-200" />
                <div className="relative bg-gradient-to-r from-primary to-purple-500 rounded-xl p-2">
                  <Shield className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold bg-gradient-to-r from-primary via-purple-600 to-orange-600 bg-clip-text text-transparent">
                  WNX Admin
                </span>
                <span className="text-xs text-muted-foreground">Admin Portal</span>
              </div>
            </Link>
          )}
          
          {isCollapsed && (
            <div className="relative mx-auto">
              <div className="absolute inset-0 bg-gradient-to-r from-primary to-purple-500 rounded-xl blur-lg opacity-20" />
              <div className="relative bg-gradient-to-r from-primary to-purple-500 rounded-xl p-2">
                <Shield className="h-6 w-6 text-white" />
              </div>
            </div>
          )}
          
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="h-8 w-8 hover:bg-primary/10 hover:text-primary transition-all duration-200"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {navigationItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || (item.href !== '/admin/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 hover:shadow-md hover:scale-105",
                isActive 
                  ? "bg-gradient-to-r from-primary/20 to-purple-500/20 text-primary border border-primary/30 shadow-lg" 
                  : "hover:bg-gradient-to-r hover:from-primary/10 hover:to-purple-500/10 hover:text-primary",
                isCollapsed ? "justify-center px-2" : ""
              )}
            >
              <Icon className={cn(
                "h-5 w-5 transition-transform duration-200 group-hover:scale-110",
                isActive ? "text-primary" : "",
                isCollapsed ? "h-6 w-6" : ""
              )} />
              {!isCollapsed && (
                <span className="truncate">{item.label}</span>
              )}
            </Link>
          )
        })}
        
        {/* Courses Dropdown */}
        <div className="space-y-1">
          <Button
            variant="ghost"
            onClick={() => setIsCoursesExpanded(!isCoursesExpanded)}
            className={cn(
              "group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 hover:shadow-md hover:scale-105",
              pathname.startsWith('/admin/courses')
                ? "bg-gradient-to-r from-primary/20 to-purple-500/20 text-primary border border-primary/30 shadow-lg"
                : "hover:bg-gradient-to-r hover:from-primary/10 hover:to-purple-500/10 hover:text-primary",
              isCollapsed ? "justify-center px-2" : "justify-between"
            )}
          >
            <div className="flex items-center gap-3">
              <GraduationCap className={cn(
                "h-5 w-5 transition-transform duration-200 group-hover:scale-110",
                pathname.startsWith('/admin/courses') ? "text-primary" : "",
                isCollapsed ? "h-6 w-6" : ""
              )} />
              {!isCollapsed && (
                <span className="truncate">Courses</span>
              )}
            </div>
            {!isCollapsed && (
              isCoursesExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )
            )}
          </Button>
          
          {/* Course Sub-items */}
          {isCoursesExpanded && !isCollapsed && (
            <div className="ml-6 space-y-1">
              {courseSubItems.map((subItem) => {
                const SubIcon = subItem.icon
                const isSubActive = pathname === subItem.href
                return (
                  <Link
                    key={subItem.href}
                    href={subItem.href}
                    className={cn(
                      "group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:shadow-md hover:scale-105",
                      isSubActive
                        ? "bg-gradient-to-r from-primary/15 to-purple-500/15 text-primary border border-primary/20 shadow-md"
                        : "hover:bg-gradient-to-r hover:from-primary/8 hover:to-purple-500/8 hover:text-primary"
                    )}
                  >
                    <SubIcon className={cn(
                      "h-4 w-4 transition-transform duration-200 group-hover:scale-110",
                      isSubActive ? "text-primary" : ""
                    )} />
                    <span className="truncate">{subItem.label}</span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Quick Actions */}
      {!isCollapsed && (
        <div className="p-4 border-t border-border/50 space-y-3">
          <div className="flex items-center gap-2">
            <GlobalSearch variant="compact" className="flex-1" />
            <NotificationPanel />
            <ThemeToggle />
          </div>
        </div>
      )}

      {/* User Profile */}
      <div className="p-4 border-t border-border/50">
        {isCollapsed ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full h-12 p-0 hover:ring-2 hover:ring-primary/20 transition-all duration-200">
                <Avatar className="h-10 w-10 border-2 border-primary/20">
                  <AvatarFallback className="bg-gradient-to-r from-primary to-purple-500 text-white font-semibold">
                    {user?.email?.charAt(0).toUpperCase() || "A"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-72 bg-background/95 backdrop-blur-xl border border-border/50 shadow-2xl" align="end" side="right">
              <UserDropdownContent user={user} handleSignOut={handleSignOut} />
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-purple-500/5">
              <Avatar className="h-10 w-10 border-2 border-primary/20">
                <AvatarFallback className="bg-gradient-to-r from-primary to-purple-500 text-white font-semibold">
                  {user?.email?.charAt(0).toUpperCase() || "A"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col space-y-1 leading-none min-w-0">
                <p className="font-medium text-foreground text-sm truncate">{user?.email}</p>
                <div className="flex items-center gap-1">
                  <Crown className="h-3 w-3 text-primary" />
                  <p className="text-xs text-muted-foreground">Administrator</p>
                </div>
              </div>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full justify-start gap-2 hover:bg-primary/10 hover:text-primary transition-all duration-200">
                  <User className="h-4 w-4" />
                  Account Settings
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72 bg-background/95 backdrop-blur-xl border border-border/50 shadow-2xl" align="end" side="right">
                <UserDropdownContent user={user} handleSignOut={handleSignOut} />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </div>
  )
}

function UserDropdownContent({ user, handleSignOut }: { user: any, handleSignOut: () => void }) {
  return (
    <>
      <div className="flex items-center justify-start gap-3 p-4 bg-gradient-to-r from-primary/5 to-purple-500/5">
        <Avatar className="h-12 w-12 border-2 border-primary/20">
          <AvatarFallback className="bg-gradient-to-r from-primary to-purple-500 text-white font-semibold">
            {user?.email?.charAt(0).toUpperCase() || "A"}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col space-y-1 leading-none">
          <p className="font-semibold text-foreground">{user?.email}</p>
          <div className="flex items-center gap-1">
            <Crown className="h-3 w-3 text-primary" />
            <p className="text-xs text-muted-foreground">Administrator</p>
          </div>
        </div>
      </div>
      <DropdownMenuSeparator className="bg-border/50" />
      
      {/* Profile Section */}
      <div className="p-1">
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <User className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Profile Settings</span>
            <span className="text-xs text-muted-foreground">Manage your account</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <Bell className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Notifications</span>
            <span className="text-xs text-muted-foreground">Configure alerts</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <Palette className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Appearance</span>
            <span className="text-xs text-muted-foreground">Theme and display</span>
          </div>
        </DropdownMenuItem>
      </div>
      
      <DropdownMenuSeparator className="bg-border/50" />
      
      {/* Admin Tools */}
      <div className="p-1">
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <Settings className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Admin Settings</span>
            <span className="text-xs text-muted-foreground">System configuration</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <Activity className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Activity Log</span>
            <span className="text-xs text-muted-foreground">View system activity</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <FileText className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Reports</span>
            <span className="text-xs text-muted-foreground">Generate reports</span>
          </div>
        </DropdownMenuItem>
      </div>
      
      <DropdownMenuSeparator className="bg-border/50" />
      
      {/* Help & Security */}
      <div className="p-1">
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <HelpCircle className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Help & Support</span>
            <span className="text-xs text-muted-foreground">Get assistance</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
          <Lock className="mr-3 h-4 w-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Security</span>
            <span className="text-xs text-muted-foreground">Password & privacy</span>
          </div>
        </DropdownMenuItem>
      </div>
      
      <DropdownMenuSeparator className="bg-border/50" />
      
      <div className="p-1">
        <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive focus:bg-destructive/10 m-1 rounded-md transition-colors duration-200">
          <LogOut className="mr-3 h-4 w-4" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">Sign Out</span>
            <span className="text-xs text-muted-foreground/70">End your session</span>
          </div>
        </DropdownMenuItem>
      </div>
    </>
  )
}