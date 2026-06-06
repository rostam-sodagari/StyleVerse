import React, { useState } from 'react';
import './OutfitShelf.css';

export default function OutfitShelf({ products, selectedId, onSelect }) {
  return (
    <div className="shelf">
      <div className="shelf-scroll">
        {products.map((product) => (
          <ShelfItem
            key={product.id}
            product={product}
            isActive={product.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

function ShelfItem({ product, isActive, onSelect }) {
  const [imgError, setImgError] = useState(false);

  return (
    <button
      className={`shelf-item ${isActive ? 'shelf-item--active' : ''}`}
      onClick={() => onSelect(product)}
    >
      <div className="shelf-item-image">
        {!imgError ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="shelf-item-image-fallback">
            {product.name[0]}
          </div>
        )}
      </div>
      <span className="shelf-item-name">{product.name}</span>
      <span className="shelf-item-price">{product.price}</span>
    </button>
  );
}
