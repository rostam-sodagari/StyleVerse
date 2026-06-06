import React, { useEffect, useRef } from 'react';

/**
 * Canvas-based video renderer with high-quality smoothing.
 * Draws video frames onto a canvas using `imageSmoothingQuality: 'high'`
 * for significantly smoother output than raw video scaling.
 */
export default function CanvasVideo({ videoStream, isYou, className, mirror }) {
  const canvasRef = useRef(null);
  const videoRef = useRef(document.createElement('video'));
  const rafRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !videoStream) return;

    // Setup hidden video element
    video.srcObject = videoStream;
    video.muted = isYou;
    video.playsInline = true;
    video.play().catch(() => {});

    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Resize canvas to match container for crisp rendering
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect && (canvas.width !== rect.width || canvas.height !== rect.height)) {
        canvas.width = rect.width * window.devicePixelRatio;
        canvas.height = rect.height * window.devicePixelRatio;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
    };

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    resize();

    // Render loop
    const draw = () => {
      if (video.readyState >= 2) {
        const rect = canvas.parentElement?.getBoundingClientRect();
        if (rect) {
          // Draw video centered and cover-fit
          const videoRatio = video.videoWidth / video.videoHeight;
          const containerRatio = rect.width / rect.height;
          let drawW, drawH, drawX, drawY;

          if (containerRatio > videoRatio) {
            // Container is wider — fit to width
            drawW = rect.width;
            drawH = rect.width / videoRatio;
            drawX = 0;
            drawY = (rect.height - drawH) / 2;
          } else {
            // Container is taller — fit to height
            drawH = rect.height;
            drawW = rect.height * videoRatio;
            drawX = (rect.width - drawW) / 2;
            drawY = 0;
          }

          // Apply mirror (selfie mode) for local video
          if (mirror) {
            ctx.save();
            ctx.translate(rect.width, 0);
            ctx.scale(-1, 1);
          }

          ctx.drawImage(video, drawX, drawY, drawW, drawH);

          if (mirror) {
            ctx.restore();
          }
        }
      }
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      video.pause();
      video.srcObject = null;
    };
  }, [videoStream, isYou]);

  return (
    <div ref={containerRef} className={className} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
    </div>
  );
}
