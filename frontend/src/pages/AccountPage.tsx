import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Heart, LogOut, MapPin, Package, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { apiFetch } from '../lib/api';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, formatUZS } from '../lib/format';
import { DeliveryAddress, Order } from '../types';

export function AccountPage() {
  const { user, profile, isAdmin, loading, refreshProfile, signOut } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [addrLabel, setAddrLabel] = useState('Дом');
  const [addrText, setAddrText] = useState('');
  const [addrLoading, setAddrLoading] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setEditName(profile.full_name || '');
      setEditPhone(profile.phone || '');
    }
  }, [profile]);

  const loadAddresses = async (userId: string) => {
    const { data } = await supabase
      .from('delivery_addresses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (data) setAddresses(data as DeliveryAddress[]);
  };

  useEffect(() => {
    if (!user) return;
    setOrdersLoading(true);
    apiFetch<{ orders: Order[] }>('/api/orders/my')
      .then((res) => setOrders(res.orders))
      .catch(console.error)
      .finally(() => setOrdersLoading(false));

    loadAddresses(user.id);
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    setAuthNotice('');

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === 'register') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone,
            },
          },
        });
        if (error) throw error;
        setAuthNotice('Регистрация успешна! Проверьте почту (если включено подтверждение) или войдите.');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/account`,
        });
        if (error) throw error;
        setAuthNotice('Письмо для сброса пароля отправлено на вашу почту!');
      }
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: editName, phone: editPhone })
        .eq('id', user.id);
      if (error) throw error;
      await refreshProfile();
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !addrText.trim()) return;
    setAddrLoading(true);
    try {
      const { error } = await supabase.from('delivery_addresses').insert({
        user_id: user.id,
        label: addrLabel.trim() || 'Адрес',
        address: addrText.trim(),
        is_default: addresses.length === 0,
      });
      if (!error) {
        setAddrText('');
        await loadAddresses(user.id);
      }
    } finally {
      setAddrLoading(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    await supabase.from('delivery_addresses').delete().eq('id', id);
    await loadAddresses(user.id);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-64 gz-card animate-pulse bg-white/[0.03]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="gz-card p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-extrabold text-white">
              {mode === 'login'
                ? 'Вход в GameZone'
                : mode === 'register'
                ? 'Создать аккаунт'
                : 'Восстановление пароля'}
            </h1>
            <p className="text-xs text-zinc-400">
              Отслеживайте заказы, копите бонусы и сохраняйте избранное
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#09090f] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'login' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'register' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Регистрация
            </button>
            <button
              type="button"
              onClick={() => setMode('reset')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'reset' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Сброс
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-400">
                    Имя и фамилия
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Тимур Алимов"
                    className="gz-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-400">Телефон</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="gz-input"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="gamer@example.com"
                className="gz-input"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Пароль</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Минимум 6 символов"
                  className="gz-input"
                />
              </div>
            )}

            {authError && <p className="text-xs text-rose-400">{authError}</p>}
            {authNotice && <p className="text-xs text-emerald-400">{authNotice}</p>}

            <button type="submit" disabled={authLoading} className="gz-btn-primary w-full">
              {authLoading
                ? 'Подождите...'
                : mode === 'login'
                ? 'Войти'
                : mode === 'register'
                ? 'Зарегистрироваться'
                : 'Отправить ссылку'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Личный кабинет</h1>
          <p className="text-sm text-zinc-400">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link to="/admin" className="gz-btn-primary">
              <ShieldCheck className="h-4 w-4" />
              Админ-панель
            </Link>
          )}
          <Link to="/favorites" className="gz-btn-secondary">
            <Heart className="h-4 w-4 text-rose-400" />
            Избранное
          </Link>
          <button type="button" onClick={signOut} className="gz-btn-secondary text-rose-300">
            <LogOut className="h-4 w-4" />
            Выйти
          </button>
        </div>
      </div>

      {/* Loyalty Banner */}
      <div className="gz-card p-5 border-violet-500/30 bg-gradient-to-r from-violet-600/15 via-blue-600/10 to-cyan-500/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Бонусная программа GameZone</p>
            <p className="text-xs text-zinc-400">
              За каждые 10 000 UZS заказа начисляется 1 бонусный балл
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-extrabold text-cyan-400">
            {profile?.bonus_points ?? 0}
          </span>
          <span className="ml-1.5 text-xs text-zinc-400">баллов</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6">
          {/* Profile Form */}
          <div className="gz-card p-6 space-y-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <User className="h-5 w-5 text-violet-400" />
              Личные данные
            </h2>
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Имя</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="gz-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Телефон</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="gz-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Email</label>
                <input type="email" disabled value={user.email || ''} className="gz-input opacity-60" />
              </div>
              {profileSaved && <p className="text-xs text-emerald-400">Данные сохранены!</p>}
              <button type="submit" disabled={savingProfile} className="gz-btn-primary w-full">
                {savingProfile ? 'Сохранение...' : 'Сохранить изменения'}
              </button>
            </form>
          </div>

          {/* Delivery Addresses */}
          <div className="gz-card p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <MapPin className="h-5 w-5 text-cyan-400" />
              Адреса доставки
            </h2>
            <form onSubmit={handleAddAddress} className="space-y-2.5">
              <input
                type="text"
                placeholder="Метка (Дом / Офис)"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="gz-input py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Улица, дом, квартира"
                value={addrText}
                onChange={(e) => setAddrText(e.target.value)}
                className="gz-input py-2 text-xs"
              />
              <button type="submit" disabled={addrLoading} className="gz-btn-secondary w-full py-2 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Добавить адрес
              </button>
            </form>
            {addresses.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white">{addr.label}</p>
                      <p className="text-zinc-400 truncate">{addr.address}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400"
                      title="Удалить"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Order History */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Package className="h-5 w-5 text-cyan-400" />
              История заказов
            </h2>
            <Link to="/track-order" className="text-xs font-medium text-cyan-400 hover:underline">
              Отследить заказ по номеру →
            </Link>
          </div>

          {ordersLoading ? (
            <div className="h-48 gz-card animate-pulse bg-white/[0.03]" />
          ) : orders.length === 0 ? (
            <div className="gz-card p-8 text-center space-y-3">
              <p className="text-sm text-zinc-400">У вас пока нет оформленных заказов.</p>
              <Link to="/catalog" className="gz-btn-secondary">
                Перейти в каталог
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const statusInfo = ORDER_STATUS_LABELS[order.order_status] || {
                  label: order.order_status,
                  color: 'bg-white/10 text-zinc-300 border-white/10',
                };
                return (
                  <div key={order.id} className="gz-card p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                      <div>
                        <span className="font-mono text-sm font-bold text-white">
                          Заказ #{order.id.slice(0, 8)}
                        </span>
                        <p className="text-xs text-zinc-500">
                          {new Date(order.created_at).toLocaleString('ru-RU')}
                        </p>
                      </div>
                      <span
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusInfo.color}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {(order.order_items || []).map((item) => (
                        <div
                          key={item.id}
                          className="flex justify-between text-sm text-zinc-300"
                        >
                          <span>
                            {item.product_name} × {item.quantity}
                          </span>
                          <span className="font-medium text-white">
                            {formatUZS(item.unit_price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-sm">
                      <span className="text-zinc-400">
                        Оплата: {PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}
                      </span>
                      <span className="text-base font-extrabold text-white">
                        Итого: {formatUZS(order.total_amount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
