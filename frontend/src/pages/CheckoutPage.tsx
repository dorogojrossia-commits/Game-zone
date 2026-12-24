import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, ShieldCheck, Tag, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { supabase } from '../lib/supabase';
import { PAYMENT_METHOD_LABELS, formatUZS } from '../lib/format';
import { DeliveryAddress, Order, OrderItem, PaymentMethod } from '../types';

const FREE_DELIVERY_THRESHOLD = 2_000_000;
const STANDARD_DELIVERY_FEE = 35_000;

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; title: string; desc: string; isOnlineDemo?: boolean }> = [
  { id: 'cash', title: 'Наличные при получении', desc: 'Оплата курьеру после проверки товара' },
  {
    id: 'click',
    title: 'Click (по счёту / демо)',
    desc: 'Онлайн-эквайринг не подключён — менеджер выставит счёт после подтверждения',
    isOnlineDemo: true,
  },
  {
    id: 'payme',
    title: 'Payme (по счёту / демо)',
    desc: 'Онлайн-эквайринг не подключён — менеджер выставит счёт после подтверждения',
    isOnlineDemo: true,
  },
  {
    id: 'card',
    title: 'Карта Uzcard / Humo',
    desc: 'Терминал при доставке или перевод после подтверждения заказа',
  },
];

