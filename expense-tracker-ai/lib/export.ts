import { format, parseISO, startOfDay, endOfDay } from 'date-fns';
import type { Category, Expense } from './types';

export interface ExportFilters {
  startDate: string;
  endDate: string;
  categories: Category[];
}

export function filterExpenses(expenses: Expense[], filters: ExportFilters): Expense[] {
  return expenses.filter(e => {
    if (filters.categories.length > 0 && !filters.categories.includes(e.category)) return false;
    try {
      const d = parseISO(e.date);
      if (filters.startDate) {
        const start = startOfDay(parseISO(filters.startDate));
        if (d < start) return false;
      }
      if (filters.endDate) {
        const end = endOfDay(parseISO(filters.endDate));
        if (d > end) return false;
      }
    } catch {
      return false;
    }
    return true;
  });
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportToCSV(expenses: Expense[], filename: string): void {
  const header = 'Date,Category,Amount,Description';
  const rows = expenses.map(
    e => `${e.date},${e.category},${e.amount.toFixed(2)},"${e.description.replace(/"/g, '""')}"`
  );
  downloadBlob(new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' }), filename);
}

export function exportToJSON(expenses: Expense[], filename: string): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    count: expenses.length,
    total: expenses.reduce((s, e) => s + e.amount, 0),
    expenses: expenses.map(({ id, date, amount, category, description }) => ({
      id, date, amount, category, description,
    })),
  };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    filename
  );
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function exportToPDF(expenses: Expense[], filename: string): void {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = expenses
    .map(
      e => `<tr>
        <td>${esc(e.date)}</td>
        <td>${esc(e.description)}</td>
        <td class="cat">${esc(e.category)}</td>
        <td class="amt">$${e.amount.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${filename.replace('.pdf', '')}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 48px; color: #1e293b; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0; }
    .title { font-size: 22px; font-weight: 700; }
    .meta { font-size: 12px; color: #64748b; margin-top: 4px; }
    .badge { background: #eef2ff; color: #4f46e5; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; }
    thead tr { background: #f8fafc; }
    th { padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; border-bottom: 1px solid #e2e8f0; }
    td { padding: 11px 14px; font-size: 13px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    tr:last-child td { border-bottom: none; }
    tr:hover { background: #fafafa; }
    .cat { color: #64748b; font-size: 12px; }
    .amt { font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }
    th.amt { text-align: right; }
    .footer { margin-top: 24px; display: flex; justify-content: flex-end; }
    .total-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 20px; text-align: right; }
    .total-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 600; }
    .total-value { font-size: 20px; font-weight: 700; color: #1e293b; margin-top: 2px; }
    @media print { @page { margin: 0.75in; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">Expense Report</div>
      <div class="meta">Generated ${format(new Date(), 'MMMM d, yyyy')}</div>
    </div>
    <div class="badge">${expenses.length} records</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Date</th><th>Description</th><th>Category</th><th class="amt">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer">
    <div class="total-box">
      <div class="total-label">Total</div>
      <div class="total-value">$${total.toFixed(2)}</div>
    </div>
  </div>
  <script>setTimeout(() => window.print(), 300);</script>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}
