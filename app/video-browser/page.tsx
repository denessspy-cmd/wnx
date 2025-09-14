'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import VideoPlayer from '@/components/VideoPlayer'
import { 
  Globe, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  RotateCcw, 
  Settings, 
  Download,
  Plus,
  X,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Home,
  Star,
  History,
  Monitor
} from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from '@/hooks/use-toast'

interface BrowserTab {
  id: string
  title: string
  url: string
  isActive: boolean
  isLoading: boolean
  favicon?: string
}

interface VideoInfo {
  url: string
  title: string
  duration?: number
  quality?: string
  format: string
  referrer?: string
}

interface HistoryItem {
  id: string
  url: string
  title: string
  timestamp: Date
  referrer?: string
}

const M3U8_PATTERNS = [
  /\.m3u8(\?.*)?$/i,
  /\/playlist\.m3u8/i,
  /\/index\.m3u8/i,
  /hls\//i,
  /live\//i
]

const SAMPLE_M3U8_URLS = [
  {
    name: 'Big Buck Bunny (HLS)',
    url: 'https://d2zihajmogu5jn.cloudfront.net/bipbop-advanced/bipbop_16x9_variant.m3u8',
    referrer: 'https://cloudfront.net'
  },
  {
    name: 'Apple Sample Stream',
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    referrer: 'https://apple.com'
  },
  {
    name: 'Test Stream 1',
    url: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
    referrer: 'https://akamaihd.net'
  }
]

