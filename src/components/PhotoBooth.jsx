import React from 'react';
import './PhotoBooth.css';

/**
 * Full-screen overlay for the "Take Photo" flow:
 *  - countdown : big 5..1 timer on both screens
 *  - composing : "creating your photo…" spinner while Nano Banana runs
 *  - result    : the composed photo + share / save / retake actions
 */
export default function PhotoBooth({
  phase,
  countdown,
  resultUrl,
  error,
  solo,
  onShare,
  onSave,
  onClose,
  onRetake,
}) {
  return (
    <div className="photobooth">
      {phase === 'countdown' && (
        <div className="photobooth-countdown">
          <span className="photobooth-countdown-hint">
            {solo ? 'Striking a pose…' : 'Get together!'}
          </span>
          <span className="photobooth-countdown-num" key={countdown}>
            {countdown > 0 ? countdown : '📸'}
          </span>
          <span className="photobooth-countdown-sub">Smile 📸</span>
        </div>
      )}

      {phase === 'composing' && (
        <div className="photobooth-composing">
          <div className="photobooth-spinner" />
          <span className="photobooth-composing-title">Creating your photo…</span>
          <span className="photobooth-composing-sub">Styling you against a fresh backdrop ✨</span>
        </div>
      )}

      {phase === 'result' && (
        <div className="photobooth-result">
          {error ? (
            <div className="photobooth-error">
              <span className="photobooth-error-icon">😕</span>
              <span className="photobooth-error-title">Couldn’t create the photo</span>
              <span className="photobooth-error-msg">{error}</span>
              <div className="photobooth-actions">
                <button className="photobooth-btn photobooth-btn--primary" onClick={onRetake}>Try again</button>
                <button className="photobooth-btn" onClick={onClose}>Close</button>
              </div>
            </div>
          ) : (
            <>
              <div className="photobooth-photo">
                <img src={resultUrl} alt="Your StyleVerse photo" />
              </div>
              <div className="photobooth-actions">
                <button className="photobooth-btn photobooth-btn--primary" onClick={onShare}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Share
                </button>
                <button className="photobooth-btn" onClick={onSave}>Save</button>
                <button className="photobooth-btn" onClick={onRetake}>Retake</button>
                <button className="photobooth-btn photobooth-btn--ghost" onClick={onClose}>Close</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
