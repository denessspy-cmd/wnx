'use client';

import React from 'react';
import HLSVideoPlayer from '@/components/HLSVideoPlayer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const TestHLSPlayerPage = () => {
  // Test video with the user's specific URL and custom headers
  const testVideo = {
    id: 'test-hls-video',
    title: 'اختبار مشغل HLS مع Referer من موقع أساس التعليمي',
    video_url: 'https://vz-db5b8c20-711.b-cdn.net/8316f124-7db9-4836-afa3-98c0b69eef85/playlist.m3u8',
    duration: 0,
    thumbnail: '/placeholder.jpg',
    use_custom_headers: true,
    custom_referer: 'https://asas4edu.net/',
    custom_origin: 'https://asas4edu.net'
  };

  // Additional custom headers to mimic Google Chrome exactly
  const customHeaders = {
    'X-Requested-With': 'XMLHttpRequest',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1'
  };

  const handleProgress = (videoId: string, progress: number) => {
    console.log(`Video ${videoId} progress: ${progress}%`);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">
            اختبار مشغل فيديو HLS المحسن
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center mb-4">
            <p className="text-gray-600 mb-2">
              هذا المشغل يدعم روابط HLS مع إعادة تحميل الصفحة المرجعية لحل مشاكل CORS
            </p>
            <p className="text-sm text-gray-500">
              الرابط المختبر: {testVideo.video_url}
            </p>
          </div>
          
          <HLSVideoPlayer
            video={testVideo}
            courseReferrer="https://asas4edu.net/"
            onProgress={handleProgress}
            customHeaders={customHeaders}
            className="mb-6"
          />
          
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold mb-2">ميزات المشغل:</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
              <li>دعم كامل لروابط HLS (.m3u8)</li>
              <li>إعادة تحميل الصفحة المرجعية تلقائياً</li>
              <li>استخدام Referer من موقع أساس التعليمي (asas4edu.net)</li>
              <li>محاكاة دقيقة لطلبات Google Chrome</li>
              <li>هيدرز شاملة تتضمن Accept-Language العربية</li>
              <li>دعم كامل لـ CORS مع withCredentials</li>
              <li>آلية إعادة المحاولة مع تأخير تدريجي</li>
              <li>إعادة المحاولة التلقائية عند الفشل</li>
              <li>واجهة تحكم كاملة</li>
              <li>دعم وضع ملء الشاشة</li>
              <li>تتبع تقدم المشاهدة</li>
              <li>سجل مفصل للهيدرز في وحدة التحكم</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TestHLSPlayerPage;