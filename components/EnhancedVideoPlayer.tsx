'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, RotateCcw, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

// تعريف HLS للـ TypeScript
declare global {
  interface Window {
    Hls: any;
  }
}

interface VideoPlayerProps {
  video: {
    id: string;
    title: string;
    description?: string;
    video_url: string;
    duration_minutes?: number;
    thumbnail_url?: string;
    use_custom_headers: boolean;
    custom_referer?: string;
    custom_origin?: string;
  };
  userId?: string;
  onProgress?: (data: {
    watchTime: number;
    lastPosition: number;
    completed: boolean;
  }) => void;
  autoPlay?: boolean;
  className?: string;
  courseReferrer?: string;
}

export function EnhancedVideoPlayer({
  video,
  userId,
  onProgress,
  autoPlay = false,
  className,
  courseReferrer
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [watchTime, setWatchTime] = useState(0);
  const [buffered, setBuffered] = useState(0);
  
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // تحديد نوع الفيديو
  const getVideoType = (url: string) => {
    const urlLower = url.toLowerCase();
    if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) {
      return 'youtube';
    }
    if (urlLower.includes('vimeo.com')) {
      return 'vimeo';
    }
    if (urlLower.endsWith('.m3u8')) {
      return 'hls';
    }
    if (urlLower.match(/\.(mp4|webm|ogv)$/)) {
      return 'direct';
    }
    return 'iframe';
  };

  // إعداد مشغل HLS
  const setupHLS = (videoElement: HTMLVideoElement, url: string) => {
    if (window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90
      });
      
      hls.loadSource(url);
      hls.attachMedia(videoElement);
      
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        console.log('HLS manifest parsed');
        setIsLoading(false);
        if (autoPlay) {
          videoElement.play().catch(console.error);
        }
      });
      
      hls.on(window.Hls.Events.ERROR, (event: any, data: any) => {
        console.error('HLS error:', data);
        if (data.fatal) {
          setError('خطأ في تحميل الفيديو');
        }
      });
      
      hlsRef.current = hls;
      return hls;
    } else if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      // دعم HLS الأصلي في Safari
      videoElement.src = url;
      setIsLoading(false);
      return null;
    } else {
      setError('المتصفح لا يدعم تشغيل هذا النوع من الفيديوهات');
      return null;
    }
  };

  // تحميل مكتبة HLS
  const loadHLS = () => {
    return new Promise<void>((resolve, reject) => {
      if (window.Hls) {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/hls.js@latest';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('فشل في تحميل مكتبة HLS'));
      document.head.appendChild(script);
    });
  };

  // إعداد الفيديو
  useEffect(() => {
    const setupVideo = async () => {
      if (!videoRef.current || !video.video_url) return;
      
      setIsLoading(true);
      setError(null);
      
      const videoElement = videoRef.current;
      const videoType = getVideoType(video.video_url);
      
      try {
        // إعداد الرؤوس المخصصة
        const referrer = video.custom_referer || courseReferrer || '';
        
        if (videoType === 'hls') {
          await loadHLS();
          setupHLS(videoElement, video.video_url);
        } else if (videoType === 'direct') {
          videoElement.src = video.video_url;
          setIsLoading(false);
        } else {
          // للأنواع الأخرى، استخدم الـ proxy
          const proxyUrl = `/api/video-stream?url=${encodeURIComponent(video.video_url)}&referrer=${encodeURIComponent(referrer)}`;
          
          try {
            const response = await fetch(proxyUrl, { method: 'HEAD' });
            if (response.ok) {
              if (videoType === 'hls') {
                await loadHLS();
                setupHLS(videoElement, proxyUrl);
              } else {
                videoElement.src = proxyUrl;
                setIsLoading(false);
              }
            } else {
              throw new Error('Proxy failed');
            }
          } catch (proxyError) {
            console.warn('Proxy failed, trying direct URL:', proxyError);
            videoElement.src = video.video_url;
            setIsLoading(false);
          }
        }
        
        // إعداد مستمعي الأحداث
        videoElement.addEventListener('loadedmetadata', () => {
          setDuration(videoElement.duration);
          setIsLoading(false);
        });
        
        videoElement.addEventListener('timeupdate', () => {
          setCurrentTime(videoElement.currentTime);
          setWatchTime(prev => prev + 1);
        });
        
        videoElement.addEventListener('play', () => setIsPlaying(true));
        videoElement.addEventListener('pause', () => setIsPlaying(false));
        
        videoElement.addEventListener('progress', () => {
          if (videoElement.buffered.length > 0) {
            const bufferedEnd = videoElement.buffered.end(videoElement.buffered.length - 1);
            const duration = videoElement.duration;
            if (duration > 0) {
              setBuffered((bufferedEnd / duration) * 100);
            }
          }
        });
        
        videoElement.addEventListener('error', (e) => {
          console.error('Video error:', e);
          setError('خطأ في تحميل الفيديو');
          setIsLoading(false);
        });
        
      } catch (err) {
        console.error('Setup error:', err);
        setError('خطأ في إعداد مشغل الفيديو');
        setIsLoading(false);
      }
    };
    
    setupVideo();
    
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [video.video_url, video.id]);

  // تتبع التقدم
  useEffect(() => {
    if (isPlaying && onProgress) {
      progressIntervalRef.current = setInterval(() => {
        const completed = duration > 0 && currentTime >= duration * 0.9;
        onProgress({
          watchTime,
          lastPosition: currentTime,
          completed
        });
      }, 5000);
    } else if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [isPlaying, watchTime, currentTime, duration, onProgress]);

  // إخفاء/إظهار عناصر التحكم
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 3000);
  };

  // وظائف التحكم
  const togglePlay = () => {
    if (!videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(console.error);
    }
  };

  const handleSeek = (value: number[]) => {
    if (!videoRef.current || !duration) return;
    const newTime = (value[0] / 100) * duration;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (value: number[]) => {
    if (!videoRef.current) return;
    const newVolume = value[0] / 100;
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    
    if (isMuted) {
      videoRef.current.volume = volume;
      setIsMuted(false);
    } else {
      videoRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    if (!videoRef.current) return;
    
    if (!isFullscreen) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const retry = () => {
    setError(null);
    setIsLoading(true);
    if (videoRef.current) {
      videoRef.current.load();
    }
  };

  if (error) {
    return (
      <div className={cn('relative bg-black rounded-lg overflow-hidden aspect-video flex items-center justify-center', className)}>
        <div className="text-center text-white p-6">
          <div className="text-red-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2">خطأ في تشغيل الفيديو</h3>
          <p className="text-gray-300 mb-4">{error}</p>
          <Button onClick={retry} variant="outline" className="text-white border-white hover:bg-white hover:text-black">
            <RotateCcw className="w-4 h-4 mr-2" />
            إعادة المحاولة
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={cn('relative bg-black rounded-lg overflow-hidden aspect-video group', className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        playsInline
        preload="metadata"
        crossOrigin="anonymous"
      />
      
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p>جاري تحميل الفيديو...</p>
          </div>
        </div>
      )}
      
      {/* عناصر التحكم */}
      <div className={cn(
        'absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 transition-opacity duration-300',
        showControls ? 'opacity-100' : 'opacity-0'
      )}>
        {/* زر التشغيل المركزي */}
        <div className="absolute inset-0 flex items-center justify-center">
          <Button
            onClick={togglePlay}
            variant="ghost"
            size="lg"
            className="text-white hover:bg-white/20 w-16 h-16 rounded-full"
          >
            {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
          </Button>
        </div>
        
        {/* شريط التحكم السفلي */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          {/* شريط التقدم */}
          <div className="mb-4">
            <div className="relative">
              <div className="w-full h-1 bg-white/30 rounded-full">
                <div 
                  className="h-full bg-white/50 rounded-full"
                  style={{ width: `${buffered}%` }}
                />
                <div 
                  className="h-full bg-blue-500 rounded-full absolute top-0 left-0"
                  style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                />
              </div>
              <Slider
                value={[duration > 0 ? (currentTime / duration) * 100 : 0]}
                onValueChange={handleSeek}
                max={100}
                step={0.1}
                className="absolute top-0 left-0 w-full h-1 opacity-0 cursor-pointer"
              />
            </div>
          </div>
          
          {/* أزرار التحكم */}
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Button onClick={togglePlay} variant="ghost" size="sm" className="text-white hover:bg-white/20">
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </Button>
              
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <Button onClick={toggleMute} variant="ghost" size="sm" className="text-white hover:bg-white/20">
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </Button>
                <div className="w-20">
                  <Slider
                    value={[isMuted ? 0 : volume * 100]}
                    onValueChange={handleVolumeChange}
                    max={100}
                    step={1}
                    className="cursor-pointer"
                  />
                </div>
              </div>
              
              <div className="text-sm">
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>
            </div>
            
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Button onClick={toggleFullscreen} variant="ghost" size="sm" className="text-white hover:bg-white/20">
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}