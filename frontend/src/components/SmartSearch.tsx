import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, FolderTree, Search, TrendingUp, X } from 'lucide-react';
import { cachedApiFetch } from '../lib/cache';
import { formatUZS } from '../lib/format';
import { addSearchHistory, clearSearchHistory, getSearchHistory } from '../lib/recentlyViewed';
import { Category, Product } from '../types';

const POPULAR_QUERIES = ['Logitech', 'Razer', 'Wooting', 'RTX 4070', 'Монитор', 'DualSense'];

interface SmartSearchProps {
  onNavigate?: () => void;
  className?: string;
}

export function SmartSearch({ onNavigate, className = '' }: SmartSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [matchedCategories, setMatchedCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [history, setHistory] = useState<string[]>(() => getSearchHistory());
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setMatchedCategories([]);
      setSearchError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setSearchError('');
    const timer = setTimeout(() => {
      Promise.all([
        cachedApiFetch<{ products: Product[] }>(
          `/api/products?search=${encodeURIComponent(q)}&limit=6`,
          30_000
        ),
        cachedApiFetch<{ categories: Category[] }>('/api/categories', 120_000),
      ])
        .then(([prodRes, catRes]) => {
          setResults(prodRes.products);
          const lower = q.toLowerCase();
          setMatchedCategories(
            catRes.categories.filter((c) => c.name.toLowerCase().includes(lower)).slice(0, 3)
          );
        })
        .catch(() => {
          setResults([]);
          setMatchedCategories([]);
          setSearchError('Не удалось выполнить поиск. Попробуйте ещё раз.');
        })
        .finally(() => setLoading(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const submitSearch = (term: string) => {
    const clean = term.trim();
    if (clean) {
      setHistory(addSearchHistory(clean));
    }
    setOpen(false);
    onNavigate?.();
    navigate(clean ? `/catalog?search=${encodeURIComponent(clean)}` : '/catalog');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch(query);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Поиск товаров и категорий..."
          className="w-full rounded-xl bg-white/[0.05] border border-white/10 py-2 !pl-10 pr-8 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-violet-500 focus:bg-white/[0.08] transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setMatchedCategories([]);
              setSearchError('');
            }}
            aria-label="Очистить поиск"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-[60] w-full min-w-[280px] sm:w-[380px] rounded-2xl border border-white/10 bg-[#0d0d16]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
          {query.trim().length >= 2 ? (
            <div className="p-2 max-h-[70vh] overflow-y-auto">
              {loading ? (
                <p className="p-3 text-xs text-zinc-400">Поиск товаров...</p>
              ) : searchError ? (
                <p className="p-3 text-xs text-rose-400">{searchError}</p>
              ) : results.length === 0 && matchedCategories.length === 0 ? (
                <div className="p-4 text-center space-y-1">
                  <p className="text-sm font-medium text-zinc-200">Ничего не найдено</p>
                  <p className="text-xs text-zinc-500">
                    Попробуйте изменить запрос или перейти в{' '}
                    <Link
                      to="/catalog"
                      onClick={() => {
                        setOpen(false);
                        onNavigate?.();
                      }}
                      className="text-cyan-400 hover:underline"
                    >
                      каталог
                    </Link>
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {matchedCategories.length > 0 && (
                    <div className="pb-1 border-b border-white/[0.06] space-y-1">
                      <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Категории
                      </p>
                      {matchedCategories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/catalog?category=${cat.slug}`}
                          onClick={() => {
                            setOpen(false);
                            onNavigate?.();
                          }}
                          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-cyan-300 hover:bg-white/[0.06]"
                        >
                          <FolderTree className="h-3.5 w-3.5 shrink-0" />
                          <span>{cat.name}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {results.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={() => {
                        setHistory(addSearchHistory(query));
                        setOpen(false);
                        onNavigate?.();
                      }}
                      className="flex items-center gap-3 rounded-xl p-2 hover:bg-white/[0.06] transition-colors"
                    >
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-10 w-10 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{p.name}</p>
                        <p className="text-xs text-zinc-400 truncate">
                          {p.brand} {p.categories?.name ? `• ${p.categories.name}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-cyan-400 whitespace-nowrap">
                        {formatUZS(p.price)}
                      </span>
                    </Link>
                  ))}

                  <button
                    type="button"
                    onClick={() => submitSearch(query)}
                    className="w-full rounded-xl bg-violet-600/15 py-2 text-xs font-semibold text-violet-300 hover:bg-violet-600/25 transition-colors"
                  >
                    Показать все результаты для «{query.trim()}» →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 space-y-3">
              {history.length > 0 && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Недавние запросы
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        clearSearchHistory();
                        setHistory([]);
                      }}
                      className="text-zinc-500 hover:text-zinc-300 normal-case"
                    >
                      Очистить
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {history.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => submitSearch(item)}
                        className="rounded-lg bg-white/[0.05] border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:border-violet-500/40 hover:text-white"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <TrendingUp className="h-3 w-3 text-cyan-400" /> Популярные запросы
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_QUERIES.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => submitSearch(tag)}
                      className="rounded-lg bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 text-xs text-cyan-300 hover:bg-cyan-500/20"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
