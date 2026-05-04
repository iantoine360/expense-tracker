import { format, parseISO, subMonths } from 'date-fns';
import type { Category, Expense } from './types';

// ─── Types ────────────────────────────────────────────────────────────────────

export type IntegrationId = 'email' | 'google-sheets' | 'dropbox' | 'onedrive' | 'slack' | 'notion';
export type ExportFormat  = 'csv' | 'json' | 'pdf';
export type DateRange     = 'current-month' | 'last-month' | 'ytd' | 'last-3-months' | 'all';
export type Frequency     = 'daily' | 'weekly' | 'monthly';

export interface Integration {
  id: IntegrationId;
  name: string;
  icon: string;
  tagline: string;
  accentColor: string;
  connected: boolean;
  connectedAs?: string;
  lastSync?: string;
}

export interface ExportTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  format: ExportFormat;
  dateRange: DateRange;
  categories: Category[];
  badge?: string;
}

export interface Schedule {
  id: string;
  templateId: string;
  integrationId: IntegrationId;
  frequency: Frequency;
  active: boolean;
  nextRun: string;
  lastRun?: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  templateName: string;
  format: ExportFormat;
  records: number;
  destination: string;
  status: 'completed' | 'failed';
  sizeKb: number;
}

export interface ShareLink {
  token: string;
  format: ExportFormat;
  createdAt: string;
  expiresIn: '24h' | '7d' | '30d' | 'never';
  views: number;
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

export const DEFAULT_INTEGRATIONS: Integration[] = [
  {
    id: 'email',
    name: 'Email',
    icon: '📧',
    tagline: 'Send reports to any inbox',
    accentColor: '#EF4444',
    connected: true,
    connectedAs: 'israel.antoine@vei-edu.com',
    lastSync: new Date(Date.now() - 7_200_000).toISOString(),
  },
  { id: 'google-sheets', name: 'Google Sheets', icon: '📊', tagline: 'Live sync to a spreadsheet', accentColor: '#10B981', connected: false },
  { id: 'dropbox',       name: 'Dropbox',        icon: '📦', tagline: 'Auto-backup on every export', accentColor: '#3B82F6', connected: false },
  { id: 'onedrive',      name: 'OneDrive',        icon: '☁️', tagline: 'Microsoft cloud storage',    accentColor: '#0EA5E9', connected: false },
  { id: 'slack',         name: 'Slack',           icon: '💬', tagline: 'Post digests to a channel',  accentColor: '#8B5CF6', connected: false },
  { id: 'notion',        name: 'Notion',          icon: '🗒️', tagline: 'Append to a database page',  accentColor: '#78716C', connected: false },
];

export const TEMPLATES: ExportTemplate[] = [
  {
    id: 'tax-report',
    name: 'Tax Report',
    description: 'Year-to-date, all categories — formatted for accountants',
    icon: '🧾',
    format: 'csv',
    dateRange: 'ytd',
    categories: [],
    badge: 'Popular',
  },
  {
    id: 'monthly-summary',
    name: 'Monthly Summary',
    description: 'This month\'s spending with totals and category breakdown',
    icon: '📅',
    format: 'pdf',
    dateRange: 'current-month',
    categories: [],
  },
  {
    id: 'category-analysis',
    name: 'Category Analysis',
    description: 'All-time breakdown by category — great for budgeting',
    icon: '🔍',
    format: 'json',
    dateRange: 'all',
    categories: [],
    badge: 'New',
  },
  {
    id: 'budget-review',
    name: 'Budget Review',
    description: 'Last 3 months of essential spending (Bills, Food, Transport)',
    icon: '💰',
    format: 'pdf',
    dateRange: 'last-3-months',
    categories: ['Bills', 'Food', 'Transportation'],
  },
  {
    id: 'quarterly',
    name: 'Quarterly Report',
    description: 'Last month\'s complete overview in a shareable PDF',
    icon: '📈',
    format: 'pdf',
    dateRange: 'last-month',
    categories: [],
  },
];

const SEED_HISTORY: HistoryEntry[] = [
  { id: 'h1', timestamp: new Date(Date.now() -   2 * 3_600_000).toISOString(), templateName: 'Monthly Summary',    format: 'pdf',  records: 15, destination: 'Email',         status: 'completed', sizeKb: 42 },
  { id: 'h2', timestamp: new Date(Date.now() -  26 * 3_600_000).toISOString(), templateName: 'Category Analysis',  format: 'json', records: 15, destination: 'Google Sheets', status: 'completed', sizeKb: 8  },
  { id: 'h3', timestamp: new Date(Date.now() -  72 * 3_600_000).toISOString(), templateName: 'Monthly Summary',    format: 'pdf',  records: 12, destination: 'Email',         status: 'completed', sizeKb: 38 },
  { id: 'h4', timestamp: new Date(Date.now() -  96 * 3_600_000).toISOString(), templateName: 'Tax Report',         format: 'csv',  records: 15, destination: 'Dropbox',       status: 'failed',    sizeKb: 0  },
  { id: 'h5', timestamp: new Date(Date.now() - 480 * 3_600_000).toISOString(), templateName: 'Budget Review',      format: 'pdf',  records:  8, destination: 'Email',         status: 'completed', sizeKb: 28 },
];

// ─── Storage ──────────────────────────────────────────────────────────────────

function load<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch { return fallback; }
}
function persist(key: string, v: unknown) {
  if (typeof window !== 'undefined') localStorage.setItem(key, JSON.stringify(v));
}

