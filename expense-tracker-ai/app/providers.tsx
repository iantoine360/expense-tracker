'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { Expense, ExpenseFormData } from '@/lib/types';
import {
  addExpense as storageAdd,
  deleteExpense as storageDelete,
  getExpenses,
  updateExpense as storageUpdate,
  seedIfEmpty,
} from '@/lib/storage';
import { generateId } from '@/lib/utils';

interface Ctx {
  expenses: Expense[];
  add: (data: ExpenseFormData) => void;
  update: (id: string, data: ExpenseFormData) => void;
  remove: (id: string) => void;
  formOpen: boolean;
  editing: Expense | null;
  openForm: (expense?: Expense) => void;
  closeForm: () => void;
}

const ExpenseCtx = createContext<Ctx | null>(null);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  useEffect(() => {
    seedIfEmpty();
    setExpenses(getExpenses());
  }, []);

  const add = useCallback((data: ExpenseFormData) => {
    const expense: Expense = {
      id: generateId(),
      date: data.date,
      amount: parseFloat(data.amount),
      category: data.category,
      description: data.description.trim(),
      createdAt: new Date().toISOString(),
    };
    setExpenses(storageAdd(expense));
  }, []);

  const update = useCallback((id: string, data: ExpenseFormData) => {
    setExpenses(prev => {
      const existing = prev.find(e => e.id === id);
      if (!existing) return prev;
      return storageUpdate({
        ...existing,
        date: data.date,
        amount: parseFloat(data.amount),
        category: data.category,
        description: data.description.trim(),
      });
    });
  }, []);

  const remove = useCallback((id: string) => setExpenses(storageDelete(id)), []);

  const openForm = useCallback((expense?: Expense) => {
    setEditing(expense ?? null);
    setFormOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    setFormOpen(false);
    setEditing(null);
  }, []);

  return (
    <ExpenseCtx.Provider
      value={{ expenses, add, update, remove, formOpen, editing, openForm, closeForm }}
    >
      {children}
    </ExpenseCtx.Provider>
  );
}

export function useExpenses() {
  const ctx = useContext(ExpenseCtx);
  if (!ctx) throw new Error('useExpenses must be used within ExpenseProvider');
  return ctx;
}
