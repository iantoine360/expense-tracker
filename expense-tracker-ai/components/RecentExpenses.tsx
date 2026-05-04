'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useExpenses } from '@/app/providers';
import { formatCurrency, formatDate } from '@/lib/utils';
import CategoryBadge from './CategoryBadge';

export default function RecentExpenses() {
  const { expenses, openForm } = useExpenses();
  const recent = expenses.slice(0, 5);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h3 className="text-sm font-semibold text-slate-900">Recent Expenses</h3>
        <Link
          href="/expenses"
          className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
        >
          View all <ArrowRight size={13} />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm text-slate-400 mb-3">No expenses recorded yet</p>
          <button
            onClick={() => openForm()}
            className="text-sm text-indigo-600 hover:text-indigo-700 font-semibold transition-colors"
          >
            Add your first expense →
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-50">
          {recent.map(expense => (
            <li key={expense.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/60 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{expense.description}</p>
                <p className="text-xs text-slate-400 mt-0.5">{formatDate(expense.date)}</p>
              </div>
              <CategoryBadge category={expense.category} />
              <span className="text-sm font-bold text-slate-900 tabular-nums">
                {formatCurrency(expense.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
