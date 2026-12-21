import { Router, Response } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { sendOrderNotification } from '../services/telegram';
import { clearBackendCache } from '../lib/memoryCache';

const router = Router();

const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2, 'Укажите имя покупателя').max(120),
  phone: z.string().trim().min(7, 'Укажите корректный номер телефона').max(30),
  delivery_address: z.string().trim().min(5, 'Укажите адрес доставки').max(500),
  comment: z.string().trim().max(500).optional().nullable(),
  payment_method: z.enum(['cash', 'click', 'payme', 'card']),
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

    const { customer_name, phone, delivery_address, comment, payment_method, items } = parsed.data;
    const supabase = getSupabaseAdmin();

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
    let totalAmount = 0;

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
      totalAmount += Number(product.price) * item.quantity;
      validatedItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        unit_price: Number(product.price),
        new_stock: product.stock - item.quantity,
      });
    }

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        user_id: req.user?.id || null,
        customer_name,
        phone,
        delivery_address,
        comment: comment || null,
        total_amount: totalAmount,
        payment_method,
        payment_status: 'pending',
        order_status: 'new',
      })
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

    // Send Telegram notification asynchronously (non-blocking for response)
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

export default router;
