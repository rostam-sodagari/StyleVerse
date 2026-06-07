import React, { useState } from 'react';
import { REACTIONS } from '../data/products';
import './ChatPanel.css';

export default function ChatPanel({ messages, onSend, onReaction, chatEndRef }) {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      onSend(input.trim());
      setInput('');
      setIsTyping(false);
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    setIsTyping(e.target.value.length > 0);
  };

  return (
    <div className="chat">
      <div className="chat-header">
        <span className="chat-header-title">Chat</span>
        <span className="chat-header-status">
          <span className="chat-header-dot" />
          Live
        </span>
      </div>
      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-msg chat-msg--${msg.type}`}>
            {msg.type === 'system' ? (
              <span className="chat-msg-system">{msg.text}</span>
            ) : msg.image ? (
              <div className="chat-msg-photo">
                <span className="chat-msg-photo-label">📸 Your photo</span>
                <img src={msg.image} alt="Your StyleVerse photo" loading="lazy" />
              </div>
            ) : (
              <div className={`chat-msg-bubble chat-msg-bubble--${msg.type}`}>
                <span className="chat-msg-sender">{msg.type === 'you' ? 'You' : 'Ross'}</span>
                <span className="chat-msg-text">{msg.text}</span>
              </div>
            )}
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <div className="chat-reactions">
        {REACTIONS.map((reaction) => (
          <button
            key={reaction.id}
            className="chat-reaction-btn"
            onClick={() => onReaction(reaction)}
            title={reaction.label}
            aria-label={reaction.label}
          >
            {reaction.emoji}
          </button>
        ))}
      </div>

      <form className="chat-input-bar" onSubmit={handleSubmit}>
        <div className={`chat-input-wrapper ${isTyping ? 'chat-input-wrapper--typing' : ''}`}>
          <input
            type="text"
            className="chat-input"
            placeholder="Type a message…"
            value={input}
            onChange={handleInputChange}
          />
        </div>
        <button type="submit" className="chat-send-btn" disabled={!input.trim()} aria-label="Send message">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M22 2L11 13M22 2L15 22L11 13M22 2L2 9L11 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </form>
    </div>
  );
}
