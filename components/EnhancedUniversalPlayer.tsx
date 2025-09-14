"use client";
import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, RotateCcw, Settings, Info, X, SkipForward, SkipBack, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useMediaQuery } from '@/hooks/use-media-query';

interface VideoData {
  videoId: string;
  videoUrl: string;
  title: string;
  description?: string;
  thumbnail?: string;
  duration?: number;
}

interface EnhancedUniversalPlayerProps {
  videoData: VideoData;
  onVideoEnded?: () => void;
  onProgress?: (progress: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  className?: string;
  showControls?: boolean;
  autoPlay?: boolean;
  onFullscreenChange?: (isFullscreen: boolean) => void;
}

const EnhancedUniversalPlayer: React.FC<EnhancedUniversalPlayerProps> = ({ 
  videoData, 
  onVideoEnded, 
  onProgress, 
  onPlay, 
  onPause, 
  className = '',
  showControls: initialShowControls = true,
  autoPlay = false,
  onFullscreenChange
}) => {
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [duration, setDuration] = useState(videoData.duration || 0);
  const [currentTime, setCurrentTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [playerType, setPlayerType] = useState('html5');
  const [areControlsVisible, setAreControlsVisible] = useState(initialShowControls);
  const [showHelpDialog, setShowHelpDialog] = useState(false);
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number; time: number } | null>(null);
  const [touchVolume, setTouchVolume] = useState<number | null>(null);
  const [touchCurrentTime, setTouchCurrentTime] = useState<number | null>(null);


  const formatTime = (timeInSeconds: number): string => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // التبديل بين تشغيل وإيقاف الفيديو
  const togglePlay = () => {
    if (!videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
      onPause?.();
    } else {
      videoRef.current.play().catch(console.error);
      onPlay?.();
    }
  };

  // التبديل بين كتم الصوت وتشغيله
  const toggleMute = () => {
    if (!videoRef.current) return;
    setIsMuted(!isMuted);
    videoRef.current.muted = !isMuted;
  };

  // تغيير مستوى الصوت
  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setIsMuted(newVolume === 0);
    }
  };

  // تغيير موضع التشغيل
  const handleTimeChange = (value: number[]) => {
    const newTime = value[0];
    setCurrentTime(newTime);
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    }
  };

  // التبديل بين وضع ملء الشاشة
  const toggleFullscreen = () => {
    const container = playerContainerRef.current;
    if (!container) return;

    if (!isFullscreen) {
      if (container.requestFullscreen) {
        container.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // مراقبة حالة ملء الشاشة
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isInFullscreen = !!document.fullscreenElement;
      setIsFullscreen(isInFullscreen);
      if (onFullscreenChange) {
        onFullscreenChange(isInFullscreen);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [onFullscreenChange]);
  
  // إضافة اختصارات لوحة المفاتيح
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!playerContainerRef.current || document.activeElement?.tagName === 'INPUT') return;
      
      // التحقق مما إذا كان المشغل في نطاق العرض
      const rect = playerContainerRef.current.getBoundingClientRect();
      const isVisible = (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth)
      );
      
      if (!isVisible) return;
      
      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'm':
          e.preventDefault();
          toggleMute();
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'arrowright':
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.min(videoRef.current.currentTime + 10, videoRef.current.duration);
          }
          break;
        case 'arrowleft':
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.max(videoRef.current.currentTime - 10, 0);
          }
          break;
        case 'arrowup':
          e.preventDefault();
          if (videoRef.current) {
            const newVolume = Math.min(videoRef.current.volume + 0.1, 1);
            videoRef.current.volume = newVolume;
            setVolume(newVolume);
            if (isMuted) {
              videoRef.current.muted = false;
              setIsMuted(false);
            }
          }
          break;
        case 'arrowdown':
          e.preventDefault();
          if (videoRef.current) {
            const newVolume = Math.max(videoRef.current.volume - 0.1, 0);
            videoRef.current.volume = newVolume;
            setVolume(newVolume);
          }
          break;
        case 'i':
          e.preventDefault();
          setShowInfo(prev => !prev);
          break;
        case 'h':
          e.preventDefault();
          setShowHelpDialog(true);
          break;
        case 'escape':
          if (showInfo) {
            e.preventDefault();
            setShowInfo(false);
          }
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.addEventListener('keydown', handleKeyDown);
    };
  }, [isMuted]);
  
  // إخفاء/إظهار عناصر التحكم
  const handleMouseMove = useCallback(() => {
    setAreControlsVisible(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying && !showInfo && !showHelpDialog) {
        setAreControlsVisible(false);
      }
    }, 3000);
  }, [isPlaying, showInfo, showHelpDialog]);
  
  useEffect(() => {
    const container = playerContainerRef.current;
    if (!container) return;
    
    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseenter', handleMouseMove);
    container.addEventListener('mouseleave', () => {
      if (isPlaying && !showInfo && !showHelpDialog) {
        setAreControlsVisible(false);
      }
    });
    
    return () => {
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseenter', handleMouseMove);
      container.removeEventListener('mouseleave', () => {});
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [handleMouseMove, isPlaying, showInfo, showHelpDialog]);
  
  // معالجة إيماءات اللمس
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;

    const touch = e.touches[0];
    setTouchStart({ x: touch.clientX, y: touch.clientY, time: Date.now() });

    if (videoRef.current) {
      setTouchVolume(videoRef.current.volume);
      setTouchCurrentTime(videoRef.current.currentTime);
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1 || !videoRef.current || !touchStart || touchVolume === null || touchCurrentTime === null) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;
    const container = playerContainerRef.current;

    if (!container) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // تحديد ما إذا كانت الحركة أفقية أم رأسية
    if (Math.abs(deltaX) > Math.abs(deltaY) * 2) {
      // حركة أفقية - تغيير موضع التشغيل
      e.preventDefault();
      const seekDelta = (deltaX / containerWidth) * videoRef.current.duration * 0.5;
      const newTime = Math.max(0, Math.min(touchCurrentTime + seekDelta, videoRef.current.duration));
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    } else if (Math.abs(deltaY) > Math.abs(deltaX) * 2) {
      // حركة رأسية - تغيير مستوى الصوت
      e.preventDefault();
      const volumeDelta = -(deltaY / containerHeight) * 1.5;
      const newVolume = Math.max(0, Math.min(touchVolume + volumeDelta, 1));
      videoRef.current.volume = newVolume;
      setVolume(newVolume);

      if (newVolume > 0 && isMuted) {
        videoRef.current.muted = false;
        setIsMuted(false);
      }
    }
  }, [touchStart, touchVolume, touchCurrentTime, isMuted]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStart) return;
    const touchDuration = Date.now() - touchStart.time;
    const container = playerContainerRef.current;

    if (!container) return;

    // نقرة سريعة - تبديل التشغيل/الإيقاف
    if (touchDuration < 300 && Math.abs(e.changedTouches[0].clientX - touchStart.x) < 10 && Math.abs(e.changedTouches[0].clientY - touchStart.y) < 10) {
      togglePlay();
    }

    // إظهار عناصر التحكم عند اللمس
    handleMouseMove();
    setTouchStart(null);
    setTouchVolume(null);
    setTouchCurrentTime(null);
  }, [touchStart, handleMouseMove]);

  useEffect(() => {
    if (!videoData || !videoData.videoUrl) return;

    const { videoUrl } = videoData;
    const container = playerContainerRef.current;

    if (!container) return;

    setLoading(true);

    // Clear previous player
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    const getPlayerType = (url: string): 'hls' | 'html5' | 'youtube' | 'vimeo' | 'iframe' => {
      if (url.includes('.m3u8')) return 'hls';
      if (url.match(/\.(mp4|webm|ogv)$/i)) return 'html5';
      if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
      if (url.includes('vimeo.com')) return 'vimeo';
      return 'iframe';
    };
    
    const type = getPlayerType(videoUrl);
    setPlayerType(type);

    if (type === 'hls' || type === 'html5') {
      const video = document.createElement('video');
      video.className = 'w-full h-full object-contain';
      video.playsInline = true;
      video.controls = false; // نستخدم عناصر التحكم المخصصة
      video.autoplay = autoPlay;
      video.muted = isMuted;
      video.volume = volume;
      
      // إضافة صورة مصغرة إذا كانت متوفرة
      if (videoData.thumbnail) {
        video.poster = videoData.thumbnail;
      }
      
      container.appendChild(video);
      videoRef.current = video;
      
      // إعداد مشغل HLS إذا كان الفيديو من نوع HLS
      if (type === 'hls') {
        if (Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 90
          });
          hls.loadSource(videoUrl);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            if (autoPlay) video.play().catch(console.error);
            setLoading(false);
          });
          
          // معالجة الأخطاء
          hls.on(Hls.Events.ERROR, (event, data) => {
            console.error('HLS Error:', data);
            if (data.fatal) {
              switch(data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                  hls.startLoad();
                  break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                  hls.recoverMediaError();
                  break;
                default:
                  // خطأ غير قابل للإصلاح
                  break;
              }
            }
          });
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = videoUrl;
          video.addEventListener('loadedmetadata', () => {
            if (autoPlay) video.play().catch(console.error);
            setLoading(false);
          });
        }
      } else {
        // إعداد مشغل HTML5 العادي
        video.src = videoUrl;
        video.addEventListener('loadedmetadata', () => {
          if (autoPlay) video.play().catch(console.error);
          setLoading(false);
        });
      }
      
      // إضافة مستمعي الأحداث
      video.addEventListener('play', () => setIsPlaying(true));
      video.addEventListener('pause', () => setIsPlaying(false));
      video.addEventListener('timeupdate', () => {
        setCurrentTime(video.currentTime);
        if (onProgress) onProgress(video.currentTime / (video.duration || 1));
      });
      video.addEventListener('durationchange', () => setDuration(video.duration || 0));
      video.addEventListener('volumechange', () => {
        setVolume(video.volume);
        setIsMuted(video.muted);
      });
      
      if (onVideoEnded) video.addEventListener('ended', onVideoEnded);
    } else if (type === 'youtube') {
        const videoIdMatch = videoUrl.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|v\/|embed\/|watch\?v=)|youtu\.be\/)([^"&?\/ ]{11})/);
        const videoId = videoIdMatch ? videoIdMatch[1] : null;
        if(videoId) {
            const iframe = document.createElement('iframe');
            iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=${autoPlay ? 1 : 0}&modestbranding=1&rel=0&showinfo=0&color=white&iv_load_policy=3`;
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
            iframe.allowFullscreen = true;
            iframe.className = 'w-full h-full';
            iframe.style.border = 'none';
            container.appendChild(iframe);
            setLoading(false);
        }
    } else if (type === 'vimeo') {
        const videoIdMatch = videoUrl.match(/vimeo\.com\/(\d+)/);
        const videoId = videoIdMatch ? videoIdMatch[1] : null;
        if(videoId) {
            const iframe = document.createElement('iframe');
            iframe.src = `https://player.vimeo.com/video/${videoId}?autoplay=${autoPlay ? 1 : 0}&title=0&byline=0&portrait=0`;
            iframe.allow = 'autoplay; fullscreen; picture-in-picture';
            iframe.allowFullscreen = true;
            iframe.className = 'w-full h-full';
            iframe.style.border = 'none';
            container.appendChild(iframe);
            setLoading(false);
        }
    } else {
      const iframe = document.createElement('iframe');
      iframe.src = videoUrl;
      iframe.allowFullscreen = true;
      iframe.className = 'w-full h-full';
      iframe.style.border = 'none';
      container.appendChild(iframe);
      setLoading(false);
    }

  }, [videoData, onVideoEnded, autoPlay, isMuted, volume, onProgress, onPlay, onPause]);

  // تحديد ما إذا كان يجب عرض عناصر التحكم (فقط للفيديوهات HTML5 و HLS)
  const showCustomControls = areControlsVisible && (playerType === 'html5' || playerType === 'hls');

  return (
    <div 
      className={`relative group aspect-video bg-black rounded-lg overflow-hidden ${className}`}
      ref={playerContainerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* مربع حوار المساعدة */}
      <Dialog open={showHelpDialog} onOpenChange={setShowHelpDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right">دليل استخدام مشغل الفيديو</DialogTitle>
            <DialogDescription className="text-right">
              اختصارات لوحة المفاتيح وإيماءات اللمس المتاحة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-right mb-2">اختصارات لوحة المفاتيح:</h4>
              <ul className="space-y-1 text-sm text-right">
                <li><span className="font-bold">مسافة / K</span> - تشغيل/إيقاف مؤقت</li>
                <li><span className="font-bold">M</span> - كتم/تشغيل الصوت</li>
                <li><span className="font-bold">F</span> - تبديل وضع ملء الشاشة</li>
                <li><span className="font-bold">سهم يمين</span> - تقديم 10 ثوان</li>
                <li><span className="font-bold">سهم يسار</span> - إرجاع 10 ثوان</li>
                <li><span className="font-bold">سهم لأعلى</span> - زيادة مستوى الصوت</li>
                <li><span className="font-bold">سهم لأسفل</span> - خفض مستوى الصوت</li>
                <li><span className="font-bold">I</span> - عرض معلومات الفيديو</li>
                <li><span className="font-bold">H</span> - عرض هذه المساعدة</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-right mb-2">إيماءات اللمس:</h4>
              <ul className="space-y-1 text-sm text-right">
                <li><span className="font-bold">نقرة سريعة</span> - تشغيل/إيقاف مؤقت</li>
                <li><span className="font-bold">سحب أفقي</span> - تقديم/إرجاع الفيديو</li>
                <li><span className="font-bold">سحب رأسي</span> - تعديل مستوى الصوت</li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* طبقة التحميل */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
            <p className="text-white text-sm">جاري تحميل الفيديو...</p>
          </div>
        </div>
      )}
      
      {/* طبقة المعلومات */}
      {showInfo && (
        <div className="absolute inset-0 bg-black/80 z-20 p-6 overflow-y-auto">
          <Button 
            variant="ghost" 
            size="icon" 
            className="absolute top-2 right-2 text-white hover:bg-white/20"
            onClick={() => setShowInfo(false)}
          >
            <X className="h-5 w-5" />
          </Button>
          
          <div className="space-y-4 text-white max-w-lg mx-auto mt-8">
            <h3 className="text-2xl font-bold">{videoData.title}</h3>
            {videoData.description && (
              <p className="text-sm text-gray-300">{videoData.description}</p>
            )}
            <div className="pt-4 border-t border-white/20">
              <Badge className="bg-primary">{playerType.toUpperCase()}</Badge>
            </div>
          </div>
        </div>
      )}
      
      {/* عناصر التحكم المخصصة */}
      {showCustomControls && (
        <div 
          className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-all duration-300 ${areControlsVisible ? 'opacity-100' : 'opacity-0'} ${isPlaying && !areControlsVisible ? 'translate-y-full' : 'translate-y-0'} group-hover:opacity-100 group-hover:translate-y-0 z-10`}
        >
        <div className="space-y-2 max-w-4xl mx-auto">
            {/* شريط التقدم */}
            <div className="flex items-center gap-2">
              <span className="text-white text-xs">{formatTime(currentTime)}</span>
              <Slider
                value={[currentTime]}
                min={0}
                max={duration || 100}
                step={1}
                onValueChange={handleTimeChange}
                className="flex-1"
              />
              <span className="text-white text-xs">{formatTime(duration)}</span>
            </div>
            
            {/* أزرار التحكم */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20"
                        onClick={() => {
                          if (videoRef.current) {
                            videoRef.current.currentTime = Math.max(videoRef.current.currentTime - 10, 0);
                          }
                        }}
                      >
                        <SkipBack className="h-5 w-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>إرجاع 10 ثوان</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20"
                        onClick={togglePlay}
                      >
                        {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20"
                        onClick={() => {
                          if (videoRef.current) {
                            videoRef.current.currentTime = Math.min(videoRef.current.currentTime + 10, videoRef.current.duration);
                          }
                        }}
                      >
                        <SkipForward className="h-5 w-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>تقديم 10 ثوان</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <div className="flex items-center gap-1">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-white hover:bg-white/20"
                          onClick={toggleMute}
                        >
                          {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  
                  <Slider
                    value={[isMuted ? 0 : volume]}
                    min={0}
                    max={1}
                    step={0.01}
                    onValueChange={handleVolumeChange}
                    className="w-20"
                  />
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20"
                        onClick={() => setShowInfo(!showInfo)}
                      >
                        <Info className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>معلومات الفيديو</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20"
                        onClick={() => setShowHelpDialog(true)}
                      >
                        <HelpCircle className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>مساعدة</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20"
                        onClick={toggleFullscreen}
                      >
                        {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedUniversalPlayer;