import React, { useEffect, useRef } from 'react';
import './VideoPane.css';

export default function VideoPane({ name, product, isYou, loveIt, onLoveIt, camOn, color, videoStream, lucyActive }) {
  const accentColor = color === 'green' ? '#c2f73d' : '#26262a';
  const accentGlow = color === 'green' ? 'rgba(194, 247, 61,0.4)' : 'rgba(38,38,42,0.3)';
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
    }
  }, [videoStream]);

  return (
    <div className="video-pane" style={{ '--accent': accentColor, '--accent-glow': accentGlow }}>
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
            {lucyActive && (
              <div className="video-pane-lucy-overlay">
                <span className="video-pane-lucy-badge">Lucy live</span>
                <span className="video-pane-lucy-dot" />
              </div>
            )}
            <div className="video-pane-outfit-overlay">
              <span className="video-pane-outfit-name">{product.name}</span>
              <span className="video-pane-outfit-price">{product.price}</span>
            </div>
          </div>
        ) : (
          <div className="video-pane-camera-off">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" opacity="0.3">
              <rect x="1" y="5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
              <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
        )}
      </div>

      <div className="video-pane-info">
        <div className="video-pane-name-wrapper">
          <span className="video-pane-name">{name}</span>
          {isYou && lucyActive && (
            <span className="video-pane-lucy-indicator">AI</span>
          )}
        </div>
        {product && (
          <span className="video-pane-current-outfit">{product.name} · {product.price}</span>
        )}
      </div>

      {isYou && (
        <button
          className={`video-pane-love ${loveIt ? 'video-pane-love--active' : ''}`}
          onClick={onLoveIt}
        >
          <span className="video-pane-love-heart">{loveIt ? '💚' : '🤍'}</span>
          <span>{loveIt ? 'Loved!' : 'Love it'}</span>
        </button>
      )}

      {!isYou && loveIt && (
        <div className="video-pane-love video-pane-love--friend">
          <span className="video-pane-love-heart">💚</span>
          <span>Ross loves this!</span>
        </div>
      )}
    </div>
  );
}
