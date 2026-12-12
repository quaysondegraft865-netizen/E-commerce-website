export type PortalMode = 'student' | 'teacher' | 'admin';

export type StudentRoute =
  | 'dashboard'
  | 'check-results'
  | 'register-courses'
  | 'assess-lecturers'
  | 'view-payments'
  | 'attachment-letter'
  | 'assumption-form'
  | 'check-status'
  | 'lecturing-timetable'
  | 'exam-timetable'
  | 'registration-steps'
  | 'register-resit'
  | 'course-outlines'
  | 'e-library'
  | 'matriculation'
  | 'graduation'
  | 'policies'
  | 'assignments'
  | 'my-attendance'
  | 'campus-life';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: PortalMode;
  indexNumber?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffWhitelistEntry {
  email: string;
  role: 'teacher' | 'admin';
  staffId?: string;
  createdAt?: unknown;
}

export interface DemoStudentCredential {
  studentId: string;
  indexNumber: string;
  salt: string;
  passwordHash: string;
  algorithm: 'PBKDF2-SHA256';
  name: string;
  programme: string;
  level: number;
  createdAt?: string;
}

export interface StaffCredential {
  staffId: string;
  role: 'teacher' | 'admin';
  displayName: string;
  email: string;
  salt: string;
  passwordHash: string;
  algorithm: 'PBKDF2-SHA256';
  updatedAt?: string;
}

export interface PortalSession {
  schoolId?: string;
  portalMode: PortalMode;
  userUid: string;
  userEmail: string;
  userDisplayName: string;
  studentId?: string;
}

export interface PortalConfig {
  sessionOpen: boolean;
  registrationOpen: boolean;
  assessmentOpen: boolean;
  activeAcademicYear: string;
  activeSemester: number;
  updatedAt?: unknown;
  updatedBy: string;
}

export interface StudentProfile {
  studentId: string;
  ownerUid: string;
  indexNumber: string;
  name: string;
  gender: 'MALE' | 'FEMALE';
  certificate: string;
  programme: string;
  session: string;
  gradYear?: string;
  dob?: string;
  level: number;
  className?: string;
  inSchool: boolean;
  isAlumni?: boolean;
  alumniYear?: string;
  alumniStatus?: 'completed' | 'higher-edu' | 'employed' | 'entrepreneur';
  alumniContact?: string;
  alumniNotes?: string;
  promotedAt?: string;
  photoUrl?: string;
  residency?: 'boarding' | 'day';
  houseId?: string;
  dormRoom?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelation?: string;
  track?: 'Single' | 'Gold' | 'Green';
  updatedAt?: unknown;
}

export interface PromotionRecord {
  id: string;
  studentCount: number;
  fromLevel: number;
  toLabel: string;
  academicYear: string;
  className?: string;
  promotedBy: string;
  createdAt: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  credits: number;
  level: number;
  semester: number;
  lecturerUid: string;
  lecturerName: string;
  scheduleDay?: string;
  scheduleTime?: string;
  venue?: string;
  examDate?: string;
  examTime?: string;
  examVenue?: string;
  outlineSummary?: string;
  isMounted?: boolean;
  mountedAcademicYear?: string;
  learningAreas?: string[];
  subjectCategory?: 'core' | 'compulsory' | 'elective';
  updatedAt?: unknown;
}

export interface Enrollment {
  id: string;
  studentId: string;
  studentUid: string;
  studentName?: string;
  indexNumber?: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  credits: number;
  academicYear: string;
  level: number;
  semester: number;
  caScore?: number;
  examScore?: number;
  totalScore?: number;
  grade?: string;
  gradePoint?: number;
  isResit?: boolean;
  underReview?: boolean;
  status: 'registered' | 'graded' | 'resit';
  updatedAt?: unknown;
}

