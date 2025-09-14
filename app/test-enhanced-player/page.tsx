'use client'

import { useState } from 'react'
import EnhancedUniversalPlayer from '@/components/EnhancedUniversalPlayer'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Play, Youtube, Video, Globe, Settings } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'

interface TestVideo {
  name: string
  url: string
  type: 'youtube' | 'vimeo' | 'mp4' | 'hls' | 'auto'
  refUrl?: string
  description: string
}

const testVideos: TestVideo[] = [
  {
    name: 'YouTube Video',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    type: 'youtube',
    refUrl: 'https://example.com',
    description: 'اختبار فيديو YouTube مع ريفير'
  },
  {
    name: 'Vimeo Video',
    url: 'https://vimeo.com/148751763',
    type: 'vimeo',
    refUrl: 'https://example.com',
    description: 'اختبار فيديو Vimeo مع ريفير'
  },
  {
    name: 'MP4 Video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    type: 'mp4',
    refUrl: 'https://example.com',
    description: 'اختبار فيديو MP4 مع ريفير'
  },
  {
    name: 'HLS Stream',
    url: 'https://d2zihajmogu5jn.cloudfront.net/bipbop-advanced/bipbop_16x9_variant.m3u8',
    type: 'hls',
    refUrl: 'https://example.com',
    description: 'اختبار HLS stream مع ريفير'
  }
]

