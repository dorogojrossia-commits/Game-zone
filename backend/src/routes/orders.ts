import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { sendOrderNotification } from '../services/telegram';
import { clearBackendCache } from '../lib/memoryCache';

const router = Router();

const FREE_DELIVERY_THRESHOLD = 2_000_000;
const STANDARD_DELIVERY_FEE = 35_000;

function calcDeliveryFee(subtotalAfterDiscount: number): number {
  return subtotalAfterDiscount >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
}

const promoValidateSchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.number().min(0),
});

router.post('/validate-promo', async (req: Request, res: Response) => {
  try {
    const parsed = promoValidateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Введите корректный промокод' });
      return;
    }

    const code = parsed.data.code.toUpperCase();
    const supabase = getSupabaseAdmin();
    const { data: promo, error } = await supabase
      .from('promo_codes')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      res.status(400).json({ error: 'Промокод не найден или функция ещё не активирована' });
      return;
    }

    if (!promo) {
      res.status(404).json({ error: 'Промокод не найден или неактивен' });
      return;
    }

    if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
      res.status(400).json({ error: 'Срок действия промокода истёк' });
      return;
    }

    if (parsed.data.subtotal < Number(promo.min_order_amount || 0)) {
      res.status(400).json({
        error: `Минимальная сумма заказа для этого промокода: ${new Intl.NumberFormat('ru-RU').format(
          promo.min_order_amount
        )} UZS`,
      });
      return;
    }

    const discountAmount = Math.round((parsed.data.subtotal * promo.discount_percent) / 100);
    res.json({
      promo: {
        code: promo.code,
        discount_percent: promo.discount_percent,
        discount_amount: discountAmount,
      },
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2, 'Укажите имя покупателя').max(120),
  phone: z.string().trim().min(7, 'Укажите корректный номер телефона').max(30),
  delivery_address: z.string().trim().min(5, 'Укажите адрес доставки').max(500),
  comment: z.string().trim().max(500).optional().nullable(),
  payment_method: z.enum(['cash', 'click', 'payme', 'card']),
  promo_code: z.string().trim().max(40).optional().nullable(),
  idempotency_key: z.string().trim().max(120).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, 'Корзина пуста'),
});

