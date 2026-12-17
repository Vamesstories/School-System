import React, { useEffect, useState } from 'react';
import {
  Award,
  Banknote,
  BedDouble,
  Bell,
  BookOpen,
  Boxes,
  BrainCircuit,
  Bus,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  FileBadge2,
  GraduationCap,
  HeartPulse,
  Laptop,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Power,
  Scale,
  Search,
  Settings,
  Shield,
  Sun,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AttendanceView,
  ClassesView,
  ExamsView,
  FinanceView,
  LibraryView,
  NoticesView,
  StudentsView,
  TeachersView,
} from './components/CoreModules';
import { DashboardView } from './components/DashboardView';
import { LoginScreen } from './components/LoginScreen';
import {
  AdmissionsView,
  CalendarView,
  CertificatesView,
  DisciplineView,
  HealthView,
  HostelView,
  HrView,
  InventoryView,
  LmsView,
  MessagesView,
  RbacView,
  SettingsView,
  TransportView,
} from './components/OperationsModules';
import { SmartIntelligenceView } from './components/SmartIntelligenceView';
import { ALL_MODULES, DEFAULT_STATE, ROLE_META, SESSION_KEY, STORAGE_KEY } from './data/defaultData';
import type { ModuleId, SessionState, SmsState, StudentRecord, UserAccount } from './types/sms';
import { getScopedInvoices, getScopedStudents, hasPerm, mergeWithDefaultState, uid } from './utils/rbac';

const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  smart: BrainCircuit,
  notices: Megaphone,
  calendar: CalendarRange,
  messages: MessageSquare,
  students: GraduationCap,
  admissions: UserPlus,
  classes: CalendarDays,
  attendance: ClipboardCheck,
  lms: Laptop,
  exams: Award,
  library: BookOpen,
  finance: Wallet,
  transport: Bus,
  hostel: BedDouble,
  inventory: Boxes,
  teachers: Users,
  hr: Banknote,
  health: HeartPulse,
  discipline: Scale,
  certificates: FileBadge2,
  rbac: Shield,
  settings: Settings,
};

