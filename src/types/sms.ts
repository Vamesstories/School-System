export type RoleId = 'admin' | 'teacher' | 'student' | 'parent' | 'bursar';

export type PermAction = 'read' | 'create' | 'update' | 'delete';

export interface ModulePermission {
  read: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
}

export type ModuleId =
  | 'dashboard'
  | 'smart'
  | 'notices'
  | 'calendar'
  | 'messages'
  | 'students'
  | 'admissions'
  | 'classes'
  | 'attendance'
  | 'lms'
  | 'exams'
  | 'library'
  | 'finance'
  | 'transport'
  | 'hostel'
  | 'inventory'
  | 'teachers'
  | 'hr'
  | 'health'
  | 'discipline'
  | 'certificates'
  | 'rbac'
  | 'settings';

export interface ModuleMeta {
  id: ModuleId;
  label: string;
  group: 'Core' | 'Academics' | 'Operations' | 'People & Welfare' | 'System';
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: RoleId;
  status: 'Active' | 'Inactive';
  linkedId: string | null;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  details: string;
}

export interface SchoolSettings {
  schoolName: string;
  academicYear: string;
  term: string;
  address: string;
  phone: string;
  email: string;
  gradingScale: { letter: string; min: number; gpa: number }[];
}

export interface SchoolClass {
  id: string;
  name: string;
  room: string;
  teacherId: string;
}

export interface TeacherRecord {
  id: string;
  empId: string;
  name: string;
  department: string;
  subject: string;
  email: string;
  phone: string;
  classes: string[];
  status: string;
}

export interface StudentRecord {
  id: string;
  studentId: string;
  name: string;
  className: string;
  guardian: string;
  email: string;
  dob: string;
  gender: string;
  status: string;
}

export interface TimetableSlot {
  subject: string;
  teacher: string;
}

export interface InvoiceRecord {
  id: string;
  studentId: string;
  title: string;
  amount: number;
  paid: number;
  dueDate: string;
}

export interface BookRecord {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  total: number;
  available: number;
}

export interface IssuedBookRecord {
  id: string;
  bookId: string;
  studentId: string;
  issueDate: string;
  dueDate: string;
  returned: boolean;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  category: string;
  audience: string;
  date: string;
  author: string;
}

export interface EventRecord {
  id: string;
  date: string;
  title: string;
  type: string;
  location: string;
}

export interface AdmissionRecord {
  id: string;
  name: string;
  targetClass: string;
  guardian: string;
  email: string;
  stage: 'Inquiry' | 'Applied' | 'Interview' | 'Accepted' | 'Enrolled';
  date: string;
  notes: string;
}

export interface AssignmentRecord {
  id: string;
  title: string;
  subject: string;
  className: string;
  dueDate: string;
  maxMarks: number;
  instructions: string;
  teacherId: string;
}

export interface SubmissionRecord {
  id: string;
  assignmentId: string;
  studentId: string;
  submittedAt: string;
  content: string;
  grade: number | null;
  feedback: string;
}

export interface VehicleRecord {
  id: string;
  regNo: string;
  model: string;
  driver: string;
  phone: string;
  capacity: number;
  route: string;
  stops: string;
  assignedStudents: string[];
}

export interface HostelRecord {
  id: string;
  name: string;
  type: string;
  warden: string;
  rooms: number;
  capacity: number;
  occupants: string[];
}

export interface HealthRecord {
  studentId: string;
  bloodGroup: string;
  allergies: string;
  emergencyContact: string;
  vaccinations: string;
}

export interface ClinicVisitRecord {
  id: string;
  studentId: string;
  date: string;
  symptoms: string;
  treatment: string;
  parentNotified: boolean;
}

export interface LeaveRequestRecord {
  id: string;
  userId: string;
  staffName: string;
  type: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface PayrollRecord {
  id: string;
  staffName: string;
  role: string;
  month: string;
  basic: number;
  allowances: number;
  deductions: number;
  status: 'Paid' | 'Pending';
}

export interface MessageRecord {
  id: string;
  sender: string;
  senderRole: string;
  recipient: string;
  subject: string;
  body: string;
  timestamp: string;
  read: boolean;
}

export interface PtmSlotRecord {
  id: string;
  date: string;
  time: string;
  teacher: string;
  bookedBy: string;
  status: 'Available' | 'Booked';
}

export interface InventoryItemRecord {
  id: string;
  item: string;
  category: string;
  quantity: number;
  minStock: number;
  condition: string;
  location: string;
}

export interface DisciplineLogRecord {
  id: string;
  studentId: string;
  type: 'Merit' | 'Minor' | 'Major';
  category: string;
  points: number;
  description: string;
  actionTaken: string;
  date: string;
  loggedBy: string;
}

export interface SmartRule {
  id: string;
  name: string;
  category: 'Academics' | 'Attendance' | 'Finance' | 'Operations';
  thresholdLabel: string;
  thresholdValue: number;
  enabled: boolean;
  allowedRoles: RoleId[];
}

export interface SmsState {
  activeTab: ModuleId;
  darkMode: boolean;
  notificationsRead: boolean;
  rolePermissions: Record<RoleId, Record<ModuleId, ModulePermission>>;
  users: UserAccount[];
  auditLogs: AuditLog[];
  settings: SchoolSettings;
  classes: SchoolClass[];
  teachers: TeacherRecord[];
  students: StudentRecord[];
  timetable: Record<string, Record<string, TimetableSlot[]>>;
  attendance: Record<string, Record<string, Record<string, 'Present' | 'Late' | 'Absent'>>>;
  grades: Record<string, Record<string, Record<string, number>>>;
  invoices: InvoiceRecord[];
  books: BookRecord[];
  issuedBooks: IssuedBookRecord[];
  announcements: AnnouncementRecord[];
  events: EventRecord[];
  admissions: AdmissionRecord[];
  assignments: AssignmentRecord[];
  submissions: SubmissionRecord[];
  vehicles: VehicleRecord[];
  hostels: HostelRecord[];
  healthRecords: HealthRecord[];
  clinicVisits: ClinicVisitRecord[];
  leaveRequests: LeaveRequestRecord[];
  payroll: PayrollRecord[];
  messages: MessageRecord[];
  ptmSlots: PtmSlotRecord[];
  inventory: InventoryItemRecord[];
  disciplineLogs: DisciplineLogRecord[];
  smartRules: SmartRule[];
}

export interface SessionState {
  userId: string;
  impersonatedFromId: string | null;
}

export interface SmartAlert {
  id: string;
  severity: 'critical' | 'warning' | 'positive';
  category: string;
  title: string;
  detail: string;
  recommendedAction: string;
  targetModule: ModuleId;
}