export default function TestEnhancedPlayerPage() {
  const [selectedVideo, setSelectedVideo] = useState<TestVideo | null>(null)
  const [customUrl, setCustomUrl] = useState('')
  const [customRefUrl, setCustomRefUrl] = useState('')
  const [customType, setCustomType] = useState<'youtube' | 'vimeo' | 'mp4' | 'hls' | 'auto'>('auto')
  const [playerKey, setPlayerKey] = useState(0)
  const [logs, setLogs] = useState<string[]>([])
  const [showControls, setShowControls] = useState(true)
  const [autoPlay, setAutoPlay] = useState(false)
  const [currentProgress, setCurrentProgress] = useState(0)
  const [activeTab, setActiveTab] = useState('player')
  const [customTitle, setCustomTitle] = useState('فيديو مخصص')
  const [customDescription, setCustomDescription] = useState('وصف الفيديو المخصص لاختبار المشغل')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [customThumbnail, setCustomThumbnail] = useState('https://picsum.photos/800/450')
  const [customDuration, setCustomDuration] = useState(0)

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs(prev => [...prev, `[${timestamp}] ${message}`])
  }

  const handleTestVideo = (video: TestVideo) => {
    setSelectedVideo(video)
    setPlayerKey(prev => prev + 1)
    addLog(`اختبار ${video.name} مع الريفير: ${video.refUrl}`)
  }

  const handleCustomVideo = () => {
    if (!customUrl) {
      addLog('خطأ: رابط الفيديو مطلوب')
      return
    }

    const customVideo: TestVideo = {
      name: customTitle || 'Custom Video',
      url: customUrl,
      type: customType,
      refUrl: customRefUrl || undefined,
      description: customDescription || `فيديو مخصص من نوع ${customType}`
    }

    setSelectedVideo(customVideo)
    setPlayerKey(prev => prev + 1)
    addLog(`اختبار فيديو مخصص: ${customUrl} مع الريفير: ${customRefUrl || 'بدون ريفير'}`)
  }
  
  const handleFullscreenChange = (isFullscreen: boolean) => {
    setIsFullscreen(isFullscreen)
    addLog(`تغيير حالة ملء الشاشة: ${isFullscreen ? 'تم التفعيل' : 'تم الإلغاء'}`)
  }

  const clearLogs = () => {
    setLogs([])
  }
  
  const handleProgress = (progress: any) => {
    setCurrentProgress(progress.played)
    // تسجيل التقدم كل 10% فقط لتجنب الكثير من السجلات
    if (Math.floor(progress.played * 100) % 10 === 0 && Math.floor(progress.played * 100) > 0) {
      addLog(`تقدم التشغيل: ${Math.floor(progress.played * 100)}%`)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">اختبار مشغل الفيديو المحسن</h1>
        <p className="text-muted-foreground">
          اختبار شامل لمشغل الفيديو مع دعم جميع أنواع الروابط والريفير
        </p>
      </div>
      
      <Tabs defaultValue="player" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
          <TabsTrigger value="player">المشغل</TabsTrigger>
          <TabsTrigger value="settings">الإعدادات المتقدمة</TabsTrigger>
        </TabsList>
        
        <TabsContent value="player" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* قسم التحكم */}
            <div className="space-y-6">
              {/* الفيديوهات المحددة مسبقاً */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Play className="h-5 w-5" />
                    فيديوهات الاختبار
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {testVideos.map((video, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">{video.name}</h3>
                          <Badge variant="outline">{video.type}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{video.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          الريفير: {video.refUrl || 'بدون ريفير'}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleTestVideo(video)}
                        size="sm"
                        variant="outline"
                      >
                        اختبار
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* فيديو مخصص */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    فيديو مخصص
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="custom-url">رابط الفيديو</Label>
                    <Input
                      id="custom-url"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      placeholder="https://example.com/video.mp4"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="custom-title">عنوان الفيديو</Label>
                    <Input
                      id="custom-title"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="أدخل عنوان الفيديو"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="custom-description">وصف الفيديو</Label>
                    <Textarea
                      id="custom-description"
                      value={customDescription}
                      onChange={(e) => setCustomDescription(e.target.value)}
                      placeholder="أدخل وصف الفيديو"
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="custom-thumbnail">رابط الصورة المصغرة</Label>
                    <Input
                      id="custom-thumbnail"
                      value={customThumbnail}
                      onChange={(e) => setCustomThumbnail(e.target.value)}
                      placeholder="أدخل رابط الصورة المصغرة"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="custom-ref">الريفير (ref_url)</Label>
                    <Input
                      id="custom-ref"
                      value={customRefUrl}
                      onChange={(e) => setCustomRefUrl(e.target.value)}
                      placeholder="https://example.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="custom-type">نوع الفيديو</Label>
                    <Select value={customType} onValueChange={(value: any) => setCustomType(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">تلقائي</SelectItem>
                        <SelectItem value="youtube">YouTube</SelectItem>
                        <SelectItem value="vimeo">Vimeo</SelectItem>
                        <SelectItem value="mp4">MP4</SelectItem>
                        <SelectItem value="hls">HLS (m3u8)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button onClick={handleCustomVideo} className="w-full">
                    اختبار الفيديو المخصص
                  </Button>
                </CardContent>
              </Card>

              {/* سجل الأحداث */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    سجل الأحداث
                  </CardTitle>
                  <Button onClick={clearLogs} variant="outline" size="sm">
                    مسح السجل
                  </Button>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-32">
                    <div className="font-mono text-sm">
                      {logs.length > 0 ? (
                        logs.map((log, index) => (
                          <div key={index} className="py-1 border-b last:border-0">{log}</div>
                        ))
                      ) : (
                        <div className="text-muted-foreground italic p-2">سيتم عرض سجل الأحداث هنا...</div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            {/* قسم المشغل */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>مشغل الفيديو</CardTitle>
                  {selectedVideo && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge>{selectedVideo.type}</Badge>
                        <span className="text-sm font-medium">{selectedVideo.name}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{selectedVideo.description}</p>
                      {selectedVideo.refUrl && (
                        <p className="text-xs text-muted-foreground">
                          الريفير: {selectedVideo.refUrl}
                        </p>
                      )}
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  {selectedVideo ? (
                    <div className="aspect-video">
                      <EnhancedUniversalPlayer
                        key={playerKey}
                        videoUrl={selectedVideo.url}
                        refUrl={selectedVideo.refUrl}
                        videoType={selectedVideo.type}
                        width="100%"
                        height="100%"
                        controls={showControls}
                        autoPlay={autoPlay}
                        onReady={() => addLog('المشغل جاهز')}
                        onPlay={() => addLog('بدء التشغيل')}
                        onPause={() => addLog('إيقاف مؤقت')}
                        onEnded={() => addLog('انتهى التشغيل')}
                        onError={(error) => addLog(`خطأ: ${error}`)}
                        onProgress={handleProgress}
                        onFullscreenChange={handleFullscreenChange}
                        thumbnail={customThumbnail}
                        duration={customDuration || undefined}
                    </div>
                  ) : (
                    <div className="aspect-video flex items-center justify-center bg-muted rounded-lg">
                      <div className="text-center space-y-2">
                        <Video className="h-12 w-12 text-muted-foreground mx-auto" />
                        <p className="text-muted-foreground">اختر فيديو للاختبار</p>
                      </div>
                    </div>
                  )}
                </CardContent>
                <div className="p-4 border-t flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Switch
                        id="show-controls"
                        checked={showControls}
                        onCheckedChange={setShowControls}
                      />
                      <Label htmlFor="show-controls" className="text-sm">عناصر التحكم</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        id="auto-play"
                        checked={autoPlay}
                        onCheckedChange={setAutoPlay}
                      />
                      <Label htmlFor="auto-play" className="text-sm">تشغيل تلقائي</Label>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    التقدم: {Math.round(currentProgress * 100)}%
                  </div>
                </div>
              </Card>

              {/* معلومات إضافية */}
              <Card>
                <CardHeader>
                  <CardTitle>معلومات المشغل</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">الأنواع المدعومة:</span>
                      <div className="mt-1 space-y-1">
                        <Badge variant="outline">YouTube</Badge>
                        <Badge variant="outline">Vimeo</Badge>
                        <Badge variant="outline">MP4</Badge>
                        <Badge variant="outline">HLS</Badge>
                      </div>
                    </div>
                    <div>
                      <span className="font-medium">المميزات:</span>
                      <ul className="mt-1 text-xs space-y-1 text-muted-foreground">
                        <li>• دعم الريفير ref_url</li>
                        <li>• تحكمات مخصصة</li>
                        <li>• ملء الشاشة</li>
                        <li>• سرعات متعددة</li>
                        <li>• جودة عالية</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="settings" className="mt-6">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                إعدادات المشغل
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="custom-title">عنوان الفيديو</Label>
                <Input
                  id="custom-title"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="أدخل عنوان الفيديو"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="custom-description">وصف الفيديو</Label>
                <Textarea
                  id="custom-description"
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="أدخل وصف الفيديو"
                  className="min-h-[100px]"
                />
              </div>
              
              <Separator className="my-4" />
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="showControls">إظهار عناصر التحكم</Label>
                  <Switch
                    id="showControls"
                    checked={showControls}
                    onCheckedChange={setShowControls}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="autoPlay">تشغيل تلقائي</Label>
                  <Switch
                    id="autoPlay"
                    checked={autoPlay}
                    onCheckedChange={setAutoPlay}
                  />
                </div>
                <Separator />
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">ميزات المشغل المحسن:</h3>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• اختصارات لوحة المفاتيح (مسافة، K، M، F، أسهم)</li>
                    <li>• دعم إيماءات اللمس (سحب أفقي/رأسي)</li>
                    <li>• أزرار تقديم وإرجاع سريع</li>
                    <li>• مربع حوار المساعدة</li>
                    <li>• تحسينات في الواجهة والتفاعلية</li>
                  </ul>
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label htmlFor="customDuration">مدة الفيديو المخصصة (بالثواني)</Label>
                  <Input
                    id="customDuration"
                    type="number"
                    value={customDuration || ''}
                    onChange={(e) => setCustomDuration(Number(e.target.value))}
                    placeholder="أدخل مدة الفيديو بالثواني"
                  />
                  <p className="text-xs text-muted-foreground">اترك فارغًا للكشف التلقائي</p>
                </div>
              </div>
              
              <div className="flex justify-end mt-4">
                <Button 
                  onClick={() => {
                    setActiveTab('player');
                    if (selectedVideo && selectedVideo.name === 'Custom Video') {
                      handleCustomVideo();
                    }
                  }}
                >
                  حفظ وعودة للمشغل
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}