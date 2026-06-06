import React, { useEffect, useRef } from 'react';
import './VideoPane.css';

export default function VideoPane({ name, product, isYou, loveIt, onLoveIt, camOn, color, videoStream }) {
  const accentColor = color === 'green' ? '#00825F' : '#7f77dd';
  const accentGlow = color === 'green' ? 'rgba(0,130,95,0.4)' : 'rgba(127,119,221,0.4)';
  const videoRef = useRef(null);

  // Attach video stream to <video> element
  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
    }
  }, [videoStream]);

  return (
    <div className="video-pane" style={{ '--accent': accentColor, '--accent-glow': accentGlow }}>
      <div className="video-pane-video">
        {camOn ? (
          <div className="video-pane-camera">
            {/* Real video feed */}
            {videoStream ? (
              <video
                ref={videoRef}
                className="video-pane-feed"
                autoPlay
                playsInline
                muted={isYou}
                mirror={isYou}
              />
            ) : (
              <div className="video-pane-avatar-large" style={{
                background: `linear-gradient(135deg, ${accentColor}, ${color === 'green' ? '#00a87a' : '#9b94e8'})`
              }}>
                {name[0]}
              </div>
            )}
            <div className="video-pane-lucy-overlay">
              <span className="video-pane-lucy-badge">Lucy live</span>
              <span className="video-pane-lucy-dot" />
            </div>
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
        <span className="video-pane-name">{name}</span>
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
