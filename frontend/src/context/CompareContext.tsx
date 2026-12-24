import React, { createContext, useContext, useEffect, useState } from 'react';
import { Product } from '../types';

interface CompareContextValue {
  compareItems: Product[];
  isCompared: (productId: string) => boolean;
  toggleCompare: (product: Product) => { ok: boolean; message?: string };
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
}

const COMPARE_KEY = 'gamezone_compare_v1';
const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [compareItems, setCompareItems] = useState<Product[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY);
      return raw ? (JSON.parse(raw) as Product[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareItems));
    } catch {
      // ignore
    }
  }, [compareItems]);

  const isCompared = (productId: string) => compareItems.some((p) => p.id === productId);

  const toggleCompare = (product: Product) => {
    const exists = isCompared(product.id);
    if (exists) {
      setCompareItems((prev) => prev.filter((p) => p.id !== product.id));
      return { ok: true, message: 'Удалено из сравнения' };
    }
    if (compareItems.length >= 3) {
      return { ok: false, message: 'Можно сравнивать максимум 3 товара' };
    }
    setCompareItems((prev) => [...prev, product]);
    return { ok: true, message: 'Добавлено к сравнению' };
  };

  const removeFromCompare = (productId: string) => {
    setCompareItems((prev) => prev.filter((p) => p.id !== productId));
  };

  const clearCompare = () => setCompareItems([]);

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        isCompared,
        toggleCompare,
        removeFromCompare,
        clearCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
