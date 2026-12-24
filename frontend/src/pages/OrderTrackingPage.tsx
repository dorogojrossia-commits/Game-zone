import React, { useState } from 'react';
import { CheckCircle2, PackageSearch, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, formatUZS } from '../lib/format';
import { Order } from '../types';

const STEPS = [
  { key: 'new', label: 'Новый' },
  { key: 'confirmed', label: 'Подтверждён' },
  { key: 'processing', label: 'Собирается' },
  { key: 'shipped', label: 'В доставке' },
  { key: 'delivered', label: 'Доставлен' },
];

export function OrderTrackingPage() {
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/orders/track?id=${encodeURIComponent(orderId.trim())}&phone=${encodeURIComponent(
          phone.trim()
        )}`
      );
      setOrder(res.order);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const activeIndex = order ? STEPS.findIndex((s) => s.key === order.order_status) : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-8">
      <div className="text-center space-y-2">
        <PackageSearch className="h-10 w-10 text-cyan-400 mx-auto" />
        <h1 className="text-3xl font-extrabold text-white">Отслеживание заказа</h1>
        <p className="text-sm text-zinc-400">
          Введите номер заказа (минимум 6 символов) и последние 4 цифры телефона
        </p>
      </div>

      <form onSubmit={handleTrack} className="gz-card p-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Номер заказа *
            </label>
            <input
              type="text"
              required
              placeholder="Например: a1b2c3d4"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="gz-input font-mono"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Телефон (или последние 4 цифры) *
            </label>
            <input
              type="tel"
              required
              placeholder="4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="gz-input"
            />
          </div>
        </div>
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <button type="submit" disabled={loading} className="gz-btn-primary w-full">
          <Search className="h-4 w-4" />
          {loading ? 'Поиск...' : 'Проверить статус заказа'}
        </button>
      </form>

      {order && (
        <div className="gz-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white font-mono">
                Заказ #{order.id.slice(0, 8)}
              </h2>
              <p className="text-xs text-zinc-400">
                Оформлен: {new Date(order.created_at).toLocaleString('ru-RU')}
              </p>
            </div>
            <span
              className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                ORDER_STATUS_LABELS[order.order_status]?.color || 'bg-white/10 text-zinc-200'
              }`}
            >
              {ORDER_STATUS_LABELS[order.order_status]?.label || order.order_status}
            </span>
          </div>

          {order.order_status !== 'cancelled' && (
            <div className="grid grid-cols-5 gap-2">
              {STEPS.map((st, idx) => {
                const done = idx <= activeIndex;
                return (
                  <div key={st.key} className="text-center space-y-1.5">
                    <div
                      className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${
                        done
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                          : 'border-white/10 bg-white/[0.03] text-zinc-500'
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <p className={`text-[11px] ${done ? 'text-white font-medium' : 'text-zinc-500'}`}>
                      {st.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2 text-sm border-t border-white/10 pt-4">
            {(order.order_items || []).map((item) => (
              <div key={item.id} className="flex justify-between text-zinc-300">
                <span>
                  {item.product_name} × {item.quantity}
                </span>
                <span className="font-semibold text-white">
                  {formatUZS(item.unit_price * item.quantity)}
                </span>
              </div>
            ))}
            <div className="flex justify-between pt-2 border-t border-white/[0.06] text-base font-extrabold text-white">
              <span>Оплата ({PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method})</span>
              <span>{formatUZS(order.total_amount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
