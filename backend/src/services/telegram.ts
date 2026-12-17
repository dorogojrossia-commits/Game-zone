import { env } from '../config/env';
import { getSupabaseAdmin } from '../config/supabase';

const TELEGRAM_API_BASE = 'https://api.telegram.org';
const DEFAULT_STORE_URL = 'https://game-zone-frontend-one.vercel.app';

interface TelegramMessage {
  message_id: number;
  chat: { id: number; type: string };
  from?: { id: number; first_name?: string; username?: string };
  text?: string;
}

interface TelegramCallbackQuery {
  id: string;
  from: { id: number; first_name?: string; username?: string };
  message?: TelegramMessage;
  data?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

function getStoreUrl(): string {
  const url = env.frontendUrl?.trim();
  if (!url || url === '*') return DEFAULT_STORE_URL;
  return url.replace(/\/+$/, '');
}

function formatUZS(amount: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(amount)} UZS`;
}

async function callTelegramApi(method: string, payload: Record<string, unknown>): Promise<unknown> {
  if (!env.telegramBotToken) {
    console.warn(`[Telegram] Пропуск ${method}: TELEGRAM_BOT_TOKEN не задан`);
    return null;
  }

  const res = await fetch(`${TELEGRAM_API_BASE}/bot${env.telegramBotToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as { ok: boolean; description?: string; result?: unknown };
  if (!data.ok) {
    console.error(`[Telegram] Ошибка ${method}:`, data.description);
  }
  return data;
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  extra: Record<string, unknown> = {}
): Promise<void> {
  await callTelegramApi('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    ...extra,
  });
}

export async function setTelegramWebhook(webhookUrl: string): Promise<unknown> {
  const payload: Record<string, unknown> = {
    url: webhookUrl,
    allowed_updates: ['message', 'callback_query'],
  };
  if (env.telegramWebhookSecret) {
    payload.secret_token = env.telegramWebhookSecret;
  }
  return callTelegramApi('setWebhook', payload);
}

function getMainMenuKeyboard(storeUrl: string) {
  return {
    inline_keyboard: [
      [{ text: '🌐 Открыть магазин GameZone', url: storeUrl }],
      [
        { text: '🔥 Популярные товары', callback_data: 'menu:featured' },
        { text: '📂 Категории', callback_data: 'menu:categories' },
      ],
      [
        { text: '🛒 Каталог', url: `${storeUrl}/catalog` },
        { text: '📞 Контакты', url: `${storeUrl}/contacts` },
      ],
    ],
  };
}

export async function sendOrderNotification(
  order: {
    id: string;
    customer_name: string;
    phone: string;
    delivery_address: string;
    comment?: string | null;
    total_amount: number;
    payment_method: string;
    order_status: string;
  },
  items: Array<{ product_name: string; quantity: number; unit_price: number }>
): Promise<void> {
  if (!env.telegramAdminChatId) return;

  const paymentLabels: Record<string, string> = {
    cash: 'Наличные при получении',
    click: 'Click',
    payme: 'Payme',
    card: 'Карта Uzcard / Humo',
  };

  const itemsList = items
    .map(
      (item, idx) =>
        `${idx + 1}. <b>${escapeHtml(item.product_name)}</b> × ${item.quantity} — ${formatUZS(
          item.unit_price * item.quantity
        )}`
    )
    .join('\n');

  const text = [
    `🛒 <b>Новый заказ GameZone!</b>`,
    `🆔 <code>${order.id.slice(0, 8)}</code>`,
    ``,
    `👤 <b>Покупатель:</b> ${escapeHtml(order.customer_name)}`,
    `📞 <b>Телефон:</b> ${escapeHtml(order.phone)}`,
    `📍 <b>Адрес:</b> ${escapeHtml(order.delivery_address)}`,
    `💳 <b>Оплата:</b> ${paymentLabels[order.payment_method] || order.payment_method}`,
    order.comment ? `💬 <b>Комментарий:</b> ${escapeHtml(order.comment)}` : '',
    ``,
    `📦 <b>Товары:</b>`,
    itemsList,
    ``,
    `💰 <b>Итого:</b> <b>${formatUZS(order.total_amount)}</b>`,
  ]
    .filter(Boolean)
    .join('\n');

  await sendTelegramMessage(env.telegramAdminChatId, text, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✅ Подтвердить', callback_data: `order_status:${order.id}:confirmed` },
          { text: '🚚 В доставке', callback_data: `order_status:${order.id}:shipped` },
        ],
        [
          { text: '🏁 Доставлен', callback_data: `order_status:${order.id}:delivered` },
          { text: '❌ Отменить', callback_data: `order_status:${order.id}:cancelled` },
        ],
      ],
    },
  });
}

