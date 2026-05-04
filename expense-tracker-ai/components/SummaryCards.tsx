'use client';

import { TrendingUp, Calendar, Tag, Hash } from 'lucide-react';
import { useExpenses } from '@/app/providers';
import {
  formatCurrency,
  sumExpenses,
  monthlyTotal,
  categoryTotals,
  CATEGORY_META,
} from '@/lib/utils';

export default function SummaryCards() {
  const { expenses, openForm } = useExpenses();

  const total = sumExpenses(expenses);
  const thisMonth = monthlyTotal(expenses);
  const topCat = categoryTotals(expenses)[0] ?? null;
  const count = expenses.length;

  const cards = [
    {
      label: 'Total Expenses',
      value: formatCurrency(total),
      sub: `${count} transaction${count !== 1 ? 's' : ''}`,
      icon: TrendingUp,
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
      valueColor: 'text-slate-900',
    },
    {
      label: 'This Month',
      value: formatCurrency(thisMonth),
      sub: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
      icon: Calendar,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Top Category',
      value: topCat ? `${CATEGORY_META[topCat.name].icon} ${topCat.name}` : '—',
      sub: topCat ? formatCurrency(topCat.value) + ' total' : 'No data yet',
      icon: Tag,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Transactions',
      value: count.toString(),
      sub: 'All time',
      icon: Hash,
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
      valueColor: 'text-slate-900',
    },
  ];

  if (count === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
        <p className="text-slate-400 text-sm mb-3">No expenses yet. Start tracking your spending!</p>
        <button
          onClick={() => openForm()}
          className="bg-indigo-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors"
        >
          Add your first expense
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(card => (
        <div
          key={card.label}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {card.label}
            </p>
            <div className={`w-8 h-8 ${card.iconBg} rounded-lg flex items-center justify-center`}>
              <card.icon size={16} className={card.iconColor} />
            </div>
          </div>
          <div>
            <p className={`text-2xl font-bold ${card.valueColor} leading-tight`}>{card.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{card.sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
