'use client';

import HLSVideoPlayer from '@/components/HLSVideoPlayer';

interface VideoPlayerProps {
  video: {
    id: string;
    title: string;
    video_url: string;
    duration?: number;
    thumbnail?: string;
  };
  courseReferrer?: string;
  onProgress?: (videoId: string, progress: number) => void;
  className?: string;
}

const VideoPlayer: React.FC<VideoPlayerProps> = (props) => {
  return <HLSVideoPlayer {...props} />;
};

export default VideoPlayer;