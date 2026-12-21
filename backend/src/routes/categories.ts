import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../config/supabase';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    res.json({ categories: data || [] });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
