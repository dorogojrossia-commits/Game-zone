import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Box,
  Edit3,
  FolderTree,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { invalidateApiCache } from '../lib/cache';
import { ORDER_STATUS_LABELS, formatUZS } from '../lib/format';
import { Category, Order, Product } from '../types';

interface SpecRow {
  key: string;
  value: string;
}

const DEFAULT_SPECS: SpecRow[] = [{ key: 'Гарантия', value: '12 месяцев' }];

interface AdminStats {
  productsCount: number;
  ordersCount: number;
  usersCount: number;
  revenue: number;
  pendingOrders: number;
}

export function AdminPage() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<'products' | 'categories' | 'orders' | 'telegram'>('products');

  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [catMsg, setCatMsg] = useState('');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Product Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [brand, setBrand] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [specRows, setSpecRows] = useState<SpecRow[]>(DEFAULT_SPECS);
  const [isFeatured, setIsFeatured] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  // Telegram webhook state
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookResult, setWebhookResult] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, prodRes, catRes, ordRes] = await Promise.all([
        apiFetch<{ stats: AdminStats }>('/api/admin/stats'),
        apiFetch<{ products: Product[] }>('/api/admin/products'),
        apiFetch<{ categories: Category[] }>('/api/categories'),
        apiFetch<{ orders: Order[] }>('/api/admin/orders'),
      ]);
      setStats(statsRes.stats);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      if (catRes.categories[0] && !categoryId) {
        setCategoryId(catRes.categories[0].id);
      }
      setOrders(ordRes.orders);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && isAdmin) {
      loadAdminData();
    }
  }, [user, isAdmin]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setBrand('');
    setPrice('');
    setOldPrice('');
    setStock('10');
    setImageUrl('');
    setDescription('');
    setSpecRows(DEFAULT_SPECS);
    setIsFeatured(false);
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setSlug(p.slug);
    setBrand(p.brand);
    setCategoryId(p.category_id);
    setPrice(String(p.price));
    setOldPrice(p.old_price ? String(p.old_price) : '');
    setStock(String(p.stock));
    setImageUrl(p.image_url);
    setDescription(p.description);
    const entries = Object.entries(p.specifications || {}).map(([k, v]) => ({
      key: k,
      value: String(v),
    }));
    setSpecRows(entries.length > 0 ? entries : DEFAULT_SPECS);
    setIsFeatured(p.is_featured);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setImageUrl(res.url);
    } catch (err) {
      setFormMsg(`Ошибка загрузки изображения: ${(err as Error).message}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setFormMsg('');
    try {
      const parsedSpecs: Record<string, string> = {};
      for (const row of specRows) {
        const k = row.key.trim();
        const v = row.value.trim();
        if (k && v) parsedSpecs[k] = v;
      }

      const autoSlug =
        slug.trim() ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/gi, '-')
          .replace(/(^-|-$)/g, '') ||
        `product-${Date.now()}`;

      const payload = {
        name,
        slug: autoSlug,
        brand,
        category_id: categoryId,
        price: Number(price),
        old_price: oldPrice ? Number(oldPrice) : null,
        stock: Number(stock),
        image_url: imageUrl,
        description,
        specifications: parsedSpecs,
        is_featured: isFeatured,
        is_active: true,
      };

      if (editingId) {
        const res = await apiFetch<{ product: Product }>(`/api/admin/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setProducts((prev) => prev.map((p) => (p.id === editingId ? res.product : p)));
        setFormMsg('Товар обновлён!');
      } else {
        const res = await apiFetch<{ product: Product }>('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setProducts((prev) => [res.product, ...prev]);
        setStats((prev) =>
          prev ? { ...prev, productsCount: prev.productsCount + 1 } : prev
        );
        setFormMsg('Товар добавлен!');
      }

      invalidateApiCache('/api/products');
      resetForm();
    } catch (err) {
      setFormMsg(`Ошибка: ${(err as Error).message}`);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Удалить этот товар?')) return;
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setStats((prev) =>
      prev ? { ...prev, productsCount: Math.max(0, prev.productsCount - 1) } : prev
    );
    invalidateApiCache('/api/products');
  };

  const handleOrderStatus = async (orderId: string, order_status: string) => {
    await apiFetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ order_status }),
    });
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, order_status: order_status as Order['order_status'] } : o
      )
    );
  };

  const handlePaymentStatus = async (orderId: string, payment_status: string) => {
    await apiFetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ payment_status }),
    });
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, payment_status: payment_status as Order['payment_status'] } : o
      )
    );
  };

  const handleCategoryCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatMsg('');
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: catName,
          slug:
            catSlug ||
            catName
              .toLowerCase()
              .replace(/[^a-z0-9]+/gi, '-')
              .replace(/(^-|-$)/g, ''),
          image_url: catImageUrl || null,
        }),
      });
      setCatName('');
      setCatSlug('');
      setCatImageUrl('');
      setCatMsg('Категория добавлена!');
      await loadAdminData();
    } catch (err) {
      setCatMsg(`Ошибка: ${(err as Error).message}`);
    }
  };

  const handleCategoryDelete = async (id: string) => {
    if (!confirm('Удалить категорию?')) return;
    setCatMsg('');
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      await loadAdminData();
    } catch (err) {
      setCatMsg(`Ошибка: ${(err as Error).message}`);
    }
  };

  const handleSetWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setWebhookResult('');
    try {
      const res = await apiFetch<{ webhookUrl: string; result: unknown }>(
        '/api/telegram/set-webhook',
        {
          method: 'POST',
          body: JSON.stringify({ url: webhookUrl || undefined }),
        }
      );
      setWebhookResult(`Webhook установлен: ${res.webhookUrl}`);
    } catch (err) {
      setWebhookResult(`Ошибка: ${(err as Error).message}`);
    }
  };

  if (authLoading) return null;

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Доступ запрещён</h1>
        <p className="text-sm text-zinc-400">
          Эта страница доступна только администраторам GameZone (role = &apos;admin&apos; в таблице profiles).
        </p>
        <Link to="/account" className="gz-btn-primary">
          Перейти в личный кабинет
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Админ-панель GameZone</h1>
          <p className="text-sm text-zinc-400">Управление товарами, заказами и Telegram-ботом</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === 'products' ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-300'
            }`}
          >
            <Box className="inline h-4 w-4 mr-1.5" />
            Товары ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('categories')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === 'categories' ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-300'
            }`}
          >
            <FolderTree className="inline h-4 w-4 mr-1.5" />
            Категории ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === 'orders' ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-300'
            }`}
          >
            <ShoppingBag className="inline h-4 w-4 mr-1.5" />
            Заказы ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('telegram')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === 'telegram' ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-300'
            }`}
          >
            <Bot className="inline h-4 w-4 mr-1.5" />
            Telegram Webhook
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="gz-card p-5">
            <p className="text-xs text-zinc-400">Товаров в каталоге</p>
            <p className="mt-1 text-2xl font-extrabold text-white">{stats.productsCount}</p>
          </div>
          <div className="gz-card p-5">
            <p className="text-xs text-zinc-400">Всего заказов</p>
            <p className="mt-1 text-2xl font-extrabold text-white">{stats.ordersCount}</p>
          </div>
          <div className="gz-card p-5">
            <p className="text-xs text-zinc-400">Новых заказов</p>
            <p className="mt-1 text-2xl font-extrabold text-cyan-400">{stats.pendingOrders}</p>
          </div>
          <div className="gz-card p-5">
            <p className="text-xs text-zinc-400">Оборот (активные)</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-400">
              {formatUZS(stats.revenue)}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-64 gz-card animate-pulse bg-white/[0.03]" />
      ) : tab === 'products' ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Add/Edit Product Form */}
          <form onSubmit={handleProductSubmit} className="gz-card p-6 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Plus className="h-5 w-5 text-cyan-400" />
                {editingId ? 'Редактировать товар' : 'Новый товар'}
              </h2>
              {editingId && (
                <button type="button" onClick={resetForm} className="text-xs text-zinc-400 hover:text-white">
                  Отмена
                </button>
              )}
            </div>

            <input
              type="text"
              required
              placeholder="Название товара"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="gz-input"
            />
            <input
              type="text"
              required
              placeholder="Slug (например: logitech-g-pro-x)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="gz-input"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Бренд"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="gz-input"
              />
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="gz-input"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input
                type="number"
                required
                placeholder="Цена UZS"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="gz-input"
              />
              <input
                type="number"
                placeholder="Старая цена"
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                className="gz-input"
              />
              <input
                type="number"
                required
                placeholder="Остаток"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="gz-input"
              />
            </div>

            <div className="space-y-2">
              <input
                type="url"
                required
                placeholder="URL изображения или загрузите ниже"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="gz-input"
              />
              <label className="gz-btn-secondary w-full cursor-pointer text-xs py-2">
                <Upload className="h-4 w-4" />
                {uploadingImage ? 'Загрузка в Supabase...' : 'Загрузить фото в Supabase Storage'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={3}
              placeholder="Описание товара"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="gz-input"
            />

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">
                  Характеристики и гарантия
                </label>
                <button
                  type="button"
                  onClick={() => setSpecRows((prev) => [...prev, { key: '', value: '' }])}
                  className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                >
                  + Добавить строку
                </button>
              </div>
              <div className="space-y-2">
                {specRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Например: Гарантия"
                      value={row.key}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpecRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, key: val } : r))
                        );
                      }}
                      className="gz-input py-2 text-xs flex-1"
                    />
                    <input
                      type="text"
                      placeholder="Например: 12 месяцев"
                      value={row.value}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpecRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, value: val } : r))
                        );
                      }}
                      className="gz-input py-2 text-xs flex-1"
                    />
                    {specRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSpecRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-2 text-zinc-500 hover:text-rose-400"
                        title="Удалить строку"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded border-white/20 bg-zinc-900 text-violet-600"
              />
              Рекомендуемый / Популярный товар
            </label>

            {formMsg && <p className="text-xs text-cyan-400">{formMsg}</p>}

            <button type="submit" disabled={savingProduct} className="gz-btn-primary w-full">
              {savingProduct ? 'Сохранение...' : editingId ? 'Сохранить изменения' : 'Добавить товар'}
            </button>
          </form>

          {/* Products List */}
          <div className="lg:col-span-2 space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="gz-card p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="h-14 w-16 rounded-xl object-cover border border-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{p.name}</p>
                    <p className="text-xs text-zinc-400">
                      {p.brand} • {formatUZS(p.price)} • Остаток: {p.stock} шт.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="gz-btn-secondary px-3 py-2 text-xs"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p.id)}
                    className="gz-btn-secondary px-3 py-2 text-xs text-rose-400 hover:border-rose-500/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'categories' ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <form onSubmit={handleCategoryCreate} className="gz-card p-6 space-y-4 h-fit">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Plus className="h-5 w-5 text-cyan-400" />
              Новая категория
            </h2>
            <input
              type="text"
              required
              placeholder="Название (например: Стриминг)"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="gz-input"
            />
            <input
              type="text"
              required
              placeholder="Slug (например: streaming)"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              className="gz-input"
            />
            <input
              type="url"
              placeholder="URL изображения (необязательно)"
              value={catImageUrl}
              onChange={(e) => setCatImageUrl(e.target.value)}
              className="gz-input"
            />
            {catMsg && <p className="text-xs text-cyan-400">{catMsg}</p>}
            <button type="submit" className="gz-btn-primary w-full">
              Добавить категорию
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {categories.map((c) => (
              <div key={c.id} className="gz-card p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {c.image_url && (
                    <img
                      src={c.image_url}
                      alt={c.name}
                      className="h-12 w-14 rounded-xl object-cover border border-white/10 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{c.name}</p>
                    <p className="text-xs text-zinc-400">slug: {c.slug}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCategoryDelete(c.id)}
                  className="gz-btn-secondary px-3 py-2 text-xs text-rose-400 hover:border-rose-500/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'orders' ? (
        <div className="space-y-4">
          {orders.map((o) => {
            const st = ORDER_STATUS_LABELS[o.order_status] || {
              label: o.order_status,
              color: 'bg-white/10 text-zinc-300',
            };
            return (
              <div key={o.id} className="gz-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-white">
                      #{o.id.slice(0, 8)} — {o.customer_name} ({o.phone})
                    </p>
                    <p className="text-xs text-zinc-400">
                      {o.delivery_address} • {new Date(o.created_at).toLocaleString('ru-RU')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${st.color}`}>
                      {st.label}
                    </span>
                    <select
                      value={o.order_status}
                      onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                      className="gz-input w-auto py-1.5 text-xs"
                    >
                      <option value="new">Новый</option>
                      <option value="confirmed">Подтверждён</option>
                      <option value="processing">Собирается</option>
                      <option value="shipped">В доставке</option>
                      <option value="delivered">Доставлен</option>
                      <option value="cancelled">Отменён</option>
                    </select>
                    <select
                      value={o.payment_status}
                      onChange={(e) => handlePaymentStatus(o.id, e.target.value)}
                      className="gz-input w-auto py-1.5 text-xs"
                    >
                      <option value="pending">Оплата: ожидает</option>
                      <option value="paid">Оплата: оплачен</option>
                      <option value="failed">Оплата: ошибка</option>
                      <option value="refunded">Оплата: возврат</option>
                    </select>
                  </div>
                </div>
                {(o.order_items || []).length > 0 && (
                  <div className="rounded-xl bg-[#0b0b12] border border-white/[0.06] p-3 space-y-1 text-xs text-zinc-300">
                    {(o.order_items || []).map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>{item.product_name} × {item.quantity}</span>
                        <span>{formatUZS(item.unit_price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="text-sm font-bold text-cyan-400">
                  Сумма: {formatUZS(o.total_amount)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="gz-card p-6 max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-white">Регистрация Telegram Webhook</h2>
          <p className="text-sm text-zinc-400">
            Бот работает строго в режиме Webhook (без polling). Укажите публичный HTTPS-адрес вашего backend на Railway.
          </p>
          <form onSubmit={handleSetWebhook} className="space-y-4">
            <input
              type="url"
              placeholder="https://your-backend.up.railway.app"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="gz-input"
            />
            <button type="submit" className="gz-btn-primary">
              Активировать Webhook
            </button>
          </form>
          {webhookResult && <p className="text-xs text-cyan-400">{webhookResult}</p>}
        </div>
      )}
    </div>
  );
}
