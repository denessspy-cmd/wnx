'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface HLSVideoPlayerProps {
  video: {
    id: string;
    title: string;
    video_url: string;
    duration?: number;
    thumbnail?: string;
    use_custom_headers?: boolean;
    custom_referer?: string;
    custom_origin?: string;
  };
  courseReferrer?: string;
  onProgress?: (videoId: string, progress: number) => void;
  className?: string;
  customHeaders?: Record<string, string>;
}

const HLSVideoPlayer: React.FC<HLSVideoPlayerProps> = ({
  video,
  courseReferrer,
  onProgress,
  className = '',
  customHeaders = {}
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hlsInstance, setHlsInstance] = useState<any>(null);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 3;

  // Function to reload referrer page
  const reloadReferrerPage = async (referrerUrl: string) => {
    try {
      console.log('Reloading referrer page:', referrerUrl);
      
      // Create multiple hidden iframes for better session establishment
      for (let i = 0; i < 2; i++) {
        const iframe = document.createElement('iframe');
        iframe.src = referrerUrl + (referrerUrl.includes('?') ? '&' : '?') + 't=' + Date.now() + '_' + i;
        iframe.style.display = 'none';
        iframe.style.width = '0px';
        iframe.style.height = '0px';
        iframe.style.position = 'absolute';
        iframe.style.left = '-9999px';
        iframe.style.opacity = '0';
        iframe.style.pointerEvents = 'none';
        
        document.body.appendChild(iframe);
        
        // Remove iframe after longer timeout
        setTimeout(() => {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        }, 5000 + (i * 1000));
        
        // Add delay between iframe creations
        if (i < 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      return true;
    } catch (error) {
      console.warn('Failed to reload referrer page:', error);
      return false;
    }
  };

  // Function to test video URL accessibility
  const testVideoUrl = async (url: string): Promise<boolean> => {
    // Skip direct URL testing for HLS streams as they often require referrer
    if (url.includes('.m3u8')) {
      return true; // Assume accessible, let HLS.js handle the actual loading
    }
    
    try {
      const response = await fetch(url, {
        method: 'HEAD',
        mode: 'cors',
        credentials: 'omit'
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  };

  // Function to initialize HLS player
  const initializeHLSPlayer = async () => {
    if (!videoRef.current || !video.video_url) return;

    setIsLoading(true);
    setError(null);

    try {
      // First, try to reload referrer page if provided
      if (courseReferrer && retryCount === 0) {
        console.log('Reloading referrer page:', courseReferrer);
        await reloadReferrerPage(courseReferrer);
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait a bit
      }

      // Test if video URL is accessible
      const isAccessible = await testVideoUrl(video.video_url);
      if (!isAccessible && retryCount < maxRetries) {
        console.log(`Video URL not accessible, retry ${retryCount + 1}/${maxRetries}`);
        setRetryCount(prev => prev + 1);
        setTimeout(() => initializeHLSPlayer(), 2000);
        return;
      }

      // Check if HLS is supported
      if (video.video_url.includes('.m3u8')) {
        // Try to load HLS.js dynamically
        const Hls = await import('hls.js').then(module => module.default).catch(() => null);
        
        if (Hls && Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: false,
            lowLatencyMode: false,
            backBufferLength: 90,
            maxBufferLength: 30,
            maxMaxBufferLength: 600,
            debug: true,
            capLevelToPlayerSize: false,
            xhrSetup: (xhr: XMLHttpRequest, url: string) => {
               // Always set Referer to asas4edu.net as requested
               xhr.setRequestHeader('Referer', 'https://asas4edu.net/');
               
               // Add comprehensive Google Chrome-like headers to mimic exact browser behavior
               xhr.setRequestHeader('Accept', '*/*');
               xhr.setRequestHeader('Accept-Encoding', 'gzip, deflate, br, zstd');
               xhr.setRequestHeader('Accept-Language', 'ar,en-US;q=0.9,en;q=0.8');
               xhr.setRequestHeader('Cache-Control', 'no-cache');
               xhr.setRequestHeader('DNT', '1');
               xhr.setRequestHeader('Origin', 'https://asas4edu.net');
               xhr.setRequestHeader('Pragma', 'no-cache');
               xhr.setRequestHeader('Priority', 'u=1, i');
               xhr.setRequestHeader('Sec-Fetch-Dest', 'empty');
               xhr.setRequestHeader('Sec-Fetch-Mode', 'cors');
               xhr.setRequestHeader('Sec-Fetch-Site', 'cross-site');
               xhr.setRequestHeader('sec-ch-ua', '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"');
               xhr.setRequestHeader('sec-ch-ua-mobile', '?0');
               xhr.setRequestHeader('sec-ch-ua-platform', '"Windows"');
               xhr.setRequestHeader('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
               
               // Add custom headers if provided
               if (customHeaders && video.use_custom_headers) {
                 Object.entries(customHeaders).forEach(([key, value]) => {
                   xhr.setRequestHeader(key, value);
                 });
               }
               
               // Enable credentials for cross-origin requests like Google does
               xhr.withCredentials = true;
               
               console.log('HLS Request Setup (Google-like):', {
                 url,
                 referer,
                 origin: video.use_custom_headers ? origin : 'not set',
                 customHeaders: video.use_custom_headers ? customHeaders : 'disabled',
                 withCredentials: xhr.withCredentials,
                 allHeaders: {
                   'Referer': referer,
                   'User-Agent': 'Chrome/120.0.0.0',
                   'Sec-Fetch-Mode': 'cors',
                   'Sec-Fetch-Site': 'cross-site'
                 }
               });
             }
          });

          hls.loadSource(video.video_url);
          hls.attachMedia(videoRef.current);
          
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            console.log('HLS manifest parsed successfully');
            setIsLoading(false);
            setError(null);
            setRetryCount(0);
          });

          let hlsRetryCount = 0;
          const hlsMaxRetries = 3;
          
          hls.on(Hls.Events.ERROR, (event, data) => {
            console.error('HLS error:', data);
            if (data.fatal) {
              switch (data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                  console.log(`Fatal network error encountered (attempt ${hlsRetryCount + 1}/${hlsMaxRetries})`);
                  if (hlsRetryCount < hlsMaxRetries) {
                    hlsRetryCount++;
                    setTimeout(() => {
                      console.log('Retrying HLS load...');
                      hls.startLoad();
                    }, 2000 * hlsRetryCount); // Exponential backoff
                  } else {
                    console.log('Max retries reached, trying referrer reload');
                    if (courseReferrer) {
                      reloadReferrerPage(courseReferrer);
                    }
                    setError('فشل في تحميل الفيديو. يرجى المحاولة مرة أخرى.');
                    setIsLoading(false);
                  }
                  break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                  console.log('Fatal media error encountered, trying to recover');
                  hls.recoverMediaError();
                  break;
                default:
                  console.log('Fatal error, cannot recover');
                  if (hlsRetryCount < hlsMaxRetries) {
                    hlsRetryCount++;
                    setTimeout(() => {
                      console.log('Retrying after fatal error...');
                      if (courseReferrer) {
                        reloadReferrerPage(courseReferrer);
                      }
                      initializeHLSPlayer();
                    }, 1000);
                  } else {
                    hls.destroy();
                    setError('فشل في تحميل الفيديو. يرجى المحاولة مرة أخرى.');
                    setIsLoading(false);
                  }
                  break;
              }
            }
          });

          setHlsInstance(hls);
        } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
          // Native HLS support (Safari)
          videoRef.current.src = video.video_url;
          setIsLoading(false);
        } else {
          setError('متصفحك لا يدعم تشغيل هذا النوع من الفيديوهات.');
          setIsLoading(false);
        }
      } else {
        // Regular video file
        videoRef.current.src = video.video_url;
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error initializing video player:', error);
      setError('حدث خطأ في تحميل الفيديو.');
      setIsLoading(false);
    }
  };

  // Initialize player on mount
  useEffect(() => {
    initializeHLSPlayer();

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    };
  }, [video.video_url]);

  // Handle video events
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handleLoadedMetadata = () => {
      setDuration(videoElement.duration);
    };

    const handleTimeUpdate = () => {
      const current = videoElement.currentTime;
      setCurrentTime(current);
      
      if (onProgress && duration > 0) {
        const progress = (current / duration) * 100;
        onProgress(video.id, progress);
      }
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleVolumeChange = () => setIsMuted(videoElement.muted);

    videoElement.addEventListener('loadedmetadata', handleLoadedMetadata);
    videoElement.addEventListener('timeupdate', handleTimeUpdate);
    videoElement.addEventListener('play', handlePlay);
    videoElement.addEventListener('pause', handlePause);
    videoElement.addEventListener('volumechange', handleVolumeChange);

    return () => {
      videoElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
      videoElement.removeEventListener('timeupdate', handleTimeUpdate);
      videoElement.removeEventListener('play', handlePlay);
      videoElement.removeEventListener('pause', handlePause);
      videoElement.removeEventListener('volumechange', handleVolumeChange);
    };
  }, [duration, onProgress, video.id]);

  // Control functions
  const togglePlay = () => {
    if (!videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(error => {
        console.error('Error playing video:', error);
        toast({
          title: 'خطأ في التشغيل',
          description: 'فشل في تشغيل الفيديو. يرجى المحاولة مرة أخرى.',
          variant: 'destructive'
        });
      });
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
  };

  const toggleFullscreen = () => {
    if (!videoRef.current) return;
    
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      videoRef.current.requestFullscreen().catch(error => {
        console.error('Error entering fullscreen:', error);
      });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const time = (parseFloat(e.target.value) / 100) * duration;
    videoRef.current.currentTime = time;
  };

  const handleRetry = () => {
    setRetryCount(0);
    setError(null);
    initializeHLSPlayer();
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <Card className={`w-full ${className}`}>
      <CardContent className="p-0">
        <div className="relative bg-black rounded-lg overflow-hidden">
          {/* Video Element */}
          <video
            ref={videoRef}
            className="w-full h-auto max-h-[70vh] object-contain"
            poster={video.thumbnail}
            preload="metadata"
            crossOrigin="anonymous"
          />

          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
              <div className="text-white text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                <p>جاري تحميل الفيديو...</p>
                {retryCount > 0 && (
                  <p className="text-sm mt-2">محاولة {retryCount}/{maxRetries}</p>
                )}
              </div>
            </div>
          )}

          {/* Error Overlay */}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
              <div className="text-white text-center p-6">
                <p className="mb-4">{error}</p>
                <Button onClick={handleRetry} variant="outline" className="text-black">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  إعادة المحاولة
                </Button>
              </div>
            </div>
          )}

          {/* Controls */}
          {!isLoading && !error && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
              {/* Progress Bar */}
              <div className="mb-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={duration > 0 ? (currentTime / duration) * 100 : 0}
                  onChange={handleSeek}
                  className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
                />
              </div>

              {/* Control Buttons */}
              <div className="flex items-center justify-between text-white">
                <div className="flex items-center space-x-4 rtl:space-x-reverse">
                  <Button
                    onClick={togglePlay}
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white hover:bg-opacity-20"
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </Button>

                  <Button
                    onClick={toggleMute}
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white hover:bg-opacity-20"
                  >
                    {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </Button>

                  <span className="text-sm">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <Button
                  onClick={toggleFullscreen}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white hover:bg-opacity-20"
                >
                  <Maximize className="w-5 h-5" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Video Info */}
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-2">{video.title}</h3>
          {video.duration && (
            <p className="text-sm text-gray-600">المدة: {formatTime(video.duration)}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default HLSVideoPlayer;