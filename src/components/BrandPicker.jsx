import React from 'react';
import { BRANDS } from '../data/products';
import './BrandPicker.css';

export default function BrandPicker({ onSelect, onBack }) {
  return (
    <div className="brand-picker">
      <div className="brand-picker-header">
        <button className="brand-picker-back" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1>Pick a store</h1>
        <div style={{ width: 40 }} />
      </div>

      <p className="brand-picker-subtitle">Where are you shopping today?</p>

      <div className="brand-picker-grid">
        {BRANDS.map((brand) => (
          <button
            key={brand.id}
            className="brand-card"
            onClick={() => onSelect(brand.name)}
          >
            <div className="brand-card-icon" style={{ background: brand.color }}>
              <span>{brand.logo}</span>
            </div>
            <h2 className="brand-card-name">{brand.name}</h2>
            <span className="brand-card-items">6 items</span>
          </button>
        ))}
      </div>

      <div className="brand-picker-footer">
        <p>More brands coming soon ✨</p>
      </div>
    </div>
  );
}