export async function sendSupportNotification(msg: {
  name: string;
  phone: string;
  email?: string | null;
  subject: string;
  message: string;
}): Promise<void> {
  if (!env.telegramAdminChatId) return;

  const text = [
    `📩 <b>Новое обращение в поддержку GameZone</b>`,
    ``,
    `👤 <b>Имя:</b> ${escapeHtml(msg.name)}`,
    `📞 <b>Телефон:</b> ${escapeHtml(msg.phone)}`,
    msg.email ? `✉️ <b>Email:</b> ${escapeHtml(msg.email)}` : '',
    `📌 <b>Тема:</b> ${escapeHtml(msg.subject)}`,
    `📝 <b>Сообщение:</b>\n${escapeHtml(msg.message)}`,
  ]
    .filter(Boolean)
    .join('\n');

  await sendTelegramMessage(env.telegramAdminChatId, text);
}

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  if (update.callback_query) {
    await handleCallbackQuery(update.callback_query);
    return;
  }

  const message = update.message;
  if (!message || !message.text) return;

  const chatId = message.chat.id;
  const text = message.text.trim();
  const isAdminChat = String(chatId) === String(env.telegramAdminChatId);
  const storeUrl = getStoreUrl();

  if (text.startsWith('/start') || text.startsWith('/menu') || text.startsWith('/shop')) {
    await sendTelegramMessage(
      chatId,
      [
        `🎮 <b>Добро пожаловать в GameZone!</b>`,
        ``,
        `Премиальные игровые мышки, клавиатуры, наушники, мониторы и комплектующие в Узбекистане.`,
        `Нажмите кнопку ниже, чтобы открыть сайт, посмотреть каталог или выбрать товары прямо здесь.`,
        isAdminChat
          ? `\n🔐 <b>Режим администратора активен:</b>\n/orders — последние заказы\n/stats — статистика магазина`
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
      { reply_markup: getMainMenuKeyboard(storeUrl) }
    );
    return;
  }

  if (text.startsWith('/catalog')) {
    await sendFeaturedProducts(chatId, storeUrl);
    return;
  }

  if (text.startsWith('/orders') && isAdminChat) {
    const supabase = getSupabaseAdmin();
    const { data: orders, error } = await supabase
      .from('orders')
      .select('id, customer_name, phone, total_amount, order_status, created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    if (error || !orders?.length) {
      await sendTelegramMessage(chatId, '📭 Заказов пока нет.');
      return;
    }

    const lines = orders.map(
      (o) =>
        `• <code>${o.id.slice(0, 8)}</code> | ${escapeHtml(o.customer_name)} | ${formatUZS(
          o.total_amount
        )} | Статус: <b>${o.order_status}</b>`
    );

    await sendTelegramMessage(chatId, `📋 <b>Последние 5 заказов:</b>\n\n${lines.join('\n')}`);
    return;
  }

  if (text.startsWith('/stats') && isAdminChat) {
    const supabase = getSupabaseAdmin();
    const [{ count: productsCount }, { count: ordersCount }, { data: revenueRows }] =
      await Promise.all([
        supabase.from('products').select('id', { count: 'exact', head: true }),
        supabase.from('orders').select('id', { count: 'exact', head: true }),
        supabase.from('orders').select('total_amount').neq('order_status', 'cancelled'),
      ]);

    const totalRevenue = (revenueRows || []).reduce(
      (acc, r) => acc + Number(r.total_amount || 0),
      0
    );

    await sendTelegramMessage(
      chatId,
      [
        `📊 <b>Статистика GameZone</b>`,
        ``,
        `📦 Товаров в каталоге: <b>${productsCount ?? 0}</b>`,
        `🛒 Всего заказов: <b>${ordersCount ?? 0}</b>`,
        `💰 Сумма активных заказов: <b>${formatUZS(totalRevenue)}</b>`,
      ].join('\n')
    );
    return;
  }

  // Search products by user text query
  const supabase = getSupabaseAdmin();
  const { data: found } = await supabase
    .from('products')
    .select('name, slug, price, brand, stock')
    .eq('is_active', true)
    .or(`name.ilike.%${text}%,brand.ilike.%${text}%`)
    .limit(5);

  if (found && found.length > 0) {
    const lines = found.map(
      (p, i) =>
        `${i + 1}. <b>${escapeHtml(p.name)}</b> — ${formatUZS(p.price)} (${
          p.stock > 0 ? 'в наличии' : 'нет'
        })\n👉 ${storeUrl}/product/${p.slug}`
    );
    await sendTelegramMessage(
      chatId,
      `🔍 <b>Найдено по запросу «${escapeHtml(text)}»:</b>\n\n${lines.join('\n\n')}`,
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '🔎 Смотреть всё на сайте', url: `${storeUrl}/catalog?search=${encodeURIComponent(text)}` }],
          ],
        },
      }
    );
    return;
  }

  await sendTelegramMessage(
    chatId,
    `Напишите название товара (например: <code>Logitech</code>, <code>Razer</code>, <code>Wooting</code>) или откройте наш магазин на сайте:`,
    { reply_markup: getMainMenuKeyboard(storeUrl) }
  );
}

