'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Loader2, Play, Video } from 'lucide-react'
import UniversalPlayer from '@/components/UniversalPlayer'

interface TestVideo {
  id: number
  title: string
  video_type: string
  video_url: string
  description?: string
}

export default function TestPlayerPage() {
  const [videos, setVideos] = useState<TestVideo[]>([])
  const [selectedVideo, setSelectedVideo] = useState<TestVideo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch test videos from database
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        console.log('Fetching videos from /api/videos/all...')
        setLoading(true)
        const response = await fetch('/api/videos/all')
        console.log('Response status:', response.status)
        if (!response.ok) {
          throw new Error(`Failed to fetch videos: ${response.status}`)
        }
        const data = await response.json()
        console.log('Received data:', data)
        setVideos(data.videos || [])
        
        // Auto-select first video if available
        if (data.videos && data.videos.length > 0) {
          setSelectedVideo(data.videos[0])
          console.log('Selected first video:', data.videos[0])
        }
      } catch (err) {
        console.error('Error fetching videos:', err)
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchVideos()
  }, [])

  const getVideoTypeColor = (type: string) => {
    switch (type) {
      case 'youtube': return 'bg-red-100 text-red-800'
      case 'vimeo': return 'bg-blue-100 text-blue-800'
      case 'bunny_cdn': return 'bg-orange-100 text-orange-800'
      case 'mp4': return 'bg-green-100 text-green-800'
      case 'hls': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getVideoTypeIcon = (type: string) => {
    switch (type) {
      case 'youtube': return '📺'
      case 'vimeo': return '🎬'
      case 'bunny_cdn': return '🐰'
      case 'mp4': return '🎥'
      case 'hls': return '📡'
      default: return '❓'
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading test videos...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-red-200">
          <CardContent className="pt-6">
            <div className="text-center text-red-600">
              <p className="font-medium">Error loading videos</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">🎬 Universal Player Test</h1>
        <p className="text-muted-foreground">
          Test the Universal Player with different video types and sources
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Selection Panel */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Video className="h-5 w-5" />
                Test Videos ({videos.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {videos.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Video className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No test videos available</p>
                  <p className="text-sm">Add some videos in the admin panel</p>
                </div>
              ) : (
                videos.map((video) => (
                  <div
                    key={video.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedVideo?.id === video.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => setSelectedVideo(video)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-sm leading-tight">
                        {video.title}
                      </h3>
                      <Badge className={`text-xs ${getVideoTypeColor(video.video_type)}`}>
                        {getVideoTypeIcon(video.video_type)} {video.video_type.toUpperCase()}
                      </Badge>
                    </div>
                    {video.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {video.description}
                      </p>
                    )}
                    <div className="mt-2 text-xs text-muted-foreground truncate">
                      {video.video_url}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Video Player Panel */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Play className="h-5 w-5" />
                  Video Player
                </CardTitle>
                {selectedVideo && (
                  <Badge className={getVideoTypeColor(selectedVideo.video_type)}>
                    {getVideoTypeIcon(selectedVideo.video_type)} {selectedVideo.video_type.toUpperCase()}
                  </Badge>
                )}
              </div>
              {selectedVideo && (
                <div>
                  <h3 className="font-medium">{selectedVideo.title}</h3>
                  {selectedVideo.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedVideo.description}
                    </p>
                  )}
                </div>
              )}
            </CardHeader>
            <CardContent>
              {selectedVideo ? (
                <div className="space-y-4">
                  {/* Universal Player */}
                  <div className="aspect-video bg-black rounded-lg overflow-hidden">
                    <UniversalPlayer
                      videoId={selectedVideo.id}
                      className="w-full h-full"
                    />
                  </div>
                  
                  {/* Video Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Video ID:</span>
                      <span className="ml-2 text-muted-foreground">{selectedVideo.id}</span>
                    </div>
                    <div>
                      <span className="font-medium">Type:</span>
                      <span className="ml-2 text-muted-foreground">{selectedVideo.video_type}</span>
                    </div>
                    <div className="md:col-span-2">
                      <span className="font-medium">URL:</span>
                      <span className="ml-2 text-muted-foreground break-all">{selectedVideo.video_url}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <Video className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">Select a video to test</p>
                    <p className="text-sm">Choose from the list on the left</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>🧪 Testing Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                📺 YouTube Videos
              </h4>
              <p className="text-muted-foreground">
                Test with YouTube video IDs or full URLs. The player should automatically detect and play YouTube content.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                🎬 Vimeo Videos
              </h4>
              <p className="text-muted-foreground">
                Test with Vimeo video IDs or URLs. Private videos require proper authentication.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                🎥 MP4 Videos
              </h4>
              <p className="text-muted-foreground">
                Test with direct MP4 links. Should work with any accessible MP4 file.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                🐰 Bunny CDN
              </h4>
              <p className="text-muted-foreground">
                Test with Bunny CDN URLs. Secure tokens are handled server-side.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                📡 HLS Streams
              </h4>
              <p className="text-muted-foreground">
                Test with .m3u8 playlist files for live or on-demand streaming.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                🔒 Security
              </h4>
              <p className="text-muted-foreground">
                All video processing goes through the secure gateway API to protect credentials.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}