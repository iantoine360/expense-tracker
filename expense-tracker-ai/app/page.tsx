'use client';

import { useState } from 'react';
import { Cloud } from 'lucide-react';
import SummaryCards from '@/components/SummaryCards';
import SpendingChart from '@/components/SpendingChart';
import RecentExpenses from '@/components/RecentExpenses';
import ExportHub from '@/components/ExportHub';

export default function DashboardPage() {
  const [hubOpen, setHubOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Your financial overview at a glance</p>
        </div>
        <button
          onClick={() => setHubOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-xl transition-all shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-100"
          style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}
        >
          <Cloud className="w-4 h-4" />
          Export & Integrations
        </button>
      </div>

      <SummaryCards />
      <SpendingChart />
      <RecentExpenses />

      <ExportHub isOpen={hubOpen} onClose={() => setHubOpen(false)} />
    </div>
  );
}