async function sendFeaturedProducts(chatId: number, storeUrl: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { data: products } = await supabase
    .from('products')
    .select('name, slug, price, stock')
    .eq('is_active', true)
    .eq('is_featured', true)
    .limit(5);

  if (!products || products.length === 0) {
    await sendTelegramMessage(chatId, `Каталог доступен на сайте: ${storeUrl}/catalog`);
    return;
  }

  const lines = products.map(
    (p, i) =>
      `${i + 1}. <b>${escapeHtml(p.name)}</b> — ${formatUZS(p.price)}\n👉 ${storeUrl}/product/${p.slug}`
  );

  await sendTelegramMessage(
    chatId,
    `🔥 <b>Популярные товары GameZone:</b>\n\n${lines.join('\n\n')}`,
    {
      reply_markup: {
        inline_keyboard: [[{ text: '🛒 Открыть весь каталог', url: `${storeUrl}/catalog` }]],
      },
    }
  );
}

async function sendCategoriesMenu(chatId: number, storeUrl: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { data: categories } = await supabase
    .from('categories')
    .select('name, slug')
    .order('name', { ascending: true });

  if (!categories || categories.length === 0) {
    await sendTelegramMessage(chatId, `Категории на сайте: ${storeUrl}/categories`);
    return;
  }

  const buttons = categories.map((c) => [
    { text: c.name, url: `${storeUrl}/catalog?category=${c.slug}` },
  ]);

  await sendTelegramMessage(chatId, `📂 <b>Выберите категорию на сайте:</b>`, {
    reply_markup: { inline_keyboard: buttons },
  });
}

async function handleCallbackQuery(query: TelegramCallbackQuery): Promise<void> {
  const data = query.data || '';
  const storeUrl = getStoreUrl();

  if (data === 'menu:featured' && query.message) {
    await callTelegramApi('answerCallbackQuery', { callback_query_id: query.id });
    await sendFeaturedProducts(query.message.chat.id, storeUrl);
    return;
  }

  if (data === 'menu:categories' && query.message) {
    await callTelegramApi('answerCallbackQuery', { callback_query_id: query.id });
    await sendCategoriesMenu(query.message.chat.id, storeUrl);
    return;
  }

  if (!data.startsWith('order_status:')) {
    await callTelegramApi('answerCallbackQuery', { callback_query_id: query.id });
    return;
  }

  const isAdminChat =
    query.message && String(query.message.chat.id) === String(env.telegramAdminChatId);
  if (!isAdminChat) {
    await callTelegramApi('answerCallbackQuery', {
      callback_query_id: query.id,
      text: 'Недостаточно прав',
      show_alert: true,
    });
    return;
  }

  const [, orderId, newStatus] = data.split(':');
  const allowedStatuses = ['confirmed', 'shipped', 'delivered', 'cancelled'];
  if (!orderId || !allowedStatuses.includes(newStatus)) {
    await callTelegramApi('answerCallbackQuery', { callback_query_id: query.id });
    return;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('orders')
    .update({ order_status: newStatus })
    .eq('id', orderId);

  if (error) {
    await callTelegramApi('answerCallbackQuery', {
      callback_query_id: query.id,
      text: 'Ошибка обновления статуса',
      show_alert: true,
    });
    return;
  }

  const statusLabels: Record<string, string> = {
    confirmed: '✅ Подтверждён',
    shipped: '🚚 В доставке',
    delivered: '🏁 Доставлен',
    cancelled: '❌ Отменён',
  };

  await callTelegramApi('answerCallbackQuery', {
    callback_query_id: query.id,
    text: `Статус обновлён: ${statusLabels[newStatus]}`,
  });

  if (query.message) {
    await sendTelegramMessage(
      query.message.chat.id,
      `🔄 Статус заказа <code>${orderId.slice(0, 8)}</code> изменён на: <b>${statusLabels[newStatus]}</b>`
    );
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
