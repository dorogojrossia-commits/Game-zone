import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Gamepad2,
  Heart,
  Menu,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { totalCount } = useCart();
  const { favoriteIds } = useFavorites();
  const { user, isAdmin } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/catalog?search=${encodeURIComponent(q)}` : '/catalog');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-cyan-400' : 'text-zinc-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#07070b]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-blue-600 to-cyan-500 shadow-glow transition-transform duration-200 group-hover:scale-105">
            <Gamepad2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              GAME<span className="text-cyan-400">ZONE</span>
            </span>
            <p className="text-[10px] uppercase tracking-widest text-zinc-400 leading-none">
              Pro Gaming Gear
            </p>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          <NavLink to="/" className={navLinkClass}>
            Главная
          </NavLink>
          <NavLink to="/catalog" className={navLinkClass}>
            Каталог
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            Категории
          </NavLink>
          <NavLink to="/contacts" className={navLinkClass}>
            Контакты
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/15 border border-violet-500/30 px-2.5 py-1 text-xs font-semibold text-violet-300 hover:bg-violet-500/25"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Админ
            </NavLink>
          )}
        </nav>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-sm relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Поиск мышек, клавиатур, мониторов..."
            className="w-full rounded-xl bg-white/[0.05] border border-white/10 py-2 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-violet-500 focus:bg-white/[0.08] transition-all"
          />
        </form>

        <div className="flex items-center gap-2">
          <a
            href="https://t.me/gamezone202_bot"
            target="_blank"
            rel="noopener noreferrer"
            title="Telegram-бот @gamezone202_bot"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 hover:text-white transition-all"
          >
            <Send className="h-3.5 w-3.5" />
            <span>@gamezone202_bot</span>
          </a>

          <Link
            to="/favorites"
            title="Избранное"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] border border-white/10 text-zinc-300 hover:text-white hover:border-violet-500/40 transition-all"
          >
            <Heart className="h-4.5 w-4.5" />
            {favoriteIds.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white">
                {favoriteIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            title="Корзина"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] border border-white/10 text-zinc-300 hover:text-white hover:border-cyan-500/40 transition-all"
          >
            <ShoppingCart className="h-4.5 w-4.5" />
            {totalCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-cyan-500 px-1 text-[10px] font-bold text-zinc-950">
                {totalCount}
              </span>
            )}
          </Link>

          <Link
            to="/account"
            className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2 text-sm font-medium text-zinc-200 hover:border-violet-500/40 hover:text-white transition-all"
          >
            <User className="h-4 w-4 text-violet-400" />
            <span>{user ? 'Кабинет' : 'Войти'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex lg:hidden h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] border border-white/10 text-zinc-300"
            aria-label="Меню"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0b0b12] px-4 py-4 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Поиск товаров..."
              className="gz-input !pl-10"
            />
          </form>
          <div className="flex flex-col gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/5 text-sm">
              Главная
            </Link>
            <Link to="/catalog" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/5 text-sm">
              Каталог
            </Link>
            <Link to="/categories" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/5 text-sm">
              Категории
            </Link>
            <Link to="/favorites" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/5 text-sm">
              Избранное ({favoriteIds.length})
            </Link>
            <Link to="/account" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/5 text-sm">
              Личный кабинет
            </Link>
            <Link to="/contacts" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/5 text-sm">
              Контакты и поддержка
            </Link>
            <a
              href="https://t.me/gamezone202_bot"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg bg-cyan-500/10 text-cyan-300 text-sm font-medium flex items-center gap-2"
            >
              <Send className="h-4 w-4" />
              Telegram-бот @gamezone202_bot
            </a>
            {isAdmin && (
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-violet-500/15 text-violet-300 text-sm font-medium">
                Админ-панель
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
