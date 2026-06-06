import React, { useEffect, useRef } from 'react';
import './VideoPane.css';

export default function VideoPane({ name, isYou, loveIt, onLoveIt, camOn, color, videoStream, lucyActive, isSolo }) {
  const accentColor = color === 'green' ? '#c2f73d' : '#26262a';
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
    }
  }, [videoStream]);

  return (
    <div className={`video-pane ${isSolo ? 'video-pane--solo' : ''}`}>
      <div className={`video-pane-video ${lucyActive ? 'video-pane-video--lucy' : ''}`}>
        {camOn ? (
          <div className="video-pane-camera">
            {videoStream ? (
              <video
                ref={videoRef}
                className="video-pane-feed"
                autoPlay
                playsInline
                muted={isYou}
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
