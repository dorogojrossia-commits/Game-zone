import { Router, Request, Response } from 'express';
import { env } from '../config/env';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { handleTelegramUpdate, setTelegramWebhook, TelegramUpdate } from '../services/telegram';

const router = Router();

// Telegram Webhook Endpoint (NO polling / NO getUpdates)
router.post('/webhook', async (req: Request, res: Response) => {
  if (env.telegramWebhookSecret) {
    const secretHeader = req.headers['x-telegram-bot-api-secret-token'];
    if (secretHeader !== env.telegramWebhookSecret) {
      res.status(401).json({ error: 'Invalid Telegram webhook secret' });
      return;
    }
  }

  // Acknowledge immediately to Telegram
  res.status(200).json({ ok: true });

  const update = req.body as TelegramUpdate;
  if (update && typeof update.update_id === 'number') {
    handleTelegramUpdate(update).catch((err) => {
      console.error('[Telegram] Ошибка обработки webhook update:', err);
    });
  }
});

// Admin-only endpoint to register webhook URL with Telegram
router.post('/set-webhook', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const baseUrl = (req.body?.url as string) || env.publicBackendUrl;
    if (!baseUrl) {
      res.status(400).json({ error: 'Укажите PUBLIC_BACKEND_URL или передайте url в теле запроса' });
      return;
    }

    const webhookUrl = baseUrl.endsWith('/api/telegram/webhook')
      ? baseUrl
      : `${baseUrl.replace(/\/+$/, '')}/api/telegram/webhook`;

    const result = await setTelegramWebhook(webhookUrl);
    res.json({ webhookUrl, result });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