const K = {
  integrations: 'vei-integrations-v3',
  history:      'vei-history-v3',
  historySeeded:'vei-history-seeded-v3',
  schedules:    'vei-schedules-v3',
};

export const loadIntegrations  = ()  => load<Integration[]>(K.integrations, DEFAULT_INTEGRATIONS);
export const saveIntegrations  = (v: Integration[])  => persist(K.integrations, v);
export const loadSchedules     = ()  => load<Schedule[]>(K.schedules, []);
export const saveSchedules     = (v: Schedule[]) => persist(K.schedules, v);

export function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return SEED_HISTORY;
  if (!localStorage.getItem(K.historySeeded)) {
    persist(K.history, SEED_HISTORY);
    localStorage.setItem(K.historySeeded, '1');
    return SEED_HISTORY;
  }
  return load<HistoryEntry[]>(K.history, SEED_HISTORY);
}
export const saveHistory = (v: HistoryEntry[]) => persist(K.history, v);

export function generateToken(): string {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

// ─── Filtering & downloading ───────────────────────────────────────────────────

function rangeFor(dr: DateRange): { start: Date | null; end: Date | null } {
  const now = new Date();
  switch (dr) {
    case 'current-month':  return { start: new Date(now.getFullYear(), now.getMonth(), 1),     end: new Date(now.getFullYear(), now.getMonth() + 1, 0) };
    case 'last-month':     return { start: new Date(now.getFullYear(), now.getMonth() - 1, 1), end: new Date(now.getFullYear(), now.getMonth(), 0)     };
    case 'ytd':            return { start: new Date(now.getFullYear(), 0, 1),                  end: now };
    case 'last-3-months':  return { start: subMonths(now, 3),                                  end: now };
    case 'all':            return { start: null,                                                end: null };
  }
}

export function filterByTemplate(expenses: Expense[], t: ExportTemplate): Expense[] {
  const { start, end } = rangeFor(t.dateRange);
  return expenses.filter(e => {
    if (t.categories.length && !t.categories.includes(e.category as Category)) return false;
    try {
      const d = parseISO(e.date);
      if (start && d < start) return false;
      if (end && d > end)     return false;
    } catch { return false; }
    return true;
  });
}

function dlBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a   = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function esc(s: string) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

export function downloadTemplate(expenses: Expense[], t: ExportTemplate): void {
  const data = filterByTemplate(expenses, t);
  const slug = `${t.id}-${format(new Date(), 'yyyy-MM-dd')}`;

  if (t.format === 'csv') {
    const rows = ['Date,Category,Amount,Description',
      ...data.map(e => `${e.date},${e.category},${e.amount.toFixed(2)},"${e.description.replace(/"/g,'""')}"`)];
    dlBlob(new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' }), `${slug}.csv`);
    return;
  }
  if (t.format === 'json') {
    const payload = { template: t.name, exportedAt: new Date().toISOString(), count: data.length,
      total: data.reduce((s,e) => s + e.amount, 0),
      expenses: data.map(({ id, date, amount, category, description }) => ({ id, date, amount, category, description })) };
    dlBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `${slug}.json`);
    return;
  }
  // PDF
  const total = data.reduce((s,e) => s + e.amount, 0);
  const rows  = data.map(e => `<tr><td>${esc(e.date)}</td><td>${esc(e.description)}</td><td class="cat">${esc(e.category)}</td><td class="amt">$${e.amount.toFixed(2)}</td></tr>`).join('');
  const html  = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(t.name)}</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,sans-serif;padding:48px;color:#1e293b}.hdr{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px;padding-bottom:20px;border-bottom:2px solid #e2e8f0}h1{font-size:20px;font-weight:700}.sub{font-size:12px;color:#64748b;margin-top:3px}.pill{background:#eef2ff;color:#4f46e5;padding:4px 10px;border-radius:20px;font-size:11px;font-weight:600}table{width:100%;border-collapse:collapse}th{background:#f8fafc;padding:10px 14px;text-align:left;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:#64748b;border-bottom:1px solid #e2e8f0}td{padding:11px 14px;font-size:13px;border-bottom:1px solid #f1f5f9}.cat{color:#64748b;font-size:12px}.amt{font-weight:600;text-align:right}th.amt{text-align:right}.tot td{background:#f8fafc;font-weight:700}@media print{@page{margin:.75in}body{padding:0}}</style>
</head><body>
<div class="hdr"><div><h1>${esc(t.icon)} ${esc(t.name)}</h1><div class="sub">Generated ${format(new Date(),'MMMM d, yyyy')} · ${data.length} records</div></div><div class="pill">${esc(t.name)}</div></div>
<table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="amt">Amount</th></tr></thead>
<tbody>${rows}<tr class="tot"><td colspan="3" style="text-align:right;padding-right:14px">Total</td><td class="amt">$${total.toFixed(2)}</td></tr></tbody></table>
<script>setTimeout(()=>window.print(),300)</script></body></html>`;
  const win = window.open('', '_blank');
  if (win) { win.document.write(html); win.document.close(); }
}
