import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import { ExpenseProvider } from './providers';
import Navigation from '@/components/Navigation';
import ExpenseForm from '@/components/ExpenseForm';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });

export const metadata: Metadata = {
  title: 'ExpenseAI – Personal Finance Tracker',
  description: 'Track your expenses, analyze spending patterns, and manage your personal finances',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full`}>
      <body className="h-full antialiased" style={{ fontFamily: 'var(--font-geist-sans), system-ui, sans-serif' }}>
        <ExpenseProvider>
          <Navigation />
          {/* Content shifts right by sidebar width on desktop */}
          <div className="md:pl-64">
            {/* Top spacer for mobile fixed header */}
            <div className="md:hidden h-14" />
            <main className="max-w-5xl mx-auto px-4 md:px-8 py-8 pb-24 md:pb-10">
              {children}
            </main>
          </div>
          <ExpenseForm />
        </ExpenseProvider>
      </body>
    </html>
  );
}
