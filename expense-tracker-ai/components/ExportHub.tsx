'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  X, Cloud, Mail, Calendar, History, Share2, Check, Loader2,
  Download, Clock, Zap, Copy, ChevronRight, RefreshCw,
  ToggleLeft, ToggleRight, Plus, Trash2, ExternalLink,
} from 'lucide-react';
import { formatDistanceToNow, parseISO, format, addDays, addWeeks, addMonths } from 'date-fns';
import { useExpenses } from '@/app/providers';
import { formatCurrency } from '@/lib/utils';
import {
  loadIntegrations, saveIntegrations, loadHistory, saveHistory,
  loadSchedules, saveSchedules, generateToken, filterByTemplate, downloadTemplate,
  DEFAULT_INTEGRATIONS, TEMPLATES,
  type Integration, type IntegrationId, type HistoryEntry,
  type Schedule, type ShareLink, type ExportFormat, type Frequency,
} from '@/lib/cloud';

// ─── QR Code ─────────────────────────────────────────────────────────────────

function QRCode({ token }: { token: string }) {
  const SIZE = 21;
  const grid = useMemo(() => {
    const g: boolean[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
    const finder = (r: number, c: number) => {
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++)
        g[r + i][c + j] = i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4);
    };
    finder(0, 0); finder(0, 14); finder(14, 0);
    for (let i = 8; i < 13; i++) { g[6][i] = i % 2 === 0; g[i][6] = i % 2 === 0; }
    let h = 0;
    for (const c of token) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    for (let i = 0; i < SIZE; i++) for (let j = 0; j < SIZE; j++) {
      if ((i < 9 && j < 9) || (i < 9 && j > 12) || (i > 12 && j < 9)) continue;
      h = (Math.imul(h, 1664525) + 1013904223) | 0;
      g[i][j] = ((h >>> 16) & 1) === 1;
    }
    return g;
  }, [token]);

  return (
    <div className="bg-white p-3 rounded-xl shadow-inner border border-slate-100 inline-flex flex-col gap-px">
      {grid.map((row, i) => (
        <div key={i} className="flex gap-px">
          {row.map((cell, j) => (
            <div key={j} className={`w-2.5 h-2.5 ${cell ? 'bg-slate-900' : 'bg-white'}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Tab labels ──────────────────────────────────────────────────────────────

type Tab = 'destinations' | 'templates' | 'schedule' | 'history';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'destinations', label: 'Connect',   icon: Cloud    },
  { id: 'templates',    label: 'Templates', icon: Zap      },
  { id: 'schedule',     label: 'Schedule',  icon: Calendar },
  { id: 'history',      label: 'History',   icon: History  },
];

const FORMAT_COLOR: Record<ExportFormat, string> = {
  csv:  'bg-emerald-100 text-emerald-700',
  json: 'bg-blue-100 text-blue-700',
  pdf:  'bg-rose-100 text-rose-700',
};

const FREQ_NEXT: Record<Frequency, (d: Date) => Date> = {
  daily:   d => addDays(d, 1),
  weekly:  d => addWeeks(d, 1),
  monthly: d => addMonths(d, 1),
};

// ─── Main component ───────────────────────────────────────────────────────────

interface ExportHubProps { isOpen: boolean; onClose: () => void; }

export default function ExportHub({ isOpen, onClose }: ExportHubProps) {
  const { expenses } = useExpenses();

  const [tab,           setTab]           = useState<Tab>('destinations');
  const [integrations,  setIntegrations]  = useState<Integration[]>(DEFAULT_INTEGRATIONS);
  const [history,       setHistory]       = useState<HistoryEntry[]>([]);
  const [schedules,     setSchedules]     = useState<Schedule[]>([]);
  const [connectingId,  setConnectingId]  = useState<IntegrationId | null>(null);
  const [shareLink,     setShareLink]     = useState<ShareLink | null>(null);
  const [showQR,        setShowQR]        = useState(false);
  const [copied,        setCopied]        = useState(false);
  const [exportingId,   setExportingId]   = useState<string | null>(null);
  const [toast,         setToast]         = useState<string | null>(null);
  const [newSchedule,   setNewSchedule]   = useState<{ templateId: string; integrationId: IntegrationId; frequency: Frequency } | null>(null);
  const [emailTarget,   setEmailTarget]   = useState('israel.antoine@vei-edu.com');
  const [showEmailSend, setShowEmailSend] = useState(false);
  const [sendingEmail,  setSendingEmail]  = useState(false);
  const [emailTemplate, setEmailTemplate] = useState(TEMPLATES[0].id);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIntegrations(loadIntegrations());
      setHistory(loadHistory());
      setSchedules(loadSchedules());
      setTab('destinations');
      setShareLink(null);
      setShowQR(false);
      setNewSchedule(null);
      setShowEmailSend(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  // ── Connect flow ──
  const handleConnect = useCallback(async (id: IntegrationId) => {
    setConnectingId(id);
    await new Promise(r => setTimeout(r, 1600));
    setIntegrations(prev => {
      const next = prev.map(i =>
        i.id === id
          ? { ...i, connected: true, connectedAs: 'israel.antoine@vei-edu.com', lastSync: new Date().toISOString() }
          : i
      );
      saveIntegrations(next);
      return next;
    });
    setConnectingId(null);
    showToast(`Connected to ${DEFAULT_INTEGRATIONS.find(i => i.id === id)?.name}`);
  }, [showToast]);

  const handleDisconnect = useCallback((id: IntegrationId) => {
    setIntegrations(prev => {
      const next = prev.map(i => i.id === id ? { ...i, connected: false, connectedAs: undefined, lastSync: undefined } : i);
      saveIntegrations(next);
      return next;
    });
    showToast('Disconnected');
  }, [showToast]);

  // ── Template export ──
  const handleTemplateExport = useCallback(async (templateId: string) => {
    const t = TEMPLATES.find(t => t.id === templateId);
    if (!t) return;
    setExportingId(templateId);
    await new Promise(r => setTimeout(r, 900));
    const filtered = filterByTemplate(expenses, t);
    downloadTemplate(expenses, t);
    const entry: HistoryEntry = {
      id: generateToken(),
      timestamp: new Date().toISOString(),
      templateName: t.name,
      format: t.format,
      records: filtered.length,
      destination: 'Device',
      status: 'completed',
      sizeKb: Math.round(filtered.length * 0.4 + 2),
    };
    setHistory(prev => { const next = [entry, ...prev]; saveHistory(next); return next; });
    setExportingId(null);
    showToast(`${t.name} downloaded`);
  }, [expenses, showToast]);

  // ── Email send ──
  const handleEmailSend = useCallback(async () => {
    const t = TEMPLATES.find(t => t.id === emailTemplate);
    if (!t) return;
    setSendingEmail(true);
    await new Promise(r => setTimeout(r, 2000));
    const filtered = filterByTemplate(expenses, t);
    const entry: HistoryEntry = {
      id: generateToken(),
      timestamp: new Date().toISOString(),
      templateName: t.name,
      format: t.format,
      records: filtered.length,
      destination: 'Email',
      status: 'completed',
      sizeKb: Math.round(filtered.length * 0.4 + 2),
    };
    setHistory(prev => { const next = [entry, ...prev]; saveHistory(next); return next; });
    setSendingEmail(false);
    setShowEmailSend(false);
    showToast(`Report sent to ${emailTarget}`);
  }, [emailTemplate, expenses, emailTarget, showToast]);

  // ── Share link ──
  const handleGenerateLink = useCallback((fmt: ExportFormat) => {
    const link: ShareLink = {
      token: generateToken(),
      format: fmt,
      createdAt: new Date().toISOString(),
      expiresIn: '7d',
      views: 0,
    };
    setShareLink(link);
    setShowQR(false);
  }, []);

  const handleCopy = useCallback(() => {
    if (!shareLink) return;
    navigator.clipboard.writeText(`https://expenseai.link/s/${shareLink.token}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [shareLink]);

  // ── Schedule ──
  const handleAddSchedule = useCallback(() => {
    if (!newSchedule) return;
    const now = new Date();
    const s: Schedule = {
      id: generateToken(),
      templateId: newSchedule.templateId,
      integrationId: newSchedule.integrationId,
      frequency: newSchedule.frequency,
      active: true,
      nextRun: FREQ_NEXT[newSchedule.frequency](now).toISOString(),
    };
    setSchedules(prev => { const next = [...prev, s]; saveSchedules(next); return next; });
    setNewSchedule(null);
    showToast('Schedule created');
  }, [newSchedule, showToast]);

  const handleToggleSchedule = useCallback((id: string) => {
    setSchedules(prev => {
      const next = prev.map(s => s.id === id ? { ...s, active: !s.active } : s);
      saveSchedules(next);
      return next;
    });
  }, []);

  const handleDeleteSchedule = useCallback((id: string) => {
    setSchedules(prev => { const next = prev.filter(s => s.id !== id); saveSchedules(next); return next; });
    showToast('Schedule removed');
  }, [showToast]);

  const connectedCount = integrations.filter(i => i.connected).length;

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(2px)' }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 z-40 w-full max-w-[480px] flex flex-col bg-white shadow-2xl overflow-hidden">

        {/* ── Gradient header ── */}
        <div className="shrink-0" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}>
          <div className="flex items-start justify-between px-5 pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
                <Cloud className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Export & Integrations</h2>
                <p className="text-xs text-indigo-200 mt-0.5">
                  {connectedCount} service{connectedCount !== 1 ? 's' : ''} connected
                  {history.length > 0 && ` · Last export ${formatDistanceToNow(parseISO(history[0].timestamp))} ago`}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-indigo-200 hover:text-white hover:bg-white/20 transition-colors mt-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tab bar */}
          <div className="flex px-2 gap-0.5">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-t-lg transition-all ${
                  tab === id
                    ? 'bg-white text-indigo-700'
                    : 'text-indigo-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto">

          {/* ══ DESTINATIONS TAB ══════════════════════════════════════════════ */}
          {tab === 'destinations' && (
            <div className="p-4 space-y-5">

              {/* Integrations grid */}
              <section>
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-3">Services</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {integrations.map(intg => {
                    const isConnecting = connectingId === intg.id;
                    return (
                      <div
                        key={intg.id}
                        className={`relative rounded-xl border-2 p-3 transition-all ${
                          intg.connected ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white'
                        }`}
                      >
                        {/* Accent dot */}
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xl leading-none">{intg.icon}</span>
                            <span className="text-xs font-bold text-slate-800">{intg.name}</span>
                          </div>
                          {intg.connected && (
                            <div className="w-2 h-2 rounded-full bg-emerald-400 mt-0.5 shrink-0" />
                          )}
                        </div>

                        <p className="text-[10px] text-slate-400 mb-3 leading-tight">{intg.tagline}</p>

                        {intg.connected ? (
                          <div className="space-y-1.5">
                            {intg.connectedAs && (
                              <p className="text-[10px] text-emerald-600 font-medium truncate">{intg.connectedAs}</p>
                            )}
                            {intg.lastSync && (
                              <p className="text-[10px] text-slate-400">
                                Synced {formatDistanceToNow(parseISO(intg.lastSync))} ago
                              </p>
                            )}
                            {intg.id === 'email' ? (
                              <button
                                onClick={() => setShowEmailSend(v => !v)}
                                className="w-full text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg py-1.5 transition-colors"
                              >
                                Send Report →
                              </button>
                            ) : (
                              <button
                                onClick={() => handleDisconnect(intg.id)}
                                className="w-full text-[10px] font-medium text-slate-400 hover:text-red-500 transition-colors"
                              >
                                Disconnect
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => handleConnect(intg.id)}
                            disabled={isConnecting}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-semibold rounded-lg transition-colors bg-slate-900 text-white hover:bg-slate-700 disabled:opacity-60"
                          >
                            {isConnecting ? (
                              <><Loader2 className="w-3 h-3 animate-spin" /> Connecting…</>
                            ) : (
                              'Connect'
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Email compose panel */}
              {showEmailSend && (
                <section className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> Send Report via Email
                  </p>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Recipient</label>
                    <input
                      type="email"
                      value={emailTarget}
                      onChange={e => setEmailTarget(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Template</label>
                    <select
                      value={emailTemplate}
                      onChange={e => setEmailTemplate(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                    >
                      {TEMPLATES.map(t => (
                        <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowEmailSend(false)}
                      className="flex-1 py-2 text-xs font-medium text-slate-500 hover:text-slate-700 border border-slate-200 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleEmailSend}
                      disabled={sendingEmail || !emailTarget}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60"
                    >
                      {sendingEmail ? <><Loader2 className="w-3 h-3 animate-spin" /> Sending…</> : 'Send Report'}
                    </button>
                  </div>
                </section>
              )}

              {/* Share link */}
              <section>
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-3">Share Link</p>
                {!shareLink ? (
                  <div className="bg-gradient-to-br from-slate-50 to-indigo-50 rounded-xl border border-indigo-100 p-4">
                    <p className="text-xs text-slate-600 mb-3">Generate a secure link to share your expense data — no account required for recipients.</p>
                    <div className="flex gap-2">
                      {(['csv', 'json', 'pdf'] as ExportFormat[]).map(fmt => (
                        <button
                          key={fmt}
                          onClick={() => handleGenerateLink(fmt)}
                          className="flex-1 py-2 text-[11px] font-bold uppercase rounded-lg border-2 border-dashed border-indigo-200 text-indigo-500 hover:border-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 transition-all"
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Share2 className="w-3.5 h-3.5 text-indigo-500" />
                        <span className="text-xs font-bold text-slate-700">Shareable Link</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${FORMAT_COLOR[shareLink.format]}`}>
                          {shareLink.format}
                        </span>
                      </div>
                      <button onClick={() => { setShareLink(null); setShowQR(false); }} className="text-[10px] text-slate-400 hover:text-slate-600">Reset</button>
                    </div>

                    <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2">
                      <code className="flex-1 text-[11px] text-slate-600 font-mono truncate">
                        expenseai.link/s/{shareLink.token}
                      </code>
                      <button onClick={handleCopy} className="shrink-0 text-indigo-500 hover:text-indigo-700 transition-colors">
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowQR(v => !v)}
                        className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-indigo-600 transition-colors"
                      >
                        {showQR ? 'Hide' : 'Show'} QR Code
                      </button>
                      <span className="text-slate-200">·</span>
                      <span className="text-[11px] text-slate-400">Expires in 7 days</span>
                    </div>

                    {showQR && (
                      <div className="flex justify-center pt-1">
                        <QRCode token={shareLink.token} />
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ══ TEMPLATES TAB ═════════════════════════════════════════════════ */}
          {tab === 'templates' && (
            <div className="p-4 space-y-2.5">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Ready-made templates</p>

              {TEMPLATES.map(t => {
                const isExporting = exportingId === t.id;
                return (
                  <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-4 hover:border-indigo-200 hover:shadow-sm transition-all group">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-xl shrink-0 group-hover:bg-indigo-50 transition-colors">
                        {t.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-800">{t.name}</span>
                          {t.badge && (
                            <span className="text-[10px] font-bold bg-indigo-100 text-indigo-600 px-1.5 py-0.5 rounded-full">{t.badge}</span>
                          )}
                          <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${FORMAT_COLOR[t.format]}`}>
                            {t.format}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{t.description}</p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          📅 {t.dateRange === 'all' ? 'All time' : t.dateRange.replace(/-/g, ' ')}
                          {t.categories.length > 0 && ` · ${t.categories.join(', ')}`}
                          {' · '}{filterByTemplate(expenses, t).length} records
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-50">
                      <button
                        onClick={() => handleTemplateExport(t.id)}
                        disabled={isExporting}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60"
                      >
                        {isExporting
                          ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Preparing…</>
                          : <><Download className="w-3.5 h-3.5" /> Download</>}
                      </button>
                      <button
                        onClick={() => { setTab('schedule'); setNewSchedule({ templateId: t.id, integrationId: 'email', frequency: 'monthly' }); }}
                        className="flex items-center gap-1 py-2 px-3 text-xs font-medium text-slate-500 hover:text-indigo-600 border border-slate-200 hover:border-indigo-200 rounded-lg transition-colors"
                      >
                        <Clock className="w-3.5 h-3.5" /> Schedule
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ══ SCHEDULE TAB ══════════════════════════════════════════════════ */}
          {tab === 'schedule' && (
            <div className="p-4 space-y-5">
              {/* Active schedules */}
              {schedules.length > 0 && (
                <section>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-3">Active schedules</p>
                  <div className="space-y-2.5">
                    {schedules.map(s => {
                      const t = TEMPLATES.find(t => t.id === s.templateId);
                      const intg = integrations.find(i => i.id === s.integrationId);
                      return (
                        <div key={s.id} className={`rounded-xl border-2 p-4 transition-all ${s.active ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-200 bg-slate-50'}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-base leading-none">{t?.icon ?? '📤'}</span>
                                <span className="text-xs font-bold text-slate-800">{t?.name ?? 'Export'}</span>
                                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${FORMAT_COLOR[t?.format ?? 'csv']}`}>
                                  {t?.format}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1">
                                {intg?.icon} {intg?.name} · {s.frequency}
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Next run: {format(parseISO(s.nextRun), 'MMM d, yyyy')}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button onClick={() => handleToggleSchedule(s.id)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                                {s.active
                                  ? <ToggleRight className="w-6 h-6 text-indigo-600" />
                                  : <ToggleLeft className="w-6 h-6" />}
                              </button>
                              <button onClick={() => handleDeleteSchedule(s.id)} className="text-slate-300 hover:text-red-400 transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* New schedule form */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">New schedule</p>
                  {!newSchedule && (
                    <button
                      onClick={() => setNewSchedule({ templateId: TEMPLATES[0].id, integrationId: 'email', frequency: 'monthly' })}
                      className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  )}
                </div>

                {newSchedule && (
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1.5">Template</label>
                      <select
                        value={newSchedule.templateId}
                        onChange={e => setNewSchedule(s => s && ({ ...s, templateId: e.target.value }))}
                        className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                      >
                        {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1.5">Destination</label>
                      <select
                        value={newSchedule.integrationId}
                        onChange={e => setNewSchedule(s => s && ({ ...s, integrationId: e.target.value as IntegrationId }))}
                        className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                      >
                        {integrations.map(i => (
                          <option key={i.id} value={i.id} disabled={!i.connected}>
                            {i.icon} {i.name}{!i.connected ? ' (not connected)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1.5">Frequency</label>
                      <div className="flex gap-2">
                        {(['daily', 'weekly', 'monthly'] as Frequency[]).map(f => (
                          <button
                            key={f}
                            onClick={() => setNewSchedule(s => s && ({ ...s, frequency: f }))}
                            className={`flex-1 py-2 text-[11px] font-semibold capitalize rounded-lg border-2 transition-all ${
                              newSchedule.frequency === f
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 text-slate-500 hover:border-slate-300'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => setNewSchedule(null)} className="flex-1 py-2 text-xs text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                        Cancel
                      </button>
                      <button
                        onClick={handleAddSchedule}
                        disabled={!integrations.find(i => i.id === newSchedule.integrationId)?.connected}
                        className="flex-1 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Create Schedule
                      </button>
                    </div>
                  </div>
                )}

                {schedules.length === 0 && !newSchedule && (
                  <div className="text-center py-8 text-slate-400">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-xs">No scheduled exports yet</p>
                    <p className="text-[11px] mt-0.5">Set up recurring reports to destinations you connect</p>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ══ HISTORY TAB ═══════════════════════════════════════════════════ */}
          {tab === 'history' && (
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Export history</p>
                <span className="text-[11px] text-slate-400">{history.length} exports</span>
              </div>

              {history.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">No exports recorded yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {history.map((e, idx) => (
                    <div key={e.id} className="flex items-center gap-3 bg-white rounded-xl border border-slate-100 px-4 py-3 hover:border-slate-200 transition-colors">
                      {/* Timeline dot */}
                      <div className="shrink-0 flex flex-col items-center">
                        <div className={`w-2.5 h-2.5 rounded-full ${e.status === 'completed' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                        {idx < history.length - 1 && <div className="w-px h-4 bg-slate-100 mt-1" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-800 truncate">{e.templateName}</span>
                          <span className={`shrink-0 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${FORMAT_COLOR[e.format]}`}>
                            {e.format}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {e.destination} · {e.records} records
                          {e.sizeKb > 0 && ` · ${e.sizeKb} KB`}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-[10px] text-slate-400">
                          {formatDistanceToNow(parseISO(e.timestamp))} ago
                        </p>
                        {e.status === 'failed' && (
                          <span className="text-[10px] text-red-400 font-medium">Failed</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Status footer ── */}
        <div className="shrink-0 border-t border-slate-100 px-4 py-3 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] text-slate-500">
              {expenses.length} records · {formatCurrency(expenses.reduce((s, e) => s + e.amount, 0))} total
            </span>
          </div>
          <button
            onClick={() => { setTab('templates'); }}
            className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            Quick export <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 pointer-events-none">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          {toast}
        </div>
      )}
    </>
  );
}
