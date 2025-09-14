// app/api/video-gateway/route.ts 
 import { NextResponse } from "next/server"; 
import { db } from "@/lib/database";

export async function GET(req: Request) { 
  try { 
    const { searchParams } = new URL(req.url); 
    const videoId = searchParams.get("videoId"); 
    const lessonId = searchParams.get("lessonId"); 

    console.log("[video-gateway] incoming:", { videoId, lessonId }); 

    if (!videoId || !lessonId) { 
      return NextResponse.json({ error: "Missing params" }, { status: 400 }); 
    } 

    // --- Logic to fetch the actual video URL and referrer from the database ---
    const video = db.prepare("SELECT video_url, custom_referer, use_custom_headers FROM videos WHERE id = ?").get(videoId) as { video_url: string; custom_referer?: string; use_custom_headers?: number; } | undefined;

    if (!video || !video.video_url) {
      console.error(`[video-gateway] Video not found in DB for id: ${videoId}`);
      return NextResponse.json({ error: "Video not found or has no URL" }, { status: 404 });
    }

    const videoUrl = video.video_url;
    const customReferer = video.use_custom_headers ? video.custom_referer : undefined;

    // Optional: HEAD request to check if the source is accessible
    try { 
      const head = await fetch(videoUrl, { method: "HEAD" }); 
      console.log("[video-gateway] origin HEAD status:", head.status); 
    } catch (e: any) { 
      console.warn("[video-gateway] origin HEAD failed:", e?.message ?? e); 
    } 

    return NextResponse.json({ videoUrl, customReferer }); 
  } catch (err: any) { 
    console.error("[video-gateway] error:", err);
    return NextResponse.json(
      { error: "Internal server error", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}