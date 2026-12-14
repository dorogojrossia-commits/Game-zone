import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatUZS } from '../lib/format';

export function CartPage() {
  const { items, totalAmount, totalCount, updateQuantity, removeFromCart, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.05] border border-white/10 text-violet-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-white">Корзина пока пуста</h1>
        <p className="text-sm text-zinc-400">
          Добавьте игровые девайсы из каталога, чтобы оформить заказ.
        </p>
        <Link to="/catalog" className="gz-btn-primary">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Корзина</h1>
          <p className="mt-1 text-sm text-zinc-400">Товаров в корзине: {totalCount}</p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-medium text-rose-400 hover:text-rose-300"
        >
          Очистить корзину
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {items.map(({ product, quantity }) => (
            <div
              key={product.id}
              className="gz-card p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
            >
              <Link to={`/product/${product.slug}`} className="shrink-0">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="h-24 w-28 rounded-xl object-cover border border-white/10"
                />
              </Link>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-cyan-400">{product.brand}</p>
                <Link
                  to={`/product/${product.slug}`}
                  className="text-base font-bold text-white hover:text-violet-300 transition-colors line-clamp-1"
                >
                  {product.name}
                </Link>
                <p className="text-xs text-zinc-400 mt-1">
                  На складе: {product.stock} шт. • Цена: {formatUZS(product.price)}
                </p>
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-between">
                <div className="flex items-center rounded-xl border border-white/10 bg-[#08080d]">
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, quantity - 1)}
                    aria-label="Уменьшить количество"
                    className="p-2 text-zinc-400 hover:text-white"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= product.stock}
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    aria-label="Увеличить количество"
                    className="p-2 text-zinc-400 hover:text-white disabled:opacity-30"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-sm font-bold text-white">
                    {formatUZS(product.price * quantity)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(product.id)}
                  className="p-2 text-zinc-500 hover:text-rose-400 transition-colors"
                  aria-label="Удалить"
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="gz-card p-6 h-fit space-y-5">
          <h2 className="text-lg font-bold text-white">Итого по заказу</h2>
          <div className="space-y-2.5 border-y border-white/[0.08] py-4 text-sm">
            <div className="flex justify-between gap-4 text-zinc-400">
              <span>Товары ({totalCount} шт.)</span>
              <span className="text-zinc-200 whitespace-nowrap">{formatUZS(totalAmount)}</span>
            </div>
            <div className="flex justify-between gap-4 text-zinc-400">
              <span>Доставка</span>
              <span className="text-emerald-400 text-right">По тарифам курьера</span>
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-base font-semibold text-zinc-200">К оплате</span>
            <span className="text-2xl font-extrabold text-white">{formatUZS(totalAmount)}</span>
          </div>
          <Link to="/checkout" className="gz-btn-primary w-full py-3.5">
            Оформить заказ
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
