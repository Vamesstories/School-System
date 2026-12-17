import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Megaphone,
  Users,
  Wallet,
} from 'lucide-react';
import type { ModuleId, SmartAlert, SmsState, UserAccount } from '../types/sms';
import { ROLE_META } from '../data/defaultData';
import { evaluateSmartRules, formatCurrency, getScopedInvoices, getScopedStudents, hasPerm } from '../utils/rbac';

interface DashboardViewProps {
  state: SmsState;
  user: UserAccount;
  onNavigate: (tab: ModuleId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ state, user, onNavigate }) => {
  const students = getScopedStudents(state, user);
  const invoices = getScopedInvoices(state, user);
  const totalFees = invoices.reduce((sum, i) => sum + i.amount, 0);
  const collectedFees = invoices.reduce((sum, i) => sum + i.paid, 0);
  const pendingFees = Math.max(0, totalFees - collectedFees);
  const collectionPct = totalFees > 0 ? Math.round((collectedFees / totalFees) * 100) : 100;
  const smartAlerts: SmartAlert[] = evaluateSmartRules(state, user);
  const actionableAlerts = smartAlerts.filter((a) => a.severity !== 'positive');

  // Attendance trend points across Mon-Fri
  const trendData = [
    { day: 'Mon', pct: 94 },
    { day: 'Tue', pct: 96 },
    { day: 'Wed', pct: 92 },
    { day: 'Thu', pct: 95 },
    { day: 'Fri', pct: 97 },
  ];
  const svgW = 460;
  const svgH = 170;
  const padX = 28;
  const padY = 20;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;
  const points = trendData.map((d, idx) => {
    const x = padX + (idx / (trendData.length - 1)) * plotW;
    const y = padY + ((100 - d.pct) / 20) * plotH;
    return { ...d, x, y };
  });
  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath = `M ${points[0].x},${svgH - padY} L ${points.map((p) => `${p.x},${p.y}`).join(' L ')} L ${points[points.length - 1].x},${svgH - padY} Z`;

  const donutRadius = 52;
  const donutCirc = 2 * Math.PI * donutRadius;
  const collectedDash = (collectionPct / 100) * donutCirc;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back, {user.name}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {ROLE_META[user.role].label} · {state.settings.schoolName} · {state.settings.academicYear} {state.settings.term}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasPerm(state, user, 'smart', 'read') && (
            <button
              type="button"
              onClick={() => onNavigate('smart')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              Open Smart Intelligence
            </button>
          )}
          {hasPerm(state, user, 'notices', 'create') && (
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              <Megaphone className="w-3.5 h-3.5" />
              Post Notice
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Students (Scoped)</span>
            <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-2xl font-bold mt-2 tabular-nums text-slate-900 dark:text-slate-100">{students.length}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Active enrollment</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Teaching Staff</span>
            <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold mt-2 tabular-nums text-slate-900 dark:text-slate-100">{state.teachers.length}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Across {state.classes.length} classes</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Fees Collected</span>
            <Wallet className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="text-2xl font-bold mt-2 tabular-nums text-slate-900 dark:text-slate-100">{formatCurrency(collectedFees)}</div>
          <div className="text-xs text-amber-600 dark:text-amber-400 mt-1 tabular-nums">Pending: {formatCurrency(pendingFees)}</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Smart Rule Flags</span>
            <AlertTriangle className={`w-4 h-4 ${actionableAlerts.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
          </div>
          <div className="text-2xl font-bold mt-2 tabular-nums text-slate-900 dark:text-slate-100">{actionableAlerts.length}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {actionableAlerts.length > 0 ? 'Items needing attention' : 'All indicators nominal'}
          </div>
        </div>
      </div>

      {/* Live Smart System Risk Feed */}
      {hasPerm(state, user, 'smart', 'read') && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">Smart System Live Monitor</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('smart')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              Run AI Executive Briefing <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {smartAlerts.slice(0, 4).map((alert) => (
              <div key={alert.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {alert.severity === 'positive' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        alert.severity === 'critical' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {alert.title}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400"> · {alert.category}</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{alert.detail}</div>
                  </div>
                </div>
                {hasPerm(state, user, alert.targetModule, 'read') && (
                  <button
                    type="button"
                    onClick={() => onNavigate(alert.targetModule)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inspect
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">Weekly Attendance Rate</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">Avg 94.8%</span>
          </div>
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-48 overflow-visible" role="img" aria-label="Weekly attendance chart">
            <defs>
              <linearGradient id="attFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {[85, 90, 95, 100].map((val) => {
              const y = padY + ((100 - val) / 20) * plotH;
              return (
                <g key={val}>
                  <line x1={padX} y1={y} x2={svgW - padX} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="3 3" />
                  <text x={2} y={y + 4} fontSize="10" fill="currentColor" className="text-slate-400 font-mono">
                    {val}%
                  </text>
                </g>
              );
            })}
            <path d={areaPath} fill="url(#attFill)" />
            <polyline fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={polylinePoints} />
            {points.map((p) => (
              <g key={p.day}>
                <circle cx={p.x} cy={p.y} r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                <text x={p.x} y={svgH - 2} textAnchor="middle" fontSize="11" fill="currentColor" className="text-slate-500 dark:text-slate-400">
                  {p.day}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">Fee Collection Status</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">{collectionPct}% collected</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-8 my-auto py-2">
            <svg width="136" height="136" viewBox="0 0 136 136" role="img" aria-label="Fee collection ratio">
              <circle cx="68" cy="68" r={donutRadius} fill="none" stroke="currentColor" className="text-amber-500/30 dark:text-amber-500/20" strokeWidth="16" />
              <circle
                cx="68"
                cy="68"
                r={donutRadius}
                fill="none"
                stroke="#10b981"
                strokeWidth="16"
                strokeDasharray={`${collectedDash} ${donutCirc}`}
                strokeLinecap="round"
                transform="rotate(-90 68 68)"
              />
              <text x="68" y="65" textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor" className="text-slate-900 dark:text-slate-100 font-mono">
                {collectionPct}%
              </text>
              <text x="68" y="82" textAnchor="middle" fontSize="10" fill="currentColor" className="text-slate-500 dark:text-slate-400">
                Collected
              </text>
            </svg>
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Collected</div>
                <div className="text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{formatCurrency(collectedFees)}</div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Outstanding Balance</div>
                <div className="text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">{formatCurrency(pendingFees)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notices & Calendar Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">Recent Notices</h2>
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.announcements.slice(0, 3).map((a) => (
              <div key={a.id} className="px-5 py-3.5">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{a.title}</span>
                  <span className="text-xs font-mono text-slate-400 whitespace-nowrap">{a.date}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{a.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              Upcoming Events
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
            >
              Open Calendar
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.events.slice(0, 4).map((ev) => (
              <div key={ev.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{ev.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {ev.type} · {ev.location || 'Campus'}
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums whitespace-nowrap">
                  {ev.date}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
