import React, { useState, useEffect } from 'react';
import './Countdown.css';

export default function Countdown({ brand, onDone }) {
  const [count, setCount] = useState(3);
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState('count'); // 'count' | 'fade'

  useEffect(() => {
    if (count > 0) {
      const timer = setTimeout(() => setCount(count - 1), 900);
      return () => clearTimeout(timer);
    } else {
      setPhase('fade');
      const timer = setTimeout(() => {
        setVisible(false);
        onDone();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [count, onDone]);

  if (!visible) return null;

  return (
    <div className={`countdown ${phase === 'fade' ? 'countdown--fade' : ''}`}>
      <div className="countdown-ring">
        <div className="countdown-ring-inner" />
      </div>
      <div className="countdown-content">
        <div className="countdown-brand">{brand}</div>
        <div className="countdown-number" key={count}>
          {count}
        </div>
        <div className="countdown-track">
          <div
            className="countdown-track-fill"
            style={{ width: `${((3 - count) / 3) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
