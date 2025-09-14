'use client';

import { useState } from 'react';
import VideoPlayer from '@/components/VideoPlayer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function TestVideoPage() {
  const [videoUrl, setVideoUrl] = useState('');
  const [referrer, setReferrer] = useState('https://example.com');
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const testVideos = [
    {
      name: 'M3U8 Test',
      url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      referrer: 'https://mux.com'
    },
    {
      name: 'MP4 Test',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      referrer: 'https://google.com'
    }
  ];

  const loadTestVideo = (video: typeof testVideos[0]) => {
    setVideoUrl(video.url);
    setReferrer(video.referrer);
    addLog(`تحميل فيديو اختبار: ${video.name}`);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>اختبار نظام Video Player الجديد</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="videoUrl">رابط الفيديو</Label>
              <Input
                id="videoUrl"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="أدخل رابط الفيديو (m3u8, mp4, webm)"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="referrer">Referrer</Label>
              <Input
                id="referrer"
                value={referrer}
                onChange={(e) => setReferrer(e.target.value)}
                placeholder="أدخل الـ referrer"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label>فيديوهات اختبار</Label>
            <div className="flex flex-wrap gap-2">
              {testVideos.map((video, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => loadTestVideo(video)}
                >
                  {video.name}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {videoUrl && referrer && (
        <Card>
          <CardHeader>
            <CardTitle>مشغل الفيديو</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              <VideoPlayer
                videoUrl={videoUrl}
                referrer={referrer}
                autoplay={false}
                controls={true}
                className="w-full h-full"
                onLoadStart={() => addLog('بدء تحميل الفيديو')}
                onLoadEnd={() => addLog('تم تحميل الفيديو بنجاح')}
                onError={(error) => addLog(`خطأ: ${error}`)}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>سجل الأحداث</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={logs.join('\n')}
            readOnly
            className="h-40 font-mono text-sm"
            placeholder="سيظهر هنا سجل أحداث تشغيل الفيديو..."
          />
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => setLogs([])}
          >
            مسح السجل
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}