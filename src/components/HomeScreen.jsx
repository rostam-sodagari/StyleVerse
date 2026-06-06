import React from 'react';
import './HomeScreen.css';

export default function HomeScreen({ onShopWithFriend }) {
  return (
    <div className="home">
      <div className="home-bg-glow" />
      <div className="home-content">
        <div className="home-header">
          <div className="home-logo">
            <div className="home-logo-icon">
              <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="4" y="12" width="32" height="24" rx="4" fill="#c2f73d" opacity="0.35"/>
                <path d="M12 12L14 36M28 12L26 36" stroke="#0d0d0d" strokeWidth="2" strokeLinecap="round"/>
                <path d="M8 12H32" stroke="#0d0d0d" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="20" cy="8" r="4" fill="#c2f73d" stroke="#0d0d0d" strokeWidth="1.5"/>
                <path d="M16 36H24" stroke="#0d0d0d" strokeWidth="2" strokeLinecap="round" opacity="0.5"/>
              </svg>
            </div>
            <span className="home-logo-text">StyleVerse</span>
          </div>
          <p className="home-tagline">Shopping together, from anywhere</p>
        </div>

        <div className="home-hero">
          <div className="home-hero-visual">
            <div className="home-hero-phone home-hero-phone--left">
              <div className="home-hero-avatar">
                <div className="home-hero-avatar-inner" style={{ background: 'linear-gradient(135deg, #c2f73d 0%, #9fd80f 100%)', color: '#0d0d0d' }}>
                  <span>R</span>
                </div>
                <div className="home-hero-outfit-tag">Midi Wrap Dress</div>
              </div>
              <span className="home-hero-name">Rekha</span>
            </div>
            <div className="home-hero-divider">
              <div className="home-hero-line" />
              <span className="home-hero-x">×</span>
              <div className="home-hero-line" />
            </div>
            <div className="home-hero-phone home-hero-phone--right">
              <div className="home-hero-avatar">
                <div className="home-hero-avatar-inner" style={{ background: 'linear-gradient(135deg, #26262a 0%, #3c3c42 100%)' }}>
                  <span>R</span>
                </div>
                <div className="home-hero-outfit-tag">Linen Blazer</div>
              </div>
              <span className="home-hero-name">Ross</span>
            </div>
          </div>
          <p className="home-hero-desc">
            FaceTime meets the fitting room — powered by AI
          </p>
        </div>

        <div className="home-actions">
          <button className="home-cta" onClick={onShopWithFriend}>
            <span className="home-cta-icon">🛍️</span>
            <span>Shop with a friend</span>
          </button>
          <p className="home-hint">No account needed — just share a link</p>
        </div>

        <div className="home-features">
          <div className="home-feature">
            <span className="home-feature-icon">📹</span>
            <div>
              <h3>Live video call</h3>
              <p>See each other in real time</p>
            </div>
          </div>
          <div className="home-feature">
            <span className="home-feature-icon">👗</span>
            <div>
              <h3>AI try-on</h3>
              <p>Wear outfits live on camera</p>
            </div>
          </div>
          <div className="home-feature">
            <span className="home-feature-icon">💚</span>
            <div>
              <h3>Shop together</h3>
              <p>Both love it? Buy it together</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
