'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import SummaryCards from '@/components/SummaryCards';
import SpendingChart from '@/components/SpendingChart';
import RecentExpenses from '@/components/RecentExpenses';
import ExportModal from '@/components/ExportModal';

export default function DashboardPage() {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Your financial overview at a glance</p>
        </div>
        <button
          onClick={() => setExportOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 active:bg-indigo-800 transition-colors shadow-sm hover:shadow-md"
        >
          <Download className="w-4 h-4" />
          Export Data
        </button>
      </div>

      <SummaryCards />
      <SpendingChart />
      <RecentExpenses />

      <ExportModal isOpen={exportOpen} onClose={() => setExportOpen(false)} />
    </div>
  );
}
