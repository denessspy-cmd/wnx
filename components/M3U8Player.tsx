'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Play, Pause, Volume2, VolumeX, Maximize, Settings } from 'lucide-react';

interface M3U8PlayerProps {
  src: string;
  referrer?: string;
  autoplay?: boolean;
  controls?: boolean;
  width?: string | number;
  height?: string | number;
  onLoadStart?: () => void;
  onLoadedData?: () => void;
  onError?: (error: string) => void;
  onPlay?: () => void;
  onPause?: () => void;
}

interface PlayerState {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  isFullscreen: boolean;
  isLoading: boolean;
  error: string | null;
}

const M3U8Player: React.FC<M3U8PlayerProps> = ({
  src,
  referrer,
  autoplay = false,
  controls = true,
  width = '100%',
  height = 400,
  onLoadStart,
  onLoadedData,
  onError,
  onPlay,
  onPause
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [playerState, setPlayerState] = useState<PlayerState>({
    isPlaying: false,
    isMuted: false,
    volume: 1,
    currentTime: 0,
    duration: 0,
    isFullscreen: false,
    isLoading: true,
    error: null
  });

  // تحميل مكتبة HLS.js
  useEffect(() => {
    const loadHLS = async () => {
      if (!src) return;

      try {
        setPlayerState(prev => ({ ...prev, isLoading: true, error: null }));
        onLoadStart?.();

        // تحقق من دعم HLS الأصلي
        if (videoRef.current?.canPlayType('application/vnd.apple.mpegurl')) {
          videoRef.current.src = src;
          return;
        }

        // استخدام HLS.js للمتصفحات الأخرى
        const Hls = (await import('hls.js')).default;
        
        if (Hls.isSupported() && videoRef.current) {
          const hls = new Hls({
            xhrSetup: (xhr: XMLHttpRequest) => {
              if (referrer) {
                xhr.setRequestHeader('Referer', referrer);
              }
            }
          });

          hls.loadSource(src);
          hls.attachMedia(videoRef.current);

          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            setPlayerState(prev => ({ ...prev, isLoading: false }));
            onLoadedData?.();
            if (autoplay) {
              videoRef.current?.play();
            }
          });

          hls.on(Hls.Events.ERROR, (event, data) => {
            const errorMsg = `HLS Error: ${data.type} - ${data.details}`;
            setPlayerState(prev => ({ ...prev, error: errorMsg, isLoading: false }));
            onError?.(errorMsg);
          });

          return () => {
            hls.destroy();
          };
        } else {
          throw new Error('HLS is not supported in this browser');
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error occurred';
        setPlayerState(prev => ({ ...prev, error: errorMsg, isLoading: false }));
        onError?.(errorMsg);
      }
    };

    loadHLS();
  }, [src, referrer, autoplay, onLoadStart, onLoadedData, onError]);

  // معالجات الأحداث
  const handlePlay = useCallback(() => {
    videoRef.current?.play();
    setPlayerState(prev => ({ ...prev, isPlaying: true }));
    onPlay?.();
  }, [onPlay]);

  const handlePause = useCallback(() => {
    videoRef.current?.pause();
    setPlayerState(prev => ({ ...prev, isPlaying: false }));
    onPause?.();
  }, [onPause]);

  const handleVolumeToggle = useCallback(() => {
    if (videoRef.current) {
      const newMuted = !playerState.isMuted;
      videoRef.current.muted = newMuted;
      setPlayerState(prev => ({ ...prev, isMuted: newMuted }));
    }
  }, [playerState.isMuted]);

  const handleVolumeChange = useCallback((value: number) => {
    if (videoRef.current) {
      videoRef.current.volume = value;
      setPlayerState(prev => ({ ...prev, volume: value, isMuted: value === 0 }));
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      setPlayerState(prev => ({
        ...prev,
        currentTime: videoRef.current!.currentTime,
        duration: videoRef.current!.duration || 0
      }));
    }
  }, []);

  const handleSeek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen();
      setPlayerState(prev => ({ ...prev, isFullscreen: true }));
    } else {
      document.exitFullscreen();
      setPlayerState(prev => ({ ...prev, isFullscreen: false }));
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (playerState.error) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <Alert variant="destructive">
            <AlertDescription>{playerState.error}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full" ref={containerRef}>
      <CardContent className="p-0">
        <div className="relative" style={{ width, height }}>
          <video
            ref={videoRef}
            className="w-full h-full bg-black"
            onTimeUpdate={handleTimeUpdate}
            onPlay={() => {
              setPlayerState(prev => ({ ...prev, isPlaying: true }));
              onPlay?.();
            }}
            onPause={() => {
              setPlayerState(prev => ({ ...prev, isPlaying: false }));
              onPause?.();
            }}
            onLoadedMetadata={() => setPlayerState(prev => ({ ...prev, isLoading: false }))}
            playsInline
          />
          
          {playerState.isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
              <div className="text-white text-lg">جاري التحميل...</div>
            </div>
          )}

          {controls && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
              <div className="flex items-center space-x-4 text-white">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={playerState.isPlaying ? handlePause : handlePlay}
                  className="text-white hover:text-gray-300"
                >
                  {playerState.isPlaying ? <Pause size={20} /> : <Play size={20} />}
                </Button>

                <div className="flex items-center space-x-2 flex-1">
                  <span className="text-sm">{formatTime(playerState.currentTime)}</span>
                  <input
                    type="range"
                    min="0"
                    max={playerState.duration || 0}
                    value={playerState.currentTime}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="flex-1 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm">{formatTime(playerState.duration)}</span>
                </div>

                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleVolumeToggle}
                    className="text-white hover:text-gray-300"
                  >
                    {playerState.isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                  </Button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={playerState.isMuted ? 0 : playerState.volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-20 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleFullscreen}
                  className="text-white hover:text-gray-300"
                >
                  <Maximize size={20} />
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default M3U8Player;