import { Router, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth';
import { clearBackendCache } from '../lib/memoryCache';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.use(requireAuth, requireAdmin);

router.get('/stats', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const [
      { count: productsCount },
      { count: ordersCount },
      { count: usersCount },
      { data: ordersData },
    ] = await Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('total_amount, order_status'),
    ]);

    const revenue = (ordersData || [])
      .filter((o) => o.order_status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    const pendingOrders = (ordersData || []).filter((o) => o.order_status === 'new').length;

    res.json({
      stats: {
        productsCount: productsCount || 0,
        ordersCount: ordersCount || 0,
        usersCount: usersCount || 0,
        revenue,
        pendingOrders,
      },
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/products', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(id, name, slug)')
      .order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.json({ products: data || [] });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

const productSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2),
  description: z.string().default(''),
  price: z.number().int().min(0),
  old_price: z.number().int().min(0).nullable().optional(),
  brand: z.string().trim().min(1),
  category_id: z.string().uuid(),
  image_url: z.string().url(),
  stock: z.number().int().min(0),
  specifications: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  gallery_images: z.array(z.string().url()).optional(),
});

router.post('/products', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректные данные товара' });
      return;
    }

    const { gallery_images, ...productData } = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: product, error } = await supabase
      .from('products')
      .insert(productData)
      .select('*, categories(id, name, slug)')
      .single();

    if (error || !product) {
      res.status(400).json({ error: error?.message || 'Ошибка создания товара' });
      return;
    }

    if (gallery_images && gallery_images.length > 0) {
      await supabase.from('product_images').insert(
        gallery_images.map((url, idx) => ({
          product_id: product.id,
          image_url: url,
          sort_order: idx + 1,
        }))
      );
    }

    clearBackendCache('products:');
    res.status(201).json({ product });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/products/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = productSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректные данные товара' });
      return;
    }

    const { gallery_images, ...productData } = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: product, error } = await supabase
      .from('products')
      .update(productData)
      .eq('id', req.params.id)
      .select('*, categories(id, name, slug)')
      .single();

    if (error || !product) {
      res.status(400).json({ error: error?.message || 'Ошибка обновления товара' });
      return;
    }

    if (gallery_images) {
      await supabase.from('product_images').delete().eq('product_id', product.id);
      if (gallery_images.length > 0) {
        await supabase.from('product_images').insert(
          gallery_images.map((url, idx) => ({
            product_id: product.id,
            image_url: url,
            sort_order: idx + 1,
          }))
        );
      }
    }

    clearBackendCache('products:');
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/products/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('products').delete().eq('id', req.params.id);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    clearBackendCache('products:');
    clearBackendCache('categories:');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/upload', upload.single('file'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Файл не загружен' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const ext = req.file.originalname.split('.').pop() || 'png';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from('product-images')
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadErr) {
      res.status(500).json({ error: uploadErr.message });
      return;
    }

    const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(fileName);
    res.json({ url: urlData.publicUrl });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/orders', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.json({ orders: data || [] });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

const updateOrderSchema = z.object({
  order_status: z.enum(['new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']).optional(),
  payment_status: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
});

router.patch('/orders/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = updateOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Некорректные статусы заказа' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data: order, error } = await supabase
      .from('orders')
      .update(parsed.data)
      .eq('id', req.params.id)
      .select('*, order_items(*)')
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/categories', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2),
      slug: z.string().trim().min(2),
      image_url: z.string().url().optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Некорректные данные категории' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('categories')
      .insert(parsed.data)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    clearBackendCache('categories:');
    res.status(201).json({ category: data });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/categories/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('categories').delete().eq('id', req.params.id);
    if (error) {
      res.status(400).json({
        error: 'Нельзя удалить категорию, в которой есть товары. Сначала переместите или удалите товары.',
      });
      return;
    }
    clearBackendCache('products:');
    clearBackendCache('categories:');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
