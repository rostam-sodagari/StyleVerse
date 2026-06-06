import React, { useLayoutEffect, useRef } from 'react';
import './VideoPane.css';

export default function VideoPane({ name, isYou, loveIt, onLoveIt, camOn, color, videoStream, lucyActive, isSolo, sinkId }) {
  const accentColor = color === 'green' ? '#c2f73d' : '#26262a';
  const videoRef = useRef(null);

  // Effect 1: Handle stream attachment / play (only when videoStream changes)
  useLayoutEffect(() => {
    const el = videoRef.current;
    if (!el || !videoStream) return;

    // Attach stream
    el.srcObject = videoStream;
    // Local video MUST be muted to prevent audio feedback loop
    el.muted = isYou;
    el.volume = 1;

    console.log('[VideoPane] Stream attached:', videoStream.getTracks().map(t => t.kind), 'isYou:', isYou, 'muted:', el.muted);

    const onLoaded = () => {
      console.log('[VideoPane] loadedmetadata — audioTracks:', el.audioTracks?.length, 'videoTracks:', el.videoTracks?.length);
    };
    el.addEventListener('loadedmetadata', onLoaded);

    const onPlaying = () => {
      console.log('[VideoPane] playing event');
    };
    el.addEventListener('playing', onPlaying);

    const playPromise = el.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.warn('[VideoPane] play() failed:', err);
      });
    }

    return () => {
      el.removeEventListener('loadedmetadata', onLoaded);
      el.removeEventListener('playing', onPlaying);
      el.srcObject = null;
    };
  }, [videoStream, isYou]); // Only re-run when stream or isYou changes

  // Effect 2: Handle speaker toggle — just adjust volume (no re-attach)
  useLayoutEffect(() => {
    const el = videoRef.current;
    if (!el || !videoStream || isYou) return;

    // sinkId='' means speaker OFF -> mute via volume=0
    // sinkId='default' means speaker ON -> volume=1
    const targetVolume = sinkId === '' ? 0 : 1;
    if (el.volume !== targetVolume) {
      el.volume = targetVolume;
      console.log('[VideoPane] Volume adjusted to', targetVolume, 'for speaker state');
    }

    // Also try setSinkId for hardware routing
    if (el.setSinkId && sinkId) {
      el.setSinkId(sinkId)
        .then(() => console.log('[VideoPane] setSinkId applied:', sinkId))
        .catch((err) => {
          if (err.name === 'NotAllowedError') {
            console.log('[VideoPane] setSinkId NotAllowedError');
          } else {
            console.warn('[VideoPane] setSinkId failed:', err.name);
          }
        });
    }
  }, [sinkId]); // Only re-run when sinkId changes

  return (
    <div className={`video-pane ${isSolo ? 'video-pane--solo' : ''}`}>
      <div className={`video-pane-video ${lucyActive ? 'video-pane-video--lucy' : ''}`}>
        {camOn ? (
          <div className="video-pane-camera">
            {videoStream ? (
              <video
                ref={videoRef}
                className="video-pane-feed"
                playsInline
                mirror={isYou ? "true" : undefined}
              />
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

            {/* Floating Love button — bottom-left, on the video */}
            {isYou && (
              <button
                className={`video-pane-floating-love ${loveIt ? 'video-pane-floating-love--active' : ''}`}
                onClick={(e) => { e.stopPropagation(); onLoveIt(); }}
                aria-label={loveIt ? 'Unlove' : 'Love it'}
              >
                <span>{loveIt ? '💚' : '🤍'}</span>
              </button>
            )}

            {/* Love indicator — bottom-right when friend loves */}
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
