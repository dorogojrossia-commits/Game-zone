import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, GitCompareArrows, Heart, ShoppingCart, Zap } from 'lucide-react';
import { Product } from '../types';
import { calcDiscountPercent, formatUZS } from '../lib/format';
import { cachedApiFetch } from '../lib/cache';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useCompare } from '../context/CompareContext';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isCompared, toggleCompare } = useCompare();
  const [added, setAdded] = useState(false);
  const navigate = useNavigate();

  const fav = isFavorite(product.id);
  const compared = isCompared(product.id);
  const discount = calcDiscountPercent(product.price, product.old_price);
  const inStock = product.stock > 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = addToCart(product, 1);
    if (res.ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1200);
    }
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = addToCart(product, 1);
    if (res.ok) {
      navigate('/checkout');
    }
  };

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product.id);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product);
  };

  const handlePrefetch = () => {
    cachedApiFetch(`/api/products/${product.slug}`, 60_000).catch(() => {});
  };

  return (
    <Link
      to={`/product/${product.slug}`}
      onMouseEnter={handlePrefetch}
      className="gz-card gz-card-hover group flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0b0b12]">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80';
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12121c] via-transparent to-transparent opacity-60" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {discount && (
            <span className="rounded-lg bg-gradient-to-r from-rose-500 to-pink-600 px-2.5 py-1 text-xs font-bold text-white shadow">
              -{discount}%
            </span>
          )}
          {product.is_featured && (
            <span className="rounded-lg bg-violet-600/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              Хит
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleFav}
            aria-label="В избранное"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-md transition-all ${
              fav
                ? 'border-rose-500/50 bg-rose-500/20 text-rose-400'
                : 'border-white/15 bg-black/50 text-zinc-300 hover:text-white hover:border-white/30'
            }`}
          >
            <Heart className={`h-4 w-4 ${fav ? 'fill-rose-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleCompare}
            aria-label="Сравнить товар"
            title="Сравнить"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-md transition-all ${
              compared
                ? 'border-cyan-500/50 bg-cyan-500/20 text-cyan-300'
                : 'border-white/15 bg-black/50 text-zinc-300 hover:text-white hover:border-white/30'
            }`}
          >
            <GitCompareArrows className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-400">
          <span className="font-medium text-cyan-400">{product.brand}</span>
          <span className={inStock ? 'text-emerald-400' : 'text-rose-400'}>
            {inStock ? `В наличии (${product.stock})` : 'Нет в наличии'}
          </span>
        </div>

        <h3 className="mb-3 line-clamp-2 text-base font-semibold text-zinc-100 group-hover:text-white transition-colors">
          {product.name}
        </h3>

        <div className="mt-auto space-y-3 pt-3 border-t border-white/[0.06]">
          <div>
            {product.old_price && (
              <p className="text-xs text-zinc-500 line-through">
                {formatUZS(product.old_price)}
              </p>
            )}
            <p className="text-base sm:text-lg font-extrabold text-white whitespace-nowrap">
              {formatUZS(product.price)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {inStock && (
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex flex-1 h-10 items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-all whitespace-nowrap"
                title="Купить сейчас"
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span>Купить</span>
              </button>
            )}

            <button
              type="button"
              disabled={!inStock}
              onClick={handleAdd}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-xl transition-all ${
                inStock ? 'w-11 shrink-0' : 'w-full'
              } ${
                added
                  ? 'bg-emerald-500 text-zinc-950'
                  : inStock
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white hover:brightness-110 shadow-md shadow-violet-600/20'
                  : 'bg-white/5 text-zinc-500 text-xs font-medium cursor-not-allowed'
              }`}
              title="Добавить в корзину"
              aria-label="Добавить в корзину"
            >
              {added ? (
                <Check className="h-4.5 w-4.5" />
              ) : inStock ? (
                <ShoppingCart className="h-4.5 w-4.5" />
              ) : (
                <span>Нет в наличии</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
