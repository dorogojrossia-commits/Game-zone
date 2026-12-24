import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useFavorites } from '../context/FavoritesContext';
import { useCart } from '../context/CartContext';
import { supabase } from '../lib/supabase';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

export function FavoritesPage() {
  const { favoriteIds } = useFavorites();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedAll, setAddedAll] = useState(false);

  useEffect(() => {
    if (favoriteIds.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    (async () => {
      try {
        const { data } = await supabase
          .from('products')
          .select('*, categories(id, name, slug)')
          .in('id', favoriteIds)
          .eq('is_active', true);
        setProducts((data as Product[]) || []);
      } finally {
        setLoading(false);
      }
    })();
  }, [favoriteIds]);

  const handleAddAllToCart = () => {
    products.forEach((p) => {
      if (p.stock > 0) addToCart(p, 1);
    });
    setAddedAll(true);
    setTimeout(() => setAddedAll(false), 2000);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Heart className="h-7 w-7 text-rose-400" />
          <div>
            <h1 className="text-3xl font-extrabold text-white">Избранные товары</h1>
            <p className="text-sm text-zinc-400">
              Сохранённые девайсы ({products.length})
            </p>
          </div>
        </div>
        {products.length > 0 && (
          <button type="button" onClick={handleAddAllToCart} className="gz-btn-primary">
            <ShoppingCart className="h-4 w-4" />
            {addedAll ? 'Добавлено в корзину!' : 'Добавить всё в корзину'}
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="gz-card h-80 animate-pulse bg-white/[0.03]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="gz-card p-12 text-center space-y-4">
          <p className="text-lg font-semibold text-white">Список избранного пуст</p>
          <p className="text-sm text-zinc-400">
            Нажмите на иконку сердца в карточке товара, чтобы сохранить его здесь.
          </p>
          <Link to="/catalog" className="gz-btn-primary">
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
