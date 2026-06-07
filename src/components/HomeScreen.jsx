import React from 'react';
import './HomeScreen.css';

export default function HomeScreen({ onShopWithFriend }) {
  return (
    <div className="home">
      <div className="home-brand">
        <img className="home-brand-img" src="/logo/Zymix-logo.png" alt="ZYMIX" />
      </div>
      <div className="home-bg-glow" />
      <div className="home-bg-pattern" />
      <div className="home-content">
        <div className="home-header">
          <div className="home-logo">
            <div className="home-logo-icon">🛍️</div>
            <span className="home-logo-text">StyleVerse</span>
          </div>
          <p className="home-tagline">Shopping together, from anywhere</p>
        </div>

        <div className="home-hero">
          <div className="pairing">
            {/* You */}
            <div className="pair-person">
              <div className="pair-avatar">
                <div className="pair-live-dot" />
              </div>
              <div className="pair-name">You</div>
              <div className="pair-badge">HOST</div>
            </div>

            {/* live connector */}
            <div className="pair-connector">
              <div className="pair-line" />
              <div className="pair-node">
                <div className="pair-node-pulse" />
                <span className="pair-node-icon">+</span>
              </div>
            </div>

            {/* Invite a friend */}
            <div className="pair-person">
              <div className="pair-invite-circle">
                <span className="pair-invite-icon">+</span>
              </div>
              <div className="pair-invite-label">Invite a friend</div>
              <div className="pair-invite-sub">tap to share</div>
            </div>
          </div>
        </div>

        <div className="home-actions">
          <button className="home-cta" onClick={onShopWithFriend}>
            <span className="home-cta-shimmer" />
            <span className="home-cta-icon">🛍️</span>
            <span>Shop with a friend</span>
          </button>
          <p className="home-hint">No account needed — just share a link</p>
        </div>

        <div className="home-features">
          <div className="home-feature">
            <div className="home-feature-icon-wrap">
              <span className="home-feature-icon">📹</span>
            </div>
            <div>
              <h3>Live video call</h3>
              <p>See each other in real time</p>
            </div>
          </div>
          <div className="home-feature">
            <div className="home-feature-icon-wrap">
              <span className="home-feature-icon">👗</span>
            </div>
            <div>
              <h3>AI try-on</h3>
              <p>Wear outfits live on camera</p>
            </div>
          </div>
          <div className="home-feature">
            <div className="home-feature-icon-wrap">
              <span className="home-feature-icon">💚</span>
            </div>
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
