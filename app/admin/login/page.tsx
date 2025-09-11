"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import Link from "next/link"
// Removed direct database imports - using API routes instead
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Shield, ArrowLeft, Sparkles, Lock, Users, Settings, Eye, EyeOff, ClipboardSignature } from "lucide-react"
import toast from "react-hot-toast"
import { FadeIn, SlideUp, PageTransition } from "@/components/ui/optimized-animations"

export default function AdminLoginPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()
  const { login, user } = useAuth()


  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    // Client validation
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid email address.")
      setIsLoading(false)
      return
    }
    if (!password || password.length < 6) {
      toast.error("Password must be at least 6 characters.")
      setIsLoading(false)
      return
    }

    try {
      const result = await login(email, password)
      
      if (result.success) {
        // Small delay to ensure auth context is updated
        setTimeout(() => {
          const isAdminUser = localStorage.getItem('isAdmin') === 'true'
          console.log(isAdminUser)
          if (isAdminUser) {
            toast.success("Admin access granted! Welcome to the admin dashboard.")
            router.push("/admin/dashboard")
          } else {
            toast.error("Access denied. You don't have admin privileges.")
          }
        }, 100)
      } else {
        toast.error(result.error || "Login failed. Please check your credentials and try again.")
      }
    } catch (error: any) {
      toast.error(error.message || "Login failed. Please check your credentials and try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-red-500/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-red-500/3 to-orange-500/3 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>
      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <FadeIn>
          <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-orange-500 rounded-full blur-lg opacity-20 animate-pulse" />
              <Shield className="h-12 w-12 text-red-500 relative z-10" />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 bg-clip-text text-transparent mb-2">
            Admin Portal
          </h1>
          <p className="text-muted-foreground text-lg">Secure Administrative Access</p>
          </div>
          {/* Stats */}
          <div className="flex items-center justify-center gap-6 mt-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4 text-red-500" />
              <span>Admin Only</span>
            </div>
            <div className="flex items-center gap-1">
              <Settings className="h-4 w-4 text-orange-500" />
              <span>Full Control</span>
            </div>
            <div className="flex items-center gap-1">
              <Lock className="h-4 w-4 text-yellow-500" />
              <span>Encrypted</span>
            </div>
          </div>
        </FadeIn>

        <SlideUp>
          <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
          <CardHeader className="text-center pb-4 relative">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Shield className="h-5 w-5 text-red-500" />
              <CardTitle className="text-2xl bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Administrator Login
              </CardTitle>
            </div>
            <CardDescription className="text-base">
              Access the admin dashboard to manage courses and students
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-foreground">
                  Admin Email
                </Label>
                <Input 
                  id="email" 
                  name="email" 
                  type="email" 
                  placeholder="Enter your admin email" 
                  className="h-11 bg-background/50 border-muted-foreground/20 focus:border-red-500 focus:ring-red-500/20 transition-all duration-200" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-foreground">
                  Password
                </Label>
                <div className="relative">
                  <Input 
                    id="password" 
                    name="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder="Enter your password" 
                    className="h-11 bg-background/50 border-muted-foreground/20 focus:border-red-500 focus:ring-red-500/20 transition-all duration-200 pr-10" 
                    required 
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button 
                type="submit" 
                className="w-full h-11 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-600/90 hover:to-orange-600/90 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02]" 
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Verifying...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Admin Login
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
          </Card>
        </SlideUp>

        <FadeIn>
          <div className="mt-8 text-center space-y-4">
          <div className="flex items-center justify-center gap-4">
            <Link href="/login">
              <Button variant="outline" className="bg-background/50 backdrop-blur-sm border-muted-foreground/20 hover:bg-muted/50 transition-all duration-200">
                <Users className="h-4 w-4 mr-2" />
                Student Login
              </Button>
            </Link>
            <Link href="/">
              <Button variant="ghost" className="hover:bg-muted/50 transition-all duration-200">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>
          
          <div className="text-xs text-muted-foreground">
            <p>Authorized personnel only. All access is monitored and logged.</p>
          </div>
          </div>
        </FadeIn>
      </div>
  </div>

    </PageTransition>
  )
}
