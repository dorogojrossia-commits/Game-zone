import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'popular';
  const discount = searchParams.get('discount') || '';
  const page = Number(searchParams.get('page') || 1);

  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    Promise.all([
      apiFetch<{ categories: Category[] }>('/api/categories'),
      apiFetch<{ brands: string[] }>('/api/products/brands'),
    ])
      .then(([catRes, brandRes]) => {
        setCategories(catRes.categories);
        setBrands(brandRes.brands);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (brand) params.set('brand', brand);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort) params.set('sort', sort);
    if (discount === 'true') params.set('discount', 'true');
    params.set('page', String(page));
    params.set('limit', '12');

    apiFetch<{
      products: Product[];
      total: number;
      totalPages: number;
    }>(`/api/products?${params.toString()}`)
      .then((res) => {
        setProducts(res.products);
        setTotal(res.total);
        setTotalPages(Math.max(1, res.totalPages));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [search, category, brand, minPrice, maxPrice, sort, discount, page]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setLocalSearch('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Каталог игровых товаров</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Найдено товаров: <span className="font-semibold text-zinc-200">{total}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="gz-input w-auto py-2.5 text-sm"
          >
            <option value="popular">По популярности</option>
            <option value="newest">Сначала новинки</option>
            <option value="price_asc">Сначала дешевле</option>
            <option value="price_desc">Сначала дороже</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Sidebar Filters */}
        <aside className="gz-card p-5 h-fit space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-200">
              <SlidersHorizontal className="h-4 w-4 text-violet-400" />
              Фильтры
            </h2>
            {(search || category || brand || minPrice || maxPrice || discount) && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"
              >
                <X className="h-3.5 w-3.5" />
                Сбросить
              </button>
            )}
          </div>

          {/* Search */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('search', localSearch.trim());
            }}
            className="relative"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Название или бренд..."
              className="gz-input !pl-10 py-2.5"
            />
          </form>

          {/* Category */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Категория
            </label>
            <select
              value={category}
              onChange={(e) => updateParam('category', e.target.value)}
              className="gz-input py-2.5"
            >
              <option value="">Все категории</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Brand */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Бренд
            </label>
            <select
              value={brand}
              onChange={(e) => updateParam('brand', e.target.value)}
              className="gz-input py-2.5"
            >
              <option value="">Все бренды</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Цена (UZS)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                placeholder="От"
                value={minPrice}
                onChange={(e) => updateParam('minPrice', e.target.value)}
                className="gz-input py-2 text-xs"
              />
              <input
                type="number"
                min={0}
                placeholder="До"
                value={maxPrice}
                onChange={(e) => updateParam('maxPrice', e.target.value)}
                className="gz-input py-2 text-xs"
              />
            </div>
          </div>

          {/* Discount checkbox */}
          <label className="flex items-center gap-2.5 cursor-pointer text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={discount === 'true'}
              onChange={(e) => updateParam('discount', e.target.checked ? 'true' : '')}
              className="h-4 w-4 rounded border-white/20 bg-zinc-900 text-violet-600 focus:ring-violet-500"
            />
            Только со скидкой
          </label>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3 space-y-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="gz-card h-80 animate-pulse bg-white/[0.03]" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="gz-card p-12 text-center space-y-3">
              <p className="text-lg font-semibold text-white">Товары не найдены</p>
              <p className="text-sm text-zinc-400">
                Попробуйте изменить параметры фильтрации или поисковый запрос.
              </p>
              <button type="button" onClick={clearFilters} className="gz-btn-secondary mt-2">
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
                aria-label="Предыдущая страница"
                className="gz-btn-secondary px-3 py-2 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-4 text-sm text-zinc-300">
                Страница <strong className="text-white">{page}</strong> из {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => updateParam('page', String(page + 1))}
                aria-label="Следующая страница"
                className="gz-btn-secondary px-3 py-2 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
