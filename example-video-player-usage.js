// مثال لاستخدام مشغل الفيديو المحدث مع دعم جميع أنواع الفيديوهات
// Example of using the updated video player with support for all video types

async function playLesson(element, lesson) {
    // إزالة الفئة النشطة من جميع الدروس
    document.querySelectorAll('#studentLessonsList .lesson-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    currentLessonId = lesson.id;

    const playerContainer = document.getElementById('mainVideoPlayerContainer');
    const watermark = document.getElementById('watermark');
    const oldPlayer = playerContainer.querySelector('iframe, video');
    
    // تنظيف المشغل السابق
    if (oldPlayer) {
        oldPlayer.src = 'about:blank';
        oldPlayer.remove();
    }

    let newPlayer;
    if (!lesson.videoUrl) {
        console.error("No videoUrl provided.");
        return;
    }

    // تحميل الملاحظات للدرس الحالي
    loadNoteForCurrentLesson();

    // الحصول على referrer من الكورس
    const courseDoc = await getDoc(doc(db, currentCourseType, currentCourseId));
    const courseReferrer = courseDoc.exists() ? courseDoc.data().referrer : null;
    const referrerToUse = lesson.referrer || courseReferrer;
    const PROXY_BASE_URL = 'https://rravenn.netlify.app/.netlify/functions/video-proxy';

    try {
        const urlString = lesson.videoUrl.trim();
        
        // التحقق من نوع الفيديو
        const isM3u8 = urlString.endsWith('.m3u8');
        const isDirectVideo = /\.(mp4|webm|ogv)$/.test(urlString);
        
        if (isM3u8) {
            // دعم ملفات M3U8 (HLS) عبر البروكسي
            newPlayer = document.createElement('video');
            newPlayer.controls = true;
            newPlayer.autoplay = true;
            newPlayer.setAttribute('playsinline', '');
            newPlayer.style.width = '100%';
            newPlayer.style.height = 'auto';
            
            const proxyUrl = `${PROXY_BASE_URL}?url=${encodeURIComponent(urlString)}&referrer=${encodeURIComponent(referrerToUse || '')}`;
            
            if (Hls.isSupported()) {
                const hls = new Hls({
                    enableWorker: true,
                    lowLatencyMode: true,
                    backBufferLength: 90
                });
                hls.loadSource(proxyUrl);
                hls.attachMedia(newPlayer);
                
                hls.on(Hls.Events.MANIFEST_PARSED, function() {
                    console.log('HLS manifest loaded successfully through proxy');
                });
                
                hls.on(Hls.Events.ERROR, function(event, data) {
                    console.error('HLS error:', data);
                });
            } else if (newPlayer.canPlayType('application/vnd.apple.mpegurl')) {
                // دعم Safari الأصلي لـ HLS عبر البروكسي
                newPlayer.src = proxyUrl;
            } else {
                throw new Error('HLS not supported in this browser');
            }
        } else if (isDirectVideo) {
            // دعم ملفات الفيديو المباشرة (MP4, WebM, OGV) عبر البروكسي
            newPlayer = document.createElement('video');
            const proxyUrl = `${PROXY_BASE_URL}?url=${encodeURIComponent(urlString)}&referrer=${encodeURIComponent(referrerToUse || '')}`;
            newPlayer.src = proxyUrl;
            newPlayer.controls = true;
            newPlayer.autoplay = true;
            newPlayer.setAttribute('playsinline', '');
            newPlayer.style.width = '100%';
            newPlayer.style.height = 'auto';
        } else {
            // دعم YouTube و Vimeo والروابط الأخرى عبر البروكسي
            newPlayer = document.createElement('iframe');
            newPlayer.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
            newPlayer.setAttribute('allowfullscreen', '');
            newPlayer.setAttribute('frameborder', '0');
            newPlayer.style.width = '100%';
            newPlayer.style.height = '400px';
            
            try {
                const urlObject = new URL(urlString);
                const isYoutube = urlObject.hostname.includes('youtube.com') || urlObject.hostname.includes('youtu.be');
                const isVimeo = urlObject.hostname.includes('vimeo.com');

                if (isYoutube) {
                    // دعم YouTube عبر البروكسي
                    let videoId = urlObject.hostname.includes('youtu.be') 
                        ? urlObject.pathname.slice(1) 
                        : urlObject.searchParams.get('v');
                    
                    if (videoId) {
                        const youtubeUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&iv_load_policy=3&enablejsapi=1`;
                        newPlayer.src = `${PROXY_BASE_URL}?url=${encodeURIComponent(youtubeUrl)}&referrer=${encodeURIComponent(referrerToUse || '')}`;
                    } else {
                        throw new Error('Invalid YouTube URL');
                    }
                } else if (isVimeo) {
                    // دعم Vimeo عبر البروكسي
                    const videoIdMatch = urlObject.pathname.match(/\d+/);
                    if (videoIdMatch) {
                        const videoId = videoIdMatch[0];
                        const vimeoUrl = `https://player.vimeo.com/video/${videoId}?autoplay=1&title=0&byline=0&portrait=0`;
                        newPlayer.src = `${PROXY_BASE_URL}?url=${encodeURIComponent(vimeoUrl)}&referrer=${encodeURIComponent(referrerToUse || '')}`;
                    } else {
                        throw new Error('Invalid Vimeo URL');
                    }
                } else {
                    // روابط أخرى عبر البروكسي
                    const finalUrl = urlString.startsWith('//') ? 'https:' + urlString : urlString;
                    newPlayer.src = `${PROXY_BASE_URL}?url=${encodeURIComponent(finalUrl)}&referrer=${encodeURIComponent(referrerToUse || '')}`;
                }
            } catch (urlError) {
                console.warn('URL parsing failed, using direct URL through proxy:', urlError);
                const fallbackUrl = urlString.startsWith('//') ? 'https:' + urlString : urlString;
                newPlayer.src = `${PROXY_BASE_URL}?url=${encodeURIComponent(fallbackUrl)}&referrer=${encodeURIComponent(referrerToUse || '')}`;
            }
        }
    } catch (e) {
        console.error("Error creating video player:", e);
        playerContainer.innerHTML += '<p style="text-align:center; padding: 20px; color: #ff6b6b;">صيغة الفيديو غير مدعومة أو الرابط غير صحيح.</p>';
        return;
    }

    // إضافة المشغل الجديد إلى الحاوية
    if (newPlayer) {
        // إعداد العلامة المائية
        const showWatermark = () => {
            if (watermark) watermark.style.opacity = '1';
        };
        
        const hideWatermark = () => {
            if (watermark) watermark.style.opacity = '0';
        };

        // إضافة مستمعي الأحداث
        if (newPlayer.tagName === 'VIDEO') {
            newPlayer.addEventListener('loadeddata', () => {
                console.log('Video loaded successfully');
                setTimeout(showWatermark, 1000);
            });
            
            newPlayer.addEventListener('play', showWatermark);
            newPlayer.addEventListener('pause', hideWatermark);
            newPlayer.addEventListener('mouseover', showWatermark);
            newPlayer.addEventListener('mouseout', hideWatermark);
            
            // تتبع تقدم المشاهدة
            newPlayer.addEventListener('timeupdate', function() {
                const progress = {
                    currentTime: this.currentTime,
                    duration: this.duration,
                    watchTime: this.currentTime,
                    lastPosition: this.currentTime,
                    completed: this.currentTime / this.duration > 0.9
                };
                
                // حفظ التقدم في قاعدة البيانات
                saveVideoProgress(lesson.id, progress);
            });
            
            newPlayer.addEventListener('error', function(e) {
                console.error('Video playback error:', e);
                playerContainer.innerHTML += '<p style="text-align:center; padding: 20px; color: #ff6b6b;">حدث خطأ في تشغيل الفيديو.</p>';
            });
        } else if (newPlayer.tagName === 'IFRAME') {
            newPlayer.addEventListener('load', () => {
                console.log('Iframe loaded successfully');
                setTimeout(showWatermark, 1000);
            });
            
            newPlayer.addEventListener('mouseover', showWatermark);
            newPlayer.addEventListener('mouseout', hideWatermark);
            
            newPlayer.addEventListener('error', function(e) {
                console.error('Iframe loading error:', e);
                playerContainer.innerHTML += '<p style="text-align:center; padding: 20px; color: #ff6b6b;">حدث خطأ في تحميل الفيديو.</p>';
            });
        }

        // إدراج المشغل في الحاوية
        if (watermark) {
            playerContainer.insertBefore(newPlayer, watermark);
        } else {
            playerContainer.appendChild(newPlayer);
        }
        
        // إضافة فئة CSS للتنسيق
        newPlayer.classList.add('video-player');
    }

    // تحديث أزرار التنقل
    updateNavigationButtons();
}

// دالة مساعدة لحفظ تقدم المشاهدة
async function saveVideoProgress(lessonId, progress) {
    try {
        const sessionId = localStorage.getItem('sessionId');
        const userId = localStorage.getItem('userId');
        
        if (sessionId && userId) {
            await fetch('/api/videos/progress', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${sessionId}`,
                    'X-User-ID': userId,
                },
                body: JSON.stringify({
                    lesson_id: lessonId,
                    user_id: userId,
                    watch_time_seconds: progress.watchTime,
                    last_position_seconds: progress.lastPosition,
                    completed: progress.completed
                })
            });
        }
    } catch (error) {
        console.error('Error saving video progress:', error);
    }
}

// دالة مساعدة لتحديث أزرار التنقل
function updateNavigationButtons() {
    // تحديث حالة أزرار التنقل بين الدروس
    const prevButton = document.getElementById('prevLessonBtn');
    const nextButton = document.getElementById('nextLessonBtn');
    
    // منطق تحديث الأزرار حسب الدرس الحالي
    // يمكن تخصيصها حسب احتياجات التطبيق
}

// CSS إضافي للمشغل
const playerStyles = `
.video-player {
    border-radius: 8px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;
}

.video-player:hover {
    box-shadow: 0 8px 15px rgba(0, 0, 0, 0.2);
}

#mainVideoPlayerContainer {
    position: relative;
    background: #000;
    border-radius: 8px;
    overflow: hidden;
}

#watermark {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 1000;
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
}
`;

// إضافة الأنماط إلى الصفحة
if (!document.getElementById('video-player-styles')) {
    const styleSheet = document.createElement('style');
    styleSheet.id = 'video-player-styles';
    styleSheet.textContent = playerStyles;
    document.head.appendChild(styleSheet);
}