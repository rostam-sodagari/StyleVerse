import React, { useState, useEffect } from 'react';
import './Countdown.css';

export default function Countdown({ brand, onDone }) {
  const [count, setCount] = useState(3);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (count > 0) {
      const timer = setTimeout(() => setCount(count - 1), 800);
      return () => clearTimeout(timer);
    } else {
      // Show "Let's shop!" briefly then close
      setTimeout(() => {
        setVisible(false);
        onDone();
      }, 600);
    }
  }, [count, onDone]);

  if (!visible) return null;

  return (
    <div className="countdown">
      <div className="countdown-brand">{brand}</div>
      <div className="countdown-number" key={count}>
        {count > 0 ? count : "Let's shop!"}
      </div>
      <div className="countdown-subtitle">
        {count > 0 ? 'Get ready…' : '🛍️'}
      </div>
    </div>
  );
}
