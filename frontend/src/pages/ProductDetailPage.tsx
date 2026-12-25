import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  GitCompareArrows,
  Heart,
  Maximize2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { cachedApiFetch, getCachedSync, invalidateApiCache } from '../lib/cache';
import { addRecentlyViewed } from '../lib/recentlyViewed';
import { Product, ProductImage, Review } from '../types';
import { calcDiscountPercent, formatUZS } from '../lib/format';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useCompare } from '../context/CompareContext';
import { useAuth } from '../context/AuthContext';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isCompared, toggleCompare } = useCompare();
  const { user } = useAuth();
  const [zoomOpen, setZoomOpen] = useState(false);

  const [product, setProduct] = useState<Product | null>(null);
  const [gallery, setGallery] = useState<string[]>([]);
  const [activeImage, setActiveImage] = useState<string>('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quantity, setQuantity] = useState(1);
  const [cartFeedback, setCartFeedback] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (!slug) return;
    const path = `/api/products/${slug}`;
    const cached = getCachedSync<{
      product: Product;
      images: ProductImage[];
      reviews: Review[];
      related: Product[];
    }>(path);

    setError('');
    setQuantity(1);

    if (cached) {
      setProduct(cached.product);
      const urls = Array.from(
        new Set([cached.product.image_url, ...cached.images.map((i) => i.image_url)])
      );
      setGallery(urls);
      setActiveImage(urls[0] || cached.product.image_url);
      setReviews(cached.reviews);
      setRelated(cached.related);
      setLoading(false);
    } else {
      setLoading(true);
    }

    cachedApiFetch<{
      product: Product;
      images: ProductImage[];
      reviews: Review[];
      related: Product[];
    }>(path, 60_000)
      .then((res) => {
        setProduct(res.product);
        addRecentlyViewed(res.product);
        const urls = Array.from(
          new Set([res.product.image_url, ...res.images.map((i) => i.image_url)])
        );
        setGallery(urls);
        setActiveImage(urls[0] || res.product.image_url);
        setReviews(res.reviews);
        setRelated(res.related);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleAddToCart = () => {
    if (!product) return;
    const res = addToCart(product, quantity);
    setCartFeedback(res.message || '');
    setTimeout(() => setCartFeedback(''), 2500);
  };

  const handleBuyNow = () => {
    if (!product) return;
    const res = addToCart(product, quantity);
    if (res.ok) {
      navigate('/checkout');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    setReviewError('');
    try {
      const res = await apiFetch<{ review: Review }>(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setReviews((prev) => [res.review, ...prev]);
      invalidateApiCache(`/api/products/${slug}`);
      setComment('');
      setRating(5);
    } catch (err) {
      setReviewError((err as Error).message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="h-96 gz-card animate-pulse bg-white/[0.03]" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-white mb-2">Товар не найден</h1>
        <p className="text-zinc-400 mb-6">{error || 'Возможно, товар был удалён или скрыт.'}</p>
        <Link to="/catalog" className="gz-btn-primary">
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  const discount = calcDiscountPercent(product.price, product.old_price);
  const fav = isFavorite(product.id);
  const specs = Object.entries(product.specifications || {});

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-16">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
        <Link to="/" className="hover:text-white">Главная</Link>
        <span>/</span>
        <Link to="/catalog" className="hover:text-white">Каталог</Link>
        {product.categories && (
          <>
            <span>/</span>
            <Link to={`/catalog?category=${product.categories.slug}`} className="hover:text-white">
              {product.categories.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-zinc-200">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div className="space-y-4">
          <div
            onClick={() => setZoomOpen(true)}
            className="group relative cursor-zoom-in overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d16]"
          >
            <img
              src={activeImage}
              alt={product.name}
              className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute right-4 bottom-4 flex items-center gap-1.5 rounded-xl bg-black/60 border border-white/15 px-3 py-1.5 text-xs text-zinc-200 backdrop-blur-md">
              <Maximize2 className="h-3.5 w-3.5" /> Увеличить
            </span>
            {discount && (
              <span className="absolute left-4 top-4 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-3 py-1.5 text-xs font-bold text-white shadow">
                Скидка -{discount}%
              </span>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {gallery.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    activeImage === url
                      ? 'border-violet-500 shadow-glow'
                      : 'border-white/10 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="rounded-lg bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-1 text-xs font-semibold text-cyan-300">
                {product.brand}
              </span>
              <span
                className={`text-xs font-medium ${
                  product.stock > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {product.stock > 0 ? `В наличии: ${product.stock} шт.` : 'Нет в наличии'}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-white sm:text-4xl">{product.name}</h1>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111a] p-5 space-y-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-white">
                {formatUZS(product.price)}
              </span>
              {product.old_price && (
                <span className="text-lg text-zinc-500 line-through">
                  {formatUZS(product.old_price)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-white/10 bg-[#08080d]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 text-zinc-400 hover:text-white"
                  aria-label="Уменьшить количество"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="p-3 text-zinc-400 hover:text-white"
                  aria-label="Увеличить количество"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
                className="gz-btn-primary flex-1 py-3.5 whitespace-nowrap"
              >
                <ShoppingCart className="h-4.5 w-4.5 shrink-0" />
                {product.stock > 0 ? 'Добавить в корзину' : 'Нет в наличии'}
              </button>

              {product.stock > 0 && (
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="gz-btn-secondary border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 py-3.5 whitespace-nowrap"
                >
                  <Zap className="h-4.5 w-4.5 shrink-0" />
                  Купить сейчас
                </button>
              )}

              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-all ${
                  fav
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-400'
                    : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white'
                }`}
                aria-label="Добавить в избранное"
              >
                <Heart className={`h-5 w-5 ${fav ? 'fill-rose-400' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(product)}
                className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-all ${
                  isCompared(product.id)
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                    : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white'
                }`}
                aria-label="Сравнить товар"
                title="Сравнить"
              >
                <GitCompareArrows className="h-5 w-5" />
              </button>
            </div>

            {cartFeedback && (
              <p className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <Check className="h-4 w-4" />
                {cartFeedback}
              </p>
            )}
          </div>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            {product.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-300">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <Truck className="h-4.5 w-4.5 text-cyan-400 shrink-0" />
              <span>Доставка по Ташкенту в день заказа, по регионам — 1–3 дня</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <ShieldCheck className="h-4.5 w-4.5 text-violet-400 shrink-0" />
              <span>Официальная гарантия и проверка перед отправкой</span>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications */}
      {specs.length > 0 && (
        <section className="gz-card p-6 sm:p-8">
          <h2 className="mb-5 text-xl font-bold text-white">Характеристики</h2>
          <div className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
            {specs.map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-4 border-b border-white/[0.06] py-2.5 text-sm"
              >
                <span className="text-zinc-400">{key}</span>
                <span className="font-medium text-zinc-100 text-right">{String(value)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reviews */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-white">
            Отзывы покупателей ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <div className="gz-card p-6 text-sm text-zinc-400">
              Отзывов пока нет. Будьте первым, кто поделится впечатлением!
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="gz-card p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{rev.author_name}</span>
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${idx < rev.rating ? 'fill-amber-400' : 'text-zinc-700'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-zinc-300">{rev.comment}</p>
                  <p className="text-xs text-zinc-500">
                    {new Date(rev.created_at).toLocaleDateString('ru-RU')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="gz-card p-6 h-fit">
          <h3 className="text-lg font-bold text-white mb-4">Оставить отзыв</h3>
          {!user ? (
            <div className="space-y-3 text-sm text-zinc-400">
              <p>Войдите в аккаунт, чтобы оставить отзыв о товаре.</p>
              <Link to="/account" className="gz-btn-secondary w-full">
                Войти в аккаунт
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">Оценка</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Ваш отзыв
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Расскажите о качестве и впечатлениях..."
                  className="gz-input"
                />
              </div>
              {reviewError && <p className="text-xs text-rose-400">{reviewError}</p>}
              <button
                type="submit"
                disabled={submittingReview}
                className="gz-btn-primary w-full"
              >
                {submittingReview ? 'Отправка...' : 'Опубликовать отзыв'}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-white">Похожие товары</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Zoom Modal */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Закрыть увеличение"
            className="absolute right-5 top-5 rounded-xl bg-white/10 p-2.5 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
