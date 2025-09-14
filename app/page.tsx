"use client"

import React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, Users, Award, BarChart2, BarChart3, Sparkles, ArrowRight, Star, Zap, Shield, Globe, User, LogOut, Mail } from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition } from "@/components/ui/optimized-animations"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { CompactThemeToggle } from "@/components/theme/theme-toggle"

export default function HomePage() {
  const { user, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
  }

  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const getDashboardLink = () => {
    console.log(user)
    if (user?.is_admin) {
      return '/admin/dashboard'
    }
    return '/dashboard'
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        {/* Modern Header */}
        <FadeIn>
          <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-yellow-500 to-red-500 rounded-xl blur-xl opacity-70 group-hover:opacity-90 transition duration-1000"></div>
                <div className="relative h-12 w-12 bg-[url('/book-image-new.jpg?t=1234')] bg-cover bg-center rounded-xl border-4 border-yellow-500 shadow-2xl shadow-yellow-500/30 group-hover:shadow-yellow-500/50 transition-all duration-500 group-hover:scale-110" style={{ filter: 'brightness(1.1) contrast(1.1) saturate(1.2)' }}>
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/30 to-red-500/30 rounded-xl opacity-70 group-hover:opacity-90 transition duration-500"></div>
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500">WNX Platform</h1>
                <p className="text-xs bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-red-500">Educational Excellence</p>
              </div>
            </div>
            <nav className="flex items-center gap-3">
              {user ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground hidden sm:inline">
                    Welcome, {user.name}
                  </span>
                  <div>
                  <CompactThemeToggle />
                  </div>
                  <Link href={getDashboardLink()}>
                    <Button variant="outline" className="transition-all hover:scale-105">
                      Dashboard
                    </Button>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-gradient-primary text-white">
                            {getUserInitials(user.name)}
                          </AvatarFallback>
                        </Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                      <div className="flex items-center justify-start gap-2 p-2">
                        <div className="flex flex-col space-y-1 leading-none">
                          <p className="font-medium">{user.name}</p>
                          <p className="w-[200px] truncate text-sm text-muted-foreground">
                            {user.email}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {user.is_admin ? 'Admin' : 'Student'}
                          </p>
                        </div>
                      </div>
                      <DropdownMenuItem asChild>
                        <Link href={getDashboardLink()} className="cursor-pointer">
                          <User className="mr-2 h-4 w-4" />
                          <span>Dashboard</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Logout</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="outline" className="transition-all hover:scale-105">
                      Student Login
                    </Button>
                  </Link>
                  <Link href="/admin/login">
                    <Button className="bg-gradient-primary hover:opacity-90 transition-all hover:scale-105">
                      Admin Login
                    </Button>
                  </Link>
                </>
              )}
            </nav>
            </div>
          </div>
        </header>
        </FadeIn>

        {/* Modern Hero Section */}
        <section className="relative py-24 px-4 overflow-hidden">
          {/* Background Elements */}
          <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 via-orange-500/5 to-red-500/5"></div>
          <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-r from-yellow-500/20 to-red-500/20 rounded-full blur-3xl opacity-20 animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-r from-yellow-500/15 to-red-500/15 rounded-full blur-3xl opacity-15 animate-pulse" style={{animationDelay: '1s'}}></div>
          
          <div className="container mx-auto text-center relative z-10">
            {/* Large Logo Display */}
            <div className="flex justify-center mb-12">
              <div className="relative group">
                <div className="absolute -inset-2 bg-gradient-to-r from-yellow-500 to-red-500 rounded-xl blur-xl opacity-70 group-hover:opacity-90 transition duration-1000"></div>
                <div className="relative h-40 w-40 bg-[url('/book-image-new.jpg?t=1234')] bg-cover bg-center rounded-xl border-4 border-yellow-500 shadow-2xl shadow-yellow-500/30 group-hover:shadow-yellow-500/50 transition-all duration-500 group-hover:scale-110" style={{ filter: 'brightness(1.1) contrast(1.1) saturate(1.2)' }}>
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/30 to-red-500/30 rounded-xl opacity-70 group-hover:opacity-90 transition duration-500"></div>
                </div>
              </div>
            </div>
            
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500/10 to-red-500/10 border border-yellow-500/20 rounded-full px-4 py-2 mb-8">
              <Sparkles className="h-4 w-4 text-yellow-500" />
              <span className="text-sm font-medium text-yellow-600">Next-Generation Learning Platform</span>
            </div>
            
            <SlideUp delay={0.1}>
            <h2 className="text-5xl md:text-7xl font-bold mb-6 text-balance">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500">Excellence</span> in{' '}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-red-500">Educational</span>{' '}
              Technology
            </h2>
            </SlideUp>
            
            <SlideUp delay={0.2}>
            <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto text-pretty leading-relaxed">
              Empowering students and educators with comprehensive learning management tools, 
              interactive courses, and advanced progress tracking in a beautiful, modern interface.
            </p>
            </SlideUp>
            
            <SlideUp delay={0.3}>
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <Link href="/login">
                <Button size="lg" className="w-full sm:w-auto bg-gradient-to-r from-yellow-500 to-red-500 hover:opacity-90 transition-all hover:scale-105 group px-8 py-4 text-lg">
                  Start Learning Today
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="#features">
                <Button variant="outline" size="lg" className="w-full sm:w-auto bg-transparent border-yellow-500/50 hover:bg-yellow-500/5 text-yellow-700 hover:text-yellow-600 transition-all hover:scale-105 px-8 py-4 text-lg">
                  Explore Features
                </Button>
              </Link>
            </div>
            </SlideUp>
            
            {/* Stats */}
            <StaggerContainer>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 max-w-2xl mx-auto">
              <FadeIn>
              <div className="text-center">
                <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 mb-2">10K+</div>
                <div className="text-yellow-700/70">Active Students</div>
              </div>
              </FadeIn>
              <FadeIn>
              <div className="text-center">
                <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-red-500 mb-2">500+</div>
                <div className="text-yellow-700/70">Courses Available</div>
              </div>
              </FadeIn>
              <FadeIn>
              <div className="text-center">
                <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 mb-2">98%</div>
                <div className="text-yellow-700/70">Success Rate</div>
              </div>
              </FadeIn>
            </div>
            </StaggerContainer>
          </div>
      </section>

      {/* Modern Features Section */}
      <section id="features" className="py-24 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-yellow-500/5 to-background"></div>
        <div className="container mx-auto relative z-10">
          <SlideUp>
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500/10 to-red-500/10 border border-yellow-500/20 rounded-full px-4 py-2 mb-6">
              <Star className="h-4 w-4 text-yellow-500" />
              <span className="text-sm font-medium text-yellow-600">Powerful Features</span>
            </div>
            <h3 className="text-4xl md:text-5xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500">Platform Features</h3>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Discover the tools and features that make learning engaging, effective, and enjoyable.
            </p>
          </div>
          </SlideUp>
          
          <StaggerContainer>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FadeIn>
            <Card className="card-modern group border-0 bg-gradient-to-br from-card to-card/50">
              <CardHeader className="text-center">
                <div className="relative mx-auto mb-4">
                  <div className="absolute inset-0 bg-gradient-primary rounded-2xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity"></div>
                  <div className="relative bg-gradient-primary rounded-2xl p-4 w-fit mx-auto">
                    <BookOpen className="h-8 w-8 text-white" />
                  </div>
                </div>
                <CardTitle className="text-xl group-hover:text-primary transition-colors">Interactive Courses</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <CardDescription className="text-base leading-relaxed">
                  Engaging video lessons with progress tracking and interactive elements that adapt to your learning style.
                </CardDescription>
              </CardContent>
            </Card>
            </FadeIn>

            <FadeIn>
            <Card className="card-modern group border-0 bg-gradient-to-br from-card to-card/50">
              <CardHeader className="text-center">
                <div className="relative mx-auto mb-4">
                  <div className="absolute inset-0 bg-gradient-accent rounded-2xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity"></div>
                  <div className="relative bg-gradient-accent rounded-2xl p-4 w-fit mx-auto">
                    <Users className="h-8 w-8 text-white" />
                  </div>
                </div>
                <CardTitle className="text-xl group-hover:text-accent transition-colors">Study Groups</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <CardDescription className="text-base leading-relaxed">
                  Collaborative learning environments for peer-to-peer education and knowledge sharing.
                </CardDescription>
              </CardContent>
            </Card>
            </FadeIn>

            <FadeIn>
            <Card className="card-modern group border-0 bg-gradient-to-br from-card to-card/50">
              <CardHeader className="text-center">
                <div className="relative mx-auto mb-4">
                  <div className="absolute inset-0 bg-gradient-primary rounded-2xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity"></div>
                  <div className="relative bg-gradient-primary rounded-2xl p-4 w-fit mx-auto">
                    <Award className="h-8 w-8 text-white" />
                  </div>
                </div>
                <CardTitle className="text-xl group-hover:text-primary transition-colors">Progress Tracking</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <CardDescription className="text-base leading-relaxed">
                  Comprehensive analytics to monitor learning progress and celebrate achievements.
                </CardDescription>
              </CardContent>
            </Card>
            </FadeIn>

            <FadeIn>
            <Card className="card-modern group border-0 bg-gradient-to-br from-card to-card/50">
              <CardHeader className="text-center">
                <div className="relative mx-auto mb-4">
                  <div className="absolute inset-0 bg-gradient-accent rounded-2xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity"></div>
                  <div className="relative bg-gradient-accent rounded-2xl p-4 w-fit mx-auto">
                    <BarChart3 className="h-8 w-8 text-white" />
                  </div>
                </div>
                <CardTitle className="text-xl group-hover:text-accent transition-colors">Admin Dashboard</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <CardDescription className="text-base leading-relaxed">
                  Powerful management tools for course administration and comprehensive student oversight.
                </CardDescription>
              </CardContent>
            </Card>
            </FadeIn>
          </div>
          </StaggerContainer>
        </div>
      </section>
      
      {/* Why Choose Us Section */}
      <section className="py-24 px-4 bg-gradient-to-br from-primary/5 to-accent/5">
        <div className="container mx-auto">
          <SlideUp>
          <div className="text-center mb-16">
            <h3 className="text-4xl md:text-5xl font-bold mb-6 text-gradient-accent">Why Choose WNX Platform?</h3>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Experience the difference with our cutting-edge educational technology.
            </p>
          </div>
          </SlideUp>
          
          <StaggerContainer>
          <div className="grid md:grid-cols-3 gap-8">
            <FadeIn>
            <div className="p-6 bg-card rounded-xl border border-yellow-500/20 shadow-sm hover:shadow-yellow-500/10 transition-all duration-300">
              <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 p-3 rounded-lg w-fit mb-4">
                <Zap className="h-6 w-6 text-yellow-600" />
              </div>
              <h4 className="text-xl font-semibold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-yellow-600 to-orange-600">Lightning Fast</h4>
              <p className="text-yellow-700/70">Optimized performance ensures smooth learning experiences across all devices and platforms.</p>
            </div>
            </FadeIn>
            
            <FadeIn>
            <div className="p-6 bg-card rounded-xl border border-orange-500/20 shadow-sm hover:shadow-orange-500/10 transition-all duration-300">
              <div className="bg-gradient-to-r from-orange-500/10 to-red-500/10 p-3 rounded-lg w-fit mb-4">
                <Shield className="h-6 w-6 text-orange-600" />
              </div>
              <h4 className="text-xl font-semibold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-orange-600 to-red-600">Secure & Private</h4>
              <p className="text-orange-700/70">Enterprise-grade security protects your data with advanced encryption and privacy controls.</p>
            </div>
            </FadeIn>
            
            <FadeIn>
            <div className="p-6 bg-card rounded-xl border border-red-500/20 shadow-sm hover:shadow-red-500/10 transition-all duration-300">
              <div className="bg-gradient-to-r from-red-500/10 to-yellow-500/10 p-3 rounded-lg w-fit mb-4">
                <Globe className="h-6 w-6 text-red-600" />
              </div>
              <h4 className="text-xl font-semibold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-yellow-600">Global Access</h4>
              <p className="text-red-700/70">Learn from anywhere in the world with our cloud-based platform and mobile-first design.</p>
            </div>
            </FadeIn>
          </div>
          </StaggerContainer>
        </div>
      </section>

      {/* Contact Us Section */}
      <section id="contact" className="py-24 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background to-yellow-500/5"></div>
        <div className="container mx-auto relative z-10">
          <SlideUp>
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500/10 to-red-500/10 border border-yellow-500/20 rounded-full px-4 py-2 mb-6">
              <Mail className="h-4 w-4 text-yellow-500" />
              <span className="text-sm font-medium text-yellow-600">Get in Touch</span>
            </div>
            <h3 className="text-4xl md:text-5xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500">Contact Us</h3>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Have questions about our platform? We're here to help you get started.
            </p>
          </div>
          </SlideUp>
        </div>
      </section>
      
      {/* Modern Footer */}
      <footer className="relative border-t border-yellow-500/10 py-16 px-4 bg-gradient-to-br from-yellow-500/5 to-background">
        <div className="absolute inset-0 bg-gradient-to-t from-yellow-500/5 to-transparent"></div>
        <div className="container mx-auto relative z-10">
          <FadeIn>
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 to-red-500 rounded-lg blur-sm opacity-75"></div>
                <BookOpen className="relative h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500">WNX Platform</h3>
            </div>
            <p className="text-lg text-yellow-700/70 mb-8 max-w-md mx-auto">
              Empowering education through innovative technology and modern learning experiences.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <Link href="/login">
                <Button className="bg-gradient-to-r from-yellow-500 to-red-500 text-white font-medium hover:from-yellow-600 hover:to-red-600 transition-all duration-300 shadow-md hover:shadow-yellow-500/20">
                  Student Login
                </Button>
              </Link>
              <Link href="/admin/login">
                <Button variant="outline" className="bg-white/10 text-yellow-600 font-medium border border-yellow-500/30 hover:bg-yellow-500/10 transition-all duration-300 shadow-sm hover:shadow-yellow-500/10">
                  Admin Login
                </Button>
              </Link>
            </div>
          </div>
          </FadeIn>
          
          <FadeIn delay={0.2}>
          <div className="border-t border-border/50 pt-8 text-center">
            <p className="text-muted-foreground">
              © 2024 WNX Platform. All rights reserved. Built with ❤️ for educators and learners worldwide.
            </p>
          </div>
          </FadeIn>
        </div>
      </footer>
    </div>
    </PageTransition>
  )
}
