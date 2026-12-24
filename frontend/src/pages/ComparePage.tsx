import { Link } from 'react-router-dom';
import { GitCompareArrows, ShoppingCart, Trash2 } from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import { useCart } from '../context/CartContext';
import { formatUZS } from '../lib/format';

export function ComparePage() {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();

  const allSpecKeys = Array.from(
    new Set(compareItems.flatMap((p) => Object.keys(p.specifications || {})))
  );

  if (compareItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.05] border border-white/10 text-cyan-400">
          <GitCompareArrows className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-white">Список сравнения пуст</h1>
        <p className="text-sm text-zinc-400">
          Нажмите на иконку сравнения (стрелки) на карточке любого товара, чтобы сравнить до 3 моделей.
        </p>
        <Link to="/catalog" className="gz-btn-primary">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Сравнение товаров</h1>
          <p className="text-sm text-zinc-400">
            Выбрано моделей: {compareItems.length} из 3
          </p>
        </div>
        <button type="button" onClick={clearCompare} className="gz-btn-secondary text-xs text-rose-300">
          Очистить список
        </button>
      </div>

      <div className="overflow-x-auto gz-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10">
              <th className="w-48 p-4 text-xs font-semibold uppercase tracking-wider text-zinc-400 align-top">
                Характеристика
              </th>
              {compareItems.map((p) => (
                <th key={p.id} className="p-4 align-top">
                  <div className="space-y-3">
                    <div className="relative aspect-[4/3] w-44 overflow-hidden rounded-xl border border-white/10 bg-[#0b0b12]">
                      <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                    </div>
                    <div>
                      <p className="text-xs text-cyan-400 font-medium">{p.brand}</p>
                      <Link to={`/product/${p.slug}`} className="font-bold text-white hover:text-violet-300 line-clamp-2">
                        {p.name}
                      </Link>
                    </div>
                    <p className="text-base font-extrabold text-white">{formatUZS(p.price)}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={p.stock <= 0}
                        onClick={() => addToCart(p, 1)}
                        className="gz-btn-primary px-3 py-2 text-xs"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" /> В корзину
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCompare(p.id)}
                        className="gz-btn-secondary px-2.5 py-2 text-xs text-rose-400"
                        title="Убрать"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            <tr>
              <td className="p-4 font-medium text-zinc-400">Наличие</td>
              {compareItems.map((p) => (
                <td key={p.id} className={`p-4 font-semibold ${p.stock > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {p.stock > 0 ? `В наличии (${p.stock} шт.)` : 'Нет в наличии'}
                </td>
              ))}
            </tr>
            {allSpecKeys.map((key) => (
              <tr key={key} className="hover:bg-white/[0.02]">
                <td className="p-4 font-medium text-zinc-400">{key}</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="p-4 text-zinc-200">
                    {p.specifications?.[key] !== undefined ? String(p.specifications[key]) : '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
