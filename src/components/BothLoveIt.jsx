import React, { useState, useEffect } from 'react';
import './BothLoveIt.css';

export default function BothLoveIt({ product, onBuy, onDismiss, bothLoved = false }) {
  const [confetti, setConfetti] = useState([]);

  useEffect(() => {
    // Generate confetti pieces
    const pieces = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 1.5 + Math.random() * 1,
      color: ['#c2f73d', '#9fd80f', '#0d0d0d', '#ffffff', '#ffd700', '#ff6b9d'][Math.floor(Math.random() * 6)],
      size: 4 + Math.random() * 8,
    }));
    setConfetti(pieces);
  }, []);

  return (
    <div className="both-love">
      {/* Confetti */}
      <div className="both-love-confetti">
        {confetti.map((piece) => (
          <div
            key={piece.id}
            className="both-love-confetti-piece"
            style={{
              left: `${piece.left}%`,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              backgroundColor: piece.color,
              width: piece.size,
              height: piece.size,
            }}
          />
        ))}
      </div>

      <div className="both-love-content">
        <div className="both-love-hearts">
          <span className="both-love-heart">💚</span>
          {bothLoved && <span className="both-love-heart">💚</span>}
        </div>
        <h2 className="both-love-title">{bothLoved ? 'Both love it!' : 'Love it!'}</h2>
        <p className="both-love-subtitle">{bothLoved ? 'Buy together' : 'Buy it now'}</p>
        <div className="both-love-product">
          <span className="both-love-product-name">{product.name}</span>
          <span className="both-love-product-price">{product.price}</span>
        </div>
        <div className="both-love-actions">
          <button className="both-love-buy" onClick={onBuy}>
            Buy now
          </button>
          <button className="both-love-dismiss" onClick={onDismiss}>
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}
