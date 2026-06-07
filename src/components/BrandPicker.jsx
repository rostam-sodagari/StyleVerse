import React from 'react';
import { BRANDS } from '../data/products';
import './BrandPicker.css';

export default function BrandPicker({ onSelect, onBack }) {
  return (
    <div className="brand-picker">
      <div className="brand-picker-header">
        <button className="brand-picker-back" onClick={onBack} aria-label="Go back">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1>Pick a store</h1>
        <div style={{ width: 40 }} />
      </div>

      <p className="brand-picker-subtitle">Where are you shopping today?</p>

      <div className="brand-picker-grid">
        {BRANDS.map((brand, index) => (
          <button
            key={brand.id}
            className="brand-card"
            onClick={() => onSelect(brand.name)}
            style={{ animationDelay: `${index * 0.08}s` }}
          >
            <div className="brand-card-bg" style={{ background: brand.color }} />
            <div className="brand-card-content">
              <div className="brand-card-icon">
                <img className="brand-card-logo" src={brand.logoImg} alt={brand.name} />
              </div>
              <div className="brand-card-info">
                <h2 className="brand-card-name">{brand.name}</h2>
                <span className="brand-card-items">6 items</span>
              </div>
              <div className="brand-card-arrow">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M7.5 15L12.5 10L7.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="brand-picker-footer">
        <p>More brands coming soon</p>
        <span className="brand-picker-footer-icon">✨</span>
      </div>
    </div>
  );
}
