"use client"

import React, { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { 
  Search, 
  Users, 
  GraduationCap, 
  FileText, 
  Link2, 
  MessageSquare, 
  Settings,
  Clock,
  TrendingUp,
  Hash
} from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

interface SearchResult {
  id: string
  title: string
  description: string
  type: 'page' | 'student' | 'course' | 'note' | 'link' | 'group'
  url: string
  category?: string
  lastAccessed?: Date
}

interface GlobalSearchProps {
  className?: string
  placeholder?: string
  variant?: 'default' | 'compact'
}

// Mock search results data
const getMockSearchResults = (): SearchResult[] => [
  {
    id: '1',
    title: 'Dashboard',
    description: 'Main dashboard with overview and statistics',
    type: 'page',
    url: '/dashboard',
    category: 'Navigation',
    lastAccessed: new Date(Date.now() - 2 * 60 * 60 * 1000)
  },
  {
    id: '2',
    title: 'Ahmed Mohammed',
    description: 'Student - Tahseli Program, Grade: A+',
    type: 'student',
    url: '/admin/students/ahmed-mohammed',
    category: 'Students'
  },
  {
    id: '3',
    title: 'Advanced Mathematics',
    description: 'Comprehensive math course for Qudurat preparation',
    type: 'course',
    url: '/courses/qudurat/advanced-math',
    category: 'Qudurat Courses'
  },
  {
    id: '4',
    title: 'Physics Notes - Chapter 5',
    description: 'Thermodynamics and heat transfer concepts',
    type: 'note',
    url: '/notes/physics-chapter-5',
    category: 'My Notes',
    lastAccessed: new Date(Date.now() - 30 * 60 * 1000)
  },
  {
    id: '5',
    title: 'Study Group Alpha',
    description: 'Mathematics study group - 15 members',
    type: 'group',
    url: '/groups/study-group-alpha',
    category: 'Study Groups'
  },
  {
    id: '6',
    title: 'University Application Portal',
    description: 'Direct link to university admission portal',
    type: 'link',
    url: '/links/university-portal',
    category: 'Important Links'
  }
]

const getSearchIcon = (type: SearchResult['type']) => {
  switch (type) {
    case 'student':
      return <Users className="h-4 w-4 text-blue-500" />
    case 'course':
      return <GraduationCap className="h-4 w-4 text-green-500" />
    case 'note':
      return <FileText className="h-4 w-4 text-purple-500" />
    case 'link':
      return <Link2 className="h-4 w-4 text-orange-500" />
    case 'group':
      return <MessageSquare className="h-4 w-4 text-pink-500" />
    default:
      return <Hash className="h-4 w-4 text-gray-500" />
  }
}

const getTypeBadgeColor = (type: SearchResult['type']) => {
  switch (type) {
    case 'student':
      return 'bg-blue-500/10 text-blue-600 border-blue-500/20'
    case 'course':
      return 'bg-green-500/10 text-green-600 border-green-500/20'
    case 'note':
      return 'bg-purple-500/10 text-purple-600 border-purple-500/20'
    case 'link':
      return 'bg-orange-500/10 text-orange-600 border-orange-500/20'
    case 'group':
      return 'bg-pink-500/10 text-pink-600 border-pink-500/20'
    default:
      return 'bg-gray-500/10 text-gray-600 border-gray-500/20'
  }
}

const formatLastAccessed = (date: Date) => {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return date.toLocaleDateString()
}

export function GlobalSearch({ className, placeholder = "Search pages, students, courses...", variant = 'default' }: GlobalSearchProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [recentSearches, setRecentSearches] = useState<SearchResult[]>([])
  const [searchData, setSearchData] = useState<SearchResult[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  // Initialize search data on client side to avoid hydration mismatch
  useEffect(() => {
    const data = getMockSearchResults()
    setSearchData(data)
    setRecentSearches(data.filter(r => r.lastAccessed).slice(0, 3))
  }, [])

  // Simulate search functionality
  useEffect(() => {
    if (query.trim() && searchData.length > 0) {
      const filtered = searchData.filter(result => 
        result.title.toLowerCase().includes(query.toLowerCase()) ||
        result.description.toLowerCase().includes(query.toLowerCase()) ||
        result.category?.toLowerCase().includes(query.toLowerCase())
      )
      setResults(filtered)
    } else {
      setResults([])
    }
  }, [query])

  const handleResultClick = (result: SearchResult) => {
    // Add to recent searches
    setRecentSearches(prev => {
      const filtered = prev.filter(r => r.id !== result.id)
      return [{ ...result, lastAccessed: new Date() }, ...filtered].slice(0, 3)
    })
    setIsOpen(false)
    setQuery('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      setQuery('')
    }
  }

  const SearchTrigger = variant === 'compact' ? (
    <Button 
      variant="ghost" 
      size="icon" 
      className={cn(
        "h-9 w-9 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-200",
        className
      )}
    >
      <Search className="h-4 w-4" />
    </Button>
  ) : (
    <div 
      className={cn(
        "relative flex items-center gap-2 px-3 py-2 bg-muted/50 hover:bg-muted/70 rounded-lg border border-border/50 cursor-pointer transition-all duration-200 hover:border-primary/30",
        className
      )}
    >
      <Search className="h-4 w-4 text-muted-foreground" />
      <span className="text-sm text-muted-foreground">{placeholder}</span>
      <div className="ml-auto flex items-center gap-1">
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
          <span className="text-xs">⌘</span>K
        </kbd>
      </div>
    </div>
  )

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        {SearchTrigger}
      </SheetTrigger>
      <SheetContent side="right" className="w-[600px] sm:w-[700px] p-0">
        <SheetHeader className="p-6 pb-4 border-b">
          <SheetTitle className="text-xl font-semibold flex items-center gap-3">
            <Search className="h-6 w-6 text-primary" />
            Global Search
          </SheetTitle>
          <div className="mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="pl-10 pr-4 border bg-muted/30 focus:bg-muted/50 transition-colors"
                autoFocus
              />
            </div>
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-hidden">

          <ScrollArea className="h-full">
              {query.trim() ? (
                <div className="p-6">
                  {results.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 pb-2 border-b">
                        <TrendingUp className="h-4 w-4 text-primary" />
                        <span className="text-sm font-semibold text-foreground">
                          Search Results ({results.length})
                        </span>
                      </div>
                      <div className="grid gap-3">
                        {results.map((result) => (
                          <Link
                            key={result.id}
                            href={result.url}
                            onClick={() => handleResultClick(result)}
                            className="block"
                          >
                            <div className="group p-4 rounded-xl border transition-all duration-300 hover:bg-accent/30 cursor-pointer hover:scale-[1.02] hover:shadow-lg">
                              <div className="flex items-start gap-4">
                                <div className="flex-shrink-0 mt-1">
                                  <div className={cn(
                                    "w-10 h-10 rounded-full flex items-center justify-center",
                                    result.type === 'page' && "bg-blue-100 dark:bg-blue-900/20",
                                    result.type === 'student' && "bg-green-100 dark:bg-green-900/20",
                                    result.type === 'course' && "bg-purple-100 dark:bg-purple-900/20",
                                    result.type === 'note' && "bg-yellow-100 dark:bg-yellow-900/20",
                                    result.type === 'link' && "bg-orange-100 dark:bg-orange-900/20",
                                    result.type === 'group' && "bg-pink-100 dark:bg-pink-900/20"
                                  )}>
                                    {getSearchIcon(result.type)}
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-3 mb-2">
                                    <h4 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors leading-tight">
                                      {result.title}
                                    </h4>
                                    <Badge 
                                      variant="outline" 
                                      className={cn(
                                        "text-xs px-2 py-1 flex-shrink-0",
                                        getTypeBadgeColor(result.type)
                                      )}
                                    >
                                      {result.type}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                                    {result.description}
                                  </p>
                                  {result.category && (
                                    <div className="flex items-center gap-2">
                                      <Hash className="h-3 w-3 text-muted-foreground" />
                                      <span className="text-xs text-muted-foreground font-medium">
                                        {result.category}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-20 px-6 text-center">
                      <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
                        <Search className="h-10 w-10 text-muted-foreground" />
                      </div>
                      <h3 className="text-xl font-semibold text-foreground mb-3">No results found</h3>
                      <p className="text-muted-foreground max-w-sm">Try adjusting your search terms or browse recent searches below</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 space-y-6">
                  {/* Recent Searches */}
                  {recentSearches.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 pb-2 border-b">
                        <Clock className="h-4 w-4 text-primary" />
                        <span className="text-sm font-semibold text-foreground">
                          Recent Searches
                        </span>
                      </div>
                      <div className="grid gap-3">
                        {recentSearches.map((result) => (
                          <Link
                            key={result.id}
                            href={result.url}
                            onClick={() => handleResultClick(result)}
                            className="block"
                          >
                            <div className="group p-4 rounded-xl border transition-all duration-300 hover:bg-accent/30 cursor-pointer hover:scale-[1.02]">
                              <div className="flex items-center gap-4">
                                <div className="flex-shrink-0">
                                  <div className={cn(
                                    "w-10 h-10 rounded-full flex items-center justify-center",
                                    result.type === 'page' && "bg-blue-100 dark:bg-blue-900/20",
                                    result.type === 'student' && "bg-green-100 dark:bg-green-900/20",
                                    result.type === 'course' && "bg-purple-100 dark:bg-purple-900/20",
                                    result.type === 'note' && "bg-yellow-100 dark:bg-yellow-900/20",
                                    result.type === 'link' && "bg-orange-100 dark:bg-orange-900/20",
                                    result.type === 'group' && "bg-pink-100 dark:bg-pink-900/20"
                                  )}>
                                    {getSearchIcon(result.type)}
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors mb-1">
                                    {result.title}
                                  </h4>
                                  <p className="text-sm text-muted-foreground">
                                    {result.lastAccessed && formatLastAccessed(result.lastAccessed)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold text-foreground">
                        Quick Actions
                      </span>
                    </div>
                    <div className="grid gap-3">
                      <Link href="/dashboard" className="block">
                        <div className="group p-4 rounded-xl border transition-all duration-300 hover:bg-accent/30 cursor-pointer hover:scale-[1.02]">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                              <Hash className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div className="flex-1">
                              <span className="text-base font-semibold group-hover:text-primary transition-colors">
                                Go to Dashboard
                              </span>
                              <p className="text-sm text-muted-foreground">View your main dashboard</p>
                            </div>
                          </div>
                        </div>
                      </Link>
                      <Link href="/notes" className="block">
                        <div className="group p-4 rounded-xl border transition-all duration-300 hover:bg-accent/30 cursor-pointer hover:scale-[1.02]">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                              <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div className="flex-1">
                              <span className="text-base font-semibold group-hover:text-primary transition-colors">
                                View My Notes
                              </span>
                              <p className="text-sm text-muted-foreground">Access your personal notes</p>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </div>
                  </div>
                </div>
              )}
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default GlobalSearch