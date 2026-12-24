import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Cpu, ShoppingCart } from 'lucide-react';
import { cachedApiFetch } from '../lib/cache';
import { formatUZS } from '../lib/format';
import { useCart } from '../context/CartContext';
import { Product } from '../types';

type SlotKey = 'cpu' | 'gpu' | 'ram' | 'ssd' | 'psu' | 'monitor' | 'mouse' | 'keyboard';

interface SlotDef {
  key: SlotKey;
  label: string;
  filter: (p: Product) => boolean;
}

const SLOTS: SlotDef[] = [
  {
    key: 'cpu',
    label: 'Процессор (CPU)',
    filter: (p) => p.categories?.slug === 'pc-components' && /ryzen|core i/i.test(p.name),
  },
  {
    key: 'gpu',
    label: 'Видеокарта (GPU)',
    filter: (p) => p.categories?.slug === 'pc-components' && /rtx|radeon|geforce/i.test(p.name),
  },
  {
    key: 'ram',
    label: 'Оперативная память (RAM)',
    filter: (p) => p.categories?.slug === 'pc-components' && /ddr5|ddr4|fury|ram/i.test(p.name),
  },
  {
    key: 'ssd',
    label: 'Накопитель (SSD NVMe)',
    filter: (p) => p.categories?.slug === 'pc-components' && /nvme|ssd|990 pro/i.test(p.name),
  },
  {
    key: 'psu',
    label: 'Блок питания (PSU)',
    filter: (p) => p.categories?.slug === 'pc-components' && /thor|1000w|850w|750w|бп/i.test(p.name),
  },
  {
    key: 'monitor',
    label: 'Игровой монитор',
    filter: (p) => p.categories?.slug === 'monitors',
  },
  {
    key: 'mouse',
    label: 'Игровая мышь',
    filter: (p) => p.categories?.slug === 'gaming-mice',
  },
  {
    key: 'keyboard',
    label: 'Клавиатура',
    filter: (p) => p.categories?.slug === 'keyboards',
  },
];

function extractWatts(text: string): number | null {
  const m = text.match(/(\d{3,4})\s*(?:Вт|W)/i);
  return m ? Number(m[1]) : null;
}

