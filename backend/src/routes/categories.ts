import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';
import { getBackendCache, setBackendCache } from '../lib/memoryCache';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const cached = getBackendCache<{ categories: unknown[] }>('categories:all');
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
      res.json(cached);
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const payload = { categories: data || [] };
    setBackendCache('categories:all', payload, 120_000);
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
