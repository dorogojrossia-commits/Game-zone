import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Search, TrendingUp, X } from 'lucide-react';
import { cachedApiFetch } from '../lib/cache';
import { formatUZS } from '../lib/format';
import { addSearchHistory, clearSearchHistory, getSearchHistory } from '../lib/recentlyViewed';
import { Product } from '../types';

const POPULAR_QUERIES = ['Logitech', 'Razer', 'Wooting', 'RTX 4070', 'Монитор', 'DualSense'];

interface SmartSearchProps {
  onNavigate?: () => void;
  className?: string;
}

export function SmartSearch({ onNavigate, className = '' }: SmartSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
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
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(() => {
      cachedApiFetch<{ products: Product[] }>(
        `/api/products?search=${encodeURIComponent(q)}&limit=6`,
        30_000
      )
        .then((res) => setResults(res.products))
        .catch(() => setResults([]))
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
          placeholder="Поиск мышек, клавиатур, мониторов..."
          className="w-full rounded-xl bg-white/[0.05] border border-white/10 py-2 !pl-10 pr-8 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-violet-500 focus:bg-white/[0.08] transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            aria-label="Очистить поиск"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border border-white/10 bg-[#0d0d16]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
          {query.trim().length >= 2 ? (
            <div className="p-2">
              {loading ? (
                <p className="p-3 text-xs text-zinc-400">Поиск товаров...</p>
              ) : results.length === 0 ? (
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
                <div className="space-y-1">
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
                        <p className="text-xs text-zinc-400">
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
