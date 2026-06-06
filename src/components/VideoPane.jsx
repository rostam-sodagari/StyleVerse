import React, { useEffect, useRef } from 'react';
import CanvasVideo from './CanvasVideo';
import './VideoPane.css';

export default function VideoPane({ name, isYou, loveIt, camOn, color, videoStream, lucyActive, isSolo, sinkId }) {
  const accentColor = color === 'green' ? '#c2f73d' : '#26262a';
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Effect 1: Attach stream and play (only when videoStream changes)
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoStream) return;

    // Prevent re-attaching the same stream
    if (streamRef.current === videoStream) return;
    streamRef.current = videoStream;

    // 1. MUTE FIRST (before attaching stream) to prevent any audio leak
    el.muted = isYou;

    // 2. Attach stream
    el.srcObject = videoStream;

    // 3. Set volume for remote video (speaker state)
    if (!isYou) {
      el.volume = sinkId === '' ? 0 : 1;
    }

    console.log('[VideoPane] Attach', name, 'tracks:', videoStream.getTracks().map(t => t.kind), 'muted:', el.muted, 'volume:', el.volume);

    // 4. Play
    const playPromise = el.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.warn('[VideoPane] play() failed', name, ':', err.name);
      });
    }

    return () => {
      el.pause();
      el.srcObject = null;
      streamRef.current = null;
    };
  }, [videoStream, isYou]); // Only re-run when stream or isYou changes

  // Effect 2: Handle speaker toggle — just adjust volume (no re-attach)
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !streamRef.current || isYou) return;

    const targetVolume = sinkId === '' ? 0 : 1;
    if (el.volume !== targetVolume) {
      el.volume = targetVolume;
      console.log('[VideoPane] Volume', name, '→', targetVolume);
    }
  }, [sinkId, isYou, name]);

  return (
    <div className={`video-pane ${isSolo ? 'video-pane--solo' : ''}`}>
      <div className={`video-pane-video ${lucyActive ? 'video-pane-video--lucy' : ''}`}>
        {camOn ? (
          <div className="video-pane-camera">
            {videoStream ? (
              <>
                {/* Hidden video element for audio playback */}
                <video
                  ref={videoRef}
                  style={{ display: 'none' }}
                  playsInline
                  muted={isYou}
                />
                {/* Canvas renderer for smoother visual output */}
                <CanvasVideo
                  videoStream={videoStream}
                  isYou={isYou}
                  mirror={isYou}
                  className="video-pane-feed"
                />
              </>
            ) : (
              <div className="video-pane-avatar-large" style={{
                background: `linear-gradient(135deg, ${accentColor}, ${color === 'green' ? '#9fd80f' : '#3c3c42'})`,
                color: color === 'green' ? '#0d0d0d' : '#ffffff'
              }}>
                {name[0]}
              </div>
            )}
            {/* Name label — top-left */}
            <div className="video-pane-label">
              <span className="video-pane-label-name">{name}</span>
              {isYou && lucyActive && (
                <span className="video-pane-label-ai">AI</span>
              )}
            </div>

            {/* Holographic HUD — below name label when Lucy active */}
            {isYou && lucyActive && (
              <div className="video-pane-hud">
                <span className="video-pane-hud-badge">LUCY AI</span>
                <div className="video-pane-hud-line" />
                <div className="video-pane-hud-dot" />
              </div>
            )}

            {/* Love indicator — top-right when friend loves */}
            {!isYou && loveIt && (
              <div className="video-pane-love-indicator">
                <span>💚</span>
              </div>
            )}
          </div>
        ) : (
          <div className="video-pane-camera-off">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" opacity="0.4">
              <rect x="1" y="5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
              <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
