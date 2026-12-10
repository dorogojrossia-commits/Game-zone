import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { formatUZS } from '../lib/format';
import { Order, PaymentMethod } from '../types';

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; title: string; desc: string }> = [
  { id: 'cash', title: 'Наличные при получении', desc: 'Оплата курьеру после проверки товара' },
  { id: 'click', title: 'Click', desc: 'Быстрая оплата через Click Evolution' },
  { id: 'payme', title: 'Payme', desc: 'Онлайн-оплата через приложение Payme' },
  { id: 'card', title: 'Карта Uzcard / Humo', desc: 'Перевод или терминал при доставке' },
];

export function CheckoutPage() {
  const { items, totalAmount, clearCart } = useCart();
  const { profile } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [comment, setComment] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (profile) {
      if (profile.full_name && !customerName) setCustomerName(profile.full_name);
      if (profile.phone && !phone) setPhone(profile.phone);
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    setError('');

    try {
      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: customerName,
          phone,
          delivery_address: deliveryAddress,
          comment: comment || null,
          payment_method: paymentMethod,
          items: items.map((i) => ({
            product_id: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });

      setCreatedOrder(res.order);
      clearCart();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="gz-card p-8 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-3xl font-extrabold text-white">Заказ успешно оформлен!</h1>
          <p className="text-sm text-zinc-400">
            Номер вашего заказа:{' '}
            <span className="font-mono font-bold text-cyan-400">
              #{createdOrder.id.slice(0, 8)}
            </span>
          </p>
          <p className="text-sm text-zinc-300">
            Наш менеджер уже получил уведомление в Telegram и свяжется с вами по номеру{' '}
            <strong>{createdOrder.phone}</strong> для подтверждения доставки.
          </p>
          <div className="rounded-xl border border-white/10 bg-[#0a0a10] p-4 text-sm flex justify-between">
            <span className="text-zinc-400">Итоговая сумма:</span>
            <span className="font-bold text-white">{formatUZS(createdOrder.total_amount)}</span>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/catalog" className="gz-btn-primary">
              Продолжить покупки
            </Link>
            <Link to="/account" className="gz-btn-secondary">
              Мои заказы
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Нет товаров для оформления</h1>
        <Link to="/catalog" className="gz-btn-primary">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 text-3xl font-extrabold text-white">Оформление заказа</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="gz-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">Контактные данные и доставка</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Имя и фамилия *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Например: Тимур Алимов"
                  className="gz-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Номер телефона *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="gz-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Адрес доставки *
              </label>
              <input
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Город, район, улица, дом, квартира"
                className="gz-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Комментарий к заказу
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Удобное время доставки, ориентир и т.д."
                className="gz-input"
              />
            </div>
          </div>

          <div className="gz-card p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <CreditCard className="h-5 w-5 text-cyan-400" />
              Способ оплаты
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PAYMENT_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className={`cursor-pointer rounded-xl border p-4 transition-all ${
                    paymentMethod === opt.id
                      ? 'border-violet-500 bg-violet-500/10'
                      : 'border-white/10 bg-[#0b0b12] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === opt.id}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="text-violet-600 focus:ring-violet-500"
                    />
                    <span className="text-sm font-semibold text-white">{opt.title}</span>
                  </div>
                  <p className="mt-1 pl-6 text-xs text-zinc-400">{opt.desc}</p>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="gz-card p-6 h-fit space-y-5">
          <h2 className="text-lg font-bold text-white">Ваш заказ</h2>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-zinc-200">{product.name}</p>
                  <p className="text-xs text-zinc-500">{quantity} шт.</p>
                </div>
                <span className="shrink-0 font-semibold text-white">
                  {formatUZS(product.price * quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 pt-4 flex items-baseline justify-between">
            <span className="text-sm text-zinc-400">Итого к оплате</span>
            <span className="text-2xl font-extrabold text-white">{formatUZS(totalAmount)}</span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting} className="gz-btn-primary w-full py-3.5">
            {submitting ? 'Оформление...' : 'Подтвердить заказ'}
          </button>

          <p className="flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            Наличие товаров проверяется автоматически при оформлении.
          </p>
        </div>
      </form>
    </div>
  );
}
