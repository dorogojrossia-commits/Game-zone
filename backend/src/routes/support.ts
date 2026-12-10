import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase';
import { sendSupportNotification } from '../services/telegram';

const router = Router();

const supportSchema = z.object({
  name: z.string().trim().min(2, 'Укажите ваше имя').max(100),
  phone: z.string().trim().min(7, 'Укажите номер телефона').max(30),
  email: z.string().trim().email('Некорректный email').optional().or(z.literal('')),
  subject: z.string().trim().min(2).max(150).optional(),
  message: z.string().trim().min(5, 'Опишите ваш вопрос подробнее').max(2000),
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = supportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректные данные' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const payload = {
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      subject: parsed.data.subject || 'Обращение с сайта GameZone',
      message: parsed.data.message,
    };

    const { data, error } = await supabase
      .from('support_messages')
      .insert(payload)
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    sendSupportNotification(payload).catch((err) => {
      console.error('[Telegram] Ошибка уведомления поддержки:', err);
    });

    res.status(201).json({ message: data });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
