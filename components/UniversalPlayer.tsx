'use client'

import React, { useState, useEffect } from 'react'
import ReactPlayer from 'react-player'
import { Loader2, Play, AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'

interface UniversalPlayerProps {
  videoId?: string
  lessonId?: string
  className?: string
  width?: string | number
  height?: string | number
  controls?: boolean
  autoplay?: boolean
  muted?: boolean
  onReady?: () => void
  onStart?: () => void
  onPlay?: () => void
  onPause?: () => void
  onEnded?: () => void
  onError?: (error: any) => void
  onProgress?: (progress: { played: number; playedSeconds: number; loaded: number; loadedSeconds: number }) => void
}

interface VideoGatewayResponse {
  success: boolean
  data: {
    videoId: string
    secureUrl: string
    videoType: 'youtube' | 'vimeo' | 'bunny_cdn' | 'mp4' | 'hls'
    playerConfig: any
    headers?: Record<string, string>
  }
  error?: string
}

const UniversalPlayer: React.FC<UniversalPlayerProps> = ({
  videoId,
  lessonId,
  className = '',
  width = '100%',
  height = '400px',
  controls = true,
  autoplay = false,
  muted = false,
  onReady,
  onStart,
  onPlay,
  onPause,
  onEnded,
  onError,
  onProgress
}) => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [videoData, setVideoData] = useState<VideoGatewayResponse['data'] | null>(null)
  const [playerReady, setPlayerReady] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  // دالة لجلب بيانات الفيديو من البوابة الآمنة
  const fetchVideoData = async () => {
    try {
      setLoading(true)
      setError(null)

      if (!videoId && !lessonId) {
        throw new Error('مطلوب معرف الفيديو أو معرف الدرس')
      }

      const response = await fetch('/api/video-gateway', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          videoId,
          lessonId
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `خطأ في الخادم: ${response.status}`)
      }

      const result: VideoGatewayResponse = await response.json()
      
      if (!result.success) {
        throw new Error(result.error || 'فشل في جلب بيانات الفيديو')
      }

      setVideoData(result.data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'خطأ غير معروف'
      setError(errorMessage)
      console.error('خطأ في جلب بيانات الفيديو:', err)
      
      if (onError) {
        onError(err)
      }
    } finally {
      setLoading(false)
    }
  }

  // جلب البيانات عند تحميل المكون
  useEffect(() => {
    fetchVideoData()
  }, [videoId, lessonId])

  // دالة إعادة المحاولة
  const handleRetry = () => {
    setRetryCount(prev => prev + 1)
    fetchVideoData()
  }

  // معالجة أحداث المشغل
  const handlePlayerReady = () => {
    setPlayerReady(true)
    if (onReady) onReady()
  }

  const handlePlayerError = (error: any) => {
    console.error('خطأ في المشغل:', error)
    setError('خطأ في تشغيل الفيديو')
    if (onError) onError(error)
  }

  // عرض حالة التحميل
  if (loading) {
    return (
      <Card className={`w-full ${className}`} style={{ width, height }}>
        <CardContent className="flex items-center justify-center h-full">
          <div className="flex flex-col items-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">جاري تحميل الفيديو...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // عرض حالة الخطأ
  if (error) {
    return (
      <Card className={`w-full ${className}`} style={{ width, height }}>
        <CardContent className="flex items-center justify-center h-full p-6">
          <div className="text-center space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Button 
              onClick={handleRetry} 
              variant="outline" 
              size="sm"
              className="mt-4"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              إعادة المحاولة
            </Button>
            {retryCount > 0 && (
              <p className="text-xs text-muted-foreground">
                المحاولة رقم: {retryCount + 1}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  // عرض المشغل
  if (videoData) {
    return (
      <div key={videoData.videoId} className={`relative ${className}`} style={{ width, height, overflow: 'hidden' }}>
        <ReactPlayer
          url={videoData.secureUrl}
          width="100%"
          height="100%"
          controls={controls}
          playing={autoplay}
          muted={muted}
          config={{
            ...videoData.playerConfig,
            // إعدادات إضافية حسب نوع الفيديو
            file: {
              attributes: {
                crossOrigin: 'anonymous',
                ...videoData.headers
              },
              ...videoData.playerConfig?.file
            }
          }}
          onReady={handlePlayerReady}
          onStart={onStart}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
          onError={handlePlayerError}
          onProgress={onProgress}
          // إعدادات إضافية للأمان
          pip={false}
          stopOnUnmount={true} // Keep this for standard cleanup
          fallback={
            <div className="flex items-center justify-center h-full bg-gray-100 rounded">
              <div className="text-center">
                <Play className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">غير قادر على تحميل المشغل</p>
              </div>
            </div>
          }
        />
        
        {/* مؤشر حالة المشغل */}
        {!playerReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded">
            <div className="flex flex-col items-center space-y-2 text-white">
              <Loader2 className="h-6 w-6 animate-spin" />
              <p className="text-sm">جاري تحضير المشغل...</p>
            </div>
          </div>
        )}
      </div>
    )
  }

  // حالة افتراضية (لا يجب الوصول إليها)
  return (
    <Card className={`w-full ${className}`} style={{ width, height }}>
      <CardContent className="flex items-center justify-center h-full">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">لا توجد بيانات فيديو</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default UniversalPlayer

// تصدير أنواع البيانات للاستخدام في مكونات أخرى
export type { UniversalPlayerProps, VideoGatewayResponse }