export interface LedgerEntry {
  id: string;
  studentId: string;
  studentUid: string;
  date: string;
  level: string;
  type: string;
  fees: number;
  bill: number;
  payment: number;
  balance: number;
  category: 'tuition' | 'resit';
  createdAt?: unknown;
}

export interface LiaisonSubmission {
  id: string;
  studentId: string;
  studentUid: string;
  type: 'attachment' | 'assumption';
  companyName: string;
  townCity: string;
  addressedTo: string;
  companyPhone?: string;
  companyEmail?: string;
  companyZone?: string;
  exactLocation?: string;
  companyAddress?: string;
  supervisorName?: string;
  supervisorPhone?: string;
  commencementDate?: string;
  acceptedTerms: boolean;
  status: 'submitted' | 'approved' | 'rejected';
  referenceNo?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LecturerAssessment {
  id: string;
  studentUid: string;
  courseId: string;
  courseCode: string;
  lecturerUid: string;
  lecturerName: string;
  deliveryRating: number;
  punctualityRating: number;
  clarityRating: number;
  comments?: string;
  createdAt?: unknown;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: 'all' | 'student' | 'teacher';
  priority: 'normal' | 'academic' | 'urgent';
  pinned?: boolean;
  publishedBy: string;
  createdAt: string;
}

export type AttendanceStatus = 'present' | 'late' | 'absent';

export interface AttendanceRecord {
  id: string;
  courseId: string;
  courseCode: string;
  studentId: string;
  indexNumber: string;
  studentName: string;
  date: string;
  status: AttendanceStatus;
  recordedBy: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  role: PortalMode;
  action: string;
  details: string;
  createdAt: string;
}

export interface StpScoreRecord {
  id: string;
  className: string;
  subject: string;
  formTeacher?: string;
  academicYear: string;
  semester: number;
  studentId: string;
  indexNumber: string;
  studentName: string;
  indClass: number; // Individual Class Assessment (max 15)
  midSem: number; // Mid-Sem Exams (max 15)
  portfolio: number; // Portfolio / Practical (max 10)
  groupProject: number; // Group Project (max 20)
  supervisedExam: number; // Supervised Ind. Exams (max 40)
  totalScore: number; // Total (max 100)
  grade: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface StaffMember {
  id: string;
  staffId: string;
  name: string;
  gender: 'MALE' | 'FEMALE';
  email: string;
  phone: string;
  department: string;
  roleTitle: string;
  category: 'teaching' | 'non-teaching';
  qualification: string;
  assignedClass?: string;
  status: 'active' | 'on-leave' | 'retired';
  dateJoined: string;
  salaryGrade?: string;
}

export interface AdmissionApplication {
  id: string;
  applicationNo: string;
  applicantName: string;
  gender: 'MALE' | 'FEMALE';
  dob: string;
  jhsAttended: string;
  beceIndex: string;
  beceAggregate: number;
  programme: string;
  learningAreaCode: string;
  residency: 'boarding' | 'day';
  track: 'Single' | 'Gold' | 'Green';
  guardianName: string;
  guardianPhone: string;
  targetLevel: number;
  status: 'pending' | 'shortlisted' | 'admitted' | 'enrolled' | 'rejected';
  remarks?: string;
  enrolledIndexNumber?: string;
  appliedAt: string;
}

export interface BoardingHouse {
  id: string;
  name: string;
  gender: 'MALE' | 'FEMALE';
  houseMaster: string;
  phone: string;
  capacity: number;
  roomsCount: number;
  motto?: string;
}

export interface ExeatRequest {
  id: string;
  passNo: string;
  studentId: string;
  indexNumber: string;
  studentName: string;
  houseName: string;
  reason: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  guardianName: string;
  guardianPhone: string;
  status: 'pending' | 'approved' | 'declined' | 'returned';
  approvedBy?: string;
  remarks?: string;
  createdAt: string;
  returnedAt?: string;
}

export interface LibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  courseCode?: string;
  shelf: string;
  totalCopies: number;
  availableCopies: number;
  publishedYear: number;
}

export interface LibraryLoan {
  id: string;
  bookId: string;
  bookTitle: string;
  isbn: string;
  studentId: string;
  indexNumber: string;
  studentName: string;
  issuedDate: string;
  dueDate: string;
  returnedDate?: string;
  status: 'borrowed' | 'returned';
  issuedBy: string;
}

export type DisciplineCategory =
  | 'Commendation'
  | 'Attendance'
  | 'Academic Honesty'
  | 'Dress Code'
  | 'Workshop Safety'
  | 'Leadership'
  | 'General Conduct';

export type DisciplineSeverity = 'commendation' | 'minor' | 'moderate' | 'major';

export interface DisciplineRecord {
  id: string;
  studentId: string;
  indexNumber: string;
  studentName: string;
  className?: string;
  date: string;
  category: DisciplineCategory;
  severity: DisciplineSeverity;
  summary: string;
  actionTaken: string;
  guardianNotified: boolean;
  status: 'open' | 'resolved';
  reportedBy: string;
  createdAt: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  title: string;
  type: 'homework' | 'practical' | 'quiz' | 'project';
  instructions: string;
  dueDate: string;
  maxScore: number;
  academicYear: string;
  semester: number;
  createdBy: string;
  status: 'open' | 'closed';
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  indexNumber: string;
  studentName: string;
  responseText: string;
  attachmentRef?: string;
  submittedAt: string;
  score?: number;
  feedback?: string;
  gradedBy?: string;
  gradedAt?: string;
  status: 'submitted' | 'graded';
}

export type SchoolPlan = 'starter' | 'standard' | 'enterprise';
export type SchoolStatus = 'active' | 'trial' | 'suspended';
export type SchoolType =
  | 'Mixed SHS/TVET'
  | 'Boys SHS'
  | 'Girls SHS'
  | 'Mixed SHS'
  | 'KG - JHS (Basic School)'
  | 'KG - Primary'
  | 'Primary - JHS'
  | 'Junior High School (JHS)'
  | 'Kindergarten (KG)';

export interface SchoolTenant {
  id: string;
  code: string;
  accessCode: string;
  accessCodeUpdatedAt?: string;
  name: string;
  shortName: string;
  slug: string;
  region: string;
  town: string;
  schoolType: SchoolType;
  motto: string;
  primaryColor: string;
  accentColor: string;
  logoUrl?: string;
  adminEmail: string;
  phone: string;
  plan: SchoolPlan;
  status: SchoolStatus;
  maxStudents: number;
  databaseNamespace: string;
  defaultStudentId: string;
  defaultTeacherId: string;
  defaultAdminId: string;
  studentCount?: number;
  staffCount?: number;
  courseCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  schoolName: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export type TenantSliceId =
  | 'config'
  | 'students'
  | 'courses'
  | 'enrollments'
  | 'ledger'
  | 'academics'
  | 'operations'
  | 'security';

export interface PortalStoreState {
  portalConfig: PortalConfig;
  students: StudentProfile[];
  courses: Course[];
  enrollments: Enrollment[];
  ledger: LedgerEntry[];
  liaisonSubmissions: LiaisonSubmission[];
  assessments: LecturerAssessment[];
  usersList: UserAccount[];
  staffWhitelist: StaffWhitelistEntry[];
  staffCredentials: StaffCredential[];
  demoStudents: DemoStudentCredential[];
  announcements: Announcement[];
  attendanceRecords: AttendanceRecord[];
  auditLogs: AuditLogEntry[];
  stpRecords: StpScoreRecord[];
  promotions: PromotionRecord[];
  staff: StaffMember[];
  admissions: AdmissionApplication[];
  houses: BoardingHouse[];
  exeats: ExeatRequest[];
  libraryBooks: LibraryBook[];
  libraryLoans: LibraryLoan[];
  disciplineRecords: DisciplineRecord[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
}



