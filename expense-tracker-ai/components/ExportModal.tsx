'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  X, Download, FileSpreadsheet, FileJson, FileText,
  Tag, Loader2, CheckSquare, Square, BarChart2,
} from 'lucide-react';
import { useExpenses } from '@/app/providers';
import { CATEGORIES, CATEGORY_META, formatCurrency, formatDate } from '@/lib/utils';
import { filterExpenses, exportToCSV, exportToJSON, exportToPDF } from '@/lib/export';
import { format } from 'date-fns';
import type { Category } from '@/lib/types';

type ExportFormat = 'csv' | 'json' | 'pdf';

const FORMAT_OPTIONS: { id: ExportFormat; label: string; ext: string; description: string; Icon: React.ElementType }[] = [
  { id: 'csv',  label: 'CSV',  ext: '.csv',  description: 'Spreadsheet-compatible, opens in Excel or Sheets', Icon: FileSpreadsheet },
  { id: 'json', label: 'JSON', ext: '.json', description: 'Structured data for developers and APIs',           Icon: FileJson },
  { id: 'pdf',  label: 'PDF',  ext: '.pdf',  description: 'Formatted report, ready to print or share',        Icon: FileText },
];

const PREVIEW_LIMIT = 8;

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const { expenses } = useExpenses();

  const [format_,     setFormat]     = useState<ExportFormat>('csv');
  const [startDate,   setStartDate]  = useState('');
  const [endDate,     setEndDate]    = useState('');
  const [categories,  setCategories] = useState<Category[]>([]);
  const [filename,    setFilename]   = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exported,    setExported]   = useState(false);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormat('csv');
      setStartDate('');
      setEndDate('');
      setCategories([]);
      setFilename(`expenses-${format(new Date(), 'yyyy-MM-dd')}`);
      setIsExporting(false);
      setExported(false);
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const filtered = useMemo(
    () => filterExpenses(expenses, { startDate, endDate, categories }),
    [expenses, startDate, endDate, categories]
  );

  const total = useMemo(() => filtered.reduce((s, e) => s + e.amount, 0), [filtered]);

  const toggleCategory = useCallback((cat: Category) => {
    setCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  }, []);

  const toggleAllCategories = useCallback(() => {
    setCategories(prev => prev.length === CATEGORIES.length ? [] : [...CATEGORIES]);
  }, []);

  const handleExport = useCallback(async () => {
    if (filtered.length === 0 || isExporting) return;

    setIsExporting(true);
    // Small delay for UX feedback
    await new Promise(r => setTimeout(r, 600));

    const ext = FORMAT_OPTIONS.find(f => f.id === format_)!.ext;
    const fullFilename = filename.trim() || `expenses-${format(new Date(), 'yyyy-MM-dd')}`;
    const withExt = fullFilename.endsWith(ext) ? fullFilename : `${fullFilename}${ext}`;

    if (format_ === 'csv')  exportToCSV(filtered, withExt);
    if (format_ === 'json') exportToJSON(filtered, withExt);
    if (format_ === 'pdf')  exportToPDF(filtered, withExt);

    setIsExporting(false);
    setExported(true);
    setTimeout(() => { setExported(false); onClose(); }, 1200);
  }, [filtered, isExporting, format_, filename, onClose]);

  if (!isOpen) return null;

  const previewRows = filtered.slice(0, PREVIEW_LIMIT);
  const overflow   = filtered.length - PREVIEW_LIMIT;
  const allCatsSelected = categories.length === 0;

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(3px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Modal */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Export Data</h2>
              <p className="text-xs text-slate-400">Configure and preview your export</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Body ── */}
        <div className="flex flex-1 overflow-hidden min-h-0">

          {/* ── Left panel: options ── */}
          <div className="w-72 shrink-0 border-r border-slate-100 overflow-y-auto p-5 space-y-6">

            {/* Format */}
            <section>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5">
                Export Format
              </label>
              <div className="space-y-2">
                {FORMAT_OPTIONS.map(({ id, label, ext, description, Icon }) => (
                  <button
                    key={id}
                    onClick={() => setFormat(id)}
                    className={`w-full text-left rounded-xl border-2 px-3 py-2.5 transition-all ${
                      format_ === id
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        format_ === id ? 'bg-indigo-100' : 'bg-slate-100'
                      }`}>
                        <Icon className={`w-3.5 h-3.5 ${format_ === id ? 'text-indigo-600' : 'text-slate-500'}`} />
                      </div>
                      <div>
                        <p className={`text-xs font-bold ${format_ === id ? 'text-indigo-700' : 'text-slate-800'}`}>
                          {label} <span className="font-normal opacity-60">{ext}</span>
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{description}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Date Range */}
            <section>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5">
                Date Range
              </label>
              <div className="space-y-2">
                <div>
                  <p className="text-[11px] text-slate-400 mb-1">From</p>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                  />
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 mb-1">To</p>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                  />
                </div>
                {(startDate || endDate) && (
                  <button
                    onClick={() => { setStartDate(''); setEndDate(''); }}
                    className="text-[11px] text-indigo-500 hover:text-indigo-700 font-medium"
                  >
                    Clear dates
                  </button>
                )}
              </div>
            </section>

            {/* Categories */}
            <section>
              <div className="flex items-center justify-between mb-2.5">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Categories
                </label>
                <button
                  onClick={toggleAllCategories}
                  className="text-[11px] text-indigo-500 hover:text-indigo-700 font-medium"
                >
                  {allCatsSelected ? 'Select specific' : 'All categories'}
                </button>
              </div>
              <div className="space-y-1.5">
                {CATEGORIES.map(cat => {
                  const meta = CATEGORY_META[cat];
                  const active = allCatsSelected || categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors ${
                        active ? `${meta.bg} ${meta.text}` : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-sm">{meta.icon}</span>
                      <span className="font-medium flex-1 text-left">{cat}</span>
                      {!allCatsSelected && (
                        active
                          ? <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                          : <Square className="w-3.5 h-3.5 shrink-0 opacity-40" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Filename */}
            <section>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5">
                Filename
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={filename}
                  onChange={e => setFilename(e.target.value)}
                  placeholder="expenses-2026-05-04"
                  className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent min-w-0"
                />
                <span className="text-[11px] text-slate-400 shrink-0">
                  {FORMAT_OPTIONS.find(f => f.id === format_)!.ext}
                </span>
              </div>
            </section>
          </div>

          {/* ── Right panel: preview ── */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

            {/* Summary bar */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-4 shrink-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <BarChart2 className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  <span className={`font-bold ${filtered.length > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
                    {filtered.length}
                  </span>
                  <span className="text-slate-400"> / {expenses.length} records selected</span>
                </span>
              </div>
              <div className="h-3 w-px bg-slate-200" />
              <div className="text-xs">
                <span className="font-bold text-slate-900">{formatCurrency(total)}</span>
                <span className="text-slate-400"> total</span>
              </div>
              {filtered.length < expenses.length && (
                <>
                  <div className="h-3 w-px bg-slate-200" />
                  <span className="text-xs text-amber-600 font-medium">
                    {expenses.length - filtered.length} filtered out
                  </span>
                </>
              )}
            </div>

            {/* Preview table */}
            <div className="flex-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-16 text-center px-8">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
                    <Tag className="w-5 h-5 text-slate-400" />
                  </div>
                  <p className="text-sm font-semibold text-slate-600">No records match your filters</p>
                  <p className="text-xs text-slate-400 mt-1">Try adjusting the date range or category selection</p>
                </div>
              ) : (
                <>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="text-left px-5 py-2.5 font-semibold text-slate-500 uppercase tracking-wide text-[10px]">Date</th>
                        <th className="text-left px-5 py-2.5 font-semibold text-slate-500 uppercase tracking-wide text-[10px]">Description</th>
                        <th className="text-left px-5 py-2.5 font-semibold text-slate-500 uppercase tracking-wide text-[10px]">Category</th>
                        <th className="text-right px-5 py-2.5 font-semibold text-slate-500 uppercase tracking-wide text-[10px]">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map(e => {
                        const meta = CATEGORY_META[e.category];
                        return (
                          <tr key={e.id} className="border-t border-slate-50 hover:bg-slate-50/60 transition-colors">
                            <td className="px-5 py-3 text-slate-500 tabular-nums whitespace-nowrap">{formatDate(e.date)}</td>
                            <td className="px-5 py-3 text-slate-700 font-medium max-w-[200px] truncate">{e.description}</td>
                            <td className="px-5 py-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${meta.bg} ${meta.text}`}>
                                <span>{meta.icon}</span>{e.category}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right font-bold text-slate-900 tabular-nums">{formatCurrency(e.amount)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {overflow > 0 && (
                    <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
                      <p className="text-xs text-slate-400 text-center">
                        + {overflow} more record{overflow !== 1 ? 's' : ''} will be included in the export
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-white shrink-0">
          <p className="text-xs text-slate-400">
            {filtered.length > 0
              ? `Exporting ${filtered.length} record${filtered.length !== 1 ? 's' : ''} as ${FORMAT_OPTIONS.find(f => f.id === format_)!.label}`
              : 'No records to export'}
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={filtered.length === 0 || isExporting || exported}
              className={`flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
                exported
                  ? 'bg-emerald-500 text-white cursor-default'
                  : filtered.length === 0
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 shadow-sm hover:shadow-md'
              }`}
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Preparing…
                </>
              ) : exported ? (
                <>
                  <span>✓</span> Exported!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Export {filtered.length > 0 ? `${filtered.length} Records` : ''}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
