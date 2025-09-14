"use client"

import React, { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  isLoading: boolean
  isToggling: boolean
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [isLoading, setIsLoading] = useState(true)
  const [isToggling, setIsToggling] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Mark component as mounted to avoid hydration mismatch
    setMounted(true)
    
    // Check for saved theme preference or default to 'light'
    // Only run this on the client side to avoid SSR issues
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme') as Theme | null
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      const initialTheme = savedTheme || systemTheme
      
      setTheme(initialTheme)
      applyTheme(initialTheme)
      setIsLoading(false)
    } else {
      setIsLoading(false)
    }
  }, [])

  const applyTheme = (newTheme: Theme) => {
    // Only apply theme changes on the client side
    if (typeof document === 'undefined') return
    
    const root = document.documentElement
    
    // Remove existing theme classes
    root.classList.remove('light', 'dark')
    
    // Add new theme class
    root.classList.add(newTheme)
    
    // Update CSS custom properties for smooth transitions
    if (newTheme === 'dark') {
      root.style.setProperty('--theme-transition', 'color 150ms ease, background-color 150ms ease, border-color 150ms ease')
    } else {
      root.style.setProperty('--theme-transition', 'color 150ms ease, background-color 150ms ease, border-color 150ms ease')
    }
  }

  const handleSetTheme = (newTheme: Theme) => {
    setTheme(newTheme)
    
    // Only save to localStorage if available (client-side)
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('theme', newTheme)
      } catch (error) {
        console.warn('Failed to save theme preference to localStorage:', error)
      }
    }
    
    applyTheme(newTheme)
  }

  const toggleTheme = async () => {
    setIsToggling(true)
    
    // Change theme immediately for instant feedback
    const newTheme = theme === 'light' ? 'dark' : 'light'
    handleSetTheme(newTheme)
    
    // Show loader for just a brief moment for visual feedback
    await new Promise(resolve => setTimeout(resolve, 150))
    setIsToggling(false)
  }

  const value = {
    theme,
    setTheme: handleSetTheme,
    toggleTheme,
    isLoading,
    isToggling
  }

  // Prevent hydration mismatch by not rendering theme-dependent content until mounted
  if (!mounted) {
    return (
      <ThemeContext.Provider value={value}>
        {children}
      </ThemeContext.Provider>
    )
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
      
      {/* Global Theme Toggle Loader */}
      {isToggling && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background/95 backdrop-blur-md transition-all duration-300 ease-in-out animate-in fade-in-0">
          <div className="flex flex-col items-center gap-4 p-8 rounded-2xl bg-card/90 backdrop-blur-xl border-2 border-border/50 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
            <div className="relative">
              <div className="animate-spin rounded-full h-12 w-12 border-3 border-primary/30 border-t-primary shadow-lg"></div>
              <div className="absolute inset-0 rounded-full h-12 w-12 border-3 border-transparent border-r-primary/60 animate-pulse"></div>
            </div>
            <div className="text-center space-y-1">
              <p className="text-base font-semibold text-foreground">Switching theme...</p>
              <p className="text-sm text-muted-foreground">Please wait...</p>
            </div>
          </div>
        </div>
      )}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

// Hook for theme-aware animations
export function useThemeTransition() {
  const { theme } = useTheme()
  const [isTransitioning, setIsTransitioning] = useState(false)

  const triggerTransition = () => {
    setIsTransitioning(true)
    setTimeout(() => setIsTransitioning(false), 300)
  }

  return { isTransitioning, triggerTransition }
}