"use client"

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Settings,
  SkipBack,
  SkipForward,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Declare Hls for TypeScript
declare global {
  interface Window {
    Hls: any;
  }
}

interface VideoPlayerProps {
  video: {
    id: string
    title: string
    description?: string
    video_url: string
    duration_minutes?: number
    thumbnail_url?: string
    use_custom_headers: boolean
    custom_referer?: string
    custom_origin?: string
  }
  userId?: string
  onProgress?: (data: {
    watchTime: number
    lastPosition: number
    completed: boolean
  }) => void
  autoPlay?: boolean
  className?: string
  courseReferrer?: string
}

export function VideoPlayer({
  video,
  userId,
  onProgress,
  autoPlay = false,
  className,
  courseReferrer
}: VideoPlayerProps) {
  const playerRef = useRef<HTMLIFrameElement | HTMLVideoElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [watchTime, setWatchTime] = useState(0)
  const [playerData, setPlayerData] = useState<any>(null)
  const [playerType, setPlayerType] = useState<'iframe' | 'video'>('iframe')
  
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Function to initialize video player with fallback support
  const initializeVideoPlayer = async () => {
    try {
      console.log('Initializing video player for video:', video.id)
      
      if (!video.video_url) {
        throw new Error('لا يوجد رابط فيديو')
      }

      const urlString = video.video_url.trim()
      const referrerToUse = video.custom_referer || courseReferrer
      const PROXY_BASE_URL = 'https://rravenn.netlify.app/.netlify/functions/video-proxy'
      
      // Check video type
      const isM3u8 = urlString.endsWith('.m3u8')
      const isDirectVideo = /\.(mp4|webm|ogv)$/.test(urlString)
      
      if (isM3u8 || isDirectVideo) {
        // Try proxy first, fallback to direct URL if CORS fails
        setPlayerType('video')
        
        try {
          // Test proxy availability first
          const proxyUrl = `${PROXY_BASE_URL}?url=${encodeURIComponent(urlString)}&referrer=${encodeURIComponent(referrerToUse || '')}`
          
          // Try to fetch a small portion to test CORS
          const testResponse = await fetch(proxyUrl, {
            method: 'HEAD',
            mode: 'cors'
          })
          
          if (testResponse.ok) {
            console.log('Proxy is working, using proxy URL')
            setPlayerData({
              src: proxyUrl,
              isM3u8,
              isDirectVideo,
              useProxy: true
            })
          } else {
            throw new Error('Proxy not available')
          }
        } catch (proxyError) {
          console.warn('Proxy failed, falling back to direct URL:', proxyError)
          // Fallback to direct URL
          setPlayerData({
            src: urlString,
            isM3u8,
            isDirectVideo,
            useProxy: false
          })
        }
      } else {
        // Handle iframe-based videos with fallback
        setPlayerType('iframe')
        
        try {
          const urlObject = new URL(urlString)
          const isYoutube = urlObject.hostname.includes('youtube.com') || urlObject.hostname.includes('youtu.be')
          const isVimeo = urlObject.hostname.includes('vimeo.com')
          
          if (isYoutube) {
            let videoId = urlObject.hostname.includes('youtu.be') 
              ? urlObject.pathname.slice(1) 
              : urlObject.searchParams.get('v')
            
            const youtubeUrl = `https://www.youtube.com/embed/${videoId}?autoplay=${autoPlay ? 1 : 0}&modestbranding=1&rel=0&iv_load_policy=3`
            
            try {
              // Try proxy first
              const embedUrl = `${PROXY_BASE_URL}?url=${encodeURIComponent(youtubeUrl)}&referrer=${encodeURIComponent(referrerToUse || '')}`
              const testResponse = await fetch(embedUrl, { method: 'HEAD', mode: 'cors' })
              
              if (testResponse.ok) {
                setPlayerData({ embedUrl, type: 'youtube', useProxy: true })
              } else {
                throw new Error('Proxy not available')
              }
            } catch (proxyError) {
              console.warn('YouTube proxy failed, using direct embed:', proxyError)
              setPlayerData({ embedUrl: youtubeUrl, type: 'youtube', useProxy: false })
            }
            
          } else if (isVimeo) {
            const videoIdMatch = urlObject.pathname.match(/\d+/)
            if (!videoIdMatch) {
              throw new Error('معرف فيديو Vimeo غير صحيح')
            }
            
            const videoId = videoIdMatch[0]
            const vimeoUrl = `https://player.vimeo.com/video/${videoId}?autoplay=${autoPlay ? 1 : 0}`
            
            try {
              // Try proxy first
              const embedUrl = `${PROXY_BASE_URL}?url=${encodeURIComponent(vimeoUrl)}&referrer=${encodeURIComponent(referrerToUse || '')}`
              const testResponse = await fetch(embedUrl, { method: 'HEAD', mode: 'cors' })
              
              if (testResponse.ok) {
                setPlayerData({ embedUrl, type: 'vimeo', useProxy: true })
              } else {
                throw new Error('Proxy not available')
              }
            } catch (proxyError) {
              console.warn('Vimeo proxy failed, using direct embed:', proxyError)
              setPlayerData({ embedUrl: vimeoUrl, type: 'vimeo', useProxy: false })
            }
            
          } else {
            // Generic iframe with fallback
            const finalUrl = urlString.startsWith('//') ? 'https:' + urlString : urlString
            
            try {
              // Try proxy first
              const embedUrl = `${PROXY_BASE_URL}?url=${encodeURIComponent(finalUrl)}&referrer=${encodeURIComponent(referrerToUse || '')}`
              const testResponse = await fetch(embedUrl, { method: 'HEAD', mode: 'cors' })
              
              if (testResponse.ok) {
                setPlayerData({ embedUrl, type: 'generic', useProxy: true })
              } else {
                throw new Error('Proxy not available')
              }
            } catch (proxyError) {
              console.warn('Generic proxy failed, using direct URL:', proxyError)
              setPlayerData({ embedUrl: finalUrl, type: 'generic', useProxy: false })
            }
          }
          
        } catch (urlError) {
          // Fallback for malformed URLs
          const fallbackUrl = urlString.startsWith('//') ? 'https:' + urlString : urlString
          console.warn('URL parsing failed, using direct fallback:', urlError)
          setPlayerData({ embedUrl: fallbackUrl, type: 'generic', useProxy: false })
        }
      }
      
      setIsLoading(false)
      console.log('Video player initialized successfully')
      
    } catch (error) {
      console.error('Error initializing video player:', error)
      setError(error instanceof Error ? error.message : 'فشل في تحميل الفيديو')
      setIsLoading(false)
    }
  }

  // Initialize HLS for M3U8 videos
  const initializeHLS = (videoElement: HTMLVideoElement, src: string) => {
    if (window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls()
      hls.loadSource(src)
      hls.attachMedia(videoElement)
    } else if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      videoElement.src = src
    } else {
      throw new Error('HLS غير مدعوم في هذا المتصفح')
    }
  }

  // Progress tracking
  useEffect(() => {
    if (!playerData || !onProgress) return

    const startProgressTracking = () => {
      progressIntervalRef.current = setInterval(() => {
        setWatchTime(prev => {
          const newWatchTime = prev + 1
          
          // Send progress update
          if (onProgress) {
            const duration = video.duration_minutes ? video.duration_minutes * 60 : 0
            const completed = duration > 0 ? newWatchTime >= duration * 0.8 : false
            
            onProgress({
              watchTime: newWatchTime,
              lastPosition: newWatchTime,
              completed
            })
          }
          
          return newWatchTime
        })
      }, 1000)
    }

    // Start tracking when player is ready
    startProgressTracking()

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
      }
    }
  }, [playerData, onProgress, video.duration_minutes])

  // Initialize player on mount
  useEffect(() => {
    initializeVideoPlayer()
    
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
      }
    }
  }, [video.id])

  // Handle player load events
  const handlePlayerLoad = () => {
    console.log('Player loaded successfully')
  }

  const handlePlayerError = () => {
    console.error('Error loading player')
    setError('فشل في تحميل مشغل الفيديو')
    setIsLoading(false)
  }

  // Handle video element setup
  const handleVideoRef = (videoElement: HTMLVideoElement | null) => {
    if (videoElement && playerData) {
      try {
        if (playerData.isM3u8) {
          initializeHLS(videoElement, playerData.src)
        } else {
          videoElement.src = playerData.src
        }
        
        videoElement.controls = true
        videoElement.autoplay = autoPlay
        videoElement.setAttribute('playsinline', '')
        
      } catch (error) {
        console.error('Error setting up video element:', error)
        setError('فشل في إعداد مشغل الفيديو')
      }
    }
  }

  if (error) {
    console.log(error)
    return (
      <Card className={cn('w-full', className)}>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center min-h-[300px] text-center">
            <div className="text-red-500 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-2">خطأ في تحميل الفيديو</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={initializeVideoPlayer} variant="outline">
              إعادة المحاولة
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isLoading) {
    return (
      <Card className={cn('w-full', className)}>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center min-h-[300px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600">جاري تحميل الفيديو...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={cn('w-full', className)}>
      <CardContent className="p-0">
        <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
          {playerData && playerType === 'iframe' && (
            <iframe
              ref={playerRef as React.RefObject<HTMLIFrameElement>}
              src={playerData.embedUrl}
              className="absolute top-0 left-0 w-full h-full rounded-lg"
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              title={video.title}
              onLoad={handlePlayerLoad}
              onError={handlePlayerError}
            />
          )}
          
          {playerData && playerType === 'video' && (
            <video
              ref={(el) => {
                if (playerRef) {
                  (playerRef as React.MutableRefObject<HTMLVideoElement | null>).current = el
                }
                handleVideoRef(el)
              }}
              className="absolute top-0 left-0 w-full h-full rounded-lg"
              controls
              autoPlay={autoPlay}
              playsInline
              onLoadedData={handlePlayerLoad}
              onError={handlePlayerError}
            />
          )}
        </div>
        
        {/* Video Info */}
        <div className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-semibold mb-2">{video.title}</h3>
              {video.description && (
                <p className="text-gray-600 text-sm mb-3">{video.description}</p>
              )}
              <div className="flex items-center gap-4 text-sm text-gray-500">
                {video.duration_minutes && (
                  <Badge variant="secondary">
                    {video.duration_minutes} دقيقة
                  </Badge>
                )}
                {watchTime > 0 && (
                  <Badge variant="outline">
                    تم المشاهدة: {Math.floor(watchTime / 60)}:{(watchTime % 60).toString().padStart(2, '0')}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}