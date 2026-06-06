import React, { useState } from 'react';
import './OutfitShelf.css';

export default function OutfitShelf({ products, selectedId, onSelect }) {
  return (
    <div className="shelf">
      <div className="shelf-header">
        <span className="shelf-header-title">Outfits</span>
        <span className="shelf-header-count">{products.length} items</span>
      </div>
      <div className="shelf-scroll">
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
