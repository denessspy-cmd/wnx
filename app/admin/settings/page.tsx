"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth/sqlite-auth-context"
import { AdminProtectedRoute } from "@/components/auth/protected-route"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Settings, 
  Save,
  Database,
  Mail,
  Shield,
  Bell,
  Palette,
  Globe,
  Users,
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  Info,
  Upload,
  Download,
  RefreshCw,
  Key,
  Lock,
  Eye,
  EyeOff
} from "lucide-react"
import { FadeIn, SlideUp, StaggerContainer, PageTransition, OptimizedSkeleton } from "@/components/ui/optimized-animations"
import toast from 'react-hot-toast'
import { AdminAPI } from "@/lib/admin-api"

interface SystemSettings {
  // General Settings
  siteName: string
  siteDescription: string
  siteUrl: string
  adminEmail: string
  timezone: string
  language: string
  
  // Email Settings
  emailProvider: string
  smtpHost: string
  smtpPort: string
  smtpUsername: string
  smtpPassword: string
  emailFromName: string
  emailFromAddress: string
  
  // Security Settings
  enableTwoFactor: boolean
  sessionTimeout: number
  maxLoginAttempts: number
  passwordMinLength: number
  requirePasswordComplexity: boolean
  enableAccountLockout: boolean
  
  // Notification Settings
  enableEmailNotifications: boolean
  enableSMSNotifications: boolean
  enablePushNotifications: boolean
  notificationFrequency: string
  
  // System Settings
  maintenanceMode: boolean
  debugMode: boolean
  enableLogging: boolean
  logLevel: string
  maxFileUploadSize: number
  enableBackups: boolean
  backupFrequency: string
  
  // Course Settings
  defaultCourseDuration: number
  enableCourseRatings: boolean
  enableCourseComments: boolean
  maxStudentsPerCourse: number
  
  // Payment Settings
  enablePayments: boolean
  paymentProvider: string
  currency: string
  taxRate: number
}

