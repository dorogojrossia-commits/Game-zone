import { Link, useLocation } from 'react-router-dom';
import { GitCompareArrows, X } from 'lucide-react';
import { useCompare } from '../context/CompareContext';

export function CompareBar() {
  const { compareItems, clearCompare } = useCompare();
  const { pathname } = useLocation();

  if (compareItems.length === 0 || pathname === '/compare') return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xl rounded-2xl border border-violet-500/40 bg-[#10101a]/95 px-4 py-3 backdrop-blur-xl shadow-2xl flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <GitCompareArrows className="h-5 w-5 text-cyan-400 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-white truncate">
            Сравнение товаров: {compareItems.length} / 3
          </p>
          <p className="text-[11px] text-zinc-400 truncate">
            {compareItems.map((p) => p.name).join(' • ')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          to="/compare"
          className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110"
        >
          Сравнить
        </Link>
        <button
          type="button"
          onClick={clearCompare}
          aria-label="Очистить сравнение"
          className="p-1.5 text-zinc-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
