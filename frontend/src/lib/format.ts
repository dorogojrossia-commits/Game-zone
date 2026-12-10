export function formatUZS(amount: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(Math.round(amount))} UZS`;
}

export function calcDiscountPercent(price: number, oldPrice: number | null): number | null {
  if (!oldPrice || oldPrice <= price) return null;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

export const ORDER_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  new: { label: 'Новый', color: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  confirmed: { label: 'Подтверждён', color: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  processing: { label: 'Собирается', color: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  shipped: { label: 'В доставке', color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
  delivered: { label: 'Доставлен', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  cancelled: { label: 'Отменён', color: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Наличные при получении',
  click: 'Click',
  payme: 'Payme',
  card: 'Карта Uzcard / Humo',
};
