import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { clearBackendCache, getBackendCache, setBackendCache } from '../lib/memoryCache';

const router = Router();

router.get('/brands', async (_req: Request, res: Response) => {
  try {
    const cached = getBackendCache<{ brands: string[] }>('products:brands');
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
      res.json(cached);
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('products')
      .select('brand')
      .eq('is_active', true);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const brands = Array.from(new Set((data || []).map((item) => item.brand))).sort();
    const payload = { brands };
    setBackendCache('products:brands', payload, 120_000);
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/reviews/recent', async (_req: Request, res: Response) => {
  try {
    const cached = getBackendCache<{ reviews: unknown[] }>('products:reviews:recent');
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      res.json(cached);
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('reviews')
      .select('id, product_id, author_name, rating, comment, created_at, products(name, slug)')
      .order('created_at', { ascending: false })
      .limit(6);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const payload = { reviews: data || [] };
    setBackendCache('products:reviews:recent', payload, 60_000);
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const cacheKey = `products:list:${req.originalUrl}`;
    const cached = getBackendCache<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
      res.json(cached);
      return;
    }

    const supabase = getSupabaseAdmin();

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const brand = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const featured = req.query.featured === 'true';
    const discount = req.query.discount === 'true';
    const inStock = req.query.inStock === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popular';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));
    const offset = (page - 1) * limit;

    let categoryIdFilter: string | null = null;
    if (category) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(category);
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq(isUuid ? 'id' : 'slug', category)
        .maybeSingle();

      if (!cat) {
        res.json({ products: [], total: 0, page, limit, totalPages: 0 });
        return;
      }
      categoryIdFilter = cat.id;
    }

    let query = supabase
      .from('products')
      .select('*, categories(id, name, slug)', { count: 'exact' })
      .eq('is_active', true);

    if (search) {
      const { data: matchingCats } = await supabase
        .from('categories')
        .select('id')
        .ilike('name', `%${search}%`);
      const catIds = (matchingCats || []).map((c) => c.id);
      if (catIds.length > 0) {
        query = query.or(
          `name.ilike.%${search}%,brand.ilike.%${search}%,description.ilike.%${search}%,category_id.in.(${catIds.join(',')})`
        );
      } else {
        query = query.or(`name.ilike.%${search}%,brand.ilike.%${search}%,description.ilike.%${search}%`);
      }
    }
    if (categoryIdFilter) {
      query = query.eq('category_id', categoryIdFilter);
    }
    if (brand) {
      query = query.eq('brand', brand);
    }
    if (typeof minPrice === 'number' && !Number.isNaN(minPrice)) {
      query = query.gte('price', minPrice);
    }
    if (typeof maxPrice === 'number' && !Number.isNaN(maxPrice)) {
      query = query.lte('price', maxPrice);
    }
    if (featured) {
      query = query.eq('is_featured', true);
    }
    if (discount) {
      query = query.not('old_price', 'is', null);
    }
    if (inStock) {
      query = query.gt('stock', 0);
    }

    switch (sort) {
      case 'price_asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false });
        break;
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'popular':
      default:
        query = query
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false });
        break;
    }

    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const total = count || 0;
    const payload = {
      products: data || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
    setBackendCache(cacheKey, payload, 60_000);
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/:slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const cacheKey = `products:detail:${slug}`;
    const cached = getBackendCache<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
      res.json(cached);
      return;
    }

    const supabase = getSupabaseAdmin();

    const { data: product, error } = await supabase
      .from('products')
      .select('*, categories(id, name, slug)')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    if (!product) {
      res.status(404).json({ error: 'Товар не найден' });
      return;
    }

    const [{ data: images }, { data: reviews }, { data: related }] = await Promise.all([
      supabase
        .from('product_images')
        .select('*')
        .eq('product_id', product.id)
        .order('sort_order', { ascending: true }),
      supabase
        .from('reviews')
        .select('*')
        .eq('product_id', product.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('products')
        .select('*, categories(id, name, slug)')
        .eq('category_id', product.category_id)
        .eq('is_active', true)
        .neq('id', product.id)
        .limit(4),
    ]);

    const payload = {
      product,
      images: images || [],
      reviews: reviews || [],
      related: related || [],
    };
    setBackendCache(cacheKey, payload, 60_000);
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, 'Отзыв должен содержать минимум 3 символа').max(1000),
  author_name: z.string().trim().min(2).max(80).optional(),
});

router.post('/:id/reviews', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Некорректные данные' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const { id } = req.params;

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', req.user!.id)
      .maybeSingle();

    const authorName =
      parsed.data.author_name ||
      profile?.full_name ||
      profile?.email?.split('@')[0] ||
      'Покупатель';

    const { data: review, error } = await supabase
      .from('reviews')
      .insert({
        product_id: id,
        user_id: req.user!.id,
        author_name: authorName,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    clearBackendCache('products:detail:');
    res.status(201).json({ review });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