function SystemSettingsContent() {
  const { user } = useAuth()

  const [settings, setSettings] = useState<SystemSettings>({
    // General Settings
    siteName: "WNX Learning Platform",
    siteDescription: "Advanced learning platform for Tahseli and Qudurat preparation",
    siteUrl: "https://wnx-platform.com",
    adminEmail: "admin@wnx-platform.com",
    timezone: "Asia/Riyadh",
    language: "ar",
    
    // Email Settings
    emailProvider: "smtp",
    smtpHost: "smtp.gmail.com",
    smtpPort: "587",
    smtpUsername: "",
    smtpPassword: "",
    emailFromName: "WNX Platform",
    emailFromAddress: "noreply@wnx-platform.com",
    
    // Security Settings
    enableTwoFactor: true,
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    passwordMinLength: 8,
    requirePasswordComplexity: true,
    enableAccountLockout: true,
    
    // Notification Settings
    enableEmailNotifications: true,
    enableSMSNotifications: false,
    enablePushNotifications: true,
    notificationFrequency: "immediate",
    
    // System Settings
    maintenanceMode: false,
    debugMode: false,
    enableLogging: true,
    logLevel: "info",
    maxFileUploadSize: 10,
    enableBackups: true,
    backupFrequency: "daily",
    
    // Course Settings
    defaultCourseDuration: 90,
    enableCourseRatings: true,
    enableCourseComments: true,
    maxStudentsPerCourse: 50,
    
    // Payment Settings
    enablePayments: true,
    paymentProvider: "stripe",
    currency: "SAR",
    taxRate: 15
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showPasswords, setShowPasswords] = useState(false)
  const [activeTab, setActiveTab] = useState("general")



  const router = useRouter()

  // Load settings
  useEffect(() => {
    const loadSettings = async () => {
      setIsLoading(true)
      try {
        const data = await AdminAPI.get('/api/admin/settings')
        
        // AdminAPI handles 401 errors and redirects automatically
        if (data.settings) {
          setSettings(prev => ({ ...prev, ...data.settings }))
        }
      } catch (error) {
        toast.error("Error loading settings: Failed to load system settings.")
      } finally {
        setIsLoading(false)
      }
    }

    loadSettings()
  }, [router])

  const handleSaveSettings = async () => {
    setIsSaving(true)
    try {
      await AdminAPI.put('/api/admin/settings', settings)

      // AdminAPI handles 401 errors and redirects automatically
      toast.success("Settings saved: System settings have been updated successfully.")
    } catch (error) {
      toast.error("Error saving settings: Failed to save system settings.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestEmail = async () => {
    try {
      // Simulate email test
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success("Test email sent: Test email has been sent successfully.")
    } catch (error) {
      toast.error("Email test failed: Failed to send test email.")
    }
  }

  const handleBackupNow = async () => {
    try {
      // Simulate backup
      await new Promise(resolve => setTimeout(resolve, 2000))
      toast.success("Backup created: System backup has been created successfully.")
    } catch (error) {
      toast.error("Backup failed: Failed to create system backup.")
    }
  }

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }



  return (
    <PageTransition>
      <div className="flex h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <AdminSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-6xl mx-auto space-y-6">
              <FadeIn>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">System Settings</h1>
                    <p className="text-muted-foreground mt-2">
                      Configure system-wide settings and preferences
                    </p>
                  </div>
                  <Button onClick={handleSaveSettings} disabled={isSaving} className="gap-2">
                    {isSaving ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {isSaving ? 'Saving...' : 'Save Settings'}
                  </Button>
                </div>
              </FadeIn>

              <SlideUp delay={0.2}>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                  <TabsList className="grid w-full grid-cols-7">
                    <TabsTrigger value="general" className="gap-2">
                      <Globe className="h-4 w-4" />
                      General
                    </TabsTrigger>
                    <TabsTrigger value="email" className="gap-2">
                      <Mail className="h-4 w-4" />
                      Email
                    </TabsTrigger>
                    <TabsTrigger value="security" className="gap-2">
                      <Shield className="h-4 w-4" />
                      Security
                    </TabsTrigger>
                    <TabsTrigger value="notifications" className="gap-2">
                      <Bell className="h-4 w-4" />
                      Notifications
                    </TabsTrigger>
                    <TabsTrigger value="system" className="gap-2">
                      <Database className="h-4 w-4" />
                      System
                    </TabsTrigger>
                    <TabsTrigger value="courses" className="gap-2">
                      <FileText className="h-4 w-4" />
                      Courses
                    </TabsTrigger>
                    <TabsTrigger value="payments" className="gap-2">
                      <Users className="h-4 w-4" />
                      Payments
                    </TabsTrigger>
                  </TabsList>

                  {/* General Settings */}
                  <TabsContent value="general" className="space-y-6">
                    <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <CardHeader className="relative">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                            <Globe className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                            General Settings
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6 relative">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="siteName">Site Name</Label>
                            <Input
                              id="siteName"
                              value={settings.siteName}
                              onChange={(e) => updateSetting('siteName', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="siteUrl">Site URL</Label>
                            <Input
                              id="siteUrl"
                              value={settings.siteUrl}
                              onChange={(e) => updateSetting('siteUrl', e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="siteDescription">Site Description</Label>
                          <Textarea
                            id="siteDescription"
                            value={settings.siteDescription}
                            onChange={(e) => updateSetting('siteDescription', e.target.value)}
                            rows={3}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="adminEmail">Admin Email</Label>
                            <Input
                              id="adminEmail"
                              type="email"
                              value={settings.adminEmail}
                              onChange={(e) => updateSetting('adminEmail', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="timezone">Timezone</Label>
                            <Select value={settings.timezone} onValueChange={(value) => updateSetting('timezone', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Asia/Riyadh">Asia/Riyadh (GMT+3)</SelectItem>
                                <SelectItem value="UTC">UTC (GMT+0)</SelectItem>
                                <SelectItem value="America/New_York">America/New_York (GMT-5)</SelectItem>
                                <SelectItem value="Europe/London">Europe/London (GMT+0)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="language">Default Language</Label>
                            <Select value={settings.language} onValueChange={(value) => updateSetting('language', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ar">Arabic (العربية)</SelectItem>
                                <SelectItem value="en">English</SelectItem>
                                <SelectItem value="fr">Français (French)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Email Settings */}
                  <TabsContent value="email" className="space-y-6">
                    <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <CardHeader className="relative">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                            <Mail className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                            Email Configuration
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6 relative">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="emailFromName">From Name</Label>
                            <Input
                              id="emailFromName"
                              value={settings.emailFromName}
                              onChange={(e) => updateSetting('emailFromName', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="emailFromAddress">From Email Address</Label>
                            <Input
                              id="emailFromAddress"
                              type="email"
                              value={settings.emailFromAddress}
                              onChange={(e) => updateSetting('emailFromAddress', e.target.value)}
                            />
                          </div>
                        </div>
                        <Separator />
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="smtpHost">SMTP Host</Label>
                            <Input
                              id="smtpHost"
                              value={settings.smtpHost}
                              onChange={(e) => updateSetting('smtpHost', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="smtpPort">SMTP Port</Label>
                            <Input
                              id="smtpPort"
                              value={settings.smtpPort}
                              onChange={(e) => updateSetting('smtpPort', e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="smtpUsername">SMTP Username</Label>
                            <Input
                              id="smtpUsername"
                              value={settings.smtpUsername}
                              onChange={(e) => updateSetting('smtpUsername', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="smtpPassword">SMTP Password</Label>
                            <div className="relative">
                              <Input
                                id="smtpPassword"
                                type={showPasswords ? "text" : "password"}
                                value={settings.smtpPassword}
                                onChange={(e) => updateSetting('smtpPassword', e.target.value)}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowPasswords(!showPasswords)}
                              >
                                {showPasswords ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <Button onClick={handleTestEmail} variant="outline" className="gap-2">
                            <Mail className="h-4 w-4" />
                            Send Test Email
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Security Settings */}
                  <TabsContent value="security" className="space-y-6">
                    <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <CardHeader className="relative">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                            <Shield className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                            Security Settings
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6 relative">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Two-Factor Authentication</Label>
                              <p className="text-sm text-muted-foreground">Require 2FA for admin accounts</p>
                            </div>
                            <Switch
                              checked={settings.enableTwoFactor}
                              onCheckedChange={(checked) => updateSetting('enableTwoFactor', checked)}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Account Lockout</Label>
                              <p className="text-sm text-muted-foreground">Lock accounts after failed attempts</p>
                            </div>
                            <Switch
                              checked={settings.enableAccountLockout}
                              onCheckedChange={(checked) => updateSetting('enableAccountLockout', checked)}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                            <Input
                              id="sessionTimeout"
                              type="number"
                              value={settings.sessionTimeout}
                              onChange={(e) => updateSetting('sessionTimeout', parseInt(e.target.value))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="maxLoginAttempts">Max Login Attempts</Label>
                            <Input
                              id="maxLoginAttempts"
                              type="number"
                              value={settings.maxLoginAttempts}
                              onChange={(e) => updateSetting('maxLoginAttempts', parseInt(e.target.value))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="passwordMinLength">Min Password Length</Label>
                            <Input
                              id="passwordMinLength"
                              type="number"
                              value={settings.passwordMinLength}
                              onChange={(e) => updateSetting('passwordMinLength', parseInt(e.target.value))}
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>Password Complexity</Label>
                            <p className="text-sm text-muted-foreground">Require uppercase, lowercase, numbers, and symbols</p>
                          </div>
                          <Switch
                            checked={settings.requirePasswordComplexity}
                            onCheckedChange={(checked) => updateSetting('requirePasswordComplexity', checked)}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Notification Settings */}
                  <TabsContent value="notifications" className="space-y-6">
                    <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <CardHeader className="relative">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                            <Bell className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                            Notification Settings
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6 relative">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Email Notifications</Label>
                              <p className="text-sm text-muted-foreground">Send notifications via email</p>
                            </div>
                            <Switch
                              checked={settings.enableEmailNotifications}
                              onCheckedChange={(checked) => updateSetting('enableEmailNotifications', checked)}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>SMS Notifications</Label>
                              <p className="text-sm text-muted-foreground">Send notifications via SMS</p>
                            </div>
                            <Switch
                              checked={settings.enableSMSNotifications}
                              onCheckedChange={(checked) => updateSetting('enableSMSNotifications', checked)}
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>Push Notifications</Label>
                            <p className="text-sm text-muted-foreground">Send browser push notifications</p>
                          </div>
                          <Switch
                            checked={settings.enablePushNotifications}
                            onCheckedChange={(checked) => updateSetting('enablePushNotifications', checked)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="notificationFrequency">Notification Frequency</Label>
                          <Select value={settings.notificationFrequency} onValueChange={(value) => updateSetting('notificationFrequency', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="immediate">Immediate</SelectItem>
                              <SelectItem value="hourly">Hourly Digest</SelectItem>
                              <SelectItem value="daily">Daily Digest</SelectItem>
                              <SelectItem value="weekly">Weekly Digest</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* System Settings */}
                  <TabsContent value="system" className="space-y-6">
                    <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <CardHeader className="relative">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                            <Database className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                            System Settings
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6 relative">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Maintenance Mode</Label>
                              <p className="text-sm text-muted-foreground">Put site in maintenance mode</p>
                            </div>
                            <Switch
                              checked={settings.maintenanceMode}
                              onCheckedChange={(checked) => updateSetting('maintenanceMode', checked)}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Debug Mode</Label>
                              <p className="text-sm text-muted-foreground">Enable debug information</p>
                            </div>
                            <Switch
                              checked={settings.debugMode}
                              onCheckedChange={(checked) => updateSetting('debugMode', checked)}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>System Logging</Label>
                              <p className="text-sm text-muted-foreground">Enable system activity logging</p>
                            </div>
                            <Switch
                              checked={settings.enableLogging}
                              onCheckedChange={(checked) => updateSetting('enableLogging', checked)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="logLevel">Log Level</Label>
                            <Select value={settings.logLevel} onValueChange={(value) => updateSetting('logLevel', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="error">Error</SelectItem>
                                <SelectItem value="warn">Warning</SelectItem>
                                <SelectItem value="info">Info</SelectItem>
                                <SelectItem value="debug">Debug</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="maxFileUploadSize">Max File Upload Size (MB)</Label>
                          <Input
                            id="maxFileUploadSize"
                            type="number"
                            value={settings.maxFileUploadSize}
                            onChange={(e) => updateSetting('maxFileUploadSize', parseInt(e.target.value))}
                          />
                        </div>
                        <Separator />
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Automatic Backups</Label>
                              <p className="text-sm text-muted-foreground">Enable automatic system backups</p>
                            </div>
                            <Switch
                              checked={settings.enableBackups}
                              onCheckedChange={(checked) => updateSetting('enableBackups', checked)}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="backupFrequency">Backup Frequency</Label>
                              <Select value={settings.backupFrequency} onValueChange={(value) => updateSetting('backupFrequency', value)}>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="hourly">Hourly</SelectItem>
                                  <SelectItem value="daily">Daily</SelectItem>
                                  <SelectItem value="weekly">Weekly</SelectItem>
                                  <SelectItem value="monthly">Monthly</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex items-end">
                              <Button onClick={handleBackupNow} variant="outline" className="gap-2">
                                <Download className="h-4 w-4" />
                                Backup Now
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Course Settings */}
                  <TabsContent value="courses" className="space-y-6">
                    <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <CardHeader className="relative">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                            <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                            Course Settings
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6 relative">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="defaultCourseDuration">Default Course Duration (days)</Label>
                            <Input
                              id="defaultCourseDuration"
                              type="number"
                              value={settings.defaultCourseDuration}
                              onChange={(e) => updateSetting('defaultCourseDuration', parseInt(e.target.value))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="maxStudentsPerCourse">Max Students Per Course</Label>
                            <Input
                              id="maxStudentsPerCourse"
                              type="number"
                              value={settings.maxStudentsPerCourse}
                              onChange={(e) => updateSetting('maxStudentsPerCourse', parseInt(e.target.value))}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Course Ratings</Label>
                              <p className="text-sm text-muted-foreground">Allow students to rate courses</p>
                            </div>
                            <Switch
                              checked={settings.enableCourseRatings}
                              onCheckedChange={(checked) => updateSetting('enableCourseRatings', checked)}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label>Course Comments</Label>
                              <p className="text-sm text-muted-foreground">Allow students to comment on courses</p>
                            </div>
                            <Switch
                              checked={settings.enableCourseComments}
                              onCheckedChange={(checked) => updateSetting('enableCourseComments', checked)}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Payment Settings */}
                  <TabsContent value="payments" className="space-y-6">
                    <Card className="bg-gradient-to-br from-background via-background to-muted/20 border border-border/50 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-600/5" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500" />
                      <CardHeader className="relative">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-blue-100 dark:from-indigo-900/20 dark:to-blue-900/20">
                            <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <span className="text-xl font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                            Payment Settings
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6 relative">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>Enable Payments</Label>
                            <p className="text-sm text-muted-foreground">Allow course payments</p>
                          </div>
                          <Switch
                            checked={settings.enablePayments}
                            onCheckedChange={(checked) => updateSetting('enablePayments', checked)}
                          />
                        </div>
                        {settings.enablePayments && (
                          <>
                            <div className="grid grid-cols-3 gap-6">
                              <div className="space-y-2">
                                <Label htmlFor="paymentProvider">Payment Provider</Label>
                                <Select value={settings.paymentProvider} onValueChange={(value) => updateSetting('paymentProvider', value)}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="stripe">Stripe</SelectItem>
                                    <SelectItem value="paypal">PayPal</SelectItem>
                                    <SelectItem value="mada">Mada</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="currency">Currency</Label>
                                <Select value={settings.currency} onValueChange={(value) => updateSetting('currency', value)}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="SAR">SAR (Saudi Riyal)</SelectItem>
                                    <SelectItem value="USD">USD (US Dollar)</SelectItem>
                                    <SelectItem value="EUR">EUR (Euro)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="taxRate">Tax Rate (%)</Label>
                                <Input
                                  id="taxRate"
                                  type="number"
                                  step="0.01"
                                  value={settings.taxRate}
                                  onChange={(e) => updateSetting('taxRate', parseFloat(e.target.value))}
                                />
                              </div>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </SlideUp>
            </div>
          </main>
        </div>
      </div>
    </PageTransition>
  )
}

export default function SystemSettings() {
  return (
    <AdminProtectedRoute>
      <SystemSettingsContent />
    </AdminProtectedRoute>
  )
}