router.post('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректные данные заказа' });
      return;
    }

    const {
      customer_name,
      phone,
      delivery_address,
      comment,
      payment_method,
      promo_code,
      idempotency_key,
      items,
    } = parsed.data;
    const supabase = getSupabaseAdmin();

    // Prevent duplicate order creation on double submit
    if (idempotency_key) {
      const { data: existingOrder } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('idempotency_key', idempotency_key)
        .maybeSingle();

      if (existingOrder) {
        res.status(200).json({
          order: existingOrder,
          items: existingOrder.order_items || [],
          duplicate: true,
        });
        return;
      }
    }

    const productIds = items.map((i) => i.product_id);
    const { data: dbProducts, error: productsErr } = await supabase
      .from('products')
      .select('id, name, price, stock, is_active')
      .in('id', productIds);

    if (productsErr) {
      res.status(500).json({ error: productsErr.message });
      return;
    }

    const productMap = new Map((dbProducts || []).map((p) => [p.id, p]));
    let subtotal = 0;

    const validatedItems: Array<{
      product_id: string;
      product_name: string;
      quantity: number;
      unit_price: number;
      new_stock: number;
    }> = [];

    for (const item of items) {
      const product = productMap.get(item.product_id);
      if (!product || !product.is_active) {
        res.status(400).json({ error: 'Один из выбранных товаров больше не доступен' });
        return;
      }
      if (product.stock < item.quantity) {
        res.status(400).json({
          error: `Недостаточно товара "${product.name}" на складе (доступно: ${product.stock} шт.)`,
        });
        return;
      }
      subtotal += Number(product.price) * item.quantity;
      validatedItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        unit_price: Number(product.price),
        new_stock: product.stock - item.quantity,
      });
    }

    // Server-side promo validation
    let appliedPromoCode: string | null = null;
    let discountAmount = 0;
    if (promo_code) {
      const normalized = promo_code.toUpperCase();
      const { data: promo } = await supabase
        .from('promo_codes')
        .select('*')
        .eq('code', normalized)
        .eq('is_active', true)
        .maybeSingle();

      if (
        promo &&
        (!promo.expires_at || new Date(promo.expires_at) >= new Date()) &&
        subtotal >= Number(promo.min_order_amount || 0)
      ) {
        appliedPromoCode = promo.code;
        discountAmount = Math.round((subtotal * promo.discount_percent) / 100);
        await supabase
          .from('promo_codes')
          .update({ usage_count: (promo.usage_count || 0) + 1 })
          .eq('id', promo.id);
      }
    }

    const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
    const deliveryFee = calcDeliveryFee(subtotalAfterDiscount);
    const totalAmount = subtotalAfterDiscount + deliveryFee;

    const insertPayload: Record<string, unknown> = {
      user_id: req.user?.id || null,
      customer_name,
      phone,
      delivery_address,
      comment: comment || null,
      total_amount: totalAmount,
      payment_method,
      payment_status: 'pending',
      order_status: 'new',
      promo_code: appliedPromoCode,
      discount_amount: discountAmount,
      delivery_fee: deliveryFee,
      idempotency_key: idempotency_key || null,
    };

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert(insertPayload)
      .select()
      .single();

    if (orderErr || !order) {
      res.status(500).json({ error: orderErr?.message || 'Ошибка создания заказа' });
      return;
    }

    const { error: itemsErr } = await supabase.from('order_items').insert(
      validatedItems.map((vi) => ({
        order_id: order.id,
        product_id: vi.product_id,
        product_name: vi.product_name,
        quantity: vi.quantity,
        unit_price: vi.unit_price,
      }))
    );

    if (itemsErr) {
      res.status(500).json({ error: itemsErr.message });
      return;
    }

    // Decrement product stock
    await Promise.all(
      validatedItems.map((vi) =>
        supabase.from('products').update({ stock: vi.new_stock }).eq('id', vi.product_id)
      )
    );
    clearBackendCache('products:');

    // Award loyalty bonus points (1 point per 10,000 UZS)
    if (req.user?.id) {
      const earnedPoints = Math.floor(totalAmount / 10_000);
      if (earnedPoints > 0) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('bonus_points')
          .eq('id', req.user.id)
          .maybeSingle();
        if (prof) {
          await supabase
            .from('profiles')
            .update({ bonus_points: Number(prof.bonus_points || 0) + earnedPoints })
            .eq('id', req.user.id);
        }
      }
    }

    sendOrderNotification(order, validatedItems).catch((err) => {
      console.error('[Telegram] Ошибка отправки уведомления о заказе:', err);
    });

    res.status(201).json({ order, items: validatedItems });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/my', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: orders, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', req.user!.id)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.json({ orders: orders || [] });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/track', async (req: Request, res: Response) => {
  try {
    const idQuery = typeof req.query.id === 'string' ? req.query.id.trim().replace(/^#/, '') : '';
    const phoneQuery = typeof req.query.phone === 'string' ? req.query.phone.replace(/\D/g, '') : '';

    if (idQuery.length < 6 || phoneQuery.length < 4) {
      res.status(400).json({ error: 'Укажите минимум 6 символов номера заказа и последние 4 цифры телефона' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data: orders, error } = await supabase
      .from('orders')
      .select('id, customer_name, delivery_address, total_amount, discount_amount, delivery_fee, payment_method, payment_status, order_status, created_at, phone, order_items(*)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const matched = (orders || []).find((o) => {
      const orderDigits = (o.phone || '').replace(/\D/g, '');
      const idMatch = o.id.toLowerCase().startsWith(idQuery.toLowerCase());
      const phoneMatch = orderDigits.endsWith(phoneQuery.slice(-4));
      return idMatch && phoneMatch;
    });

    if (!matched) {
      res.status(404).json({ error: 'Заказ с такими данными не найден' });
      return;
    }

    const { phone: _maskedPhone, ...safeOrder } = matched;
    res.json({ order: safeOrder });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
