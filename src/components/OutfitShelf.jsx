import React, { useState, useRef, useCallback } from 'react';
import './OutfitShelf.css';

export default function OutfitShelf({ products, selectedId, onSelect, expanded, onToggleExpand }) {
  const scrollRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef(0);
  const startExpanded = useRef(true);

  const handleTouchStart = useCallback((e) => {
    startY.current = e.touches[0].clientY;
    startExpanded.current = expanded;
    setIsDragging(false);
  }, [expanded]);

  const handleTouchMove = useCallback((e) => {
    const deltaY = startY.current - e.touches[0].clientY;
    if (Math.abs(deltaY) > 10) {
      setIsDragging(true);
    }
  }, []);

  const handleTouchEnd = useCallback((e) => {
    const deltaY = startY.current - e.changedTouches[0].clientY;
    // Swipe up (> 40px) = expand, swipe down (< -40px) = collapse
    if (deltaY > 40 && !startExpanded.current) {
      onToggleExpand(true);
    } else if (deltaY < -40 && startExpanded.current) {
      onToggleExpand(false);
    }
    setIsDragging(false);
  }, [onToggleExpand]);

  // Collapsed state: just a thin handle bar
  if (!expanded) {
    return (
      <div
        className="shelf-collapsed"
        onClick={() => onToggleExpand(true)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="shelf-collapsed-handle">
          <div className="shelf-collapsed-bar" />
        </div>
        <div className="shelf-collapsed-info">
          <span className="shelf-collapsed-text">
            {selectedId ? `${products.length} outfits` : 'Tap to browse outfits'}
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="shelf-collapsed-chevron">
            <path d="M6 15l6-6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        {/* Mini preview of selected outfit when collapsed */}
        {selectedId && (
          <div className="shelf-collapsed-preview">
            {products.find(p => p.id === selectedId)?.name}
          </div>
        )}
      </div>
    );
  }

  // Expanded state: full scrollable list
  return (
    <div
      className="shelf"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="shelf-header">
        <div className="shelf-header-left">
          <span className="shelf-header-title">Outfits</span>
          <span className="shelf-header-count">{products.length} items</span>
        </div>
        <button
          className="shelf-header-close"
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand(false);
          }}
          aria-label="Collapse outfit shelf"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M18 15l-6-6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
      <div className="shelf-scroll" ref={scrollRef}>
        {products.map((product, index) => (
          <ShelfItem
            key={product.id}
            product={product}
            isActive={product.id === selectedId}
            onSelect={onSelect}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}

function ShelfItem({ product, isActive, onSelect, index }) {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <button
      className={`shelf-item ${isActive ? 'shelf-item--active' : ''}`}
      onClick={() => onSelect(product)}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      <div className={`shelf-item-image ${imgLoaded ? 'shelf-item-image--loaded' : ''}`}>
        {!imgError ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            onError={() => setImgError(true)}
            onLoad={() => setImgLoaded(true)}
          />
        ) : (
          <div className="shelf-item-image-fallback">
            {product.name[0]}
          </div>
        )}
        {isActive && (
          <div className="shelf-item-active-ring">
            <div className="shelf-item-active-ring-inner" />
          </div>
        )}
      </div>
      <span className="shelf-item-name">{product.name}</span>
      <span className="shelf-item-price">{product.price}</span>
    </button>
  );
}
