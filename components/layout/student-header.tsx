"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BookOpen, Menu, Home, GraduationCap, StickyNote, Link2, Users, LogOut, Sparkles, Search, User, Bell, HelpCircle, Palette, Lock, BarChart3, Calendar, Award } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { ThemeToggle, CompactThemeToggle } from "@/components/theme/theme-toggle"
import NotificationPanel from "@/components/notifications/NotificationPanel"
import { GlobalSearch } from "@/components/ui/global-search"

export function StudentHeader() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)

  const handleSignOut = async () => {
    try {
      await logout()
    } catch (error) {
      toast({
        title: "Error signing out",
        description: "Please try again.",
        variant: "destructive",
      })
    }
  }

  const navigationItems = [
    { href: "/dashboard", label: "Dashboard", icon: Home },
    { href: "/courses/tahseli", label: "Tahseli Courses", icon: GraduationCap },
    { href: "/courses/qudurat", label: "Qudurat Courses", icon: GraduationCap },
    { href: "/notes", label: "My Notes", icon: StickyNote },
    { href: "/links", label: "Important Links", icon: Link2 },
    { href: "/groups", label: "Study Groups", icon: Users },
  ]

  const NavItems = ({ mobile = false }: { mobile?: boolean }) => (
    <>
      {navigationItems.map((item) => {
        const Icon = item.icon
        const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`group flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 hover:shadow-md hover:scale-105 ${
              isActive 
                ? "bg-gradient-to-r from-primary/20 to-blue-500/20 text-primary border border-primary/30 shadow-lg" 
                : "hover:bg-gradient-to-r hover:from-primary/10 hover:to-blue-500/10 hover:text-primary"
            } ${
              mobile ? "w-full" : ""
            }`}
            onClick={() => mobile && setIsOpen(false)}
          >
            <Icon className={`h-4 w-4 transition-transform duration-200 group-hover:scale-110 ${
              isActive ? "text-primary" : ""
            }`} />
            {item.label}
          </Link>
        )
      })}
    </>
  )

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 shadow-lg">
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-blue-500/5 pointer-events-none" />
      
      <div className="container mx-auto px-4 py-4 relative">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/dashboard" className="group flex items-center gap-3 transition-all duration-200 hover:scale-105">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary to-blue-500 rounded-xl blur-lg opacity-20 group-hover:opacity-40 transition-opacity duration-200" />
              <div className="relative bg-gradient-to-r from-primary to-blue-500 rounded-xl p-2">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold bg-gradient-to-r from-primary via-blue-600 to-purple-600 bg-clip-text text-transparent">
                WNX Platform
              </span>
              <span className="text-xs text-muted-foreground hidden sm:block">Student Portal</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2 bg-muted/30 backdrop-blur-sm rounded-full px-4 py-2 border border-border/50">
            <NavItems />
          </nav>

          {/* User Menu */}
          <div className="flex items-center gap-3">
            {/* Quick Actions */}
            <div className="hidden sm:flex items-center gap-2">
              <GlobalSearch variant="compact" placeholder="Search courses, notes, groups..." />
              <NotificationPanel />
              <ThemeToggle />
            </div>
            
            {/* Mobile Quick Actions */}
            <div className="sm:hidden flex items-center gap-2">
              <NotificationPanel />
              <CompactThemeToggle />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full hover:ring-2 hover:ring-primary/20 transition-all duration-200">
                  <Avatar className="h-10 w-10 border-2 border-primary/20">
                    <AvatarFallback className="bg-gradient-to-r from-primary to-blue-500 text-white font-semibold">
                      {user?.email?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72 bg-background/95 backdrop-blur-xl border border-border/50 shadow-2xl" align="end" forceMount>
                <div className="flex items-center justify-start gap-3 p-4 bg-gradient-to-r from-primary/5 to-purple-500/5">
                  <Avatar className="h-12 w-12 border-2 border-primary/20">
                    <AvatarFallback className="bg-gradient-to-r from-primary to-purple-500 text-white font-semibold">
                      {user?.email?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-semibold text-foreground">{user?.email}</p>
                    <div className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-primary" />
                      <p className="text-xs text-muted-foreground">Student Account</p>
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
                
                {/* Learning Tools */}
                <div className="p-1">
                  <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
                    <BarChart3 className="mr-3 h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">Progress Report</span>
                      <span className="text-xs text-muted-foreground">View your learning stats</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
                    <Calendar className="mr-3 h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">Study Schedule</span>
                      <span className="text-xs text-muted-foreground">Plan your learning</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="m-1 rounded-md hover:bg-accent/50 transition-colors duration-200">
                    <Award className="mr-3 h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">Achievements</span>
                      <span className="text-xs text-muted-foreground">View your badges</span>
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
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile Menu */}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden h-10 w-10 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-200">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[320px] sm:w-[400px] bg-background/95 backdrop-blur-xl border-l border-border/50">
                <div className="flex flex-col gap-6 py-6">
                  {/* Mobile Header */}
                  <div className="flex items-center gap-3 pb-6 border-b border-border/50">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-primary to-blue-500 rounded-xl blur-lg opacity-20" />
                      <div className="relative bg-gradient-to-r from-primary to-blue-500 rounded-xl p-2">
                        <BookOpen className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-lg font-bold bg-gradient-to-r from-primary via-blue-600 to-purple-600 bg-clip-text text-transparent">
                        WNX Platform
                      </span>
                      <span className="text-xs text-muted-foreground">Student Portal</span>
                    </div>
                  </div>
                  
                  {/* Mobile Navigation */}
                  <nav className="flex flex-col gap-2">
                    <NavItems mobile />
                  </nav>
                  
                  {/* Mobile User Info */}
                  <div className="mt-auto pt-6 border-t border-border/50">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-blue-500/5">
                      <Avatar className="h-10 w-10 border-2 border-primary/20">
                        <AvatarFallback className="bg-gradient-to-r from-primary to-blue-500 text-white font-semibold">
                          {user?.email?.charAt(0).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col space-y-1 leading-none">
                        <p className="font-medium text-foreground text-sm">{user?.email}</p>
                        <div className="flex items-center gap-1">
                          <Sparkles className="h-3 w-3 text-primary" />
                          <p className="text-xs text-muted-foreground">Student Account</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}
