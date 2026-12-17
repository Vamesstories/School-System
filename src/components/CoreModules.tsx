import React, { useState } from 'react';
import { BrainCircuit, Eye, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { SmsState, StudentRecord, UserAccount } from '../types/sms';
import {
  calculateGrade,
  formatCurrency,
  getInvoiceStatus,
  getScopedClasses,
  getScopedInvoices,
  getScopedStudents,
  hasPerm,
  uid,
} from '../utils/rbac';

interface CoreProps {
  state: SmsState;
  user: UserAccount;
  updateState: (updater: (prev: SmsState) => SmsState, auditAction?: string, auditDetail?: string) => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  onOpenStudentProfile: (student: StudentRecord) => void;
}

const ReadOnlyLabel = () => (
  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
    <Eye className="w-3.5 h-3.5" />
    Read-Only View
  </span>
);

export const StudentsView: React.FC<CoreProps> = ({ state, user, updateState, showToast, onOpenStudentProfile }) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);

  const canCreate = hasPerm(state, user, 'students', 'create');
  const canDelete = hasPerm(state, user, 'students', 'delete');
  const list = getScopedStudents(state, user).filter((s) => {
    const q = search.toLowerCase();
    const matchQ = !q || s.name.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q);
    const matchC = classFilter === 'All' || s.className === classFilter;
    return matchQ && matchC;
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') || '');
    const className = String(fd.get('className') || 'Class 10A');
    const gender = String(fd.get('gender') || 'Male');
    const email = String(fd.get('email') || '');
    const guardian = String(fd.get('guardian') || '');
    updateState(
      (prev) => ({
        ...prev,
        students: [
          {
            id: uid('S'),
            studentId: `EDU-2026-${Math.floor(100 + Math.random() * 899)}`,
            name,
            className,
            gender,
            email,
            guardian,
            dob: '2010-01-01',
            status: 'Active',
          },
          ...prev.students,
        ],
      }),
      'STUDENT_CREATE',
      `Added student ${name} to ${className}.`,
    );
    setModalOpen(false);
    showToast('Student added');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Students Directory</h1>
          {!canCreate && <ReadOnlyLabel />}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students..."
            className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none"
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none"
          >
            <option value="All">All Classes</option>
            {state.classes.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          {canCreate && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3">Admission ID</th>
              <th className="px-5 py-3">Class</th>
              <th className="px-5 py-3">Guardian</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                <td className="px-5 py-3">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{s.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{s.email}</div>
                </td>
                <td className="px-5 py-3 font-mono text-xs tabular-nums">{s.studentId}</td>
                <td className="px-5 py-3 text-xs">{s.className}</td>
                <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">{s.guardian}</td>
                <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onOpenStudentProfile(s)}
                    className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Profile
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        updateState(
                          (prev) => ({ ...prev, students: prev.students.filter((x) => x.id !== s.id) }),
                          'STUDENT_DELETE',
                          `Deleted student ${s.name} (${s.id}).`,
                        );
                        showToast('Student removed', 'info');
                      }}
                      className="px-2.5 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                  No students match your current search or role scope.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-base">Add New Student</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3">
              <input name="name" required placeholder="Full Name" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3">
                <select name="className" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  {state.classes.map((c) => (
                    <option key={c.id}>{c.name}</option>
                  ))}
                </select>
                <select name="gender" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </div>
              <input name="email" type="email" required placeholder="Email Address" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input name="guardian" required placeholder="Guardian Name & Phone" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const TeachersView: React.FC<{ state: SmsState }> = ({ state }) => (
  <div className="space-y-5">
    <h1 className="text-2xl font-bold tracking-tight">Teachers & Staff</h1>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {state.teachers.map((t) => (
        <div key={t.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <div className="flex justify-between items-start gap-2">
            <div>
              <div className="font-bold text-sm text-slate-900 dark:text-slate-100">{t.name}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.department} · {t.subject}
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{t.status}</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <div>{t.email}</div>
            <div className="font-mono tabular-nums">{t.phone}</div>
            <div>Classes: {t.classes.join(', ')}</div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const ClassesView: React.FC<{ state: SmsState; user: UserAccount }> = ({ state, user }) => {
  const classes = getScopedClasses(state, user);
  const [selectedClass, setSelectedClass] = useState(classes[0]?.name || 'Class 10A');
  const tt = state.timetable[selectedClass] || state.timetable['Class 10A'] || {};
  const days = Object.keys(tt);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Classes & Timetable</h1>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
        >
          {classes.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/70 uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Day</th>
              <th className="px-4 py-3">Period 1</th>
              <th className="px-4 py-3">Period 2</th>
              <th className="px-4 py-3">Period 3</th>
              <th className="px-4 py-3">Period 4</th>
              <th className="px-4 py-3">Period 5</th>
              <th className="px-4 py-3">Period 6</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {days.map((day) => (
              <tr key={day}>
                <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">{day}</td>
                {(tt[day] || []).map((slot, idx) => (
                  <td key={idx} className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{slot.subject}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{slot.teacher}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AttendanceView: React.FC<CoreProps> = ({ state, user, updateState }) => {
  const classes = getScopedClasses(state, user);
  const [attDate, setAttDate] = useState('2026-12-17');
  const [attClass, setAttClass] = useState(classes[0]?.name || 'Class 10A');

  const canEdit = hasPerm(state, user, 'attendance', 'update');
  const students = getScopedStudents(state, user).filter((s) => s.className === attClass);
  const record = state.attendance[attDate]?.[attClass] || {};

  const mark = (studentId: string, status: 'Present' | 'Late' | 'Absent') => {
    updateState(
      (prev) => ({
        ...prev,
        attendance: {
          ...prev.attendance,
          [attDate]: {
            ...(prev.attendance[attDate] || {}),
            [attClass]: {
              ...(prev.attendance[attDate]?.[attClass] || {}),
              [studentId]: status,
            },
          },
        },
      }),
      'ATTENDANCE_MARK',
      `Marked ${studentId} as ${status} on ${attDate}.`,
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Attendance Tracker</h1>
          {!canEdit && <ReadOnlyLabel />}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={attDate}
            onChange={(e) => setAttDate(e.target.value)}
            className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
          />
          <select
            value={attClass}
            onChange={(e) => setAttClass(e.target.value)}
            className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3">Status</th>
              {canEdit && <th className="px-5 py-3 text-right">Mark</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.map((s) => {
              const st = record[s.id] || 'Present';
              return (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-semibold">{s.name}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-xs font-semibold ${
                        st === 'Present'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : st === 'Late'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {st}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="px-5 py-3 text-right space-x-1">
                      {(['Present', 'Late', 'Absent'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => mark(s.id, opt)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                            st === opt
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ExamsView: React.FC<CoreProps> = ({ state, user, showToast }) => {
  const students = getScopedStudents(state, user);
  const termGrades = state.grades[state.settings.term] || state.grades['Term 1'] || {};
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [planResult, setPlanResult] = useState<{
    studentName: string;
    teacherRemark: string;
    strengths: string[];
    focusAreas: string[];
    weeklyPlan: string[];
  } | null>(null);

  const generateSmartPlan = async (s: StudentRecord) => {
    setLoadingPlanId(s.id);
    try {
      const res = await fetch('/api/smart/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'student_plan',
          payload: {
            studentName: s.name,
            className: s.className,
            grades: termGrades[s.id] || {},
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate study plan');
      setPlanResult({ studentName: s.name, ...data });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Smart plan failed', 'error');
    } finally {
      setLoadingPlanId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Exams & Grades</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Academic performance for {state.settings.term} with AI-powered personalized study plans.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Student</th>
              <th className="px-4 py-3 text-right">Math</th>
              <th className="px-4 py-3 text-right">English</th>
              <th className="px-4 py-3 text-right">Physics</th>
              <th className="px-4 py-3 text-right">Chemistry</th>
              <th className="px-4 py-3 text-right">History</th>
              <th className="px-5 py-3 text-right">Avg / Grade</th>
              <th className="px-5 py-3 text-right">Smart Coach</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
            {students.map((s) => {
              const g = termGrades[s.id] || { Mathematics: 0, English: 0, Physics: 0, Chemistry: 0, History: 0 };
              const avg = Math.round((g.Mathematics + g.English + g.Physics + g.Chemistry + g.History) / 5);
              const letter = calculateGrade(avg, state.settings.gradingScale).letter;
              return (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-semibold">{s.name}</td>
                  <td className="px-4 py-3 text-right font-mono">{g.Mathematics}</td>
                  <td className="px-4 py-3 text-right font-mono">{g.English}</td>
                  <td className="px-4 py-3 text-right font-mono">{g.Physics}</td>
                  <td className="px-4 py-3 text-right font-mono">{g.Chemistry}</td>
                  <td className="px-4 py-3 text-right font-mono">{g.History}</td>
                  <td className="px-5 py-3 text-right font-bold font-mono">
                    {avg}% · <span className="text-indigo-600 dark:text-indigo-400">{letter}</span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      disabled={loadingPlanId === s.id}
                      onClick={() => generateSmartPlan(s)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {loadingPlanId === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BrainCircuit className="w-3.5 h-3.5" />}
                      Smart Study Plan
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {planResult && (
        <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Smart Academic Advisor</div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Report Remarks & 2-Week Study Plan — {planResult.studentName}
              </h2>
            </div>
            <button type="button" onClick={() => setPlanResult(null)} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
              Dismiss
            </button>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">{planResult.teacherRemark}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <div className="font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">Strengths</div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                {planResult.strengths.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-bold text-amber-700 dark:text-amber-400 mb-1.5">Priority Focus Areas</div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                {planResult.focusAreas.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-bold text-indigo-700 dark:text-indigo-400 mb-1.5">2-Week Action Steps</div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                {planResult.weeklyPlan.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const FinanceView: React.FC<CoreProps> = ({ state, user, updateState, showToast }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [reminderLoading, setReminderLoading] = useState<string | null>(null);
  const [draftedReminder, setDraftedReminder] = useState<{ invoiceId: string; subject: string; message: string } | null>(null);

  const canUpdate = hasPerm(state, user, 'finance', 'update');
  const invoices = getScopedInvoices(state, user).filter((i) => {
    const st = getInvoiceStatus(i);
    const matchS = statusFilter === 'All' || st === statusFilter;
    const matchQ = !search || i.id.toLowerCase().includes(search.toLowerCase());
    return matchS && matchQ;
  });

  const draftFeeReminder = async (invId: string) => {
    const inv = state.invoices.find((x) => x.id === invId);
    if (!inv) return;
    const st = state.students.find((s) => s.id === inv.studentId);
    setReminderLoading(invId);
    try {
      const res = await fetch('/api/smart/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'fee_reminder',
          payload: {
            schoolName: state.settings.schoolName,
            invoiceId: inv.id,
            title: inv.title,
            studentName: st?.name || inv.studentId,
            guardian: st?.guardian || 'Parent/Guardian',
            balance: formatCurrency(inv.amount - inv.paid),
            dueDate: inv.dueDate,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to draft reminder');
      setDraftedReminder({ invoiceId: inv.id, ...data });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reminder draft failed', 'error');
    } finally {
      setReminderLoading(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Fees & Finance</h1>
          {!canUpdate && <ReadOnlyLabel />}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice..."
            className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            <option value="All">All Statuses</option>
            <option>Paid</option>
            <option>Partial</option>
            <option>Overdue</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Invoice</th>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3 text-right">Amount</th>
              <th className="px-5 py-3 text-right">Paid</th>
              <th className="px-5 py-3">Status</th>
              {canUpdate && <th className="px-5 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
            {invoices.map((inv) => {
              const st = getInvoiceStatus(inv);
              const studentName = state.students.find((s) => s.id === inv.studentId)?.name || inv.studentId;
              return (
                <tr key={inv.id}>
                  <td className="px-5 py-3">
                    <div className="font-mono font-semibold text-xs">{inv.id}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{inv.title}</div>
                  </td>
                  <td className="px-5 py-3">{studentName}</td>
                  <td className="px-5 py-3 text-right font-mono">{formatCurrency(inv.amount)}</td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(inv.paid)}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-xs font-semibold ${
                        st === 'Paid'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : st === 'Overdue'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {st}
                    </span>
                  </td>
                  {canUpdate && (
                    <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                      {st !== 'Paid' && (
                        <>
                          <button
                            type="button"
                            disabled={reminderLoading === inv.id}
                            onClick={() => draftFeeReminder(inv.id)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {reminderLoading === inv.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                            Smart Reminder
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateState(
                                (prev) => ({
                                  ...prev,
                                  invoices: prev.invoices.map((x) => (x.id === inv.id ? { ...x, paid: x.amount } : x)),
                                }),
                                'PAYMENT_RECORD',
                                `Marked invoice ${inv.id} as fully paid.`,
                              );
                              showToast(`Payment recorded for ${inv.id}`);
                            }}
                            className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Mark Paid
                          </button>
                        </>
                      )}
                      {st === 'Paid' && <span className="text-slate-400 text-xs">Cleared</span>}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {draftedReminder && (
        <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Smart Fee Reminder Draft · {draftedReminder.invoiceId}
            </span>
            <button type="button" onClick={() => setDraftedReminder(null)} className="text-xs text-slate-500 cursor-pointer">
              Close
            </button>
          </div>
          <div className="font-bold text-sm">{draftedReminder.subject}</div>
          <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">{draftedReminder.message}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`${draftedReminder.subject}\n\n${draftedReminder.message}`);
                showToast('Reminder copied to clipboard');
              }}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              Copy Message
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const LibraryView: React.FC<{ state: SmsState }> = ({ state }) => (
  <div className="space-y-5">
    <h1 className="text-2xl font-bold tracking-tight">Library Management</h1>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {state.books.map((b) => (
        <div key={b.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex justify-between items-start gap-2">
            <h3 className="font-bold text-sm">{b.title}</h3>
            <span className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums whitespace-nowrap">
              {b.available}/{b.total} avail
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {b.author} · {b.category}
          </div>
          <div className="text-xs font-mono text-slate-400">ISBN: {b.isbn}</div>
        </div>
      ))}
    </div>
  </div>
);

export const NoticesView: React.FC<CoreProps> = ({ state, user, updateState, showToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [audience, setAudience] = useState('All');
  const [body, setBody] = useState('');

  const canCreate = hasPerm(state, user, 'notices', 'create');

  const handleSmartDraft = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/smart/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'notice',
          payload: { schoolName: state.settings.schoolName, prompt: aiPrompt, audience },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to draft notice');
      setTitle(data.title || '');
      setCategory(data.category || 'Academic');
      setAudience(data.audience || 'All');
      setBody(data.body || '');
      showToast('Smart draft populated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Smart draft failed', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateState(
      (prev) => ({
        ...prev,
        announcements: [
          {
            id: uid('A'),
            title,
            category,
            audience,
            body,
            date: new Date().toISOString().slice(0, 10),
            author: user.name,
          },
          ...prev.announcements,
        ],
      }),
      'NOTICE_POST',
      `Posted notice "${title}".`,
    );
    setModalOpen(false);
    setTitle('');
    setBody('');
    setAiPrompt('');
    showToast('Notice published');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Notice Board</h1>
        {canCreate && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Post Notice
          </button>
        )}
      </div>

      <div className="space-y-3">
        {state.announcements.map((a) => (
          <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex justify-between items-start gap-2 mb-1">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{a.title}</h3>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">{a.date}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{a.body}</p>
            <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">{a.category}</span> · Audience: {a.audience} · By {a.author}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-base">Post Announcement</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Smart Draft Assistant
                </label>
                <div className="flex gap-2">
                  <input
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g. Remind parents about closing day assembly next Friday at 9 AM"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleSmartDraft}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {aiLoading ? 'Drafting...' : 'Auto-Draft'}
                  </button>
                </div>
              </div>

              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Notice Title"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <div className="grid grid-cols-2 gap-3">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <option>Academic</option>
                  <option>Urgent</option>
                  <option>Events</option>
                </select>
                <select value={audience} onChange={(e) => setAudience(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <option>All</option>
                  <option>Parents</option>
                  <option>Students</option>
                  <option>Staff</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Announcement message..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
