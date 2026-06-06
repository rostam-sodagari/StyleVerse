import React, { useEffect, useRef } from 'react';
import './VideoPane.css';

export default function VideoPane({ name, isYou, loveIt, onLoveIt, camOn, color, videoStream, lucyActive }) {
  const accentColor = color === 'green' ? '#c2f73d' : '#26262a';
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
    }
  }, [videoStream]);

  return (
    <div className="video-pane">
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
            {/* Minimal name label — top-left, tiny */}
            <div className="video-pane-label">
              <span className="video-pane-label-name">{name}</span>
              {isYou && lucyActive && (
                <span className="video-pane-label-ai">AI</span>
              )}
            </div>
            {/* Love indicator — bottom-right, only when loved */}
            {loveIt && (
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

      {/* Love button — outside the video pane, below it */}
      {isYou && (
        <button
          className={`video-pane-love-btn ${loveIt ? 'video-pane-love-btn--active' : ''}`}
          onClick={onLoveIt}
        >
          <span>{loveIt ? '💚 Loved' : '🤍 Love it'}</span>
        </button>
      )}
    </div>
  );
}