function loadInitialState(): SmsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    return mergeWithDefaultState(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function loadInitialSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [state, setState] = useState<SmsState>(loadInitialState);
  const [session, setSession] = useState<SessionState | null>(loadInitialSession);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileStudent, setProfileStudent] = useState<StudentRecord | null>(null);
  const [toasts, setToasts] = useState<Array<{ id: string; msg: string; type: 'success' | 'info' | 'error' }>>([]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }, [session]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode);
    document.title = `${state.settings.schoolName} — Role-Based Smart SMS`;
  }, [state.darkMode, state.settings.schoolName]);

  const currentUser: UserAccount | null = session
    ? state.users.find((u) => u.id === session.userId) || null
    : null;

  const showToast = (msg: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = uid('T');
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const appendAudit = (
    prev: SmsState,
    action: string,
    details: string,
    overrideUser?: { name: string; role: string } | null,
  ): SmsState => {
    const actor = overrideUser || currentUser;
    const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const entry = {
      id: uid('LOG'),
      timestamp: ts,
      user: actor ? actor.name : 'Guest',
      role: actor ? actor.role : 'guest',
      action,
      details,
    };
    return {
      ...prev,
      auditLogs: [entry, ...prev.auditLogs].slice(0, 200),
    };
  };

  const updateState = (updater: (prev: SmsState) => SmsState, auditAction?: string, auditDetail?: string) => {
    setState((prev) => {
      const next = updater(prev);
      return auditAction && auditDetail ? appendAudit(next, auditAction, auditDetail) : next;
    });
  };

  const handleLogin = (emailInput: string, passwordInput: string): string | null => {
    const email = emailInput.trim().toLowerCase();
    const user = state.users.find((u) => u.email.toLowerCase() === email && u.password === passwordInput);
    if (!user) {
      setState((prev) => appendAudit(prev, 'LOGIN_FAILED', `Failed login attempt for ${email}.`, { name: email, role: 'guest' }));
      return 'Invalid email or password. Use one of the demo accounts on the right.';
    }
    if (user.status !== 'Active') {
      setState((prev) => appendAudit(prev, 'LOGIN_BLOCKED', `Inactive account tried to log in: ${email}.`, user));
      return 'This account has been deactivated. Contact the Administrator.';
    }
    setSession({ userId: user.id, impersonatedFromId: null });
    setState((prev) => appendAudit({ ...prev, activeTab: 'dashboard' }, 'LOGIN', `${user.name} signed in as ${user.role.toUpperCase()}.`, user));
    showToast(`Welcome back, ${user.name}!`);
    return null;
  };

  const handleLogout = () => {
    if (currentUser) {
      setState((prev) => appendAudit(prev, 'LOGOUT', `${currentUser.name} signed out.`, currentUser));
    }
    setSession(null);
    setProfileStudent(null);
    showToast('Signed out successfully', 'info');
  };

  const handleImpersonate = (targetUserId: string) => {
    if (!targetUserId || !session) return;
    const originalAdminId = session.impersonatedFromId || session.userId;
    const target = state.users.find((u) => u.id === targetUserId);
    const adminUser = state.users.find((u) => u.id === originalAdminId);
    if (!target) return;
    setSession({ userId: target.id, impersonatedFromId: originalAdminId });
    setState((prev) =>
      appendAudit({ ...prev, activeTab: 'dashboard' }, 'IMPERSONATE', `Admin switched view to ${target.name} (${target.role}).`, adminUser),
    );
    showToast(`Viewing as ${target.name} (${target.role})`, 'info');
  };

  const stopImpersonating = () => {
    if (!session?.impersonatedFromId) return;
    setSession({ userId: session.impersonatedFromId, impersonatedFromId: null });
    setState((prev) => ({ ...prev, activeTab: 'dashboard' }));
    showToast('Returned to Administrator session');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SESSION_KEY);
    setState(structuredClone(DEFAULT_STATE));
    setSession(null);
    showToast('Demo data reset to defaults', 'info');
  };

  const navigate = (tab: ModuleId) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
    setSidebarOpen(false);
  };

  // Global search results scoped strictly by active role & module permissions
  const searchMatches = (() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !currentUser) return [];
    const results: Array<{ type: string; label: string; sub: string; onClick: () => void }> = [];
    if (hasPerm(state, currentUser, 'students', 'read')) {
      getScopedStudents(state, currentUser)
        .filter((s) => s.name.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((s) =>
          results.push({
            type: 'Student',
            label: s.name,
            sub: s.className,
            onClick: () => {
              setProfileStudent(s);
              setSearchQuery('');
            },
          }),
        );
    }
    if (hasPerm(state, currentUser, 'teachers', 'read')) {
      state.teachers
        .filter((t) => t.name.toLowerCase().includes(q))
        .slice(0, 2)
        .forEach((t) =>
          results.push({
            type: 'Teacher',
            label: t.name,
            sub: t.subject,
            onClick: () => {
              navigate('teachers');
              setSearchQuery('');
            },
          }),
        );
    }
    if (hasPerm(state, currentUser, 'finance', 'read')) {
      getScopedInvoices(state, currentUser)
        .filter((i) => i.id.toLowerCase().includes(q) || i.title.toLowerCase().includes(q))
        .slice(0, 2)
        .forEach((i) =>
          results.push({
            type: 'Invoice',
            label: i.id,
            sub: i.title,
            onClick: () => {
              navigate('finance');
              setSearchQuery('');
            },
          }),
        );
    }
    return results;
  })();

  if (!session || !currentUser) {
    return (
      <>
        <LoginScreen
          schoolName={state.settings.schoolName}
          onLogin={handleLogin}
          onToggleTheme={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const groups: Array<'Core' | 'Academics' | 'Operations' | 'People & Welfare' | 'System'> = [
    'Core',
    'Academics',
    'Operations',
    'People & Welfare',
    'System',
  ];
  const isAdminReal = currentUser.role === 'admin' || !!session.impersonatedFromId;
  const roleMeta = ROLE_META[currentUser.role];

  const renderModule = () => {
    if (!hasPerm(state, currentUser, state.activeTab, 'read')) {
      const mod = ALL_MODULES.find((m) => m.id === state.activeTab);
      return (
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <div className="text-xs font-bold uppercase tracking-widest text-rose-600 mb-1">403 · Access Denied</div>
            <h2 className="text-xl font-bold mb-2">Restricted Module</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Your current role (<strong className="uppercase">{currentUser.role}</strong>) does not have read permission for{' '}
              <strong>{mod?.label || state.activeTab}</strong>.
            </p>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      );
    }

    const commonCore = {
      state,
      user: currentUser,
      updateState,
      showToast,
      onOpenStudentProfile: (s: StudentRecord) => setProfileStudent(s),
    };

    const commonOps = {
      state,
      user: currentUser,
      sessionUserId: session.userId,
      updateState,
      showToast,
      onResetDemoData: resetDemoData,
    };

    switch (state.activeTab) {
      case 'dashboard':
        return <DashboardView state={state} user={currentUser} onNavigate={navigate} />;
      case 'smart':
        return (
          <SmartIntelligenceView
            state={state}
            user={currentUser}
            updateState={updateState}
            onNavigate={navigate}
            showToast={showToast}
          />
        );
      case 'students':
        return <StudentsView {...commonCore} />;
      case 'teachers':
        return <TeachersView state={state} />;
      case 'classes':
        return <ClassesView state={state} user={currentUser} />;
      case 'attendance':
        return <AttendanceView {...commonCore} />;
      case 'exams':
        return <ExamsView {...commonCore} />;
      case 'finance':
        return <FinanceView {...commonCore} />;
      case 'library':
        return <LibraryView state={state} />;
      case 'notices':
        return <NoticesView {...commonCore} />;
      case 'admissions':
        return <AdmissionsView {...commonOps} />;
      case 'lms':
        return <LmsView {...commonOps} />;
      case 'transport':
        return <TransportView {...commonOps} />;
      case 'hostel':
        return <HostelView {...commonOps} />;
      case 'health':
        return <HealthView {...commonOps} />;
      case 'hr':
        return <HrView {...commonOps} />;
      case 'messages':
        return <MessagesView {...commonOps} />;
      case 'inventory':
        return <InventoryView {...commonOps} />;
      case 'discipline':
        return <DisciplineView {...commonOps} />;
      case 'calendar':
        return <CalendarView {...commonOps} />;
      case 'certificates':
        return <CertificatesView state={state} user={currentUser} />;
      case 'rbac':
        return <RbacView {...commonOps} />;
      case 'settings':
        return <SettingsView {...commonOps} />;
      default:
        return <DashboardView state={state} user={currentUser} onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transform transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-sm truncate">{state.settings.schoolName}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {state.settings.academicYear} · {state.settings.term}
              </div>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          {groups.map((grp) => {
            const items = ALL_MODULES.filter((m) => m.group === grp && hasPerm(state, currentUser, m.id, 'read'));
            if (items.length === 0) return null;
            return (
              <div key={grp}>
                <div className="px-3 pb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">{grp}</div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = MODULE_ICONS[item.id];
                    const active = state.activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
          <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
              {currentUser.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold truncate">{currentUser.name}</div>
              <div className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 truncate">{roleMeta.label}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {session.impersonatedFromId && (
          <div className="bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              <span>
                Impersonating {currentUser.name} ({roleMeta.label}) — actions are scoped to this role.
              </span>
            </div>
            <button
              type="button"
              onClick={stopImpersonating}
              className="px-2.5 py-0.5 rounded-lg bg-slate-950 text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Exit Impersonation
            </button>
          </div>
        )}

        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search authorized records..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 rounded-xl outline-none transition"
              />
              {searchQuery.trim() && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-72 overflow-y-auto z-50">
                  {searchMatches.length > 0 ? (
                    searchMatches.map((m, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={m.onClick}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between border-b last:border-0 border-slate-100 dark:border-slate-800 cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-medium">{m.label}</div>
                          <div className="text-xs text-slate-500">{m.sub}</div>
                        </div>
                        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{m.type}</span>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 text-xs text-slate-500 text-center">No authorized records found.</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isAdminReal && (
              <div className="hidden md:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl">
                <UserCog className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <select
                  value=""
                  onChange={(e) => handleImpersonate(e.target.value)}
                  className="bg-transparent text-xs font-semibold outline-none cursor-pointer pr-1"
                  aria-label="Impersonate user"
                >
                  <option value="" className="dark:bg-slate-900">
                    Switch / Impersonate...
                  </option>
                  {state.users
                    .filter((x) => x.id !== currentUser.id && x.status === 'Active')
                    .map((x) => (
                      <option key={x.id} value={x.id} className="dark:bg-slate-900">
                        {x.name} ({x.role})
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-semibold text-sm">Notifications</span>
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => ({ ...prev, notificationsRead: true }));
                        setNotifOpen(false);
                      }}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                    {state.announcements.slice(0, 4).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          navigate('notices');
                          setNotifOpen(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="text-xs font-semibold truncate">{a.title}</span>
                          <span className="text-[11px] font-mono text-slate-400">{a.date}</span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2">{a.body}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Toggle Theme"
            >
              {state.darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              title="Sign Out"
            >
              <Power className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{renderModule()}</main>
      </div>

      {/* Student Profile Drawer */}
      {profileStudent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProfileStudent(null);
          }}
        >
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg h-full shadow-2xl flex flex-col overflow-y-auto border-l border-slate-200 dark:border-slate-800">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">{profileStudent.name}</h2>
                <p className="text-xs text-slate-500 font-mono">
                  {profileStudent.studentId} · {profileStudent.className}
                </p>
              </div>
              <button type="button" onClick={() => setProfileStudent(null)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
                <div>
                  <span className="text-xs text-slate-500 block">Email</span>
                  <strong>{profileStudent.email}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Gender</span>
                  <strong>{profileStudent.gender}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Date of Birth</span>
                  <strong className="font-mono">{profileStudent.dob}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Status</span>
                  <strong className="text-emerald-600">{profileStudent.status}</strong>
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-500 block mb-1">Guardian Contact</span>
                <strong>{profileStudent.guardian}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}

function ToastStack({ toasts }: { toasts: Array<{ id: string; msg: string; type: 'success' | 'info' | 'error' }> }) {
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${
            t.type === 'error'
              ? 'bg-rose-600 text-white'
              : t.type === 'info'
                ? 'bg-slate-800 text-white'
                : 'bg-emerald-600 text-white'
          }`}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}
