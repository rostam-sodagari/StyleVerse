import React, { useState } from 'react';
import { createRoom } from '../services/daily';
import './SessionLobby.css';

export default function SessionLobby({ brand, sessionId, isJoining, onStart, onBack }) {
  const [copied, setCopied] = useState(false);
  const [creating, setCreating] = useState(false);

  // Include brand in the share link so friend joins the same session
  const sessionUrl = `${window.location.origin}?s=${sessionId}&brand=${encodeURIComponent(brand)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sessionUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = sessionUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStart = async () => {
    setCreating(true);
    try {
      // Use the session ID as the Daily.co room name
      // Both people use the same room name → they join the same room
      const roomName = `sv-${sessionId}`;
      const room = await createRoom(roomName);
      onStart(room.url);
    } catch (err) {
      console.error('Failed to create Daily.co room:', err);
      // Room might already exist (friend created it first) — try joining directly
      // Daily.co room URL format: https://<domain>.daily.co/<room-name>
      // We'll pass null and let ShoppingCall handle it
      onStart(null);
    }
    setCreating(false);
  };

  return (
    <div className="lobby">
      <div className="lobby-header">
        <button className="lobby-back" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1>{isJoining ? 'Joining session' : 'Session lobby'}</h1>
        <div style={{ width: 40 }} />
      </div>

      <div className="lobby-content">
        <div className="lobby-brand-badge">
          <span>{brand === 'M&S' ? '🧥' : brand === 'Zara' ? '✨' : '🔥'}</span>
          <span>{brand}</span>
        </div>

        <div className="lobby-visual">
          <div className="lobby-user lobby-user--you">
            <div className="lobby-user-avatar" style={{ background: 'linear-gradient(135deg, #c2f73d, #9fd80f)', color: '#0d0d0d' }}>
              Y
            </div>
            <span className="lobby-user-label">You</span>
            <span className="lobby-user-status lobby-user-status--ready">Ready</span>
          </div>
          <div className="lobby-connector">
            <div className="lobby-connector-line" />
            <div className="lobby-connector-dot" />
            <div className="lobby-connector-line" />
          </div>
          <div className="lobby-user lobby-user--friend">
            <div className="lobby-user-avatar" style={{ background: 'linear-gradient(135deg, #26262a, #3c3c42)' }}>
              ?
            </div>
            <span className="lobby-user-label">Friend</span>
            <span className="lobby-user-status lobby-user-status--waiting">
              {isJoining ? 'Waiting for host…' : 'Waiting…'}
            </span>
          </div>
        </div>

        {!isJoining && (
          <div className="lobby-link-section">
            <p className="lobby-link-title">Share this link with your friend</p>
            <div className="lobby-link-box">
              <span className="lobby-link-url">{sessionUrl}</span>
              <button className="lobby-copy-btn" onClick={handleCopy}>
                {copied ? '✓ Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        )}

        {isJoining && (
          <p className="lobby-joining-hint">
            Your friend has started this session. Tap Join to enter the call.
          </p>
        )}

        <button className="lobby-start-btn" onClick={handleStart} disabled={creating}>
          {creating ? (
            <>
              <span className="lobby-spinner" />
              <span>{isJoining ? 'Joining room…' : 'Creating room…'}</span>
            </>
          ) : (
            <>
              <span>{isJoining ? 'Join session' : 'Start session'}</span>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                <path d="M5 10H15M15 10L10 5M15 10L10 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </>
          )}
        </button>

        <p className="lobby-note">
          Opens a live video call via Daily.co — camera access required
        </p>
      </div>
    </div>
  );
}
