import { NextRequest, NextResponse } from 'next/server'
import { VideoQueries } from '@/lib/admin-db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const videoId = searchParams.get('videoId')
    
    if (!videoId) {
      return NextResponse.json({ error: 'Missing videoId parameter' }, { status: 400 })
    }

    // Get video details from database
    const video = VideoQueries.getVideoById(videoId)
    if (!video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 })
    }

    // Extract Vimeo video ID from URL
    const vimeoIdMatch = video.video_url.match(/vimeo\.com\/(\d+)/)
    if (!vimeoIdMatch) {
      return NextResponse.json({ error: 'Invalid Vimeo URL' }, { status: 400 })
    }

    const vimeoVideoId = vimeoIdMatch[1]
    
    // Get the referrer from video settings (course referrer)
    const referrerUrl = video.custom_referer || 'https://basma-edu.com'
    
    console.log('Proxying Vimeo video:', vimeoVideoId)
    console.log('Using referrer:', referrerUrl)

    // Make request to Vimeo with proper referrer
    const vimeoResponse = await fetch(`https://player.vimeo.com/video/${vimeoVideoId}`, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Referer': referrerUrl,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'iframe',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'cross-site'
      }
    })

    if (!vimeoResponse.ok) {
      console.error('Vimeo request failed:', vimeoResponse.status, vimeoResponse.statusText)
      return NextResponse.json(
        { error: `Vimeo request failed: ${vimeoResponse.status} ${vimeoResponse.statusText}` },
        { status: vimeoResponse.status }
      )
    }

    // Get the HTML content from Vimeo
    const htmlContent = await vimeoResponse.text()
    
    // Extract video configuration from the HTML
    const configMatch = htmlContent.match(/window\.playerConfig\s*=\s*(\{[^}]+\})/)
    if (!configMatch) {
      return NextResponse.json({ error: 'Could not extract video configuration' }, { status: 500 })
    }

    let config
    try {
      config = JSON.parse(configMatch[1])
    } catch (e) {
      return NextResponse.json({ error: 'Invalid video configuration' }, { status: 500 })
    }

    // Return the video configuration with proper CORS headers
    return NextResponse.json({
      success: true,
      videoId: vimeoVideoId,
      config: config,
      embedUrl: `https://player.vimeo.com/video/${vimeoVideoId}`,
      referrer: referrerUrl
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Cache-Control': 'public, max-age=300'
      }
    })

  } catch (error) {
    console.error('Vimeo proxy error:', error)
    return NextResponse.json(
      { error: 'Internal proxy error' },
      { status: 500 }
    )
  }
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}