import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { ROLE_META } from '../data/defaultData';
import type { ModuleId, SmsState, UserAccount } from '../types/sms';
import { buildScopedContextPayload, evaluateSmartRules, hasPerm } from '../utils/rbac';

interface SmartIntelligenceViewProps {
  state: SmsState;
  user: UserAccount;
  updateState: (updater: (prev: SmsState) => SmsState, auditAction?: string, auditDetail?: string) => void;
  onNavigate: (tab: ModuleId) => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

interface BriefingResponse {
  headline: string;
  alerts: Array<{
    severity: string;
    category: string;
    title: string;
    detail: string;
    recommendedAction: string;
    targetModule: ModuleId;
  }>;
  priorities: Array<{
    task: string;
    impact: string;
    targetModule: ModuleId;
  }>;
}

interface ChatTurn {
  sender: 'user' | 'assistant';
  text: string;
}

const ROLE_PROMPTS: Record<string, string[]> = {
  admin: [
    'Summarize urgent academic, financial, and inventory risks right now.',
    'Which students have overdue fee balances and what is the total exposure?',
    'List pending staff leave requests and upcoming events.',
  ],
  teacher: [
    'Which students in my classes need academic support or attendance follow-up?',
    'Summarize term grade averages for my assigned classes.',
    'Suggest a classroom intervention focus for next week.',
  ],
  student: [
    'Summarize my Term 1 subject scores and identify my strongest and weakest subjects.',
    'Do I have any pending homework or fee balances?',
    'Create a 5-day revision schedule based on my grades.',
  ],
  parent: [
    'How is Brian performing across Term 1 subjects and attendance?',
    'What is the current Term 1 fee balance and due date?',
    'Are there any upcoming parent meetings or school deadlines?',
  ],
  bursar: [
    'List all overdue or partial invoices with exact remaining balances.',
    'Which inventory items are currently at or below minimum stock?',
    'Summarize total fees collected vs. outstanding balance.',
  ],
};

export const SmartIntelligenceView: React.FC<SmartIntelligenceViewProps> = ({
  state,
  user,
  updateState,
  onNavigate,
  showToast,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'briefing' | 'assistant' | 'rules'>('briefing');
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [briefing, setBriefing] = useState<BriefingResponse | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([]);

  const canConfigureRules = hasPerm(state, user, 'smart', 'update');
  const liveRuleAlerts = evaluateSmartRules(state, user);

  const runAiBriefing = async () => {
    setBriefingLoading(true);
    setBriefingError(null);
    try {
      const scopedSummary = buildScopedContextPayload(state, user);
      const res = await fetch('/api/smart/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: user.role,
          userName: user.name,
          schoolName: state.settings.schoolName,
          term: `${state.settings.academicYear} ${state.settings.term}`,
          scopedSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate AI briefing.');
      setBriefing(data);
      updateState((prev) => prev, 'SMART_BRIEFING', `Generated AI Executive Briefing for role ${user.role}.`);
      showToast('AI Executive Briefing updated');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Smart AI service.';
      setBriefingError(msg);
      showToast(msg, 'error');
    } finally {
      setBriefingLoading(false);
    }
  };

  const sendChatQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || chatLoading) return;
    const nextHistory: ChatTurn[] = [...chatTurns, { sender: 'user', text: q }];
    setChatTurns(nextHistory);
    setChatInput('');
    setChatLoading(true);
    try {
      const scopedContext = buildScopedContextPayload(state, user);
      const res = await fetch('/api/smart/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: user.role,
          userName: user.name,
          schoolName: state.settings.schoolName,
          question: q,
          history: nextHistory,
          scopedContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Smart Assistant failed.');
      setChatTurns([...nextHistory, { sender: 'assistant', text: data.answer }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Smart Assistant error.';
      setChatTurns([...nextHistory, { sender: 'assistant', text: `Error: ${msg}` }]);
      showToast(msg, 'error');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-slate-900 dark:text-slate-100">
            <BrainCircuit className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Smart System Intelligence
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Role-scoped anomaly detection, AI executive briefings, and live decision support for {ROLE_META[user.role].label}.
          </p>
        </div>

        <button
          type="button"
          disabled={briefingLoading}
          onClick={runAiBriefing}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60 transition"
        >
          {briefingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {briefingLoading ? 'Analyzing School Data...' : 'Run AI Executive Scan'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab('briefing')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'briefing'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <BrainCircuit className="w-3.5 h-3.5" />
          Live Monitor & AI Briefing
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('assistant')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'assistant'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Smart Role Assistant
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('rules')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'rules'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Automation Rules ({state.smartRules.filter((r) => r.enabled).length})
        </button>
      </div>

      {activeSubTab === 'briefing' && (
        <div className="space-y-5">
          {briefingError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 rounded-xl p-4 text-xs font-medium text-rose-700 dark:text-rose-300">
              {briefingError}
            </div>
          )}

          {briefing && (
            <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900 rounded-xl p-6 space-y-5">
              <div>
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">AI Executive Synthesis</div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">{briefing.headline}</h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">AI Risk & Opportunity Findings</div>
                  {briefing.alerts.map((al, i) => (
                    <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{al.title}</span>
                        <span
                          className={`text-xs font-semibold ${
                            al.severity === 'critical'
                              ? 'text-rose-600 dark:text-rose-400'
                              : al.severity === 'warning'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {al.category} · {al.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{al.detail}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Action: {al.recommendedAction}</span>
                        {hasPerm(state, user, al.targetModule, 'read') && (
                          <button
                            type="button"
                            onClick={() => onNavigate(al.targetModule)}
                            className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            Open <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Top Priorities</div>
                  {briefing.priorities.map((pr, i) => (
                    <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{pr.task}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{pr.impact}</div>
                      {hasPerm(state, user, pr.targetModule, 'read') && (
                        <button
                          type="button"
                          onClick={() => onNavigate(pr.targetModule)}
                          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          Go to module →
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">Real-Time Rule Engine Scan</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Evaluated continuously against your {ROLE_META[user.role].label} data scope.
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">{liveRuleAlerts.length} signal(s)</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {liveRuleAlerts.map((alert) => (
                <div key={alert.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {alert.severity === 'positive' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          alert.severity === 'critical' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title} <span className="text-xs font-normal text-slate-500">· {alert.category}</span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{alert.detail}</div>
                      <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">{alert.recommendedAction}</div>
                    </div>
                  </div>
                  {hasPerm(state, user, alert.targetModule, 'read') && (
                    <button
                      type="button"
                      onClick={() => onNavigate(alert.targetModule)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Open Module
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'assistant' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[460px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm">Smart School Assistant</div>
              <div className="text-xs text-slate-500">
                Grounded strictly in data authorized for {user.name} ({ROLE_META[user.role].label}).
              </div>
            </div>
            {chatTurns.length > 0 && (
              <button type="button" onClick={() => setChatTurns([])} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
                Clear Conversation
              </button>
            )}
          </div>

          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[420px]">
            {chatTurns.length === 0 ? (
              <div className="py-6 space-y-4">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Ask any question about your scoped school records, student progress, attendance, fees, or operations:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {(ROLE_PROMPTS[user.role] || ROLE_PROMPTS.admin).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendChatQuestion(prompt)}
                      className="text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 bg-slate-50/60 dark:bg-slate-800/40 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chatTurns.map((turn, idx) => (
                <div key={idx} className={`flex ${turn.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-2xl rounded-xl px-4 py-3 text-sm whitespace-pre-line ${
                      turn.sender === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {turn.text}
                  </div>
                </div>
              ))
            )}
            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analyzing authorized records...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChatQuestion(chatInput);
            }}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Ask as ${ROLE_META[user.role].label}...`}
              className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      )}

      {activeSubTab === 'rules' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-bold text-base">Smart Monitoring Rules</h2>
            <p className="text-xs text-slate-500">
              {canConfigureRules
                ? 'Configure automated alert thresholds evaluated across school records.'
                : 'Read-only view of active smart monitoring rules for your role.'}
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.smartRules.map((rule) => (
              <div key={rule.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {rule.name} <span className="text-xs font-normal text-slate-500">· {rule.category}</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Visible to: {rule.allowedRoles.join(', ')}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500">{rule.thresholdLabel}</span>
                    <input
                      type="number"
                      disabled={!canConfigureRules}
                      value={rule.thresholdValue}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        updateState(
                          (prev) => ({
                            ...prev,
                            smartRules: prev.smartRules.map((r) => (r.id === rule.id ? { ...r, thresholdValue: val } : r)),
                          }),
                          'SMART_RULE_UPDATE',
                          `Updated rule ${rule.name} threshold to ${val}.`,
                        );
                      }}
                      className="w-20 px-2.5 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-60"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!canConfigureRules}
                    onClick={() => {
                      updateState(
                        (prev) => ({
                          ...prev,
                          smartRules: prev.smartRules.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)),
                        }),
                        'SMART_RULE_TOGGLE',
                        `${rule.enabled ? 'Disabled' : 'Enabled'} smart rule ${rule.name}.`,
                      );
                      showToast(`${rule.name} ${rule.enabled ? 'disabled' : 'enabled'}`);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                      rule.enabled
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {rule.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
