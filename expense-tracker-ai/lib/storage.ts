import type { Expense } from './types';

const KEY = 'vei-expenses';

export function getExpenses(): Expense[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Expense[]) : [];
  } catch {
    return [];
  }
}

export function saveAll(expenses: Expense[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(expenses));
}

export function addExpense(expense: Expense): Expense[] {
  const list = getExpenses();
  const next = [expense, ...list];
  saveAll(next);
  return next;
}

export function updateExpense(updated: Expense): Expense[] {
  const list = getExpenses();
  const next = list.map(e => (e.id === updated.id ? updated : e));
  saveAll(next);
  return next;
}

export function deleteExpense(id: string): Expense[] {
  const list = getExpenses();
  const next = list.filter(e => e.id !== id);
  saveAll(next);
  return next;
}

const SEED_KEY = 'vei-expenses-seeded';

export function seedIfEmpty(): void {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem(SEED_KEY)) return;
  if (getExpenses().length > 0) {
    localStorage.setItem(SEED_KEY, '1');
    return;
  }

  const ts = new Date().toISOString();
  const sample: Expense[] = [
    { id: 's1',  date: '2026-05-01', amount: 85.20,  category: 'Food'           as const, description: 'Whole Foods weekly grocery run',   createdAt: ts },
    { id: 's2',  date: '2026-05-02', amount: 54.00,  category: 'Transportation' as const, description: 'Gas station fill-up',               createdAt: ts },
    { id: 's3',  date: '2026-04-28', amount: 28.50,  category: 'Entertainment'  as const, description: 'Movie tickets - weekend show',       createdAt: ts },
    { id: 's4',  date: '2026-04-27', amount: 23.75,  category: 'Food'           as const, description: 'Lunch at Chipotle',                 createdAt: ts },
    { id: 's5',  date: '2026-04-25', amount: 120.00, category: 'Bills'          as const, description: 'Electricity bill - April',          createdAt: ts },
    { id: 's6',  date: '2026-04-22', amount: 67.99,  category: 'Shopping'       as const, description: 'Amazon - office supplies',          createdAt: ts },
    { id: 's7',  date: '2026-04-20', amount: 14.50,  category: 'Food'           as const, description: 'Coffee & pastry at Blue Bottle',    createdAt: ts },
    { id: 's8',  date: '2026-04-18', amount: 18.75,  category: 'Transportation' as const, description: 'Uber ride to airport',              createdAt: ts },
    { id: 's9',  date: '2026-04-15', amount: 15.99,  category: 'Entertainment'  as const, description: 'Netflix subscription',              createdAt: ts },
    { id: 's10', date: '2026-04-10', amount: 89.00,  category: 'Shopping'       as const, description: 'New sneakers - Nike outlet',        createdAt: ts },
    { id: 's11', date: '2026-04-05', amount: 59.99,  category: 'Bills'          as const, description: 'Internet bill - April',             createdAt: ts },
    { id: 's12', date: '2026-04-03', amount: 35.00,  category: 'Food'           as const, description: 'Farmers market - produce & bread',  createdAt: ts },
    { id: 's13', date: '2026-03-28', amount: 75.00,  category: 'Bills'          as const, description: 'Phone bill - March',                createdAt: ts },
    { id: 's14', date: '2026-03-22', amount: 95.00,  category: 'Entertainment'  as const, description: 'Concert tickets - indie show',      createdAt: ts },
    { id: 's15', date: '2026-03-01', amount: 45.00,  category: 'Transportation' as const, description: 'Monthly bus pass',                  createdAt: ts },
  ];

  saveAll(sample);
  localStorage.setItem(SEED_KEY, '1');
}
