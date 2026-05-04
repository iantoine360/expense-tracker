import ExpenseList from '@/components/ExpenseList';

export default function ExpensesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Expenses</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Browse, filter, edit, and export your expenses
        </p>
      </div>
      <ExpenseList />
    </div>
  );
}
