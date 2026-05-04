import type { Category, Expense } from './types';
import {
  format,
  startOfMonth,
  endOfMonth,
  isWithinInterval,
  parseISO,
  subMonths,
} from 'date-fns';

export const CATEGORIES: Category[] = [
  'Food',
  'Transportation',
  'Entertainment',
  'Shopping',
  'Bills',
  'Other',
];

export const CATEGORY_META: Record<
  Category,
  { color: string; bg: string; text: string; icon: string }
> = {
  Food:           { color: '#F59E0B', bg: 'bg-amber-100',  text: 'text-amber-800',  icon: '🍔' },
  Transportation: { color: '#3B82F6', bg: 'bg-blue-100',   text: 'text-blue-800',   icon: '🚗' },
  Entertainment:  { color: '#8B5CF6', bg: 'bg-purple-100', text: 'text-purple-800', icon: '🎬' },
  Shopping:       { color: '#EC4899', bg: 'bg-pink-100',   text: 'text-pink-800',   icon: '🛍️' },
  Bills:          { color: '#EF4444', bg: 'bg-red-100',    text: 'text-red-800',    icon: '📋' },
  Other:          { color: '#6B7280', bg: 'bg-slate-100',  text: 'text-slate-800',  icon: '📌' },
};

export function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

export function formatDate(d: string): string {
  try {
    return format(parseISO(d), 'MMM d, yyyy');
  } catch {
    return d;
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sumExpenses(expenses: Expense[]): number {
  return expenses.reduce((s, e) => s + e.amount, 0);
}

export function monthlyTotal(expenses: Expense[], ref: Date = new Date()): number {
  const start = startOfMonth(ref);
  const end = endOfMonth(ref);
  return expenses
    .filter(e => {
      try {
        return isWithinInterval(parseISO(e.date), { start, end });
      } catch {
        return false;
      }
    })
    .reduce((s, e) => s + e.amount, 0);
}

export function categoryTotals(
  expenses: Expense[]
): { name: Category; value: number; color: string }[] {
  const map: Partial<Record<Category, number>> = {};
  for (const e of expenses) {
    map[e.category] = (map[e.category] ?? 0) + e.amount;
  }
  return (Object.entries(map) as [Category, number][])
    .map(([name, value]) => ({ name, value, color: CATEGORY_META[name].color }))
    .sort((a, b) => b.value - a.value);
}

export function monthlyTrend(
  expenses: Expense[],
  n = 6
): { month: string; total: number }[] {
  return Array.from({ length: n }, (_, i) => {
    const d = subMonths(new Date(), n - 1 - i);
    return { month: format(d, 'MMM yy'), total: monthlyTotal(expenses, d) };
  });
}

export function exportCSV(expenses: Expense[]): void {
  const header = 'Date,Category,Amount,Description';
  const rows = expenses.map(
    e =>
      `${e.date},${e.category},${e.amount.toFixed(2)},"${e.description.replace(/"/g, '""')}"`
  );
  const csv = [header, ...rows].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `expenses-${format(new Date(), 'yyyy-MM-dd')}.csv`,
  });
  a.click();
  URL.revokeObjectURL(url);
}