export default function VideoBrowserPage() {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: '1',
      title: 'متصفح الفيديو الجديد',
      url: '',
      isActive: true,
      isLoading: false
    }
  ])
  const [activeTabId, setActiveTabId] = useState('1')
  const [addressBarUrl, setAddressBarUrl] = useState('')
  const [currentVideo, setCurrentVideo] = useState<VideoInfo | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [favorites, setFavorites] = useState<string[]>([])
  const [customReferrer, setCustomReferrer] = useState('')
  const [logs, setLogs] = useState<string[]>([])
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const playerContainerRef = useRef<HTMLDivElement>(null)

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs(prev => [...prev.slice(-49), `[${timestamp}] ${message}`])
  }, [])

  const isM3U8Url = (url: string): boolean => {
    return M3U8_PATTERNS.some(pattern => pattern.test(url))
  }

  const detectVideoFormat = (url: string): string => {
    if (isM3U8Url(url)) return 'HLS (m3u8)'
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'YouTube'
    if (url.includes('vimeo.com')) return 'Vimeo'
    if (url.match(/\.(mp4|webm|ogg)$/i)) return 'Direct Video'
    return 'Unknown'
  }

  const createNewTab = useCallback(() => {
    const newTabId = Date.now().toString()
    const newTab: BrowserTab = {
      id: newTabId,
      title: 'علامة تبويب جديدة',
      url: '',
      isActive: true,
      isLoading: false
    }
    
    setTabs(prev => prev.map(tab => ({ ...tab, isActive: false })).concat(newTab))
    setActiveTabId(newTabId)
    setAddressBarUrl('')
    setCurrentVideo(null)
    addLog('تم إنشاء علامة تبويب جديدة')
  }, [addLog])

  const closeTab = useCallback((tabId: string) => {
    if (tabs.length === 1) {
      createNewTab()
      return
    }
    
    const tabIndex = tabs.findIndex(tab => tab.id === tabId)
    const newTabs = tabs.filter(tab => tab.id !== tabId)
    
    if (tabId === activeTabId) {
      const newActiveIndex = tabIndex > 0 ? tabIndex - 1 : 0
      const newActiveTab = newTabs[newActiveIndex]
      setActiveTabId(newActiveTab.id)
      setAddressBarUrl(newActiveTab.url)
    }
    
    setTabs(newTabs)
    addLog(`تم إغلاق علامة التبويب: ${tabs.find(t => t.id === tabId)?.title}`)
  }, [tabs, activeTabId, createNewTab, addLog])

  const switchTab = useCallback((tabId: string) => {
    setTabs(prev => prev.map(tab => ({ ...tab, isActive: tab.id === tabId })))
    setActiveTabId(tabId)
    const tab = tabs.find(t => t.id === tabId)
    if (tab) {
      setAddressBarUrl(tab.url)
      addLog(`تم التبديل إلى: ${tab.title}`)
    }
  }, [tabs, addLog])

  const navigateToUrl = useCallback(async (url: string) => {
    if (!url.trim()) {
      toast({ title: 'خطأ', description: 'يرجى إدخال رابط صحيح', variant: 'destructive' })
      return
    }

    // Add protocol if missing
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url
    }

    setTabs(prev => prev.map(tab => 
      tab.id === activeTabId 
        ? { ...tab, url, isLoading: true, title: 'جاري التحميل...' }
        : tab
    ))

    addLog(`التنقل إلى: ${url}`)

    try {
      // Detect if it's a video URL
      const format = detectVideoFormat(url)
      
      if (isM3U8Url(url)) {
        const videoInfo: VideoInfo = {
          url,
          title: `فيديو HLS - ${new URL(url).hostname}`,
          format,
          referrer: customReferrer || undefined
        }
        
        setCurrentVideo(videoInfo)
        
        // Add to history
        const historyItem: HistoryItem = {
          id: Date.now().toString(),
          url,
          title: videoInfo.title,
          timestamp: new Date(),
          referrer: customReferrer || undefined
        }
        setHistory(prev => [historyItem, ...prev.slice(0, 49)])
        
        setTabs(prev => prev.map(tab => 
          tab.id === activeTabId 
            ? { ...tab, title: videoInfo.title, isLoading: false }
            : tab
        ))
        
        addLog(`تم اكتشاف فيديو HLS: ${videoInfo.title}`)
        toast({ title: 'نجح', description: 'تم تحميل الفيديو بنجاح' })
      } else {
        // For non-video URLs, show a placeholder
        setCurrentVideo(null)
        setTabs(prev => prev.map(tab => 
          tab.id === activeTabId 
            ? { ...tab, title: new URL(url).hostname, isLoading: false }
            : tab
        ))
        addLog(`تم التنقل إلى موقع ويب: ${new URL(url).hostname}`)
      }
    } catch (error) {
      setTabs(prev => prev.map(tab => 
        tab.id === activeTabId 
          ? { ...tab, title: 'خطأ في التحميل', isLoading: false }
          : tab
      ))
      addLog(`خطأ في التنقل: ${error}`)
      toast({ title: 'خطأ', description: 'فشل في تحميل الصفحة', variant: 'destructive' })
    }
  }, [activeTabId, customReferrer, addLog])

  const handleAddressBarSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    navigateToUrl(addressBarUrl)
  }

  const loadSampleVideo = (sample: typeof SAMPLE_M3U8_URLS[0]) => {
    setAddressBarUrl(sample.url)
    setCustomReferrer(sample.referrer)
    navigateToUrl(sample.url)
  }

  const toggleFavorite = useCallback((url: string) => {
    setFavorites(prev => 
      prev.includes(url) 
        ? prev.filter(fav => fav !== url)
        : [...prev, url]
    )
  }, [])

  const activeTab = tabs.find(tab => tab.id === activeTabId)

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Browser Header */}
      <div className="border-b bg-card">
        {/* Tab Bar */}
        <div className="flex items-center px-2 pt-2">
          <div className="flex-1 flex items-center space-x-1 overflow-x-auto">
            {tabs.map(tab => (
              <div
                key={tab.id}
                className={`flex items-center min-w-0 max-w-64 px-3 py-2 rounded-t-lg cursor-pointer group ${
                  tab.isActive 
                    ? 'bg-background border-t border-l border-r' 
                    : 'bg-muted hover:bg-muted/80'
                }`}
                onClick={() => switchTab(tab.id)}
              >
                <Globe className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate text-sm">{tab.title}</span>
                {tabs.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-2 h-4 w-4 p-0 opacity-0 group-hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation()
                      closeTab(tab.id)
                    }}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={createNewTab}
              className="ml-2 h-8 w-8 p-0"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Navigation Bar */}
        <div className="flex items-center space-x-2 p-3">
          <div className="flex items-center space-x-1">
            <Button variant="ghost" size="sm" disabled>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" disabled>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigateToUrl(addressBarUrl)}>
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Home className="h-4 w-4" />
            </Button>
          </div>

          <form onSubmit={handleAddressBarSubmit} className="flex-1 flex items-center space-x-2">
            <div className="flex-1 relative">
              <Input
                value={addressBarUrl}
                onChange={(e) => setAddressBarUrl(e.target.value)}
                placeholder="أدخل رابط m3u8 أو أي رابط آخر..."
                className="pr-10"
              />
              {activeTab?.isLoading && (
                <RefreshCw className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin" />
              )}
            </div>
            <Button type="submit" size="sm">
              انتقال
            </Button>
          </form>

          <div className="flex items-center space-x-1">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => activeTab?.url && toggleFavorite(activeTab.url)}
            >
              <Star className={`h-4 w-4 ${activeTab?.url && favorites.includes(activeTab.url) ? 'fill-yellow-400 text-yellow-400' : ''}`} />
            </Button>
            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Video Area */}
        <div className="flex-1 flex flex-col">
          {currentVideo ? (
            <div className="flex-1 flex flex-col">
              {/* Video Player */}
              <div className="flex-1 bg-black relative" ref={playerContainerRef}>
                <VideoPlayer
                  videoUrl={currentVideo.url}
                  referrer={currentVideo.referrer}
                  autoplay={false}
                  controls={true}
                  className="w-full h-full"
                  onLoadStart={() => addLog('بدء تحميل الفيديو')}
                  onLoadEnd={() => addLog('تم تحميل الفيديو بنجاح')}
                  onError={(error) => {
                    addLog(`خطأ في تشغيل الفيديو: ${error}`)
                    toast({ title: 'خطأ', description: 'فشل في تشغيل الفيديو', variant: 'destructive' })
                  }}
                />
              </div>

              {/* Video Info */}
              <div className="p-4 border-t bg-card">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-lg font-semibold">{currentVideo.title}</h2>
                  <Badge variant="outline">{currentVideo.format}</Badge>
                </div>
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <span>الرابط: {currentVideo.url}</span>
                  {currentVideo.referrer && (
                    <span>الريفير: {currentVideo.referrer}</span>
                  )}
                  {duration > 0 && (
                    <span>المدة: {Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, '0')}</span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-muted/20">
              <div className="text-center space-y-4 max-w-2xl mx-auto p-8">
                <Monitor className="h-16 w-16 text-muted-foreground mx-auto" />
                <h2 className="text-2xl font-bold">متصفح الفيديو</h2>
                <p className="text-muted-foreground">
                  أدخل رابط m3u8 في شريط العناوين أو اختر من الأمثلة أدناه
                </p>
                
                <div className="space-y-3">
                  <h3 className="font-semibold">أمثلة على روابط m3u8:</h3>
                  {SAMPLE_M3U8_URLS.map((sample, index) => (
                    <Card key={index} className="cursor-pointer hover:bg-muted/50" onClick={() => loadSampleVideo(sample)}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium">{sample.name}</h4>
                            <p className="text-sm text-muted-foreground truncate">{sample.url}</p>
                          </div>
                          <Play className="h-5 w-5 text-primary" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-80 border-l bg-card">
          <Tabs defaultValue="settings" className="h-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="settings">إعدادات</TabsTrigger>
              <TabsTrigger value="history">التاريخ</TabsTrigger>
              <TabsTrigger value="logs">السجل</TabsTrigger>
            </TabsList>
            
            <TabsContent value="settings" className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="referrer">الريفير المخصص</Label>
                <Input
                  id="referrer"
                  value={customReferrer}
                  onChange={(e) => setCustomReferrer(e.target.value)}
                  placeholder="https://example.com"
                />
                <p className="text-xs text-muted-foreground">
                  سيتم استخدام هذا الريفير مع جميع طلبات الفيديو
                </p>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <Label>المفضلة</Label>
                <ScrollArea className="h-32">
                  {favorites.length === 0 ? (
                    <p className="text-sm text-muted-foreground">لا توجد مفضلة</p>
                  ) : (
                    <div className="space-y-2">
                      {favorites.map((url, index) => (
                        <div key={index} className="flex items-center justify-between p-2 rounded border">
                          <span className="text-sm truncate flex-1">{url}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleFavorite(url)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>
            </TabsContent>
            
            <TabsContent value="history" className="p-4">
              <ScrollArea className="h-full">
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">لا يوجد تاريخ</p>
                ) : (
                  <div className="space-y-2">
                    {history.map((item) => (
                      <Card key={item.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigateToUrl(item.url)}>
                        <CardContent className="p-3">
                          <h4 className="font-medium text-sm">{item.title}</h4>
                          <p className="text-xs text-muted-foreground truncate">{item.url}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.timestamp.toLocaleString()}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
            
            <TabsContent value="logs" className="p-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>سجل الأحداث</Label>
                  <Button variant="outline" size="sm" onClick={() => setLogs([])}>
                    مسح
                  </Button>
                </div>
                <ScrollArea className="h-96">
                  <div className="space-y-1">
                    {logs.map((log, index) => (
                      <div key={index} className="text-xs font-mono p-2 bg-muted rounded">
                        {log}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}