import { Link } from 'react-router-dom';
import { Gamepad2, Mail, MapPin, Phone, Send } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#06060a] mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500">
                <Gamepad2 className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-extrabold text-white">
                GAME<span className="text-cyan-400">ZONE</span>
              </span>
            </Link>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Премиальная игровая периферия, киберспортивные мониторы, геймпады и комплектующие с доставкой по Ташкенту и всему Узбекистану.
            </p>
            <p className="text-xs text-zinc-500">
              * Цены на сайте указаны в UZS (узбекский сум) и носят ориентировочный характер до подтверждения менеджером.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-200 mb-4">
              Навигация
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><Link to="/catalog" className="hover:text-cyan-400 transition-colors">Каталог товаров</Link></li>
              <li><Link to="/categories" className="hover:text-cyan-400 transition-colors">Категории</Link></li>
              <li><Link to="/favorites" className="hover:text-cyan-400 transition-colors">Избранное</Link></li>
              <li><Link to="/cart" className="hover:text-cyan-400 transition-colors">Корзина</Link></li>
              <li><Link to="/account" className="hover:text-cyan-400 transition-colors">Личный кабинет</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-200 mb-4">
              Категории
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><Link to="/catalog?category=gaming-mice" className="hover:text-violet-400 transition-colors">Игровые мышки</Link></li>
              <li><Link to="/catalog?category=keyboards" className="hover:text-violet-400 transition-colors">Клавиатуры</Link></li>
              <li><Link to="/catalog?category=headsets" className="hover:text-violet-400 transition-colors">Наушники</Link></li>
              <li><Link to="/catalog?category=monitors" className="hover:text-violet-400 transition-colors">Мониторы</Link></li>
              <li><Link to="/catalog?category=gamepads" className="hover:text-violet-400 transition-colors">Геймпады</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-200 mb-4">
              Контакты
            </h3>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>г. Ташкент, ул. Амира Темура, 60 (ТЦ «Малика», блок Б)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-violet-400 shrink-0" />
                <span>+998 (90) 123-45-67</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-blue-400 shrink-0" />
                <span>support@gamezone.uz</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Send className="h-4 w-4 text-cyan-400 shrink-0" />
                <a
                  href="https://t.me/gamezone202_bot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 hover:text-cyan-300 transition-colors font-medium"
                >
                  @gamezone202_bot
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} GameZone Uzbekistan. Все права защищены.</p>
          <p>Оплата: Наличные • Click • Payme • Uzcard / Humo</p>
        </div>
      </div>
    </footer>
  );
}