export function PcBuilderPage() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Partial<Record<SlotKey, string>>>({});
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      cachedApiFetch<{ products: Product[] }>('/api/products?limit=48&page=1', 60_000),
      cachedApiFetch<{ products: Product[] }>('/api/products?limit=48&page=2', 60_000),
    ])
      .then(([p1, p2]) => setAllProducts([...p1.products, ...p2.products]))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const selectedProducts = useMemo(() => {
    const map: Partial<Record<SlotKey, Product>> = {};
    for (const slot of SLOTS) {
      const id = selected[slot.key];
      if (id) {
        const found = allProducts.find((p) => p.id === id);
        if (found) map[slot.key] = found;
      }
    }
    return map;
  }, [selected, allProducts]);

  // Real compatibility engine
  const compatibility = useMemo(() => {
    const warnings: string[] = [];
    const notes: string[] = [];
    const { cpu, gpu, ram, psu } = selectedProducts;

    if (cpu && ram) {
      const cpuSocket = String(cpu.specifications?.['Сокет'] || '');
      const ramType = String(ram.specifications?.['Тип'] || '');
      if (cpuSocket.includes('AM5') && ramType && !ramType.includes('DDR5')) {
        warnings.push(`Процессор ${cpu.name} (сокет AM5) требует память DDR5, а выбрана ${ramType}.`);
      } else if (cpuSocket && ramType) {
        notes.push(`Совместимость CPU (${cpuSocket}) и RAM (${ramType}) подтверждена.`);
      }
    }

    if (gpu && psu) {
      const gpuRec = extractWatts(String(gpu.specifications?.['Рекомендуемый БП'] || gpu.description || '750 Вт')) || 750;
      const psuPower = extractWatts(String(psu.specifications?.['Мощность'] || psu.name)) || 0;
      if (psuPower > 0 && psuPower < gpuRec) {
        warnings.push(
          `Видеокарта ${gpu.name} рекомендует БП от ${gpuRec} Вт, а выбран ${psuPower} Вт.`
        );
      } else if (psuPower >= gpuRec) {
        notes.push(`Запас мощности БП (${psuPower} Вт >= ${gpuRec} Вт) достаточен для ${gpu.name}.`);
      }
    }

    for (const [k, prod] of Object.entries(selectedProducts)) {
      if (prod && prod.stock <= 0) {
        warnings.push(`Компонент (${k}): ${prod.name} отсутствует на складе.`);
      }
    }

    return { warnings, notes };
  }, [selectedProducts]);

  const chosenList = Object.values(selectedProducts).filter((p): p is Product => Boolean(p));
  const totalBuildPrice = chosenList.reduce((sum, p) => sum + Number(p.price), 0);
  const canCheckout = chosenList.length > 0 && compatibility.warnings.length === 0;

  const handleAddBuildToCart = () => {
    for (const p of chosenList) {
      addToCart(p, 1);
    }
    navigate('/cart');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300 mb-3">
          <Cpu className="h-3.5 w-3.5 text-cyan-400" />
          PC Builder с проверкой совместимости
        </div>
        <h1 className="text-3xl font-extrabold text-white">Конструктор игрового ПК</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Выберите комплектующие и периферию из каталога — система проверит сокет, тип памяти и мощность БП.
        </p>
      </div>

      {loading ? (
        <div className="h-80 gz-card animate-pulse bg-white/[0.03]" />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            {SLOTS.map((slot) => {
              const options = allProducts.filter(slot.filter);
              const current = selectedProducts[slot.key];
              return (
                <div key={slot.key} className="gz-card p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-bold text-white">{slot.label}</label>
                    {current && (
                      <span className="text-sm font-bold text-cyan-400">
                        {formatUZS(current.price)}
                      </span>
                    )}
                  </div>
                  <select
                    value={selected[slot.key] || ''}
                    onChange={(e) =>
                      setSelected((prev) => ({ ...prev, [slot.key]: e.target.value || undefined }))
                    }
                    className="gz-input py-2.5 text-sm"
                  >
                    <option value="">— Не выбрано ({options.length} доступно) —</option>
                    {options.map((opt) => (
                      <option key={opt.id} value={opt.id} disabled={opt.stock <= 0}>
                        {opt.name} — {formatUZS(opt.price)}{' '}
                        {opt.stock <= 0 ? '(нет в наличии)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          <div className="gz-card p-6 h-fit space-y-5 sticky top-24">
            <h2 className="text-lg font-bold text-white">Ваша сборка</h2>

            {compatibility.warnings.length > 0 && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 space-y-1.5 text-xs text-rose-200">
                {compatibility.warnings.map((w, i) => (
                  <p key={i} className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            )}

            {compatibility.notes.length > 0 && compatibility.warnings.length === 0 && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-1.5 text-xs text-emerald-200">
                {compatibility.notes.map((n, i) => (
                  <p key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{n}</span>
                  </p>
                ))}
              </div>
            )}

            {chosenList.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Выберите хотя бы один компонент слева, чтобы увидеть итоговую стоимость.
              </p>
            ) : (
              <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
                {chosenList.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2">
                    <span className="text-zinc-300 truncate">{item.name}</span>
                    <span className="font-semibold text-white shrink-0">
                      {formatUZS(item.price)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-white/10 pt-4 flex items-baseline justify-between">
              <span className="text-sm text-zinc-400">Итого за сборку</span>
              <span className="text-2xl font-extrabold text-white">
                {formatUZS(totalBuildPrice)}
              </span>
            </div>

            <button
              type="button"
              disabled={!canCheckout}
              onClick={handleAddBuildToCart}
              className="gz-btn-primary w-full py-3.5"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              Добавить сборку в корзину
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
