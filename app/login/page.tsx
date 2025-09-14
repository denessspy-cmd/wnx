"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BookOpen, ArrowLeft, Sparkles, Shield, Users, GraduationCap, Eye, EyeOff, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { FadeIn, SlideUp, PageTransition } from "@/components/ui/optimized-animations"

export default function StudentLoginPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { login, register, isAuthenticated, isAdmin, loading } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  // Added logo image for student login page

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && isAuthenticated) {
      if (isAdmin) {
        router.push('/admin/dashboard')
      } else {
        router.push('/dashboard')
      }
    }
  }, [loading, isAuthenticated, isAdmin, router])

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    // Client validation
    const errors: string[] = []
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push("Enter a valid email address.")
    }
    if (!password || password.length < 6) {
      errors.push("Password must be at least 6 characters.")
    }
    if (errors.length) {
      toast({ title: "Invalid input", description: errors.join(" \u2022 "), variant: "destructive" })
      setIsLoading(false)
      return
    }

    try {
      const result = await login(email, password)
      
      if (result.success) {
        toast({
          title: "Welcome back!",
          description: "Successfully logged in to your account.",
        })
        
        // Small delay to ensure auth context is updated
        setTimeout(() => {
          // Safe localStorage access to prevent hydration issues
          const isAdminUser = typeof window !== 'undefined' 
            ? localStorage.getItem('isAdmin') === 'true'
            : false
          
          if (isAdminUser) {
            router.push('/admin/dashboard')
          } else {
            router.push('/dashboard')
          }
        }, 100)
      } else {
        toast({
          title: "Login failed",
          description: result.error || "Please check your credentials and try again.",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const fullName = formData.get("fullName") as string
    const phone = formData.get("phone") as string
    const generation = formData.get("generation") as string
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    // Client validation
    const errors: string[] = []
    if (!fullName || fullName.trim().length < 3) {
      errors.push("Full name must be at least 3 characters.")
    }
    if (!phone || !/^\+?[0-9\-\s]{8,15}$/.test(phone)) {
      errors.push("Enter a valid phone number.")
    }
    const genNum = parseInt(generation)
    if (!genNum || genNum < 1950 || genNum > 2015) {
      errors.push("Enter a valid birth year (1950-2015).")
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push("Enter a valid email address.")
    }
    if (!password || password.length < 6) {
      errors.push("Password must be at least 6 characters.")
    }
    if (errors.length) {
      toast({ title: "Invalid input", description: errors.join(" \u2022 "), variant: "destructive" })
      setIsLoading(false)
      return
    }

    try {
      const result = await register({
        email,
        password,
        full_name: fullName,
        phone,
        generation: generation ? generation : undefined,
      })

      if (result.success) {
        toast({
          title: "Account created!",
          description: "Welcome to WNX Platform. You can now start learning.",
        })
        
        // Get user data from localStorage to determine redirect
        const isAdminUser = localStorage.getItem('isAdmin') === 'true'
        
        // Immediate navigation after successful registration
        if (isAdminUser) {
          router.push('/admin/dashboard')
        } else {
          router.push('/dashboard')
        }
      } else {
        toast({
          title: "Registration failed",
          description: result.error || "Please check your information and try again.",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      toast({
        title: "Registration failed",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-primary/3 to-blue-500/3 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <FadeIn>
          <div className="text-center mb-8">
            {/* Logo */}
            <div className="flex flex-col items-center justify-center mb-6">
              <div className="relative group mb-4">
                <div className="absolute -inset-1 bg-gradient-to-r from-yellow-500 to-red-500 rounded-xl blur-xl opacity-70 group-hover:opacity-90 transition duration-1000"></div>
                <div className="relative h-32 w-32 bg-[url('/book-image-new.jpg?t=1234')] bg-cover bg-center rounded-xl border-4 border-yellow-500 shadow-2xl shadow-yellow-500/30 group-hover:shadow-yellow-500/50 transition-all duration-500 group-hover:scale-110" style={{ filter: 'brightness(1.1) contrast(1.1) saturate(1.2)', transform: 'rotate(0deg)' }}>
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/30 to-red-500/30 rounded-xl opacity-70 group-hover:opacity-90 transition duration-500"></div>
                </div>
              </div>
              <h2 className="text-3xl font-bold mb-2">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500">WNX Platform</span>
              </h2>
              <p className="text-xl font-medium mb-4">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-red-500">Educational Excellence</span>
              </p>
            </div>
            
            <div className="flex items-center justify-center mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary to-blue-500 rounded-full blur-lg opacity-20 animate-pulse" />
              <BookOpen className="h-12 w-12 text-primary relative z-10" />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            WNX Platform
          </h1>
          <p className="text-muted-foreground text-lg">Your Gateway to Academic Excellence</p>
          </div>
          {/* Stats */}
          <div className="flex items-center justify-center gap-6 mt-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4 text-primary" />
              <span>10K+ Students</span>
            </div>
            <div className="flex items-center gap-1">
              <GraduationCap className="h-4 w-4 text-blue-500" />
              <span>500+ Courses</span>
            </div>
            <div className="flex items-center gap-1">
              <Shield className="h-4 w-4 text-green-500" />
              <span>Secure</span>
            </div>
          </div>
        </FadeIn>

        <SlideUp>
          <Card className="backdrop-blur-sm bg-card/50 border shadow-2xl">
          <CardHeader className="text-center pb-4">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <CardTitle className="text-2xl bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Student Portal
              </CardTitle>
            </div>
            <CardDescription className="text-base">
              Access your courses and track your learning progress
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-muted/50 backdrop-blur-sm">
                <TabsTrigger value="login" className="data-[state=active]:bg-background data-[state=active]:shadow-md transition-all duration-200">
                  Login
                </TabsTrigger>
                <TabsTrigger value="register" className="data-[state=active]:bg-background data-[state=active]:shadow-md transition-all duration-200">
                  Register
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-6">
                <form onSubmit={handleLogin} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium text-foreground">
                      Email Address
                    </Label>
                    <Input 
                      id="email" 
                      name="email" 
                      type="email" 
                      placeholder="Enter your email" 
                      className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all duration-200" 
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
                        className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all duration-200 pr-10" 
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
                    className="w-full h-11 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02]" 
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Signing in...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Sign In
                      </div>
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="mt-6">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName" className="text-sm font-medium text-foreground">
                        Full Name
                      </Label>
                      <Input 
                        id="fullName" 
                        name="fullName" 
                        placeholder="Enter your full name" 
                        className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all duration-200" 
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-sm font-medium text-foreground">
                        Phone Number
                      </Label>
                      <Input 
                        id="phone" 
                        name="phone" 
                        placeholder="Enter your phone" 
                        className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all duration-200" 
                        required 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="generation" className="text-sm font-medium text-foreground">
                      Birth Year
                    </Label>
                    <Input
                      id="generation"
                      name="generation"
                      type="number"
                      placeholder="Enter your birth year"
                      min="1950"
                      max="2010"
                      className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all duration-200"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium text-foreground">
                      Email Address
                    </Label>
                    <Input 
                      id="email" 
                      name="email" 
                      type="email" 
                      placeholder="Enter your email" 
                      className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all duration-200" 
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
                        placeholder="Create a password" 
                        className="h-11 bg-background/50 border-muted-foreground/20 focus:border-primary focus:ring-primary/20 transition-all duration-200 pr-10" 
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
                    className="w-full h-11 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-600/90 hover:to-blue-600/90 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02]" 
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Creating account...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4" />
                        Create Account
                      </div>
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
          </Card>
        </SlideUp>

        <FadeIn>
          <div className="mt-8 text-center space-y-4">
          <div className="flex items-center justify-center gap-4">
            <Link href="/admin/login">
              <Button variant="outline" className="bg-background/50 backdrop-blur-sm border-muted-foreground/20 hover:bg-muted/50 transition-all duration-200">
                <Shield className="h-4 w-4 mr-2" />
                Admin Login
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
            <p>By signing in, you agree to our Terms of Service and Privacy Policy</p>
          </div>
          </div>
        </FadeIn>
      </div>
      </div>

    </PageTransition>
  )
}
