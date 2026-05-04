import SummaryCards from '@/components/SummaryCards';
import SpendingChart from '@/components/SpendingChart';
import RecentExpenses from '@/components/RecentExpenses';
import ExportButton from '@/components/ExportButton';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Your financial overview at a glance</p>
        </div>
        <ExportButton />
      </div>
      <SummaryCards />
      <SpendingChart />
      <RecentExpenses />
    </div>
  );
}
