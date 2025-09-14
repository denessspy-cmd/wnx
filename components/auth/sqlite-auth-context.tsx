"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

interface User {
  id: string
  email: string
  name: string
  full_name: string
  phone?: string
  generation?: number
  is_admin: boolean
  is_active: boolean
  registration_date: string
  last_login?: string
}

interface AuthContextType {
  user: User | null
  userRole: "student" | "admin" | null
  loading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
  getToken: () => string | null
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (userData: { email: string; password: string; full_name: string; phone?: string; generation?: string }) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userRole: null,
  loading: true,
  isAuthenticated: false,
  isAdmin: false,
  getToken: () => null,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logout: async () => {},
  refreshUser: async () => {},
})

export function SQLiteAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userRole, setUserRole] = useState<"student" | "admin" | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const { toast } = useToast()

  const clearAuthData = useCallback(() => {
    localStorage.removeItem('sessionId')
    localStorage.removeItem('userId')
    localStorage.removeItem('isAdmin')
    setUser(null)
    setUserRole(null)
  }, [])

  const getToken = useCallback(() => {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('sessionId')
  }, [])

  const refreshUser = useCallback(async () => {
    try {
      if (typeof window === 'undefined') return
      
      const sessionId = localStorage.getItem('sessionId')
      const userId = localStorage.getItem('userId')
      
      if (!sessionId || !userId) {
        clearAuthData()
        return
      }

      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId, userId }),
      })
      
      if (response.ok) {
        const userData = await response.json()
        const userWithFullData = {
          ...userData.user,
          name: userData.user.name || userData.user.full_name
        }
        setUser(userWithFullData)
        setUserRole(userData.user.is_admin ? "admin" : "student")
      } else {
        clearAuthData()
      }
    } catch (error) {
      console.error('Session verification failed:', error)
      clearAuthData()
    }
  }, [clearAuthData])

  const login = useCallback(async (email: string, password: string) => {
    try {
      setLoading(true)
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })
      
      const data = await response.json()
      
      if (response.ok && data.success) {
        // Store session data
        localStorage.setItem('sessionId', data.sessionId)
        localStorage.setItem('userId', data.user.id)
        localStorage.setItem('isAdmin', data.user.is_admin == 1 ? 'true' : 'false')
        // Set user data
        const userWithFullData = {
          ...data.user,
          name: data.user.name || data.user.full_name
        }
        setUser(userWithFullData)
        setUserRole(data.user.is_admin ? "admin" : "student")
        
        toast({
          title: "Login successful",
          description: `Welcome back, ${data.user.full_name}!`,
        })
        
        return { success: true }
      } else {
        return { success: false, error: data.error || 'Login failed' }
      }
    } catch (error) {
      console.error('Login error:', error)
      return { success: false, error: 'Network error. Please try again.' }
    } finally {
      setLoading(false)
    }
  }, [toast])

  const register = useCallback(async (userData: { email: string; password: string; full_name: string; phone?: string; generation?: string }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      })
      
      const data = await response.json()
      
      if (response.ok && data.success) {
        // Store session data
        localStorage.setItem('sessionId', data.sessionId)
        localStorage.setItem('userId', data.user.id)
        localStorage.setItem('isAdmin', data.user.is_admin.toString())
        
        // Set user data
        const userWithFullData = {
          ...data.user,
          name: data.user.name || data.user.full_name
        }
        setUser(userWithFullData)
        setUserRole(data.user.is_admin ? "admin" : "student")
        
        toast({
          title: "Registration successful",
          description: `Welcome to WNX Platform, ${data.user.full_name}!`,
        })
        
        return { success: true }
      } else {
        return { success: false, error: data.error || 'Registration failed' }
      }
    } catch (error) {
      console.error('Registration error:', error)
      return { success: false, error: 'Network error. Please try again.' }
    } finally {
      setLoading(false)
    }
  }, [toast])

  const logout = useCallback(async () => {
    try {
      const sessionId = localStorage.getItem('sessionId')
      
      if (sessionId) {
        // Call logout API to invalidate session on server
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ sessionId }),
        })
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      clearAuthData()
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      })
      router.push('/login')
    }
  }, [clearAuthData, router, toast])

  useEffect(() => {
    const checkSession = async () => {
      try {
        // Only run on client side to avoid hydration mismatch
        if (typeof window === 'undefined') {
          setLoading(false)
          return
        }
        
        const sessionId = localStorage.getItem('sessionId')
        const userId = localStorage.getItem('userId')
        
        if (sessionId && userId) {
          await refreshUser()
        }
      } catch (error) {
        console.error('Session check failed:', error)
        clearAuthData()
      } finally {
        setLoading(false)
      }
    }

    checkSession()
  }, [refreshUser, clearAuthData])

  const isAuthenticated = !!user
  const isAdmin = user?.is_admin || false

  return (
    <AuthContext.Provider value={{ 
      user, 
      userRole, 
      loading, 
      isAuthenticated,
      isAdmin,
      getToken,
      login,
      register,
      logout,
      refreshUser
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useSQLiteAuth = () => useContext(AuthContext)
export const useAuth = useSQLiteAuth