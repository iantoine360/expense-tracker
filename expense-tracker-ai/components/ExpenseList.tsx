'use client';

import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Plus,
} from 'lucide-react';
import { useExpenses } from '@/app/providers';
import {
  CATEGORIES,
  CATEGORY_META,
  formatCurrency,
  formatDate,
  exportCSV,
} from '@/lib/utils';
import CategoryBadge from './CategoryBadge';
import type { Category, SortDirection, SortField } from '@/lib/types';

interface Filters {
  search: string;
  category: Category | 'All';
  dateFrom: string;
  dateTo: string;
}

const DEFAULT_FILTERS: Filters = { search: '', category: 'All', dateFrom: '', dateTo: '' };

function SortButton({
  field,
  active,
  dir,
  onToggle,
}: {
  field: SortField;
  active: boolean;
  dir: SortDirection;
  onToggle: () => void;
}) {
  const Icon = active ? (dir === 'desc' ? ChevronDown : ChevronUp) : ChevronsUpDown;
  return (
    <button
      onClick={onToggle}
      className={`inline-flex items-center gap-0.5 hover:text-slate-900 transition-colors ${
        active ? 'text-indigo-600' : 'text-slate-400'
      }`}
    >
      <Icon size={13} />
    </button>
  );
}

export default function ExpenseList() {
  const { expenses, openForm, remove } = useExpenses();

  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<{ field: SortField; dir: SortDirection }>({
    field: 'date',
    dir: 'desc',
  });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = [...expenses];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        e =>
          e.description.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q)
      );
    }
    if (filters.category !== 'All') {
      list = list.filter(e => e.category === filters.category);
    }
    if (filters.dateFrom) list = list.filter(e => e.date >= filters.dateFrom);
    if (filters.dateTo) list = list.filter(e => e.date <= filters.dateTo);

    list.sort((a, b) => {
      let cmp = 0;
      if (sort.field === 'date') cmp = a.date.localeCompare(b.date);
      else if (sort.field === 'amount') cmp = a.amount - b.amount;
      else if (sort.field === 'category') cmp = a.category.localeCompare(b.category);
      return sort.dir === 'desc' ? -cmp : cmp;
    });

    return list;
  }, [expenses, filters, sort]);

  function toggleSort(field: SortField) {
    setSort(prev =>
      prev.field === field
        ? { field, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { field, dir: 'desc' }
    );
  }

  const hasFilters =
    filters.search || filters.category !== 'All' || filters.dateFrom || filters.dateTo;

  const filteredTotal = filtered.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap gap-2.5 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-44">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search expenses…"
              value={filters.search}
              onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {/* Category */}
          <select
            value={filters.category}
            onChange={e => setFilters(f => ({ ...f, category: e.target.value as Category | 'All' }))}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>
                {CATEGORY_META[c].icon} {c}
              </option>
            ))}
          </select>

          {/* Date range */}
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={filters.dateFrom}
              onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              title="From date"
            />
            <span className="text-slate-400 text-xs">–</span>
            <input
              type="date"
              value={filters.dateTo}
              onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              title="To date"
            />
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {hasFilters && (
              <button
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => exportCSV(filtered)}
              disabled={filtered.length === 0}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Download size={13} />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Results meta */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <span>
            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
            {hasFilters ? ' (filtered)' : ''}
          </span>
          <span className="font-semibold text-slate-700 tabular-nums">
            {formatCurrency(filteredTotal)}
          </span>
        </div>
      )}

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-8 py-16 text-center">
          {expenses.length === 0 ? (
            <>
              <p className="text-sm text-slate-400 mb-4">No expenses recorded yet</p>
              <button
                onClick={() => openForm()}
                className="inline-flex items-center gap-1.5 bg-indigo-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors"
              >
                <Plus size={15} />
                Add your first expense
              </button>
            </>
          ) : (
            <p className="text-sm text-slate-400">No expenses match your filters.</p>
          )}
        </div>
      )}

      {/* Desktop table */}
      {filtered.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-6 py-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Date
                      <SortButton
                        field="date"
                        active={sort.field === 'date'}
                        dir={sort.dir}
                        onToggle={() => toggleSort('date')}
                      />
                    </div>
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Description
                  </th>
                  <th className="text-left px-6 py-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Category
                      <SortButton
                        field="category"
                        active={sort.field === 'category'}
                        dir={sort.dir}
                        onToggle={() => toggleSort('category')}
                      />
                    </div>
                  </th>
                  <th className="text-right px-6 py-3">
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Amount
                      <SortButton
                        field="amount"
                        active={sort.field === 'amount'}
                        dir={sort.dir}
                        onToggle={() => toggleSort('amount')}
                      />
                    </div>
                  </th>
                  <th className="px-6 py-3 w-28" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(expense => (
                  <tr
                    key={expense.id}
                    className="hover:bg-slate-50/70 group transition-colors"
                  >
                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDate(expense.date)}
                    </td>
                    <td className="px-6 py-4 text-slate-900 font-medium max-w-xs truncate">
                      {expense.description}
                    </td>
                    <td className="px-6 py-4">
                      <CategoryBadge category={expense.category} />
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(expense.amount)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {deleteId === expense.id ? (
                          <>
                            <button
                              onClick={() => { remove(expense.id); setDeleteId(null); }}
                              className="px-2.5 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => setDeleteId(null)}
                              className="px-2.5 py-1.5 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => openForm(expense)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => setDeleteId(expense.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {filtered.map(expense => (
              <div key={expense.id} className="p-4">
                <div className="flex items-start justify-between mb-2.5">
                  <div className="flex-1 min-w-0 mr-4">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {expense.description}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(expense.date)}</p>
                  </div>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(expense.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <CategoryBadge category={expense.category} />
                  {deleteId === expense.id ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => { remove(expense.id); setDeleteId(null); }}
                        className="px-2.5 py-1 bg-red-600 text-white text-xs font-semibold rounded-lg"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => setDeleteId(null)}
                        className="px-2.5 py-1 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-1">
                      <button
                        onClick={() => openForm(expense)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteId(expense.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