export function CheckoutPage() {
  const { items, totalAmount, clearCart } = useCart();
  const { user, profile } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<DeliveryAddress[]>([]);
  const [comment, setComment] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  // Promo code state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount_percent: number;
    discount_amount: number;
  } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');

  // Idempotency key prevents duplicate order creation on double submit
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [confirmedItems, setConfirmedItems] = useState<OrderItem[]>([]);

  useEffect(() => {
    if (profile) {
      if (profile.full_name && !customerName) setCustomerName(profile.full_name);
      if (profile.phone && !phone) setPhone(profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('delivery_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          const list = data as DeliveryAddress[];
          setSavedAddresses(list);
          if (!deliveryAddress) {
            const def = list.find((a) => a.is_default) || list[0];
            if (def) setDeliveryAddress(def.address);
          }
        }
      });
  }, [user]);

  const discountAmount = appliedPromo
    ? Math.round((totalAmount * appliedPromo.discount_percent) / 100)
    : 0;
  const subtotalAfterDiscount = Math.max(0, totalAmount - discountAmount);
  const deliveryFee = subtotalAfterDiscount >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const finalTotal = subtotalAfterDiscount + deliveryFee;

  const handleApplyPromo = async () => {
    const code = promoInput.trim();
    if (!code) return;
    setPromoLoading(true);
    setPromoError('');
    try {
      const res = await apiFetch<{
        promo: { code: string; discount_percent: number; discount_amount: number };
      }>('/api/orders/validate-promo', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal: totalAmount }),
      });
      setAppliedPromo(res.promo);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError((err as Error).message);
    } finally {
      setPromoLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    setError('');

    try {
      const res = await apiFetch<{ order: Order; items: OrderItem[] }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: customerName,
          phone,
          delivery_address: deliveryAddress,
          comment: comment || null,
          payment_method: paymentMethod,
          promo_code: appliedPromo?.code || null,
          idempotency_key: idempotencyKey,
          items: items.map((i) => ({
            product_id: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });

      setCreatedOrder(res.order);
      setConfirmedItems(res.items || []);
      clearCart();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="gz-card p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Заказ успешно оформлен!</h1>
            <p className="text-sm text-zinc-400">
              Номер заказа:{' '}
              <span className="font-mono font-bold text-cyan-400">
                #{createdOrder.id.slice(0, 8)}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0a0a10] p-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Покупатель:</span>
              <span className="text-white font-medium text-right">{createdOrder.customer_name}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Телефон:</span>
              <span className="text-white font-medium text-right">{createdOrder.phone}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Адрес доставки:</span>
              <span className="text-white font-medium text-right">{createdOrder.delivery_address}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Способ оплаты:</span>
              <span className="text-white font-medium text-right">
                {PAYMENT_METHOD_LABELS[createdOrder.payment_method] || createdOrder.payment_method}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Статус оплаты:</span>
              <span className="text-amber-300 font-medium text-right">
                Ожидает оплаты / подтверждения
              </span>
            </div>
          </div>

          {confirmedItems.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#0a0a10] p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Состав заказа
              </p>
              {confirmedItems.map((ci, idx) => (
                <div key={ci.id || idx} className="flex justify-between gap-3 text-sm">
                  <span className="text-zinc-200">
                    {ci.product_name} × {ci.quantity}
                  </span>
                  <span className="font-semibold text-white shrink-0">
                    {formatUZS(ci.unit_price * ci.quantity)}
                  </span>
                </div>
              ))}
              {Number(createdOrder.discount_amount || 0) > 0 && (
                <div className="flex justify-between text-xs text-emerald-400">
                  <span>Скидка ({createdOrder.promo_code}):</span>
                  <span>-{formatUZS(Number(createdOrder.discount_amount))}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Доставка:</span>
                <span>
                  {Number(createdOrder.delivery_fee || 0) === 0
                    ? 'Бесплатно'
                    : formatUZS(Number(createdOrder.delivery_fee))}
                </span>
              </div>
              <div className="border-t border-white/10 pt-2.5 flex justify-between items-baseline">
                <span className="text-sm text-zinc-400">Итого к оплате:</span>
                <span className="text-lg font-extrabold text-white">
                  {formatUZS(createdOrder.total_amount)}
                </span>
              </div>
            </div>
          )}

          <p className="text-xs text-zinc-400 text-center">
            Уведомление отправлено менеджеру в Telegram. Мы свяжемся с вами по номеру{' '}
            <strong className="text-zinc-200">{createdOrder.phone}</strong> для подтверждения доставки.
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link to="/catalog" className="gz-btn-primary">
              Продолжить покупки
            </Link>
            <Link to="/track-order" className="gz-btn-secondary">
              Отследить заказ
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
        <p className="text-sm text-zinc-400">Добавьте товары в корзину или воспользуйтесь кнопкой «Купить сейчас».</p>
        <Link to="/catalog" className="gz-btn-primary">
          Перейти в каталог
        </Link>
      </div>
    );
  }

  const selectedPayment = PAYMENT_OPTIONS.find((p) => p.id === paymentMethod);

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

            {savedAddresses.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Сохранённые адреса
                </label>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setDeliveryAddress(addr.address)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                        deliveryAddress === addr.address
                          ? 'border-violet-500 bg-violet-500/15 text-violet-200'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {addr.label}: {addr.address}
                    </button>
                  ))}
                </div>
              </div>
            )}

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

            {selectedPayment?.isOnlineDemo && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Онлайн-эквайринг Click / Payme находится в демо-режиме (API-ключи провайдера не подключены). Списание средств на сайте не выполняется — заказ сохраняется со статусом ожидания оплаты.
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="gz-card p-6 h-fit space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Ваш заказ</h2>
            <Link to="/cart" className="text-xs text-cyan-400 hover:text-cyan-300">
              Изменить
            </Link>
          </div>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-3 text-sm">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="h-12 w-14 rounded-lg object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-zinc-200">{product.name}</p>
                  <p className="text-xs text-zinc-500">
                    {quantity} × {formatUZS(product.price)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-white">
                  {formatUZS(product.price * quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div className="border-t border-white/10 pt-4 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
              <Tag className="h-3.5 w-3.5 text-violet-400" />
              Промокод
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Например: GAMEZONE10"
                className="gz-input py-2 text-xs flex-1 uppercase"
              />
              <button
                type="button"
                disabled={promoLoading || !promoInput.trim()}
                onClick={handleApplyPromo}
                className="gz-btn-secondary px-3.5 py-2 text-xs"
              >
                {promoLoading ? '...' : 'Применить'}
              </button>
            </div>
            {promoError && <p className="text-xs text-rose-400">{promoError}</p>}
            {appliedPromo && (
              <p className="text-xs text-emerald-400">
                Промокод {appliedPromo.code} применён (-{appliedPromo.discount_percent}%)
              </p>
            )}
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between text-zinc-400">
              <span>Товары:</span>
              <span className="text-zinc-200">{formatUZS(totalAmount)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Скидка:</span>
                <span>-{formatUZS(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-400">
              <span className="flex items-center gap-1">
                <Truck className="h-3.5 w-3.5 text-cyan-400" /> Доставка:
              </span>
              <span className={deliveryFee === 0 ? 'text-emerald-400 font-medium' : 'text-zinc-200'}>
                {deliveryFee === 0 ? 'Бесплатно' : formatUZS(deliveryFee)}
              </span>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 flex items-baseline justify-between gap-2">
            <span className="text-sm text-zinc-400">Итого к оплате</span>
            <span className="text-2xl font-extrabold text-white whitespace-nowrap">
              {formatUZS(finalTotal)}
            </span>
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
            Бесплатная доставка от {formatUZS(FREE_DELIVERY_THRESHOLD)}. Проверка наличия на сервере.
          </p>
        </div>
      </form>
    </div>
  );
}
