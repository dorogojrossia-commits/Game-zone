# GameZone — Full-Stack Gaming E-Commerce Platform

Полнофункциональный интернет-магазин игровых товаров для рынка Узбекистана (UZS, русский интерфейс).

## Стек технологий
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide Icons
- **Backend:** Node.js, Express.js, TypeScript, Zod, Multer
- **Database & Storage:** Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **Telegram Bot:** Telegram Bot API в режиме **Webhook ONLY** (без `getUpdates`)
- **Деплой:** Railway (Backend + Telegram Webhook), Vercel или Railway (Frontend)

---

## Структура проекта
```
gamezone/
├── backend/              # Express + TypeScript REST API & Telegram Webhook
│   ├── src/
│   │   ├── config/       # env.ts, supabase.ts
│   │   ├── middleware/   # auth.ts (JWT + Admin check)
│   │   ├── routes/       # products, categories, orders, support, telegram, admin
│   │   ├── services/     # telegram.ts (Webhook handler & notifications)
│   │   └── index.ts
│   ├── railway.json
│   └── .env.example
├── frontend/             # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/   # Navbar, Footer, ProductCard, Layout
│   │   ├── context/      # AuthContext, CartContext, FavoritesContext
│   │   ├── lib/          # supabase.ts, api.ts, format.ts
│   │   ├── pages/        # Home, Catalog, Categories, ProductDetail, Cart, Checkout, Account, Favorites, Contacts, Admin
│   │   └── types/
│   ├── vercel.json
│   └── .env.example
└── supabase/
    └── migrations/
        ├── 001_initial_schema.sql
        ├── 002_rls_policies.sql
        ├── 003_storage_and_triggers.sql
        └── 004_seed_data.sql
```

---

## 1. Настройка Supabase
1. Создайте новый проект в [Supabase](https://supabase.com).
2. Откройте **SQL Editor** и выполните миграции строго по порядку:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_storage_and_triggers.sql`
   - `supabase/migrations/004_seed_data.sql`
3. Чтобы назначить пользователя администратором, после его регистрации выполните в SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
   ```

---

## 2. Локальный запуск

### Backend
```bash
cd backend
cp .env.example .env
# Заполните SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_ID
npm install
npm run dev
```
Сервер запустится на `http://localhost:4000`. Проверка: `GET http://localhost:4000/health`.

### Frontend
```bash
cd frontend
cp .env.example .env
# Заполните VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL=http://localhost:4000
npm install
npm run dev
```
Приложение откроется на `http://localhost:5173`.

---

## 3. Деплой на Railway (Backend + Telegram Webhook)
1. Создайте проект на [Railway](https://railway.app) и подключите папку `backend/` (Root Directory: `backend`).
2. Добавьте переменные окружения из `backend/.env.example`:
   - `PORT=4000` (или автоматически от Railway)
   - `FRONTEND_URL=https://your-frontend.vercel.app`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`
   - `PUBLIC_BACKEND_URL=https://your-backend.up.railway.app`
3. После деплоя зарегистрируйте Webhook в Telegram (через админ-панель во вкладке **Telegram Webhook** или запросом):
   ```bash
   curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url":"https://your-backend.up.railway.app/api/telegram/webhook","secret_token":"<TELEGRAM_WEBHOOK_SECRET>"}'
   ```

## 4. Деплой Frontend на Vercel
1. Импортируйте репозиторий в [Vercel](https://vercel.com), укажите Root Directory: `frontend`.
2. Добавьте переменные окружения:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL=https://your-backend.up.railway.app`
3. Деплой выполнится автоматически (SPA роутинг настроен в `frontend/vercel.json`).
