import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  ClipboardEdit,
  Clock,
  Cpu,
  CreditCard,
  Flame,
  Headphones,
  MousePointerClick,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { cachedApiFetch, getCachedSync } from '../lib/cache';
import { getRecentlyViewed } from '../lib/recentlyViewed';
import { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface HomeReview {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
  products?: { name: string; slug: string } | null;
}

const HOW_TO_BUY_STEPS = [
  {
    num: 1,
    title: 'Выбери товар',
    short: 'Найдите нужный девайс в каталоге через умный поиск или фильтры.',
    detail: 'Сравнивайте характеристики, читайте отзывы покупателей и добавляйте понравившиеся модели в корзину или нажимайте «Купить сейчас».',
    icon: MousePointerClick,
  },
  {
    num: 2,
    title: 'Заполни необходимые данные',
    short: 'Укажите имя, телефон и адрес доставки при оформлении заказа.',
    detail: 'Если вы вошли в личный кабинет, ваши данные и сохранённые адреса подставятся автоматически. Здесь же можно применить промокод.',
    icon: ClipboardEdit,
  },
  {
    num: 3,
    title: 'Оплати заказ',
    short: 'Выберите удобный способ: наличные, карта Uzcard/Humo, Click или Payme.',
    detail: 'Менеджер свяжется с вами для подтверждения заказа, наличия товара и согласования времени доставки.',
    icon: CreditCard,
  },
  {
    num: 4,
    title: 'Получи товар',
    short: 'Быстрая доставка по Ташкенту в день заказа и по всему Узбекистану.',
    detail: 'Отслеживайте статус заказа в разделе «Мои заказы» в личном кабинете или по номеру заказа.',
    icon: PackageCheck,
  },
];

export function HomePage() {
  const [activeStep, setActiveStep] = useState(0);
  const [categories, setCategories] = useState<Category[]>(
    () => getCachedSync<{ categories: Category[] }>('/api/categories')?.categories || []
  );
  const [featured, setFeatured] = useState<Product[]>(
    () => getCachedSync<{ products: Product[] }>('/api/products?featured=true&limit=4')?.products || []
  );
  const [discounts, setDiscounts] = useState<Product[]>(
    () => getCachedSync<{ products: Product[] }>('/api/products?discount=true&limit=4')?.products || []
  );
  const [newest, setNewest] = useState<Product[]>(
    () => getCachedSync<{ products: Product[] }>('/api/products?sort=newest&limit=4')?.products || []
  );
  const [brands, setBrands] = useState<string[]>(
    () => getCachedSync<{ brands: string[] }>('/api/products/brands')?.brands || []
  );
  const [reviews, setReviews] = useState<HomeReview[]>(
    () => getCachedSync<{ reviews: HomeReview[] }>('/api/products/reviews/recent')?.reviews || []
  );
  const [recentlyViewed] = useState<Product[]>(() => getRecentlyViewed().slice(0, 4));
  const [loading, setLoading] = useState(
    () => !getCachedSync<{ products: Product[] }>('/api/products?featured=true&limit=4')
  );

  useEffect(() => {
    Promise.all([
      cachedApiFetch<{ categories: Category[] }>('/api/categories', 120_000),
      cachedApiFetch<{ products: Product[] }>('/api/products?featured=true&limit=4', 60_000),
      cachedApiFetch<{ products: Product[] }>('/api/products?discount=true&limit=4', 60_000),
      cachedApiFetch<{ products: Product[] }>('/api/products?sort=newest&limit=4', 60_000),
      cachedApiFetch<{ brands: string[] }>('/api/products/brands', 120_000),
      cachedApiFetch<{ reviews: HomeReview[] }>('/api/products/reviews/recent', 60_000),
    ])
      .then(([catRes, featRes, discRes, newRes, brandRes, revRes]) => {
        setCategories(catRes.categories);
        setFeatured(featRes.products);
        setDiscounts(discRes.products);
        setNewest(newRes.products);
        setBrands(brandRes.brands);
        setReviews(revRes.reviews);
      })
      .catch((err) => console.error('Ошибка загрузки главной страницы:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.06] bg-[radial-gradient(ellipse_at_top_right,_rgba(139,92,246,0.22),_transparent_50%),radial-gradient(ellipse_at_bottom_left,_rgba(6,182,212,0.16),_transparent_50%)]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-semibold text-violet-300">
              <Zap className="h-3.5 w-3.5 text-cyan-400" />
              Официальное игровое оборудование в Узбекистане
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
              Твоё преимущество в каждой{' '}
              <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-cyan-400 bg-clip-text text-transparent">
                игре
              </span>
            </h1>
            <p className="max-w-xl text-base text-zinc-400 sm:text-lg leading-relaxed">
              Киберспортивные мышки, механические клавиатуры, мониторы 180+ Гц и гарнитуры от Logitech, Razer, SteelSeries, ASUS ROG и Keychron. Быстрая доставка по Ташкенту и всему Узбекистану.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/catalog" className="gz-btn-primary">
                Перейти в каталог
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/catalog?discount=true" className="gz-btn-secondary">
                Скидки и акции
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-zinc-300">
                <Truck className="h-4.5 w-4.5 text-cyan-400 shrink-0" />
                <span>Доставка по РУз</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-zinc-300">
                <ShieldCheck className="h-4.5 w-4.5 text-violet-400 shrink-0" />
                <span>Гарантия качества</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-zinc-300">
                <Sparkles className="h-4.5 w-4.5 text-blue-400 shrink-0" />
                <span>Click / Payme</span>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-violet-600/20 to-cyan-500/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#101018]">
              <img
                src="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80"
                alt="GameZone Setup"
                className="aspect-[16/10] w-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07070b] via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b0b12]/85 p-4 backdrop-blur-md">
                <div>
                  <p className="text-xs text-cyan-400 font-semibold uppercase tracking-wider">
                    Выбор про-игроков
                  </p>
                  <p className="text-sm sm:text-base font-bold text-white">
                    Logitech G Pro X Superlight • 63 г
                  </p>
                </div>
                <Link
                  to="/product/logitech-g-pro-x-superlight"
                  className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-600 transition-colors"
                >
                  Смотреть
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Категории товаров</h2>
            <p className="text-sm text-zinc-400">Подберите экипировку под свой стиль игры</p>
          </div>
          <Link to="/categories" className="text-sm font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
            Все категории <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-4">
          {categories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              to={`/catalog?category=${cat.slug}`}
              className="gz-card gz-card-hover group relative overflow-hidden p-4 flex items-center gap-3.5"
            >
              <img
                src={cat.image_url || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80'}
                alt={cat.name}
                className="h-14 w-14 rounded-xl object-cover shrink-0 border border-white/10"
              />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-cyan-400 transition-colors truncate">
                  {cat.name}
                </h3>
                <span className="text-xs text-zinc-500">Смотреть →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Popular */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Flame className="h-6 w-6 text-violet-400" />
            <div>
              <h2 className="text-2xl font-bold text-white">Популярные и рекомендуемые</h2>
              <p className="text-sm text-zinc-400">Хиты продаж среди геймеров Узбекистана</p>
            </div>
          </div>
          <Link to="/catalog" className="text-sm font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
            Весь каталог <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="gz-card h-80 animate-pulse bg-white/[0.03]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Discounts */}
      {discounts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Скидки и акции</h2>
              <p className="text-sm text-zinc-400">Выгодные предложения на топовую периферию</p>
            </div>
            <Link to="/catalog?discount=true" className="text-sm font-medium text-rose-400 hover:text-rose-300 flex items-center gap-1">
              Все скидки <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {discounts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Новинки</h2>
            <p className="text-sm text-zinc-400">Свежие поступления в каталоге GameZone</p>
          </div>
          <Link to="/catalog?sort=newest" className="text-sm font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
            Все новинки <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {newest.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Popular Brands */}
      {brands.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Популярные бренды</h2>
              <p className="text-sm text-zinc-400">Оригинальная продукция от мировых производителей</p>
            </div>
            <Link to="/catalog" className="text-sm font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
              Все бренды <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {brands.slice(0, 12).map((b) => (
              <Link
                key={b}
                to={`/catalog?brand=${encodeURIComponent(b)}`}
                className="gz-card gz-card-hover px-4 py-3.5 text-center text-sm font-bold text-zinc-200 hover:text-cyan-400"
              >
                {b}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="text-2xl font-bold text-white">Недавно просмотренные</h2>
              <p className="text-sm text-zinc-400">Товары, которые вы открывали ранее</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Interactive How to Buy Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="gz-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">Как купить в GameZone</h2>
              <p className="text-sm text-zinc-400">
                4 простых шага от выбора девайса до получения заказа
              </p>
            </div>
            <Link to="/catalog" className="gz-btn-primary">
              Перейти в каталог
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_TO_BUY_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = activeStep === idx;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`text-left rounded-2xl border p-5 transition-all ${
                    isActive
                      ? 'border-violet-500 bg-violet-500/10 shadow-glow'
                      : 'border-white/[0.08] bg-[#0b0b12] hover:border-white/20'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold ${
                        isActive
                          ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white'
                          : 'bg-white/[0.07] text-zinc-300'
                      }`}
                    >
                      0{step.num}
                    </span>
                    <Icon
                      className={`h-5 w-5 ${isActive ? 'text-cyan-400' : 'text-zinc-400'}`}
                    />
                  </div>
                  <h3 className="text-base font-bold text-white">{step.title}</h3>
                  <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">{step.short}</p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0a0a10] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-zinc-300">
              <strong className="text-cyan-400">
                Шаг {HOW_TO_BUY_STEPS[activeStep].num}: {HOW_TO_BUY_STEPS[activeStep].title} —{' '}
              </strong>
              {HOW_TO_BUY_STEPS[activeStep].detail}
            </p>
            <Link
              to="/catalog"
              className="text-xs font-semibold text-violet-300 hover:text-violet-200 whitespace-nowrap"
            >
              Открыть каталог →
            </Link>
          </div>
        </div>
      </section>

      {/* Store Advantages & PC Builder CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="gz-card p-5 space-y-2">
            <Truck className="h-6 w-6 text-cyan-400" />
            <h3 className="font-bold text-white">Быстрая доставка</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              По Ташкенту в день заказа. Бесплатная доставка при заказе от 2 000 000 UZS.
            </p>
          </div>
          <div className="gz-card p-5 space-y-2">
            <ShieldCheck className="h-6 w-6 text-violet-400" />
            <h3 className="font-bold text-white">Официальная гарантия</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Только оригинальные девайсы с проверкой серийного номера и гарантией до 24 мес.
            </p>
          </div>
          <div className="gz-card p-5 space-y-2">
            <Award className="h-6 w-6 text-amber-400" />
            <h3 className="font-bold text-white">Бонусная программа</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Начисляем бонусные баллы за каждый оформленный заказ в личном кабинете.
            </p>
          </div>
          <Link to="/pc-builder" className="gz-card gz-card-hover p-5 space-y-2 border-violet-500/30 bg-violet-500/[0.06]">
            <Cpu className="h-6 w-6 text-cyan-400" />
            <h3 className="font-bold text-white flex items-center gap-1.5">
              Конструктор ПК <ArrowRight className="h-4 w-4 text-cyan-400" />
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Соберите игровой компьютер с автоматической проверкой совместимости деталей.
            </p>
          </Link>
        </div>
      </section>

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Headphones className="h-5 w-5 text-violet-400" />
              <div>
                <h2 className="text-2xl font-bold text-white">Отзывы покупателей</h2>
                <p className="text-sm text-zinc-400">Реальные оценки клиентов GameZone</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {reviews.slice(0, 3).map((rev) => (
              <div key={rev.id} className="gz-card p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white text-sm">{rev.author_name}</span>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3.5 w-3.5 ${idx < rev.rating ? 'fill-amber-400' : 'text-zinc-700'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-zinc-300 line-clamp-3">{rev.comment}</p>
                </div>
                {rev.products && (
                  <Link
                    to={`/product/${rev.products.slug}`}
                    className="text-xs font-medium text-cyan-400 hover:text-cyan-300 truncate"
                  >
                    Товар: {rev.products.name} →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
