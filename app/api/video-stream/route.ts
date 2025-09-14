import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const videoUrl = req.nextUrl.searchParams.get("url");
  const referrer = req.nextUrl.searchParams.get("referrer");

  if (!videoUrl || !referrer) {
    return NextResponse.json({ error: "Missing url or referrer" }, { status: 400 });
  }

  try {
    const res = await fetch(videoUrl, {
      headers: {
        Referer: referrer, // هنا نرسل الـ referrer
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': '*/*',
        'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Sec-Fetch-Dest': 'video',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'cross-site'
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch video: ${res.status} ${res.statusText}`);
    }

    // تحديد نوع المحتوى بناءً على الرابط أو response headers
    const contentType = res.headers.get('content-type') || 
      (videoUrl.includes('.m3u8') ? 'application/vnd.apple.mpegurl' : 
       videoUrl.includes('.mp4') ? 'video/mp4' : 
       videoUrl.includes('.webm') ? 'video/webm' :
       videoUrl.includes('.ogg') ? 'video/ogg' :
       'application/octet-stream');

    // للـ m3u8 streams، نحتاج معالجة خاصة
    if (videoUrl.includes('.m3u8')) {
      const text = await res.text();
      const baseUrl = videoUrl.substring(0, videoUrl.lastIndexOf('/') + 1);

      const modifiedText = text
        .split('\n')
        .map(line => {
          const trimmedLine = line.trim();
          // If the line is not a comment and not empty, it's a URL for a segment or another playlist
          if (trimmedLine && !trimmedLine.startsWith('#')) {
            const fullUrl = trimmedLine.startsWith('http') ? trimmedLine : baseUrl + trimmedLine;
            return `/api/video-stream?url=${encodeURIComponent(fullUrl)}&referrer=${encodeURIComponent(referrer || '')}`;
          }
          return line;
        })
        .join('\n');
      
      return new NextResponse(modifiedText, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Cache-Control': 'public, max-age=300'
        },
      });
    }

    // للملفات الأخرى (ts, mp4, etc.)
    const data = await res.arrayBuffer();
    
    return new NextResponse(data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Cache-Control': 'public, max-age=3600',
        'Content-Length': data.byteLength.toString()
      },
    });
  } catch (err) {
    console.error('Video stream proxy error:', err);
    return NextResponse.json(
      { error: (err as Error).message }, 
      { status: 500 }
    );
  }
}

// دعم OPTIONS للـ CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}