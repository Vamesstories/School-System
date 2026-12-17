import React, { useState } from 'react';
import { Loader2, Plus, Printer, Shield, Sparkles } from 'lucide-react';
import { ALL_MODULES, ROLE_META, ROLES } from '../data/defaultData';
import type { ModuleId, PermAction, RoleId, SmsState, UserAccount } from '../types/sms';
import { formatCurrency, getScopedStudents, hasPerm, uid } from '../utils/rbac';

interface OpsProps {
  state: SmsState;
  user: UserAccount;
  sessionUserId: string;
  updateState: (updater: (prev: SmsState) => SmsState, auditAction?: string, auditDetail?: string) => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  onResetDemoData: () => void;
}

export const AdmissionsView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const canCreate = hasPerm(state, user, 'admissions', 'create');
  const canUpdate = hasPerm(state, user, 'admissions', 'update');
  const stages: Array<'Inquiry' | 'Applied' | 'Interview' | 'Accepted' | 'Enrolled'> = [
    'Inquiry',
    'Applied',
    'Interview',
    'Accepted',
    'Enrolled',
  ];

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    updateState(
      (prev) => ({
        ...prev,
        admissions: [
          {
            id: uid('APP'),
            name: String(d.name),
            targetClass: String(d.targetClass),
            guardian: String(d.guardian),
            email: String(d.email),
            stage: 'Inquiry',
            date: new Date().toISOString().slice(0, 10),
            notes: String(d.notes || ''),
          },
          ...prev.admissions,
        ],
      }),
      'ADMISSION_CREATE',
      `New admission inquiry for ${d.name}.`,
    );
    setModalOpen(false);
    showToast('Inquiry added to pipeline');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Admissions & Enrollment CRM</h1>
        {canCreate && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Inquiry
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {stages.map((st) => {
          const items = state.admissions.filter((a) => a.stage === st);
          return (
            <div
              key={st}
              className="bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2.5 min-h-[240px]"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">{st}</span>
                <span className="text-xs font-mono font-bold text-slate-500">{items.length}</span>
              </div>
              {items.map((a) => (
                <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
                  <div>
                    <div className="font-bold text-xs">{a.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {a.targetClass} · {a.date}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{a.notes || a.guardian}</p>
                  {canUpdate && st !== 'Enrolled' && (
                    <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                      {st === 'Accepted' ? (
                        <button
                          type="button"
                          onClick={() => {
                            updateState(
                              (prev) => ({
                                ...prev,
                                admissions: prev.admissions.map((x) => (x.id === a.id ? { ...x, stage: 'Enrolled' } : x)),
                                students: [
                                  {
                                    id: uid('S'),
                                    studentId: `EDU-2026-${Math.floor(200 + Math.random() * 700)}`,
                                    name: a.name,
                                    className: a.targetClass,
                                    guardian: a.guardian,
                                    email: a.email,
                                    dob: '2010-01-01',
                                    gender: 'Unspecified',
                                    status: 'Active',
                                  },
                                  ...prev.students,
                                ],
                              }),
                              'ADMISSION_CONVERT',
                              `Converted applicant ${a.name} to active student.`,
                            );
                            showToast(`${a.name} enrolled as active student`);
                          }}
                          className="w-full py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Convert to Student
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const next = stages[stages.indexOf(a.stage) + 1];
                            updateState(
                              (prev) => ({
                                ...prev,
                                admissions: prev.admissions.map((x) => (x.id === a.id ? { ...x, stage: next } : x)),
                              }),
                              'ADMISSION_STAGE',
                              `Moved ${a.name} to ${next}.`,
                            );
                            showToast(`Moved to ${next}`);
                          }}
                          className="w-full py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold cursor-pointer"
                        >
                          Advance Stage →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">New Admission Inquiry</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-3">
              <input name="name" required placeholder="Applicant Full Name" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <select name="targetClass" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                {state.classes.map((c) => (
                  <option key={c.id}>{c.name}</option>
                ))}
              </select>
              <input name="guardian" required placeholder="Guardian Name & Phone" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input name="email" type="email" required placeholder="Email Address" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <textarea name="notes" rows={2} placeholder="Application notes..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Save Inquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const LmsView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [submitAsgId, setSubmitAsgId] = useState<string | null>(null);
  const [gradeAsgId, setGradeAsgId] = useState<string | null>(null);

  const [aiTopic, setAiTopic] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [className, setClassName] = useState('Class 10A');
  const [dueDate, setDueDate] = useState('2026-12-28');
  const [maxMarks, setMaxMarks] = useState(50);
  const [instructions, setInstructions] = useState('');

  const canCreate = hasPerm(state, user, 'lms', 'create') && (user.role === 'admin' || user.role === 'teacher');
  const canSubmit = user.role === 'student';
  const canGrade = user.role === 'admin' || user.role === 'teacher';

  const generateSmartAssignment = async () => {
    if (!aiTopic.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/smart/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'assignment', payload: { subject, className, topic: aiTopic } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate assignment');
      setTitle(data.title || '');
      setMaxMarks(Number(data.maxMarks) || 50);
      setInstructions(data.instructions || '');
      showToast('Smart assignment drafted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Generation failed', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    updateState(
      (prev) => ({
        ...prev,
        assignments: [
          {
            id: uid('ASG'),
            title,
            subject,
            className,
            dueDate,
            maxMarks: Number(maxMarks),
            instructions,
            teacherId: user.linkedId || 'T1',
          },
          ...prev.assignments,
        ],
      }),
      'LMS_CREATE',
      `Created assignment "${title}" for ${className}.`,
    );
    setCreateOpen(false);
    setTitle('');
    setInstructions('');
    setAiTopic('');
    showToast('Assignment published');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">LMS — Assignments & Homework</h1>
        {canCreate && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Assignment
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {state.assignments.map((a) => {
          const subs = state.submissions.filter((s) => s.assignmentId === a.id);
          const mySub = user.linkedId ? subs.find((s) => s.studentId === user.linkedId) : null;
          return (
            <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {a.subject} · {a.className}
                  </div>
                  <h3 className="font-bold text-base mt-0.5">{a.title}</h3>
                </div>
                <span className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                  Due {a.dueDate}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{a.instructions}</p>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 tabular-nums">
                  Max Marks: <strong>{a.maxMarks}</strong> · {subs.length} submission(s)
                </span>
                {canSubmit && (
                  <button
                    type="button"
                    onClick={() => setSubmitAsgId(a.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      mySub ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {mySub ? `Submitted (${mySub.grade ?? 'Pending'}/${a.maxMarks})` : 'Submit Work'}
                  </button>
                )}
                {canGrade && (
                  <button
                    type="button"
                    onClick={() => setGradeAsgId(a.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold cursor-pointer"
                  >
                    Grade Submissions
                  </button>
                )}
                {user.role === 'parent' && (
                  <span className={`font-semibold ${mySub ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {mySub ? `Submitted · ${mySub.grade ?? 'Pending'}/${a.maxMarks}` : 'Pending Submission'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Create Assignment</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Smart Assignment Generator
                </label>
                <div className="flex gap-2">
                  <input
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Topic e.g. Trigonometric ratios & right triangles"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={generateSmartAssignment}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Generate'}
                  </button>
                </div>
              </div>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Assignment Title" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3">
                <select value={subject} onChange={(e) => setSubject(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <option>Mathematics</option>
                  <option>English</option>
                  <option>Physics</option>
                  <option>Chemistry</option>
                  <option>History</option>
                </select>
                <select value={className} onChange={(e) => setClassName(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  {state.classes.map((c) => (
                    <option key={c.id}>{c.name}</option>
                  ))}
                </select>
                <input type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input type="number" required value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <textarea required rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Instructions..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {submitAsgId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Submit Homework</h3>
              <button type="button" onClick={() => setSubmitAsgId(null)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const content = String(new FormData(e.currentTarget).get('content') || '');
                const sId = user.linkedId || 'S1';
                updateState(
                  (prev) => ({
                    ...prev,
                    submissions: [
                      ...prev.submissions,
                      {
                        id: uid('SUB'),
                        assignmentId: submitAsgId,
                        studentId: sId,
                        submittedAt: new Date().toISOString().slice(0, 10),
                        content,
                        grade: null,
                        feedback: '',
                      },
                    ],
                  }),
                  'LMS_SUBMIT',
                  `Student ${sId} submitted assignment ${submitAsgId}.`,
                );
                setSubmitAsgId(null);
                showToast('Homework submitted!');
              }}
              className="p-6 space-y-3"
            >
              <textarea name="content" required rows={3} placeholder="Paste your answer text or document link..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSubmitAsgId(null)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {gradeAsgId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Submissions</h3>
              <button type="button" onClick={() => setGradeAsgId(null)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <div className="p-6 space-y-3 max-h-[65vh] overflow-y-auto">
              {state.submissions
                .filter((s) => s.assignmentId === gradeAsgId)
                .map((sub) => {
                  const st = state.students.find((x) => x.id === sub.studentId);
                  const asg = state.assignments.find((x) => x.id === gradeAsgId);
                  return (
                    <div key={sub.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{st?.name || sub.studentId}</span>
                        <span className="text-slate-500 font-mono">{sub.submittedAt}</span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 break-all">{sub.content}</div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const fd = new FormData(e.currentTarget);
                          const g = Number(fd.get('grade'));
                          const fb = String(fd.get('feedback') || '');
                          updateState(
                            (prev) => ({
                              ...prev,
                              submissions: prev.submissions.map((x) =>
                                x.id === sub.id ? { ...x, grade: g, feedback: fb } : x,
                              ),
                            }),
                            'LMS_GRADE',
                            `Graded submission ${sub.id}: ${g} marks.`,
                          );
                          showToast('Grade saved');
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="number"
                          name="grade"
                          min={0}
                          max={asg?.maxMarks || 100}
                          defaultValue={sub.grade ?? ''}
                          placeholder="Marks"
                          required
                          className="w-20 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                        <input
                          name="feedback"
                          defaultValue={sub.feedback}
                          placeholder="Feedback..."
                          className="flex-1 px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                        <button type="submit" className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                          Save
                        </button>
                      </form>
                    </div>
                  );
                })}
              {state.submissions.filter((s) => s.assignmentId === gradeAsgId).length === 0 && (
                <p className="text-sm text-slate-500 text-center py-6">No submissions yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const TransportView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const canCreate = hasPerm(state, user, 'transport', 'create');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Transport & Fleet Management</h1>
        {canCreate && (
          <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
            + Add Vehicle / Route
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {state.vehicles.map((v) => (
          <div key={v.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex justify-between items-start gap-2">
              <div>
                <div className="font-bold text-base">{v.route}</div>
                <div className="text-xs text-slate-500 font-mono">
                  {v.regNo} · {v.model}
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                {v.assignedStudents.length}/{v.capacity} seats
              </span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <div>
                Driver: <strong>{v.driver}</strong> ({v.phone})
              </div>
              <div>{v.stops}</div>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
              Assigned:{' '}
              {v.assignedStudents.map((sid) => state.students.find((s) => s.id === sid)?.name || sid).join(', ') || 'None'}
            </div>
          </div>
        ))}
      </div>
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Add School Vehicle / Route</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = Object.fromEntries(new FormData(e.currentTarget));
                updateState(
                  (prev) => ({
                    ...prev,
                    vehicles: [
                      ...prev.vehicles,
                      {
                        id: uid('BUS'),
                        regNo: String(d.regNo),
                        model: String(d.model),
                        driver: String(d.driver),
                        phone: String(d.phone),
                        route: String(d.route),
                        stops: String(d.stops),
                        capacity: Number(d.capacity),
                        assignedStudents: [],
                      },
                    ],
                  }),
                  'TRANSPORT_ADD',
                  `Added vehicle ${d.regNo} on ${d.route}.`,
                );
                setModalOpen(false);
                showToast('Vehicle added');
              }}
              className="p-6 space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <input name="regNo" required placeholder="Reg No (e.g. KDD 123A)" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input name="model" required placeholder="Model" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input name="driver" required placeholder="Driver Name" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input name="phone" required placeholder="Driver Phone" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <input name="route" required placeholder="Route Name" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input name="stops" required placeholder="Stops & Pickup Times" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input name="capacity" type="number" required defaultValue={30} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const HostelView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const canUpdate = hasPerm(state, user, 'hostel', 'update');
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">Hostel & Boarding Management</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.hostels.map((h) => {
          const pct = Math.round((h.occupants.length / h.capacity) * 100);
          return (
            <div key={h.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-base">{h.name}</h3>
                  <p className="text-xs text-slate-500">
                    {h.type} Dormitory · Warden: {h.warden}
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400">{h.rooms} Rooms</span>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1 tabular-nums">
                  <span>Occupancy</span>
                  <span className="font-bold font-mono">
                    {h.occupants.length} / {h.capacity} beds ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {h.occupants.map((sid) => (
                  <span key={sid} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center gap-1.5">
                    {state.students.find((s) => s.id === sid)?.name || sid}
                    {canUpdate && (
                      <button
                        type="button"
                        onClick={() => {
                          updateState(
                            (prev) => ({
                              ...prev,
                              hostels: prev.hostels.map((x) =>
                                x.id === h.id ? { ...x, occupants: x.occupants.filter((o) => o !== sid) } : x,
                              ),
                            }),
                            'HOSTEL_DEALLOCATE',
                            `Removed student ${sid} from ${h.name}.`,
                          );
                          showToast('Student deallocated', 'info');
                        }}
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const HealthView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const canCreate = hasPerm(state, user, 'health', 'create');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Health & Medical Clinic</h1>
        {canCreate && (
          <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
            + Log Clinic Visit
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">Daily Clinic Visit Log</div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.clinicVisits.map((v) => (
              <div key={v.id} className="px-5 py-3.5 text-sm">
                <div className="flex justify-between">
                  <strong>{state.students.find((s) => s.id === v.studentId)?.name || v.studentId}</strong>
                  <span className="text-xs font-mono text-slate-500">{v.date}</span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {v.symptoms} — <em>{v.treatment}</em>
                </div>
                <div className={`mt-1 text-xs font-semibold ${v.parentNotified ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {v.parentNotified ? 'Parent Notified' : 'Pending Notification'}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">Student Medical Profiles</div>
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Student</th>
                <th className="px-4 py-2.5">Blood</th>
                <th className="px-4 py-2.5">Allergies</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.healthRecords.map((r) => (
                <tr key={r.studentId}>
                  <td className="px-4 py-3 font-semibold">{state.students.find((s) => s.id === r.studentId)?.name || r.studentId}</td>
                  <td className="px-4 py-3 font-bold text-rose-600">{r.bloodGroup}</td>
                  <td className="px-4 py-3">{r.allergies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Log Clinic Visit</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                updateState(
                  (prev) => ({
                    ...prev,
                    clinicVisits: [
                      {
                        id: uid('CV'),
                        studentId: String(fd.get('studentId')),
                        date: new Date().toISOString().slice(0, 10),
                        symptoms: String(fd.get('symptoms')),
                        treatment: String(fd.get('treatment')),
                        parentNotified: fd.has('parentNotified'),
                      },
                      ...prev.clinicVisits,
                    ],
                  }),
                  'CLINIC_LOG',
                  `Logged clinic visit for student ${fd.get('studentId')}.`,
                );
                setModalOpen(false);
                showToast('Clinic visit logged');
              }}
              className="p-6 space-y-3"
            >
              <select name="studentId" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input name="symptoms" required placeholder="Symptoms" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input name="treatment" required placeholder="Treatment given" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="parentNotified" defaultChecked /> Parent Notified
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Save Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const HrView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [tab, setTab] = useState<'leaves' | 'payroll'>('leaves');
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [payslipId, setPayslipId] = useState<string | null>(null);
  const canApprove = hasPerm(state, user, 'hr', 'update');
  const canApply = hasPerm(state, user, 'hr', 'create');
  const payslip = payslipId ? state.payroll.find((x) => x.id === payslipId) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">HR, Leave Requests & Payroll</h1>
        {canApply && (
          <button type="button" onClick={() => setLeaveOpen(true)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
            + Apply Leave
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('leaves')}
          className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            tab === 'leaves' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
          }`}
        >
          Leave Requests
        </button>
        <button
          type="button"
          onClick={() => setTab('payroll')}
          className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            tab === 'payroll' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
          }`}
        >
          Monthly Payroll
        </button>
      </div>

      {tab === 'leaves' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Staff</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.leaveRequests.map((l) => (
                <tr key={l.id}>
                  <td className="px-5 py-3 font-semibold">{l.staffName}</td>
                  <td className="px-5 py-3 text-xs">{l.type}</td>
                  <td className="px-5 py-3 text-xs font-mono">
                    {l.fromDate} → {l.toDate}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-xs font-semibold ${
                        l.status === 'Approved' ? 'text-emerald-600' : l.status === 'Rejected' ? 'text-rose-600' : 'text-amber-600'
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right space-x-1">
                    {canApprove && l.status === 'Pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            updateState(
                              (prev) => ({
                                ...prev,
                                leaveRequests: prev.leaveRequests.map((x) => (x.id === l.id ? { ...x, status: 'Approved' } : x)),
                              }),
                              'LEAVE_DECISION',
                              `Approved leave ${l.id}.`,
                            );
                            showToast('Leave approved');
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateState(
                              (prev) => ({
                                ...prev,
                                leaveRequests: prev.leaveRequests.map((x) => (x.id === l.id ? { ...x, status: 'Rejected' } : x)),
                              }),
                              'LEAVE_DECISION',
                              `Rejected leave ${l.id}.`,
                            );
                            showToast('Leave rejected', 'info');
                          }}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left tabular-nums">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Staff</th>
                <th className="px-5 py-3">Month</th>
                <th className="px-5 py-3 text-right">Net Pay</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.payroll.map((p) => {
                const net = p.basic + p.allowances - p.deductions;
                return (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-semibold">
                      {p.staffName}
                      <div className="text-xs font-normal text-slate-500">{p.role}</div>
                    </td>
                    <td className="px-5 py-3 text-xs">{p.month}</td>
                    <td className="px-5 py-3 text-right font-mono font-bold">{formatCurrency(net)}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold ${p.status === 'Paid' ? 'text-emerald-600' : 'text-amber-600'}`}>{p.status}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPayslipId(p.id)}
                        className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {leaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Apply for Leave</h3>
              <button type="button" onClick={() => setLeaveOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = Object.fromEntries(new FormData(e.currentTarget));
                updateState(
                  (prev) => ({
                    ...prev,
                    leaveRequests: [
                      {
                        id: uid('LV'),
                        userId: user.id,
                        staffName: user.name,
                        type: String(d.type),
                        fromDate: String(d.fromDate),
                        toDate: String(d.toDate),
                        reason: String(d.reason),
                        status: 'Pending',
                      },
                      ...prev.leaveRequests,
                    ],
                  }),
                  'LEAVE_APPLY',
                  `${user.name} applied for ${d.type} leave.`,
                );
                setLeaveOpen(false);
                showToast('Leave request submitted');
              }}
              className="p-6 space-y-3"
            >
              <select name="type" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                <option>Sick</option>
                <option>Casual</option>
                <option>Annual</option>
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="date" name="fromDate" required className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input type="date" name="toDate" required className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <textarea name="reason" required rows={2} placeholder="Reason..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLeaveOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payslip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-indigo-600">{state.settings.schoolName}</h2>
                <p className="text-xs text-slate-500">Official Staff Payslip — {payslip.month}</p>
              </div>
              <button type="button" onClick={() => setPayslipId(null)} className="no-print text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>
            <div className="text-sm space-y-2 tabular-nums">
              <div className="flex justify-between">
                <span>Staff Name:</span>
                <strong>
                  {payslip.staffName} ({payslip.role})
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Basic Salary:</span>
                <span className="font-mono">{formatCurrency(payslip.basic)}</span>
              </div>
              <div className="flex justify-between">
                <span>Allowances:</span>
                <span className="font-mono text-emerald-600">+{formatCurrency(payslip.allowances)}</span>
              </div>
              <div className="flex justify-between">
                <span>Deductions:</span>
                <span className="font-mono text-rose-600">-{formatCurrency(payslip.deductions)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t text-base font-bold">
                <span>Net Pay:</span>
                <span className="font-mono">{formatCurrency(payslip.basic + payslip.allowances - payslip.deductions)}</span>
              </div>
            </div>
            <div className="no-print flex justify-end gap-2">
              <button type="button" onClick={() => setPayslipId(null)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                Close
              </button>
              <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                Print Payslip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const MessagesView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [tab, setTab] = useState<'inbox' | 'ptm'>('inbox');
  const [modalOpen, setModalOpen] = useState(false);
  const canSend = hasPerm(state, user, 'messages', 'create');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Messages & PTM Scheduler</h1>
        {canSend && (
          <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
            New Message
          </button>
        )}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('inbox')}
          className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            tab === 'inbox' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
          }`}
        >
          Inbox ({state.messages.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('ptm')}
          className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            tab === 'ptm' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
          }`}
        >
          PTM Slots
        </button>
      </div>

      {tab === 'inbox' ? (
        <div className="space-y-3">
          {state.messages.map((m) => (
            <div key={m.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold">
                  {m.sender} → {m.recipient}
                </span>
                <span className="font-mono text-slate-400">{m.timestamp}</span>
              </div>
              <div className="font-semibold text-sm text-indigo-600 dark:text-indigo-400">{m.subject}</div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{m.body}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.ptmSlots.map((s) => (
            <div key={s.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <div className="font-bold text-sm font-mono">
                {s.date} · {s.time}
              </div>
              <div className="text-xs text-slate-500">Teacher: {s.teacher}</div>
              {s.status === 'Booked' ? (
                <div className="text-xs font-semibold text-emerald-600">Booked: {s.bookedBy}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    updateState(
                      (prev) => ({
                        ...prev,
                        ptmSlots: prev.ptmSlots.map((x) => (x.id === s.id ? { ...x, status: 'Booked', bookedBy: user.name } : x)),
                      }),
                      'PTM_BOOK',
                      `Booked PTM slot ${s.date} ${s.time}.`,
                    );
                    showToast('PTM slot booked!');
                  }}
                  className="w-full py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Book Slot
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Send Message</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = Object.fromEntries(new FormData(e.currentTarget));
                updateState(
                  (prev) => ({
                    ...prev,
                    messages: [
                      {
                        id: uid('MSG'),
                        sender: user.name,
                        senderRole: user.role,
                        recipient: String(d.recipient),
                        subject: String(d.subject),
                        body: String(d.body),
                        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
                        read: false,
                      },
                      ...prev.messages,
                    ],
                  }),
                  'MSG_SEND',
                  `Sent message "${d.subject}" to ${d.recipient}.`,
                );
                setModalOpen(false);
                showToast('Message sent');
              }}
              className="p-6 space-y-3"
            >
              <input name="recipient" required placeholder="Recipient Name" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input name="subject" required placeholder="Subject" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <textarea name="body" required rows={3} placeholder="Message..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Send
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const InventoryView: React.FC<OpsProps> = ({ state, user, updateState }) => {
  const [search, setSearch] = useState('');
  const canUpdate = hasPerm(state, user, 'inventory', 'update');
  const items = state.inventory.filter((i) => !search || i.item.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Inventory & Asset Management</h1>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search assets..."
          className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
        />
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left tabular-nums">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Item</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Location</th>
              <th className="px-5 py-3 text-right">Stock</th>
              <th className="px-5 py-3 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((i) => {
              const low = i.quantity <= i.minStock;
              return (
                <tr key={i.id}>
                  <td className="px-5 py-3 font-semibold">
                    {i.item}
                    {low && <span className="ml-2 text-xs font-semibold text-rose-600">· Low Stock</span>}
                  </td>
                  <td className="px-5 py-3 text-xs">{i.category}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{i.location}</td>
                  <td className={`px-5 py-3 text-right font-mono font-bold ${low ? 'text-rose-600' : ''}`}>{i.quantity}</td>
                  <td className="px-5 py-3 text-right space-x-1">
                    {canUpdate ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateState(
                              (prev) => ({
                                ...prev,
                                inventory: prev.inventory.map((x) => (x.id === i.id ? { ...x, quantity: Math.max(0, x.quantity - 1) } : x)),
                              }),
                              'INVENTORY_ADJ',
                              `Adjusted ${i.item} stock by -1.`,
                            )
                          }
                          className="px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateState(
                              (prev) => ({
                                ...prev,
                                inventory: prev.inventory.map((x) => (x.id === i.id ? { ...x, quantity: x.quantity + 1 } : x)),
                              }),
                              'INVENTORY_ADJ',
                              `Adjusted ${i.item} stock by +1.`,
                            )
                          }
                          className="px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DisciplineView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const canCreate = hasPerm(state, user, 'discipline', 'create');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Disciplinary & Merit Points</h1>
        {canCreate && (
          <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
            + Log Incident / Merit
          </button>
        )}
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left tabular-nums">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3 text-right">Points</th>
              <th className="px-5 py-3">Details</th>
              <th className="px-5 py-3 text-right">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.disciplineLogs.map((d) => (
              <tr key={d.id}>
                <td className="px-5 py-3 font-semibold">{state.students.find((s) => s.id === d.studentId)?.name || d.studentId}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs font-semibold ${d.type === 'Merit' ? 'text-emerald-600' : d.type === 'Major' ? 'text-rose-600' : 'text-amber-600'}`}>
                    {d.type}
                  </span>
                </td>
                <td className={`px-5 py-3 text-right font-mono font-bold ${d.points > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {d.points > 0 ? `+${d.points}` : d.points}
                </td>
                <td className="px-5 py-3 text-xs">
                  {d.description} <span className="text-slate-400">({d.actionTaken})</span>
                </td>
                <td className="px-5 py-3 text-right font-mono text-xs text-slate-500">{d.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Log Conduct Record</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = Object.fromEntries(new FormData(e.currentTarget));
                updateState(
                  (prev) => ({
                    ...prev,
                    disciplineLogs: [
                      {
                        id: uid('DIS'),
                        studentId: String(d.studentId),
                        type: d.type as 'Merit' | 'Minor' | 'Major',
                        category: String(d.type),
                        points: Number(d.points),
                        description: String(d.description),
                        actionTaken: String(d.actionTaken),
                        date: new Date().toISOString().slice(0, 10),
                        loggedBy: user.name,
                      },
                      ...prev.disciplineLogs,
                    ],
                  }),
                  'DISCIPLINE_LOG',
                  `Logged ${d.type} (${d.points} pts) for student ${d.studentId}.`,
                );
                setModalOpen(false);
                showToast('Conduct record logged');
              }}
              className="p-6 space-y-3"
            >
              <select name="studentId" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select name="type" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <option>Merit</option>
                  <option>Minor</option>
                  <option>Major</option>
                </select>
                <input name="points" type="number" required defaultValue={5} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <input name="description" required placeholder="Description" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input name="actionTaken" required placeholder="Action Taken" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const CalendarView: React.FC<OpsProps> = ({ state, user, updateState, showToast }) => {
  const [filter, setFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const canCreate = hasPerm(state, user, 'calendar', 'create');
  const events = state.events.filter((e) => filter === 'All' || e.type === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Events Calendar & Activities</h1>
        <div className="flex gap-2">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <option value="All">All Categories</option>
            <option>Academic</option>
            <option>Sports</option>
            <option>Finance</option>
            <option>Meeting</option>
            <option>Holiday</option>
          </select>
          {canCreate && (
            <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
              + Add Event
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map((ev) => (
          <div key={ev.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex gap-4 items-center">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex flex-col items-center justify-center shrink-0 font-mono">
              <span className="text-[10px] font-bold">{ev.date.slice(5, 7)}</span>
              <span className="text-base font-extrabold leading-none">{ev.date.slice(8, 10)}</span>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{ev.type}</div>
              <h3 className="font-bold text-sm truncate">{ev.title}</h3>
              <div className="text-xs text-slate-500">{ev.location || 'Campus'}</div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">Add School Event</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = Object.fromEntries(new FormData(e.currentTarget));
                updateState(
                  (prev) => ({
                    ...prev,
                    events: [...prev.events, { id: uid('EV'), title: String(d.title), date: String(d.date), type: String(d.type), location: String(d.location) }],
                  }),
                  'EVENT_CREATE',
                  `Scheduled event "${d.title}" on ${d.date}.`,
                );
                setModalOpen(false);
                showToast('Event added to calendar');
              }}
              className="p-6 space-y-3"
            >
              <input name="title" required placeholder="Event Title" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3">
                <input name="date" type="date" required defaultValue="2027-01-15" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <select name="type" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <option>Academic</option>
                  <option>Sports</option>
                  <option>Meeting</option>
                  <option>Holiday</option>
                </select>
              </div>
              <input name="location" placeholder="Location" defaultValue="Assembly Hall" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const CertificatesView: React.FC<{ state: SmsState; user: UserAccount }> = ({ state, user }) => {
  const scoped = getScopedStudents(state, user);
  const [certType, setCertType] = useState<'Bonafide' | 'Transfer' | 'Award'>('Bonafide');
  const [targetId, setTargetId] = useState(scoped[0]?.id || state.students[0]?.id || 'S1');
  const s = state.students.find((x) => x.id === targetId) || scoped[0] || state.students[0];

  const certTitles = {
    Bonafide: 'Bonafide Student Certificate',
    Transfer: 'Transfer / Leaving Certificate',
    Award: 'Certificate of Excellence',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Certificates & Document Generator</h1>
        <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium no-print flex items-center gap-1.5 cursor-pointer">
          <Printer className="w-4 h-4" />
          Print Certificate
        </button>
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-3 no-print">
        <select value={certType} onChange={(e) => setCertType(e.target.value as 'Bonafide' | 'Transfer' | 'Award')} className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
          <option value="Bonafide">Bonafide Student Certificate</option>
          <option value="Transfer">Transfer Certificate</option>
          <option value="Award">Award of Excellence</option>
        </select>
        <select value={targetId} onChange={(e) => setTargetId(e.target.value)} className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
          {scoped.map((st) => (
            <option key={st.id} value={st.id}>
              {st.name} ({st.className})
            </option>
          ))}
        </select>
      </div>
      <div className="bg-white text-slate-900 border-8 border-double border-indigo-900 rounded-2xl p-10 max-w-3xl mx-auto text-center space-y-6">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-indigo-700">{state.settings.schoolName}</div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">{certTitles[certType]}</h2>
        <p className="text-base leading-relaxed text-slate-700 max-w-xl mx-auto">
          This is to certify that <strong className="text-lg underline decoration-indigo-500">{s?.name || 'Student'}</strong> (Admission ID:{' '}
          <strong className="font-mono">{s?.studentId || 'N/A'}</strong>) of <strong>{s?.className || 'N/A'}</strong>{' '}
          {certType === 'Bonafide'
            ? `is a bonafide, duly enrolled student of this institution for the academic year ${state.settings.academicYear}.`
            : certType === 'Transfer'
              ? 'has successfully cleared all academic and financial obligations and is granted this Transfer Certificate.'
              : 'is hereby commended for outstanding academic performance, leadership, and exemplary conduct.'}
        </p>
        <div className="pt-10 flex justify-between text-sm font-semibold text-slate-600 max-w-lg mx-auto">
          <div className="border-t border-slate-400 pt-2 px-6">Principal Signature</div>
          <div className="border-t border-slate-400 pt-2 px-6 font-mono">Date: {new Date().toISOString().slice(0, 10)}</div>
        </div>
      </div>
    </div>
  );
};

export const RbacView: React.FC<OpsProps> = ({ state, sessionUserId, updateState, showToast }) => {
  const [tab, setTab] = useState<'users' | 'matrix' | 'audit'>('users');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditRole, setAuditRole] = useState('All');
  const [editUser, setEditUser] = useState<Partial<UserAccount> | null>(null);

  const togglePermission = (role: RoleId, mod: ModuleId, action: PermAction, allowed: boolean) => {
    updateState(
      (prev) => ({
        ...prev,
        rolePermissions: {
          ...prev.rolePermissions,
          [role]: {
            ...prev.rolePermissions[role],
            [mod]: {
              ...(prev.rolePermissions[role]?.[mod] || { read: false, create: false, update: false, delete: false }),
              [action]: allowed,
            },
          },
        },
      }),
      'RBAC_PERM_CHANGE',
      `Set ${role}.${mod}.${action} = ${allowed}.`,
    );
    showToast(`Updated ${role} permission for ${mod}`);
  };

  const filteredLogs = state.auditLogs.filter((l) => {
    const matchRole = auditRole === 'All' || l.role === auditRole;
    const q = auditSearch.toLowerCase();
    const matchQ = !q || l.action.toLowerCase().includes(q) || l.details.toLowerCase().includes(q) || l.user.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Shield className="w-6 h-6 text-indigo-600" />
          Access Control & Security (RBAC)
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Admin command center for user accounts, live permission matrix, and security auditing.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {(['users', 'matrix', 'audit'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === t
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t === 'users' ? 'User Accounts' : t === 'matrix' ? 'Permission Matrix' : 'Audit Log'}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base">User Accounts ({state.users.length})</h2>
              <p className="text-xs text-slate-500">Manage credentials, roles, and active status.</p>
            </div>
            <button
              type="button"
              onClick={() => setEditUser({ name: '', email: '', password: 'user123', role: 'teacher', status: 'Active' })}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              + Add User
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-semibold">{u.name}</td>
                    <td className="px-5 py-3 text-xs font-mono text-slate-500">{u.email}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400">{ROLE_META[u.role].label}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold ${u.status === 'Active' ? 'text-emerald-600' : 'text-rose-600'}`}>{u.status}</span>
                    </td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button type="button" onClick={() => setEditUser(u)} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer">
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (u.id === sessionUserId) {
                            showToast('You cannot deactivate your own active account.', 'error');
                            return;
                          }
                          const nextStatus = u.status === 'Active' ? 'Inactive' : 'Active';
                          updateState(
                            (prev) => ({
                              ...prev,
                              users: prev.users.map((x) => (x.id === u.id ? { ...x, status: nextStatus } : x)),
                            }),
                            'USER_STATUS',
                            `Set ${u.email} status to ${nextStatus}.`,
                          );
                          showToast(`User ${nextStatus.toLowerCase()}`);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        {u.status === 'Active' ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'matrix' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-bold text-base">Live Permission Matrix</h2>
            <p className="text-xs text-slate-500">Toggle Read (R), Create (C), Update (U), and Delete (D) permissions per role in real time.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 sticky left-0 bg-slate-50 dark:bg-slate-800/70">Module</th>
                  {ROLES.map((r) => (
                    <th key={r} className="px-3 py-3 text-center">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ALL_MODULES.map((mod) => (
                  <tr key={mod.id}>
                    <td className="px-4 py-2.5 font-semibold whitespace-nowrap sticky left-0 bg-white dark:bg-slate-900">{mod.label}</td>
                    {ROLES.map((r) => {
                      const p = state.rolePermissions[r]?.[mod.id] || { read: false, create: false, update: false, delete: false };
                      return (
                        <td key={r} className="px-2 py-2 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {(['read', 'create', 'update', 'delete'] as const).map((act) => (
                              <label key={act} className="inline-flex items-center gap-0.5 cursor-pointer px-1 py-0.5 rounded">
                                <input
                                  type="checkbox"
                                  checked={p[act]}
                                  onChange={(e) => togglePermission(r, mod.id, act, e.target.checked)}
                                  className="accent-indigo-600"
                                />
                                <span className="uppercase font-bold text-[10px]">{act[0]}</span>
                              </label>
                            ))}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base">Security Audit Log</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Showing {filteredLogs.length} of {state.auditLogs.length} events.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter logs..."
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
              <select
                value={auditRole}
                onChange={(e) => setAuditRole(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="All">All Roles</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap tabular-nums">{l.timestamp}</td>
                    <td className="px-4 py-2.5 font-semibold whitespace-nowrap">
                      {l.user} <span className="text-slate-400">({l.role})</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold">{l.action}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-bold">{editUser.id ? 'Edit' : 'Create'} User Account</h3>
              <button type="button" onClick={() => setEditUser(null)} className="cursor-pointer">
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = Object.fromEntries(new FormData(e.currentTarget));
                if (editUser.id) {
                  updateState(
                    (prev) => ({
                      ...prev,
                      users: prev.users.map((u) =>
                        u.id === editUser.id
                          ? { ...u, name: String(d.name), email: String(d.email), password: String(d.password), role: d.role as RoleId }
                          : u,
                      ),
                    }),
                    'USER_UPDATE',
                    `Updated user account ${d.email} (role: ${d.role}).`,
                  );
                } else {
                  updateState(
                    (prev) => ({
                      ...prev,
                      users: [
                        {
                          id: uid('U'),
                          name: String(d.name),
                          email: String(d.email),
                          password: String(d.password),
                          role: d.role as RoleId,
                          status: 'Active',
                          linkedId: null,
                        },
                        ...prev.users,
                      ],
                    }),
                    'USER_CREATE',
                    `Created user account ${d.email} (role: ${d.role}).`,
                  );
                }
                setEditUser(null);
                showToast('User account saved');
              }}
              className="p-6 space-y-3"
            >
              <input name="name" required defaultValue={editUser.name || ''} placeholder="Full Name" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input type="email" name="email" required defaultValue={editUser.email || ''} placeholder="Email" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3">
                <input name="password" required defaultValue={editUser.password || 'user123'} placeholder="Password" className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono" />
                <select name="role" defaultValue={editUser.role || 'teacher'} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditUser(null)} className="px-4 py-2 border rounded-xl text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm cursor-pointer">
                  Save User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const SettingsView: React.FC<OpsProps> = ({ state, updateState, showToast, onResetDemoData }) => {
  const [schoolName, setSchoolName] = useState(state.settings.schoolName);
  const [academicYear, setAcademicYear] = useState(state.settings.academicYear);
  const [term, setTerm] = useState(state.settings.term);
  const [phone, setPhone] = useState(state.settings.phone);

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">System Settings</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateState(
            (prev) => ({
              ...prev,
              settings: { ...prev.settings, schoolName, academicYear, term, phone },
            }),
            'SETTINGS_UPDATE',
            `Updated school profile settings (${schoolName}).`,
          );
          showToast(`Settings saved — branding updated to "${schoolName}"`);
        }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base">School Profile & Branding</h2>
          <span className="text-xs text-slate-500">
            Live Preview: <strong className="text-slate-900 dark:text-slate-100">{schoolName}</strong>
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-500">School Name</label>
            <input required value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs text-slate-500">Academic Year</label>
            <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs text-slate-500">Current Term</label>
            <select value={term} onChange={(e) => setTerm(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <option>Term 1</option>
              <option>Term 2</option>
              <option>Term 3</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
          </div>
        </div>
        <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer">
          Save Settings
        </button>
      </form>

      <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-rose-700 dark:text-rose-400">Reset All Demo Data & RBAC Matrix</h2>
          <p className="text-xs text-rose-600/80 dark:text-rose-300/80">Restores default users, permissions, audit logs, smart rules, and school records.</p>
        </div>
        <button type="button" onClick={onResetDemoData} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium cursor-pointer">
          Reset Demo Data
        </button>
      </div>
    </div>
  );
};
