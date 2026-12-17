import { DEFAULT_ROLE_PERMISSIONS, DEFAULT_STATE } from '../data/defaultData';
import type {
  InvoiceRecord,
  ModuleId,
  PermAction,
  RoleId,
  SchoolClass,
  SmartAlert,
  SmsState,
  StudentRecord,
  UserAccount,
} from '../types/sms';

export function uid(prefix = 'ID'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export function formatCurrency(amount: number): string {
  return 'KES ' + Number(amount || 0).toLocaleString('en-KE');
}

export function getInvoiceStatus(inv: InvoiceRecord): 'Paid' | 'Partial' | 'Overdue' {
  if (inv.paid >= inv.amount) return 'Paid';
  const today = new Date().toISOString().slice(0, 10);
  return inv.dueDate < today ? 'Overdue' : 'Partial';
}

export function calculateGrade(
  score: number,
  scale: { letter: string; min: number; gpa: number }[],
): { letter: string; gpa: number } {
  return [...scale].sort((a, b) => b.min - a.min).find((g) => score >= g.min) || { letter: 'F', gpa: 0.0 };
}

export function mergeWithDefaultState(parsed: Partial<SmsState>): SmsState {
  const base = structuredClone(DEFAULT_STATE);
  const rolePermissions = structuredClone(DEFAULT_ROLE_PERMISSIONS);
  if (parsed.rolePermissions) {
    (Object.keys(rolePermissions) as RoleId[]).forEach((r) => {
      if (parsed.rolePermissions?.[r]) {
        rolePermissions[r] = { ...rolePermissions[r], ...parsed.rolePermissions[r] };
      }
    });
  }
  return {
    ...base,
    ...parsed,
    rolePermissions,
    smartRules: parsed.smartRules && parsed.smartRules.length ? parsed.smartRules : base.smartRules,
  };
}

export function hasPerm(state: SmsState, user: UserAccount | null, module: ModuleId, action: PermAction = 'read'): boolean {
  if (!user) return false;
  const rolePerms = state.rolePermissions[user.role];
  if (!rolePerms || !rolePerms[module]) return false;
  return !!rolePerms[module][action];
}

export function getScopedStudents(state: SmsState, user: UserAccount | null): StudentRecord[] {
  if (!user) return [];
  if (user.role === 'student' || user.role === 'parent') {
    return state.students.filter((s) => s.id === user.linkedId);
  }
  if (user.role === 'teacher') {
    const teacher = state.teachers.find((t) => t.id === user.linkedId);
    return teacher ? state.students.filter((s) => teacher.classes.includes(s.className)) : [];
  }
  return state.students;
}

export function getScopedClasses(state: SmsState, user: UserAccount | null): SchoolClass[] {
  if (!user) return [];
  if (user.role === 'teacher') {
    const teacher = state.teachers.find((t) => t.id === user.linkedId);
    return teacher ? state.classes.filter((c) => teacher.classes.includes(c.name)) : [];
  }
  if (user.role === 'student' || user.role === 'parent') {
    const student = state.students.find((s) => s.id === user.linkedId);
    return student ? state.classes.filter((c) => c.name === student.className) : [];
  }
  return state.classes;
}

export function getScopedInvoices(state: SmsState, user: UserAccount | null): InvoiceRecord[] {
  if (!user) return [];
  if (user.role === 'student' || user.role === 'parent') {
    return state.invoices.filter((i) => i.studentId === user.linkedId);
  }
  return state.invoices;
}

// Deterministic Smart Rule Engine: runs locally in 0ms on the user's role-scoped live records
export function evaluateSmartRules(state: SmsState, user: UserAccount | null): SmartAlert[] {
  if (!user) return [];
  const alerts: SmartAlert[] = [];
  const scopedStudents = getScopedStudents(state, user);
  const scopedInvoices = getScopedInvoices(state, user);

  const ruleAcademic = state.smartRules.find((r) => r.id === 'RULE-1');
  if (ruleAcademic?.enabled && ruleAcademic.allowedRoles.includes(user.role) && hasPerm(state, user, 'exams', 'read')) {
    const termGrades = state.grades[state.settings.term] || state.grades['Term 1'] || {};
    scopedStudents.forEach((st) => {
      const g = termGrades[st.id];
      if (!g) return;
      const vals = Object.values(g);
      const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      const lowestSubject = Object.entries(g).sort((a, b) => a[1] - b[1])[0];
      if (avg < ruleAcademic.thresholdValue) {
        alerts.push({
          id: `AL-AC-${st.id}`,
          severity: avg < 65 ? 'critical' : 'warning',
          category: 'Academics',
          title: `${st.name} (${st.className}) averaging ${avg}%`,
          detail: `Below target ${ruleAcademic.thresholdValue}% threshold. Lowest score: ${lowestSubject[0]} (${lowestSubject[1]}%).`,
          recommendedAction: 'Generate a targeted 2-week study plan in Exams & Grades.',
          targetModule: 'exams',
        });
      }
    });
  }

  const ruleAttendance = state.smartRules.find((r) => r.id === 'RULE-4');
  if (ruleAttendance?.enabled && ruleAttendance.allowedRoles.includes(user.role) && hasPerm(state, user, 'attendance', 'read')) {
    scopedStudents.forEach((st) => {
      let issues = 0;
      Object.values(state.attendance).forEach((byClass) => {
        Object.values(byClass).forEach((byStudent) => {
          const status = byStudent[st.id];
          if (status === 'Absent' || status === 'Late') issues += 1;
        });
      });
      if (issues >= ruleAttendance.thresholdValue) {
        alerts.push({
          id: `AL-AT-${st.id}`,
          severity: issues >= 2 ? 'critical' : 'warning',
          category: 'Attendance',
          title: `${st.name} has ${issues} attendance exception(s)`,
          detail: `Recent Absent/Late marks detected in ${st.className}.`,
          recommendedAction: 'Review daily attendance log or message guardian.',
          targetModule: 'attendance',
        });
      }
    });
  }

  const ruleFinance = state.smartRules.find((r) => r.id === 'RULE-2');
  if (ruleFinance?.enabled && ruleFinance.allowedRoles.includes(user.role) && hasPerm(state, user, 'finance', 'read')) {
    scopedInvoices.forEach((inv) => {
      const status = getInvoiceStatus(inv);
      const balance = inv.amount - inv.paid;
      if (status === 'Overdue' && balance >= ruleFinance.thresholdValue) {
        const studentName = state.students.find((s) => s.id === inv.studentId)?.name || inv.studentId;
        alerts.push({
          id: `AL-FIN-${inv.id}`,
          severity: inv.paid === 0 ? 'critical' : 'warning',
          category: 'Finance',
          title: `Overdue invoice ${inv.id} · ${studentName}`,
          detail: `Balance of ${formatCurrency(balance)} was due on ${inv.dueDate}.`,
          recommendedAction: 'Draft a polite payment reminder or update payment record.',
          targetModule: 'finance',
        });
      }
    });
  }

  const ruleInventory = state.smartRules.find((r) => r.id === 'RULE-3');
  if (ruleInventory?.enabled && ruleInventory.allowedRoles.includes(user.role) && hasPerm(state, user, 'inventory', 'read')) {
    state.inventory.forEach((item) => {
      if (item.quantity <= item.minStock + ruleInventory.thresholdValue) {
        alerts.push({
          id: `AL-INV-${item.id}`,
          severity: 'warning',
          category: 'Operations',
          title: `Low stock: ${item.item}`,
          detail: `Only ${item.quantity} unit(s) remaining in ${item.location} (minimum: ${item.minStock}).`,
          recommendedAction: 'Restock asset or raise procurement request.',
          targetModule: 'inventory',
        });
      }
    });
  }

  if (user.role === 'admin' && hasPerm(state, user, 'hr', 'read')) {
    const pendingLeaves = state.leaveRequests.filter((l) => l.status === 'Pending');
    if (pendingLeaves.length > 0) {
      alerts.push({
        id: 'AL-HR-PENDING',
        severity: 'warning',
        category: 'Operations',
        title: `${pendingLeaves.length} pending staff leave request(s)`,
        detail: `${pendingLeaves.map((l) => l.staffName).join(', ')} awaiting approval.`,
        recommendedAction: 'Review and approve or reschedule cover in HR & Payroll.',
        targetModule: 'hr',
      });
    }
  }

  if (alerts.length === 0) {
    alerts.push({
      id: 'AL-ALL-CLEAR',
      severity: 'positive',
      category: 'System',
      title: 'All monitored indicators are nominal',
      detail: 'No active threshold violations within your role scope.',
      recommendedAction: 'Run an AI Executive Scan for deeper qualitative insights.',
      targetModule: 'smart',
    });
  }

  return alerts;
}

export function buildScopedContextPayload(state: SmsState, user: UserAccount) {
  const students = getScopedStudents(state, user);
  const invoices = getScopedInvoices(state, user);
  const classes = getScopedClasses(state, user);
  const termGrades = state.grades[state.settings.term] || state.grades['Term 1'] || {};

  const studentSnapshots = students.map((s) => ({
    id: s.id,
    name: s.name,
    className: s.className,
    grades: termGrades[s.id] || null,
    meritPoints: state.disciplineLogs.filter((d) => d.studentId === s.id).reduce((sum, d) => sum + d.points, 0),
  }));

  return {
    role: user.role,
    schoolName: state.settings.schoolName,
    term: `${state.settings.academicYear} ${state.settings.term}`,
    scopedStudents: studentSnapshots,
    scopedClasses: classes.map((c) => c.name),
    scopedInvoices: hasPerm(state, user, 'finance', 'read')
      ? invoices.map((i) => ({
          id: i.id,
          studentName: state.students.find((s) => s.id === i.studentId)?.name || i.studentId,
          title: i.title,
          amount: i.amount,
          paid: i.paid,
          balance: i.amount - i.paid,
          dueDate: i.dueDate,
          status: getInvoiceStatus(i),
        }))
      : [],
    lowStockItems: hasPerm(state, user, 'inventory', 'read')
      ? state.inventory.filter((x) => x.quantity <= x.minStock).map((x) => ({ item: x.item, quantity: x.quantity, minStock: x.minStock }))
      : [],
    pendingLeaves: hasPerm(state, user, 'hr', 'read') ? state.leaveRequests.filter((l) => l.status === 'Pending') : [],
    upcomingEvents: state.events.slice(0, 5),
    recentNotices: state.announcements.slice(0, 4).map((a) => ({ title: a.title, category: a.category, date: a.date })),
    activeRuleAlerts: evaluateSmartRules(state, user).map((a) => ({ severity: a.severity, title: a.title, detail: a.detail })),
  };
}
