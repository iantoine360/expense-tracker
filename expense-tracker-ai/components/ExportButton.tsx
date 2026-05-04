'use client';

import { useExpenses } from '@/app/providers';
import { exportCSV } from '@/lib/utils';

export default function ExportButton() {
  const { expenses } = useExpenses();

  return (
    <button
      onClick={() => exportCSV(expenses)}
      className="px-4 py-2 text-sm font-medium text-white bg-slate-700 rounded-lg hover:bg-slate-800 transition-colors"
    >
      Export Data
    </button>
  );
}
