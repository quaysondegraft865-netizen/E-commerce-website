import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Banknote,
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  Check,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  History,
  IdCard,
  KeyRound,
  LayoutGrid,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ADMIN_AVATAR_PHOTO,
  calculateGradeInfo,
  STUDENT_PASSPORT_PHOTO,
} from '../data/seedData';
import {
  formatShsForm,
  getLevelsForSchoolType,
  isBasicSchoolType,
  LEARNING_AREAS,
} from '../data/learningAreas';
import { SHS_CLASS_NAMES, SHS_CLASSES } from '../data/shsClassesRoster';
import {
  AdmissionApplication,
  Announcement,
  AttendanceRecord,
  AuditLogEntry,
  BoardingHouse,
  Course,
  DisciplineRecord,
  Enrollment,
  ExeatRequest,
  LedgerEntry,
  LecturerAssessment,
  LiaisonSubmission,
  LibraryBook,
  LibraryLoan,
  PortalConfig,
  PortalMode,
  PromotionRecord,
  SchoolTenant,
  StaffCredential,
  StaffMember,
  StaffWhitelistEntry,
  StpScoreRecord,
  StudentProfile,
  UserAccount,
} from '../types';
import { downloadCsv } from '../utils/csvExport';
import {
  formatHashPreview,
  generateClassCoursePassword,
  generateStudentIndexNumber,
  PROGRAMME_CATALOG,
} from '../utils/credentials';
import { processPassportPhotoUpload } from '../utils/imageUpload';
import { AdmissionsPanel } from './AdmissionsPanel';
import { AlumniPromotionPanel } from './AlumniPromotionPanel';
import { AnalyticsReportsPanel } from './AnalyticsReportsPanel';
import { BoardingExeatPanel } from './BoardingExeatPanel';
import { BulkStudentImportModal } from './BulkStudentImportModal';
import { CourseMountingPanel } from './CourseMountingPanel';
import { DisciplinePanel } from './DisciplinePanel';
import { GlobalQuickSearch } from './GlobalQuickSearch';
import { LearningAreasMatrix } from './LearningAreasMatrix';
import { LibraryManagerPanel } from './LibraryManagerPanel';
import { StaffDirectoryPanel } from './StaffDirectoryPanel';
import { StpAssessmentSheet } from './StpAssessmentSheet';
import { StudentIdCardGenerator } from './StudentIdCardGenerator';
import { TerminalReportCardPanel } from './TerminalReportCardPanel';
import { TimetableManagerPanel } from './TimetableManagerPanel';
import { AppFooter } from './AppFooter';
import { SchoolAccessCodeCard } from './SchoolAccessCodeCard';
import { SchoolBrandingCard } from './SchoolBrandingCard';
import { SchoolLogo } from './SchoolLogo';

interface AdminPortalProps {
  school?: SchoolTenant;
  onUpdateSchoolBranding?: (updates: Partial<SchoolTenant>) => void;
  onBackToLanding?: () => void;
  onOpenSaasConsole?: () => void;
  userUid: string;
  userEmail: string;
  userDisplayName: string;
  portalConfig: PortalConfig;
  students: StudentProfile[];
  courses: Course[];
  enrollments: Enrollment[];
  ledger: LedgerEntry[];
  liaisonSubmissions: LiaisonSubmission[];
  assessments: LecturerAssessment[];
  users: UserAccount[];
  staffWhitelist: StaffWhitelistEntry[];
  staffCredentials: StaffCredential[];
  announcements?: Announcement[];
  auditLogs?: AuditLogEntry[];
  stpRecords?: StpScoreRecord[];
  attendanceRecords?: AttendanceRecord[];
  onTogglePortalFlag: (
    field: 'sessionOpen' | 'registrationOpen' | 'assessmentOpen',
    nextVal: boolean
  ) => void;
  onSaveSessionConfig: (academicYear: string, semester: number) => void;
  onAddStudent: (
    student: Omit<StudentProfile, 'updatedAt'>,
    password: string
  ) => Promise<void>;
  onIssueStudentCredential?: (
    student: StudentProfile,
    password: string
  ) => Promise<void>;
  onUpdateStudent: (
    studentId: string,
    updates: Partial<Pick<StudentProfile, 'level' | 'inSchool'>>
  ) => void;
  onUpdateStudentPhoto?: (studentId: string, photoUrl: string) => void;
  onDeleteStudent: (studentId: string) => void;
  promotions?: PromotionRecord[];
  onPromoteStudents?: (payload: {
    studentIds: string[];
    action: 'promote' | 'graduate' | 'retain' | 'revert';
    alumniYear?: string;
    academicYear?: string;
    className?: string;
  }) => void;
  onUpdateAlumniProfile?: (
    studentId: string,
    updates: Partial<
      Pick<
        StudentProfile,
        | 'alumniYear'
        | 'alumniStatus'
        | 'alumniContact'
        | 'alumniNotes'
        | 'isAlumni'
        | 'inSchool'
      >
    >
  ) => void;
  onAddAlumniRecord?: (alumni: Omit<StudentProfile, 'updatedAt'>) => void;
  onAddCourse: (course: Course) => void;
  onDeleteCourse: (courseId: string) => void;
  onToggleCourseMount: (
    courseId: string,
    mounted: boolean,
    updates?: Partial<
      Pick<
        Course,
        | 'semester'
        | 'mountedAcademicYear'
        | 'lecturerName'
        | 'scheduleDay'
        | 'scheduleTime'
        | 'venue'
        | 'credits'
      >
    >
  ) => void;
  onBulkMountCourses: (payload: {
    courseIds: string[];
    newCourses?: Course[];
    mounted: boolean;
    academicYear: string;
    semester: number;
    learningAreaName?: string;
    lecturerName?: string;
    venue?: string;
  }) => void;
  onOverrideGrade: (enrollmentId: string, caScore: number, examScore: number) => void;
  onToggleEnrollmentReview?: (enrollmentId: string, underReview: boolean) => void;
  onSaveStpSheet?: (records: Omit<StpScoreRecord, 'updatedAt'>[]) => void;
  onPostLedgerEntry: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => void;
  onUpdateLiaisonStatus: (
    submissionId: string,
    nextStatus: 'approved' | 'rejected'
  ) => void;
  onUpdateUserRole: (targetUid: string, role: PortalMode) => void;
  onAddWhitelist: (entry: Omit<StaffWhitelistEntry, 'createdAt'>) => void;
  onRemoveWhitelist: (email: string) => void;
  onRotateStaffPassword: (
    staffId: string,
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onPublishAnnouncement?: (ann: Omit<Announcement, 'id' | 'createdAt'>) => void;
  onDeleteAnnouncement?: (id: string) => void;
  staff?: StaffMember[];
  admissions?: AdmissionApplication[];
  houses?: BoardingHouse[];
  exeats?: ExeatRequest[];
  libraryBooks?: LibraryBook[];
  libraryLoans?: LibraryLoan[];
  disciplineRecords?: DisciplineRecord[];
  onAddStaff?: (member: Omit<StaffMember, 'id'>) => void;
  onUpdateStaff?: (id: string, updates: Partial<Omit<StaffMember, 'id'>>) => void;
  onDeleteStaff?: (id: string) => void;
  onAddAdmission?: (
    app: Omit<AdmissionApplication, 'id' | 'applicationNo' | 'status' | 'appliedAt'>
  ) => void;
  onUpdateAdmissionStatus?: (
    id: string,
    status: AdmissionApplication['status'],
    remarks?: string
  ) => void;
  onEnrollApplicant?: (payload: {
    applicationId: string;
    houseId?: string;
    dormRoom?: string;
    initialFeeBill?: number;
  }) => string | null;
  onUpdateCourseSchedule?: (
    courseId: string,
    updates: Partial<
      Pick<
        Course,
        | 'scheduleDay'
        | 'scheduleTime'
        | 'venue'
        | 'lecturerName'
        | 'examDate'
        | 'examTime'
        | 'examVenue'
      >
    >
  ) => void;
  onAddHouse?: (house: Omit<BoardingHouse, 'id'>) => void;
  onAssignStudentHouse?: (
    studentId: string,
    payload: {
      residency: 'boarding' | 'day';
      houseId?: string;
      dormRoom?: string;
      guardianName?: string;
      guardianPhone?: string;
    }
  ) => void;
  onUpdateExeatStatus?: (
    id: string,
    status: ExeatRequest['status'],
    remarks?: string
  ) => void;
  onAddLibraryBook?: (book: Omit<LibraryBook, 'id' | 'availableCopies'>) => void;
  onDeleteLibraryBook?: (bookId: string) => void;
  onIssueBook?: (payload: { bookId: string; studentId: string; dueDate: string }) => void;
  onReturnBook?: (loanId: string) => void;
  onAddDisciplineRecord?: (
    record: Omit<DisciplineRecord, 'id' | 'reportedBy' | 'createdAt' | 'status'>
  ) => void;
  onUpdateDisciplineRecord?: (
    id: string,
    updates: Partial<Pick<DisciplineRecord, 'status' | 'guardianNotified' | 'actionTaken'>>
  ) => void;
  onSwitchPortal: (mode: PortalMode) => void;
  onLogout: () => void;
}

type AdminRoute =
  | 'overview'
  | 'analytics'
  | 'admissions'
  | 'students'
  | 'staff'
  | 'id-cards'
  | 'alumni'
  | 'results'
  | 'report-cards'
  | 'courses'
  | 'timetable'
  | 'boarding'
  | 'library'
  | 'discipline'
  | 'finance'
  | 'liaison'
  | 'assessments'
  | 'notices'
  | 'settings';

export const AdminPortal: React.FC<AdminPortalProps> = ({
  school,
  onUpdateSchoolBranding,
  onBackToLanding,
  onOpenSaasConsole,
  userUid,
  userEmail,
  userDisplayName,
  portalConfig,
  students,
  courses,
  enrollments,
  ledger,
  liaisonSubmissions,
  assessments,
  users,
  staffWhitelist,
  staffCredentials,
  announcements = [],
  auditLogs = [],
  stpRecords = [],
  attendanceRecords = [],
  promotions = [],
  onTogglePortalFlag,
  onSaveSessionConfig,
  onAddStudent,
  onIssueStudentCredential,
  onUpdateStudent,
  onUpdateStudentPhoto,
  onDeleteStudent,
  onPromoteStudents,
  onUpdateAlumniProfile,
  onAddAlumniRecord,
  onAddCourse,
  onDeleteCourse,
  onToggleCourseMount,
  onBulkMountCourses,
  onOverrideGrade,
  onToggleEnrollmentReview,
  onSaveStpSheet,
  onPostLedgerEntry,
  onUpdateLiaisonStatus,
  onUpdateUserRole,
  onAddWhitelist,
  onRemoveWhitelist,
  onRotateStaffPassword,
  onPublishAnnouncement,
  onDeleteAnnouncement,
  staff = [],
  admissions = [],
  houses = [],
  exeats = [],
  libraryBooks = [],
  libraryLoans = [],
  disciplineRecords = [],
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onAddAdmission,
  onUpdateAdmissionStatus,
  onEnrollApplicant,
  onUpdateCourseSchedule,
  onAddHouse,
  onAssignStudentHouse,
  onUpdateExeatStatus,
  onAddLibraryBook,
  onDeleteLibraryBook,
  onIssueBook,
  onReturnBook,
  onAddDisciplineRecord,
  onUpdateDisciplineRecord,
  onSwitchPortal,
  onLogout,
}) => {
  const [route, setRoute] = useState<AdminRoute>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [idCardTargetStudentId, setIdCardTargetStudentId] = useState<string | null>(
    null
  );
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [reportCardStudentId, setReportCardStudentId] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Student filters & auto-generated enrollment credentials
  const [studentQuery, setStudentQuery] = useState('');
  const [studentLevelFilter, setStudentLevelFilter] = useState<number | 'all'>('all');
  const [studentClassFilter, setStudentClassFilter] = useState<string>('all');
  const [studentStandingFilter, setStudentStandingFilter] = useState<
    'all' | 'active' | 'alumni'
  >('all');
  const [showAllStudents, setShowAllStudents] = useState(false);
  const [newClassName, setNewClassName] = useState<string>('');
  const [newProgramme, setNewProgramme] = useState(
    PROGRAMME_CATALOG[0].programme
  );
  const [newLevel, setNewLevel] = useState(100);
  const [newIndex, setNewIndex] = useState(() =>
    generateStudentIndexNumber({
      programme: PROGRAMME_CATALOG[0].programme,
      level: 100,
      activeAcademicYear: portalConfig.activeAcademicYear,
      existingIndexNumbers: students.map((s) => s.indexNumber),
    })
  );
  const [newStudentPassword, setNewStudentPassword] = useState(() =>
    generateClassCoursePassword(
      generateStudentIndexNumber({
        programme: PROGRAMME_CATALOG[0].programme,
        level: 100,
        activeAcademicYear: portalConfig.activeAcademicYear,
        existingIndexNumbers: students.map((s) => s.indexNumber),
      })
    )
  );
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [newPhotoUrl, setNewPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [issuedStudentCred, setIssuedStudentCred] = useState<{
    indexNumber: string;
    password: string;
    name: string;
    programme: string;
    level: number;
  } | null>(null);
  const [copiedCred, setCopiedCred] = useState(false);

  // Course mounting, catalog creation & Learning Areas filter
  const [coursesTab, setCoursesTab] = useState<
    'mounting' | 'learning-areas' | 'catalog'
  >('mounting');
  const [courseLevelFilter, setCourseLevelFilter] = useState<number | 'all'>('all');
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCredits, setCourseCredits] = useState(3);
  const [courseLevel, setCourseLevel] = useState(200);
  const [courseLecturer, setCourseLecturer] = useState('Mr. Kwame Mensah');
  const [courseDay, setCourseDay] = useState('Thursday');
  const [courseTime, setCourseTime] = useState('14:00 - 16:00');
  const [courseVenue, setCourseVenue] = useState('Applied Tech Workshop');

  // Results audit & grade override / STP Assessment Sheet toggle
  const [resultsTab, setResultsTab] = useState<'stp' | 'transcripts'>('stp');
  const [stpTargetClass, setStpTargetClass] = useState<string>('');
  const [stpTargetSubject, setStpTargetSubject] = useState<string>('');
  const [resultLevelFilter, setResultLevelFilter] = useState<number | 'all'>('all');
  const [resultQuery, setResultQuery] = useState('');
  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { ca: number; exam: number }>
  >({});

  // Finance posting
  const [payStudentId, setPayStudentId] = useState(
    students[0]?.studentId || 'NATS-APT1-25-001'
  );
  const [payType, setPayType] = useState('School Fees');
  const [payAmount, setPayAmount] = useState(500);
  const [payIsBill, setPayIsBill] = useState(false);

  // Liaison filter
  const [liaisonFilter, setLiaisonFilter] = useState<
    'all' | 'submitted' | 'approved' | 'rejected'
  >('all');

  // Portal settings & staff credential rotation drafts
  const [academicYearDraft, setAcademicYearDraft] = useState(
    portalConfig.activeAcademicYear
  );
  const [semesterDraft, setSemesterDraft] = useState(portalConfig.activeSemester);
  const [whitelistEmail, setWhitelistEmail] = useState('');
  const [whitelistRole, setWhitelistRole] = useState<'teacher' | 'admin'>('teacher');
  const [whitelistStaffId, setWhitelistStaffId] = useState('');
  const [rotateStaffId, setRotateStaffId] = useState(
    staffCredentials[0]?.staffId || 'NATS/REG/ADM/001'
  );
  const [rotateCurrentPwd, setRotateCurrentPwd] = useState('');
  const [rotateNewPwd, setRotateNewPwd] = useState('');
  const [rotateConfirmPwd, setRotateConfirmPwd] = useState('');
  const [rotateError, setRotateError] = useState<string | null>(null);

  // School Announcements composer
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeAudience, setNoticeAudience] = useState<
    'all' | 'student' | 'teacher'
  >('all');
  const [noticePriority, setNoticePriority] = useState<
    'normal' | 'academic' | 'urgent'
  >('academic');
  const [noticeBody, setNoticeBody] = useState('');

  const regenerateStudentCredentials = (
    programmeValue = newProgramme,
    levelValue = newLevel,
    extraUsedIndex?: string,
    classNameOverride = newClassName
  ) => {
    const existingList = extraUsedIndex
      ? [...students.map((s) => s.indexNumber), extraUsedIndex]
      : students.map((s) => s.indexNumber);
    const matchedClass = SHS_CLASSES.find((c) => c.className === classNameOverride);
    const nextIdx = generateStudentIndexNumber({
      programme: programmeValue,
      level: levelValue,
      activeAcademicYear: portalConfig.activeAcademicYear,
      existingIndexNumbers: existingList,
      courseCodeOverride: matchedClass?.courseCode,
    });
    setNewIndex(nextIdx);
    setNewStudentPassword(generateClassCoursePassword(nextIdx));
  };

  const togglePortalFlag = (
    field: 'sessionOpen' | 'registrationOpen' | 'assessmentOpen',
    nextVal: boolean
  ) => {
    setBusyKey(field);
    setFeedback(null);
    onTogglePortalFlag(field, nextVal);
    const label =
      field === 'sessionOpen'
        ? `Academic Session ${portalConfig.activeAcademicYear} (Semester ${portalConfig.activeSemester})`
        : field === 'registrationOpen'
        ? 'Course Registration'
        : 'Teacher Assessments';
    const stateLabel =
      field === 'assessmentOpen'
        ? nextVal
          ? 'ACTIVE'
          : 'INACTIVE'
        : nextVal
        ? 'OPEN'
        : 'CLOSED';
    setFeedback(`${label} is now ${stateLabel}.`);
    setBusyKey(null);
  };

  const handleSaveSessionConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('save-session');
    const year = academicYearDraft.trim() || '2026/2027';
    const sem = Number(semesterDraft);
    onSaveSessionConfig(year, sem);
    setFeedback(`Updated academic session to ${year} Semester ${sem}.`);
    setBusyKey(null);
  };

  const handleStudentPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    setUploadingPhoto(true);
    try {
      const result = await processPassportPhotoUpload(file);
      if (!result.ok) {
        setFeedback(result.error);
        return;
      }
      setNewPhotoUrl(result.dataUrl);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIndex.trim() || !newName.trim() || !newStudentPassword.trim()) return;
    const normalizedIndex = newIndex.trim().toUpperCase();
    const studentId = normalizedIndex.replace(/[^a-zA-Z0-9_-]/g, '-');
    const studentName = newName.trim().toUpperCase();
    const studentProgramme = newProgramme.trim().toUpperCase();
    const studentLevel = Number(newLevel);
    const issuedPassword = newStudentPassword.trim();

    setBusyKey('add-student');
    try {
      await onAddStudent(
        {
          studentId,
          ownerUid: `student-${studentId}`,
          indexNumber: normalizedIndex,
          name: studentName,
          gender: newGender,
          certificate: 'WASSCE / SHS',
          programme: studentProgramme,
          className: newClassName || undefined,
          session: 'REGULAR',
          gradYear: '2028-09-01',
          dob: '2003-05-12',
          level: studentLevel,
          inSchool: true,
          photoUrl: newPhotoUrl || STUDENT_PASSPORT_PHOTO,
        },
        issuedPassword
      );
      setIssuedStudentCred({
        indexNumber: normalizedIndex,
        password: issuedPassword,
        name: studentName,
        programme: studentProgramme,
        level: studentLevel,
      });
      setCopiedCred(false);
      setNewName('');
      setNewPhotoUrl(null);
      regenerateStudentCredentials(newProgramme, newLevel, normalizedIndex, newClassName);
      setFeedback(
        `Enrolled ${studentName} (${normalizedIndex}). Generated password hashed with PBKDF2-SHA256.`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleIssueLoginForExistingStudent = async (student: StudentProfile) => {
    if (!onIssueStudentCredential) return;
    const generatedPwd = generateClassCoursePassword(student.indexNumber);
    setBusyKey(`cred-${student.studentId}`);
    try {
      await onIssueStudentCredential(student, generatedPwd);
      setIssuedStudentCred({
        indexNumber: student.indexNumber,
        password: generatedPwd,
        name: student.name,
        programme: student.programme,
        level: student.level,
      });
      setCopiedCred(false);
      setFeedback(
        `Issued login credentials for ${student.name} (${student.indexNumber}).`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateStudent = (
    student: StudentProfile,
    updates: Partial<Pick<StudentProfile, 'level' | 'inSchool'>>
  ) => {
    setBusyKey(student.studentId);
    onUpdateStudent(student.studentId, updates);
    setFeedback(`Updated record for ${student.indexNumber}.`);
    setBusyKey(null);
  };

  const handleDeleteStudent = (studentId: string) => {
    setBusyKey(`del-${studentId}`);
    onDeleteStudent(studentId);
    setFeedback(`Removed student record ${studentId}.`);
    setBusyKey(null);
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode.trim() || !courseTitle.trim()) return;
    const code = courseCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    setBusyKey('add-course');
    onAddCourse({
      id: code,
      code,
      title: courseTitle.trim().toUpperCase(),
      credits: Number(courseCredits),
      level: Number(courseLevel),
      semester: portalConfig.activeSemester || 1,
      lecturerUid: 'lecturer-mensah',
      lecturerName: courseLecturer.trim(),
      scheduleDay: courseDay,
      scheduleTime: courseTime,
      venue: courseVenue,
      examDate: '2026-12-20',
      examTime: '09:00',
      examVenue: 'Main Auditorium',
      outlineSummary: 'Core departmental syllabus.',
    });
    setCourseCode('');
    setCourseTitle('');
    setFeedback(`Published course ${code} to catalog.`);
    setBusyKey(null);
  };

  const handleDeleteCourse = (courseId: string) => {
    setBusyKey(`del-c-${courseId}`);
    onDeleteCourse(courseId);
    setFeedback(`Deleted course ${courseId}.`);
    setBusyKey(null);
  };

  const handleAdminOverrideGrade = (enr: Enrollment) => {
    const draft = gradeDrafts[enr.id] || {
      ca: enr.caScore ?? 0,
      exam: enr.examScore ?? 0,
    };
    const caScore = Math.max(0, Math.min(40, Number(draft.ca) || 0));
    const examScore = Math.max(0, Math.min(60, Number(draft.exam) || 0));
    const totalScore = caScore + examScore;
    const { grade } = calculateGradeInfo(totalScore, enr.credits);

    setBusyKey(enr.id);
    onOverrideGrade(enr.id, caScore, examScore);
    setFeedback(
      `Updated official grade for ${enr.courseCode} (${totalScore} / ${grade}).`
    );
    setBusyKey(null);
  };

  const handlePostLedgerEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const target = students.find((s) => s.studentId === payStudentId) || students[0];
    if (!target) return;
    setBusyKey('post-ledger');
    const today = new Date();
    const formattedDate = `${String(today.getDate()).padStart(2, '0')}-${String(
      today.getMonth() + 1
    ).padStart(2, '0')}-${today.getFullYear()}`;
    onPostLedgerEntry({
      studentId: target.studentId,
      studentUid: target.ownerUid,
      date: formattedDate,
      level: formatShsForm(target.level),
      type: payType,
      fees: 3312,
      bill: payIsBill ? Number(payAmount) : 0,
      payment: payIsBill ? 0 : Number(payAmount),
      balance: payIsBill ? Number(payAmount) : 0,
      category: payType.toLowerCase().includes('resit') ? 'resit' : 'tuition',
    });
    setFeedback(
      `Recorded ${payIsBill ? 'bill' : 'payment'} of GH₵${payAmount} for ${
        target.indexNumber
      }.`
    );
    setBusyKey(null);
  };

  const handleLiaisonStatus = (
    sub: LiaisonSubmission,
    nextStatus: 'approved' | 'rejected'
  ) => {
    setBusyKey(sub.id);
    onUpdateLiaisonStatus(sub.id, nextStatus);
    setFeedback(
      `Marked liaison submission ${sub.referenceNo || sub.id} as ${nextStatus}.`
    );
    setBusyKey(null);
  };

  const handleUpdateUserRole = (targetUid: string, role: PortalMode) => {
    setBusyKey(targetUid);
    onUpdateUserRole(targetUid, role);
    setFeedback(`Updated user role to ${role}.`);
    setBusyKey(null);
  };

  const handleAddWhitelist = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = whitelistEmail.trim().toLowerCase();
    if (!/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(normalized)) {
      setFeedback('Please enter a valid staff email address.');
      return;
    }
    setBusyKey('add-whitelist');
    onAddWhitelist({
      email: normalized,
      role: whitelistRole,
      staffId: whitelistStaffId.trim()
        ? whitelistStaffId.trim().toUpperCase().slice(0, 40)
        : undefined,
    });
    setWhitelistEmail('');
    setWhitelistStaffId('');
    setFeedback(
      `Authorized ${normalized} for the ${
        whitelistRole === 'teacher' ? 'Teacher' : 'Registrar Admin'
      } Portal.`
    );
    setBusyKey(null);
  };

  const handleRemoveWhitelist = (email: string) => {
    setBusyKey(`wl-${email}`);
    onRemoveWhitelist(email);
    setFeedback(`Removed staff authorization for ${email}.`);
    setBusyKey(null);
  };

  const handleRotateStaffPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRotateError(null);
    if (!rotateCurrentPwd) {
      setRotateError('Enter the current password to verify authorization.');
      return;
    }
    if (rotateNewPwd.length < 6) {
      setRotateError('New password must be at least 6 characters.');
      return;
    }
    if (rotateNewPwd !== rotateConfirmPwd) {
      setRotateError('New password and confirmation do not match.');
      return;
    }
    setBusyKey('rotate-staff-pwd');
    try {
      const res = await onRotateStaffPassword(
        rotateStaffId,
        rotateCurrentPwd,
        rotateNewPwd
      );
      if (!res.ok) {
        setRotateError(res.error || 'Could not update staff password.');
        return;
      }
      setRotateCurrentPwd('');
      setRotateNewPwd('');
      setRotateConfirmPwd('');
      setFeedback(
        `Rotated and re-hashed credentials for ${rotateStaffId} using PBKDF2-SHA256.`
      );
    } finally {
      setBusyKey(null);
    }
  };

  // Aggregate financial & enrollment stats
  const totalPaymentsCollected = ledger.reduce((s, r) => s + r.payment, 0);
  const totalBilled = ledger.reduce((s, r) => s + r.bill, 0);
  const collectionRatePct =
    totalBilled > 0
      ? Math.min(100, Math.round((totalPaymentsCollected / totalBilled) * 100))
      : 100;
  const activeStudentsCount = students.filter(
    (s) => s.inSchool && !s.isAlumni
  ).length;
  const alumniStudentsCount = students.filter(
    (s) => s.isAlumni || !s.inSchool
  ).length;
  const schoolLevels = useMemo(
    () => getLevelsForSchoolType(school?.schoolType),
    [school?.schoolType]
  );
  const schoolClassNames = useMemo(() => {
    if (isBasicSchoolType(school?.schoolType)) {
      const fromStudents = students
        .map((s) => s.className)
        .filter((c): c is string => Boolean(c));
      const defaults = schoolLevels.map((lvl) => `${formatShsForm(lvl).toUpperCase()} A`);
      return Array.from(new Set([...defaults, ...fromStudents])).sort();
    }
    return SHS_CLASS_NAMES;
  }, [school?.schoolType, schoolLevels, students]);

  const levelDistribution = schoolLevels.map((lvl) => ({
    level: lvl,
    count: students.filter((s) => s.level === lvl && s.inSchool && !s.isAlumni)
      .length,
  }));
  const pendingLiaisonCount = liaisonSubmissions.filter(
    (l) => l.status === 'submitted'
  ).length;

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim() || !onPublishAnnouncement) return;
    onPublishAnnouncement({
      title: noticeTitle.trim(),
      body: noticeBody.trim(),
      audience: noticeAudience,
      priority: noticePriority,
      pinned: noticePriority === 'urgent',
      publishedBy: userDisplayName || 'Office of the Registrar',
    });
    setNoticeTitle('');
    setNoticeBody('');
    setFeedback(`Published notice "${noticeTitle.trim()}" to ${noticeAudience}.`);
  };

  const handleExportStudentsCsv = () => {
    downloadCsv(
      'nats_students_directory.csv',
      ['Index Number', 'Full Name', 'Class', 'Gender', 'Programme', 'Level', 'Standing'],
      filteredStudents.map((s) => [
        s.indexNumber,
        s.name,
        s.className || formatShsForm(s.level),
        s.gender,
        s.programme,
        formatShsForm(s.level),
        s.inSchool ? 'In School' : 'Completed',
      ])
    );
    setFeedback(`Exported ${filteredStudents.length} student records to CSV.`);
  };

  const handleExportLedgerCsv = () => {
    downloadCsv(
      'nats_fee_ledger.csv',
      ['Date', 'Student ID', 'Level', 'Type', 'Bill (GHS)', 'Payment (GHS)', 'Balance (GHS)'],
      ledger.map((row) => [
        row.date,
        row.studentId,
        row.level,
        row.type,
        row.bill,
        row.payment,
        row.balance,
      ])
    );
    setFeedback(`Exported ${ledger.length} fee ledger transactions to CSV.`);
  };

  const filteredStudents = students.filter((s) => {
    const matchesLevel =
      studentLevelFilter === 'all' || s.level === studentLevelFilter;
    const matchesClass =
      studentClassFilter === 'all' || s.className === studentClassFilter;
    const isAlum = Boolean(s.isAlumni || !s.inSchool);
    const matchesStanding =
      studentStandingFilter === 'all' ||
      (studentStandingFilter === 'alumni' ? isAlum : !isAlum);
    const q = studentQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.indexNumber.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.programme.toLowerCase().includes(q) ||
      (s.className || '').toLowerCase().includes(q);
    return matchesLevel && matchesClass && matchesStanding && matchesQuery;
  });

  const isFilteredRoster =
    studentClassFilter !== 'all' ||
    studentStandingFilter !== 'all' ||
    studentQuery.trim().length > 0 ||
    showAllStudents;
  const displayedStudents = isFilteredRoster
    ? filteredStudents
    : filteredStudents.slice(0, 80);

  const filteredCourses = courses.filter(
    (c) => courseLevelFilter === 'all' || c.level === courseLevelFilter
  );

  const filteredEnrollments = enrollments.filter((e) => {
    const matchesLevel =
      resultLevelFilter === 'all' || e.level === resultLevelFilter;
    const q = resultQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (e.indexNumber || e.studentId).toLowerCase().includes(q) ||
      (e.studentName || '').toLowerCase().includes(q) ||
      e.courseCode.toLowerCase().includes(q) ||
      e.courseTitle.toLowerCase().includes(q);
    return matchesLevel && matchesQuery;
  });

  const filteredLiaison = liaisonSubmissions.filter(
    (l) => liaisonFilter === 'all' || l.status === liaisonFilter
  );

  const navItems: { id: AdminRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Registrar Overview', icon: LayoutGrid },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'admissions', label: 'Admissions & CSSPS', icon: UserPlus },
    { id: 'students', label: 'Students Directory', icon: Users },
    { id: 'staff', label: 'Staff & Teachers', icon: IdCard },
    { id: 'id-cards', label: 'ID Card Generator', icon: CreditCard },
    { id: 'alumni', label: 'Alumni & Promotion', icon: Award },
    { id: 'results', label: 'Academic Results', icon: GraduationCap },
    { id: 'report-cards', label: 'Report Cards', icon: FileText },
    { id: 'courses', label: 'Course Mounting & Areas', icon: BookOpen },
    { id: 'timetable', label: 'Timetable & Exams', icon: CalendarDays },
    { id: 'boarding', label: 'Boarding & Exeat', icon: Building2 },
    { id: 'library', label: 'Library & Loans', icon: BookMarked },
    { id: 'discipline', label: 'Conduct & Discipline', icon: ShieldAlert },
    { id: 'finance', label: 'Finance & Fee Ledger', icon: Banknote },
    { id: 'liaison', label: 'Industrial Liaison', icon: Briefcase },
    { id: 'assessments', label: 'Teacher Evaluations', icon: MessageSquare },
    { id: 'notices', label: 'Notices & Audit Log', icon: Megaphone },
    { id: 'settings', label: 'Portal Controls & Roles', icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#DFE6E1] w-[240px]">
      <div
        className="flex items-center justify-between px-4 py-4 text-white"
        style={{
          backgroundColor: school?.primaryColor || '#134229',
          borderBottom: `2px solid ${school?.accentColor || '#E8CA43'}`,
        }}
      >
        <button
          type="button"
          onClick={() => setRoute('overview')}
          className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
        >
          <SchoolLogo school={school} variant="dark" className="w-10 h-10 shrink-0" />
          <div className="flex flex-col leading-[1.15] font-display font-bold text-[11px] tracking-tight text-white min-w-0">
            <span className="line-clamp-2">
              {school?.shortName || 'NKROFUL AGRIC TECHNICAL SHS'}
            </span>
            {school?.databaseNamespace && (
              <span className="font-mono-num text-[9.5px] font-normal text-white/75 mt-0.5 truncate">
                {school.databaseNamespace}
              </span>
            )}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-white/80 hover:text-white"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-[#EBF0EC] flex items-center gap-3">
        <img
          src={ADMIN_AVATAR_PHOTO}
          alt={userDisplayName}
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-full object-cover border border-[#CBD6CF]"
        />
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-[#14221B] truncate">
            {userDisplayName}
          </p>
          <p className="text-[11px] text-[#56665D]">Registrar &amp; Admin</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 text-[13.5px]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setRoute(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                  : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
              }`}
            >
              <Icon className="w-[17px] h-[17px] text-[#134229] shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-[#2D3C34] hover:bg-red-50 hover:text-red-700 font-medium transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-[17px] h-[17px] shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      <div className="p-3 border-t border-[#DFE6E1] bg-[#F8FAF8]">
        <p className="text-[11px] font-medium text-[#56665D] mb-2">Switch Portal</p>
        <div className="grid grid-cols-3 gap-1 bg-[#E7EDE9] p-1 rounded-[4px]">
          <button
            type="button"
            onClick={() => onSwitchPortal('student')}
            className="px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] text-[#4B5B52] hover:text-[#134229] cursor-pointer whitespace-nowrap"
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => onSwitchPortal('teacher')}
            className="px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] text-[#4B5B52] hover:text-[#134229] cursor-pointer whitespace-nowrap"
          >
            Teacher
          </button>
          <button
            type="button"
            onClick={() => onSwitchPortal('admin')}
            className="px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] bg-[#134229] text-white shadow-xs cursor-pointer whitespace-nowrap flex items-center justify-center gap-1"
          >
            <ShieldCheck className="w-3 h-3 shrink-0" />
            <span>Admin</span>
          </button>
        </div>
        {(onBackToLanding || onOpenSaasConsole) && (
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11.5px] font-semibold text-[#14221B] bg-white border border-[#CED7D1] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3 h-3 shrink-0" />
                <span>Back to landing page</span>
              </button>
            )}
            {onOpenSaasConsole && (
              <button
                type="button"
                onClick={onOpenSaasConsole}
                className="w-full py-1.5 px-2 text-[11.5px] font-medium text-[#46564D] bg-white border border-[#DFE6E1] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
              >
                Superadmin Console
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full flex bg-[#F4F6F4] overflow-x-clip">
      <aside className="hidden lg:block shrink-0 no-print">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print h-dvh">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-900/40"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 safe-top bg-white border-b border-[#DFE6E1]">
          <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#134229] rounded -ml-2 cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="font-display font-semibold text-[14px] sm:text-[15px] text-[#134229] truncate">
                {school?.name || 'Nkroful Agric Technical SHS'} · Administration Portal
              </span>
            </div>
            <div className="flex items-center gap-3 sm:gap-4 text-xs text-[#56665D] tabular-nums shrink-0">
              <button
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#3C4D43] bg-[#F4F6F4] hover:bg-[#E7EDE9] border border-[#D4DDD7] rounded-[4px] cursor-pointer transition-colors"
                aria-label="Open quick search"
              >
                <Search className="w-3.5 h-3.5 text-[#134229]" />
                <span className="hidden sm:inline">Quick search</span>
                <kbd className="hidden md:inline-block px-1 py-0.5 text-[10px] font-mono-num bg-white border border-[#CED7D1] rounded-[2px] text-[#56665D]">
                  ⌘K
                </kbd>
              </button>
              <span className="hidden lg:inline">
                {portalConfig.activeAcademicYear} · Sem {portalConfig.activeSemester}
              </span>
              <span className="hidden xl:inline font-mono-num">{userEmail}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 pb-24 lg:pb-7 max-w-[1380px] w-full mx-auto space-y-5">
          {/* Interactive Clickable Academic Session / Registration / Assessment Status Bar */}
          <div
            className="no-print text-white rounded-[4px] border border-black/15 border-b-2 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] sm:text-[12.5px]"
            style={{
              backgroundColor: school?.primaryColor || '#134229',
              borderBottomColor: school?.accentColor || '#E8CA43',
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyKey === 'sessionOpen'}
                onClick={() =>
                  togglePortalFlag('sessionOpen', !portalConfig.sessionOpen)
                }
                title="Click to open or close the Academic Session"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-white/10 hover:bg-white/20 transition-colors cursor-pointer font-medium"
              >
                <span>
                  Academic Session {portalConfig.activeAcademicYear} (Semester{' '}
                  {portalConfig.activeSemester}):
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded-[2px] text-[11px] font-bold tracking-wide ${
                    portalConfig.sessionOpen
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#B91C1C] text-white'
                  }`}
                >
                  {portalConfig.sessionOpen ? 'OPEN' : 'CLOSED'}
                </span>
              </button>

              <span className="text-[#E8CA43] hidden sm:inline">·</span>

              <button
                type="button"
                disabled={busyKey === 'registrationOpen'}
                onClick={() =>
                  togglePortalFlag(
                    'registrationOpen',
                    !portalConfig.registrationOpen
                  )
                }
                title="Click to open or close Course Registration"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-white/10 hover:bg-white/20 transition-colors cursor-pointer font-medium"
              >
                <span>Course Registration:</span>
                <span
                  className={`px-1.5 py-0.5 rounded-[2px] text-[11px] font-bold tracking-wide ${
                    portalConfig.registrationOpen
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#B91C1C] text-white'
                  }`}
                >
                  {portalConfig.registrationOpen ? 'OPEN' : 'CLOSED'}
                </span>
              </button>

              <span className="text-[#E8CA43] hidden sm:inline">·</span>

              <button
                type="button"
                disabled={busyKey === 'assessmentOpen'}
                onClick={() =>
                  togglePortalFlag(
                    'assessmentOpen',
                    !portalConfig.assessmentOpen
                  )
                }
                title="Click to activate or deactivate Teacher Assessments"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-white/10 hover:bg-white/20 transition-colors cursor-pointer font-medium"
              >
                <span>Teacher Assessments:</span>
                <span
                  className={`px-1.5 py-0.5 rounded-[2px] text-[11px] font-bold tracking-wide ${
                    portalConfig.assessmentOpen
                      ? 'bg-[#E8CA43] text-[#134229]'
                      : 'bg-slate-600 text-white'
                  }`}
                >
                  {portalConfig.assessmentOpen ? 'ACTIVE' : 'INACTIVE'}
                </span>
              </button>
            </div>

            <span className="text-[11px] text-[#E8CA43] font-medium">
              Click any status to toggle
            </span>
          </div>

          {feedback && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-[4px] text-[13px] flex items-center justify-between">
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 1. OVERVIEW */}
          {route === 'overview' && (
            <div className="space-y-5">

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 tabular-nums">
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 flex items-center gap-4">
                  <Users className="w-8 h-8 text-[#134229] stroke-[1.6] shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B]">Active Students</p>
                    <p className="mt-0.5 text-2xl font-display font-bold text-[#1E293B]">
                      {activeStudentsCount}{' '}
                      <span className="text-xs font-normal text-[#64748B]">
                        · {alumniStudentsCount} alumni
                      </span>
                    </p>
                  </div>
                </div>
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 flex items-center gap-4">
                  <BookOpen className="w-8 h-8 text-[#134229] stroke-[1.6] shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B]">Mounted / Published</p>
                    <p className="mt-0.5 text-2xl font-display font-bold text-[#1E293B]">
                      {courses.filter((c) => c.isMounted !== false).length}{' '}
                      <span className="text-sm font-normal text-[#64748B]">
                        / {courses.length}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 flex items-center gap-4">
                  <Banknote className="w-8 h-8 text-[#134229] stroke-[1.6] shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B]">Payments Logged</p>
                    <p className="mt-0.5 text-2xl font-display font-bold text-[#1E293B]">
                      GH₵{totalPaymentsCollected.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 flex items-center gap-4">
                  <Briefcase className="w-8 h-8 text-[#134229] stroke-[1.6] shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B]">Pending Liaison Approvals</p>
                    <p className="mt-0.5 text-2xl font-display font-bold text-[#1E293B]">
                      {pendingLiaisonCount}
                    </p>
                  </div>
                </div>
              </div>

              {/* 9-Card Admin Action Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {[
                  {
                    target: 'students' as AdminRoute,
                    title: 'Students Directory',
                    desc: 'Enroll new students, update academic levels, and verify standing.',
                    icon: <UserCheck className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'id-cards' as AdminRoute,
                    title: 'ID Card Generator',
                    desc: 'Generate front-and-back CR80 ID cards, download PNGs, and print class batches.',
                    icon: <CreditCard className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'alumni' as AdminRoute,
                    title: 'Alumni & Promotion',
                    desc: 'Promote Form 1–3 classes, graduate Form 3 cohorts, and track alumni destinations.',
                    icon: <GraduationCap className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'results' as AdminRoute,
                    title: 'Academic Results',
                    desc: 'Audit SHS transcripts, enter STP sheets, and calculate WAEC grades & aggregates.',
                    icon: <Award className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'courses' as AdminRoute,
                    title: 'Course Mounting & Areas',
                    desc: 'Mount Learning Area subjects per Form & Semester, assign teachers and schedules.',
                    icon: <ClipboardList className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'finance' as AdminRoute,
                    title: 'Finance & Fee Ledger',
                    desc: 'Post tuition bills, record fee payments, and track balances.',
                    icon: <Banknote className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'liaison' as AdminRoute,
                    title: 'Industrial Liaison',
                    desc: 'Approve student attachment letters and assumption of duty forms.',
                    icon: <Briefcase className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'assessments' as AdminRoute,
                    title: 'Teacher Evaluations',
                    desc: 'Review student teaching delivery feedback and ratings.',
                    icon: <MessageSquare className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'settings' as AdminRoute,
                    title: 'Portal Windows & Roles',
                    desc: 'Open or close registration windows and manage staff permissions.',
                    icon: <SlidersHorizontal className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                  {
                    target: 'notices' as AdminRoute,
                    title: 'Notices & Audit Log',
                    desc: 'Broadcast school bulletins and inspect timestamped system activity.',
                    icon: <Megaphone className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
                  },
                ].map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => setRoute(card.target)}
                    className="bg-white rounded-[4px] border border-[#DFE6E1] px-5 py-5 flex items-start gap-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(15,23,42,0.07)] hover:border-slate-300 transition-all duration-150 cursor-pointer"
                  >
                    <div className="shrink-0 mt-0.5">{card.icon}</div>
                    <div>
                      <h3 className="font-display font-semibold text-[15px] text-[#1E293B]">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-[12.5px] text-[#64748B] leading-[1.45]">
                        {card.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Live Window Toggles */}
              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
                <h2 className="font-display font-semibold text-base text-[#1E293B] border-b border-slate-100 pb-3">
                  Quick Academic Portal Controls
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="border border-slate-200 rounded-[4px] p-4 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1E293B]">
                        Academic Session Window
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Opens or closes {portalConfig.activeAcademicYear} Semester{' '}
                        {portalConfig.activeSemester} across all portals.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === 'sessionOpen'}
                      onClick={() =>
                        togglePortalFlag('sessionOpen', !portalConfig.sessionOpen)
                      }
                      className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] text-white cursor-pointer shrink-0 ${
                        portalConfig.sessionOpen
                          ? 'bg-[#134229] hover:bg-[#0D301D]'
                          : 'bg-[#B91C1C] hover:bg-[#991B1B]'
                      }`}
                    >
                      {portalConfig.sessionOpen
                        ? 'Open (Close)'
                        : 'Closed (Open)'}
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-[4px] p-4 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1E293B]">
                        Course Registration Window
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Controls the Student Dashboard status bar and Register Courses access.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === 'registrationOpen'}
                      onClick={() =>
                        togglePortalFlag(
                          'registrationOpen',
                          !portalConfig.registrationOpen
                        )
                      }
                      className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] text-white cursor-pointer shrink-0 ${
                        portalConfig.registrationOpen
                          ? 'bg-[#16A34A] hover:bg-[#15803D]'
                          : 'bg-[#EE2B3B] hover:bg-[#DC2626]'
                      }`}
                    >
                      {portalConfig.registrationOpen
                        ? 'Open (Close)'
                        : 'Closed (Open)'}
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-[4px] p-4 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1E293B]">
                        Teacher Assessment Window
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Enables student evaluations under Assess Teachers.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === 'assessmentOpen'}
                      onClick={() =>
                        togglePortalFlag(
                          'assessmentOpen',
                          !portalConfig.assessmentOpen
                        )
                      }
                      className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] text-white cursor-pointer shrink-0 ${
                        portalConfig.assessmentOpen
                          ? 'bg-[#16A34A] hover:bg-[#15803D]'
                          : 'bg-[#475569] hover:bg-[#334155]'
                      }`}
                    >
                      {portalConfig.assessmentOpen
                        ? 'Active (Close)'
                        : 'Inactive (Activate)'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Enrollment Breakdown & Fee Collection Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 tabular-nums">
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-3">
                  <h2 className="font-display font-semibold text-sm text-[#1E293B] border-b border-slate-100 pb-2.5">
                    Enrollment Distribution by SHS Form
                  </h2>
                  <div className="space-y-2.5">
                    {levelDistribution.map((row) => {
                      const pct =
                        activeStudentsCount > 0
                          ? Math.round((row.count / activeStudentsCount) * 100)
                          : 0;
                      return (
                        <div key={row.level} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#1E293B]">
                              {formatShsForm(row.level)}
                            </span>
                            <span className="text-[#56665D]">
                              {row.count} student{row.count === 1 ? '' : 's'} · {pct}%
                            </span>
                          </div>
                          <div className="h-2 bg-[#E9EFEA] rounded-[2px] overflow-hidden">
                            <div
                              className="h-full bg-[#134229]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-3">
                  <h2 className="font-display font-semibold text-sm text-[#1E293B] border-b border-slate-100 pb-2.5">
                    Tuition &amp; Fee Collection Progress
                  </h2>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-display font-bold text-[#134229]">
                      {collectionRatePct}%
                    </span>
                    <span className="text-xs text-[#56665D]">
                      GH₵{totalPaymentsCollected.toLocaleString()} of GH₵
                      {totalBilled.toLocaleString()} billed
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#E9EFEA] rounded-[2px] overflow-hidden">
                    <div
                      className="h-full bg-[#16A34A]"
                      style={{ width: `${collectionRatePct}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#56665D]">
                    {announcements.length} active school notice
                    {announcements.length === 1 ? '' : 's'} · {auditLogs.length} audit
                    events recorded.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. STUDENTS DIRECTORY */}
          {route === 'students' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddStudent}
                className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-semibold text-sm text-[#1E293B]">
                      Enroll New Student Record
                    </h2>
                    <p className="text-[11.5px] text-[#56665D]">
                      Index number (NATS/APT1/25/001 format) and password are generated from the selected Class and Learning Area, then hashed with PBKDF2-SHA256.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => regenerateStudentCredentials()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#134229] bg-[#EAF2EC] hover:bg-[#DCE9E0] rounded-[3px] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate Index &amp; Password</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                      SHS Form Class (Optional)
                    </label>
                    <select
                      value={newClassName}
                      onChange={(e) => {
                        const clsName = e.target.value;
                        setNewClassName(clsName);
                        const matched = SHS_CLASSES.find((c) => c.className === clsName);
                        if (matched) {
                          setNewProgramme(matched.programme);
                          setNewLevel(matched.level);
                          regenerateStudentCredentials(
                            matched.programme,
                            matched.level,
                            undefined,
                            clsName
                          );
                        } else {
                          const matchedArea = LEARNING_AREAS.find(
                            (a) => a.name === clsName
                          );
                          if (matchedArea) {
                            setNewProgramme(matchedArea.name);
                            regenerateStudentCredentials(
                              matchedArea.name,
                              newLevel,
                              undefined,
                              ''
                            );
                          } else {
                            regenerateStudentCredentials(
                              newProgramme,
                              newLevel,
                              undefined,
                              ''
                            );
                          }
                        }
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    >
                      <option value="">General Programme (No Form Class)</option>
                      <optgroup label="Form 2 & Form 3 Classes (35)">
                        {SHS_CLASSES.map((c) => (
                          <option key={c.className} value={c.className}>
                            {c.className} (NATS/{c.courseCode}/...)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="All 20 Learning Areas">
                        {LEARNING_AREAS.map((area) => (
                          <option key={area.id} value={area.name}>
                            {area.name} (NATS/{area.courseCode}/...)
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                      Course / Learning Area
                    </label>
                    <select
                      value={newProgramme}
                      onChange={(e) => {
                        const nextProg = e.target.value;
                        setNewProgramme(nextProg);
                        regenerateStudentCredentials(nextProg, newLevel, undefined, newClassName);
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    >
                      {PROGRAMME_CATALOG.map((item) => (
                        <option key={`${item.courseCode}-${item.programme}`} value={item.programme}>
                          {item.classLabel} ({item.classCode}/{item.courseCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                      SHS Form
                    </label>
                    <select
                      value={newLevel}
                      onChange={(e) => {
                        const nextLvl = Number(e.target.value);
                        setNewLevel(nextLvl);
                        regenerateStudentCredentials(newProgramme, nextLvl, undefined, newClassName);
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    >
                      {schoolLevels.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {formatShsForm(lvl)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                      Student Full Name
                    </label>
                    <input
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Full Name (SURNAME, FIRST)"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                      Gender
                    </label>
                    <select
                      value={newGender}
                      onChange={(e) =>
                        setNewGender(e.target.value as 'MALE' | 'FEMALE')
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    >
                      <option value="MALE">MALE</option>
                      <option value="FEMALE">FEMALE</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                      Auto-Generated Index Number
                    </label>
                    <input
                      required
                      value={newIndex}
                      onChange={(e) => setNewIndex(e.target.value.toUpperCase())}
                      placeholder="NATS/APT1/25/001"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px] font-mono-num font-semibold bg-[#F8FAF8]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                      Auto-Generated Password
                    </label>
                    <div className="flex gap-2">
                      <input
                        required
                        value={newStudentPassword}
                        onChange={(e) => setNewStudentPassword(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-[3px] font-mono-num font-semibold bg-[#F8FAF8]"
                      />
                      <button
                        type="submit"
                        disabled={busyKey === 'add-student'}
                        className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Enroll Student</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Passport Photo Upload Row */}
                <div className="bg-[#F8FAF8] border border-[#DFE6E1] rounded-[4px] p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-14 rounded-[3px] border border-dashed border-[#6E8076] bg-white overflow-hidden flex items-center justify-center shrink-0">
                      {newPhotoUrl ? (
                        <img
                          src={newPhotoUrl}
                          alt="Student passport preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-4 h-4 text-[#6E8076]" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#1E293B]">
                        Student Passport Picture
                      </p>
                      <p className="text-[11px] text-[#56665D]">
                        Optional JPG, PNG, or WebP upload (max 5 MB) displayed on transcript and ID records.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="admin-student-passport"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] text-xs font-semibold rounded-[3px] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingPhoto
                          ? 'Processing...'
                          : newPhotoUrl
                          ? 'Change Passport Photo'
                          : 'Upload Passport Photo'}
                      </span>
                    </label>
                    <input
                      id="admin-student-passport"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleStudentPhotoUpload}
                      className="sr-only"
                    />
                    {newPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setNewPhotoUrl(null)}
                        className="px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {issuedStudentCred && (
                  <div className="bg-[#EAF2EC] border border-[#B8D1BF] rounded-[4px] p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#14221B] space-y-0.5">
                      <p className="font-semibold text-[#134229]">
                        Issued Credentials for {issuedStudentCred.name} (
                        {formatShsForm(issuedStudentCred.level)})
                      </p>
                      <p className="font-mono-num">
                        Index Number: <strong>{issuedStudentCred.indexNumber}</strong> ·
                        Password: <strong>{issuedStudentCred.password}</strong>
                      </p>
                      <p className="text-[11px] text-[#56665D]">
                        Stored securely in the credential directory using salted PBKDF2-SHA256.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `Index: ${issuedStudentCred.indexNumber} | Password: ${issuedStudentCred.password}`
                        );
                        setCopiedCred(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#134229] text-white rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedCred ? 'Copied' : 'Copy Credentials'}</span>
                    </button>
                  </div>
                )}
              </form>

              <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Search index number, name, or programme..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-[4px]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                    <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px]">
                      {(['all', 'active', 'alumni'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStudentStandingFilter(st)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-[3px] capitalize cursor-pointer whitespace-nowrap ${
                            studentStandingFilter === st
                              ? 'bg-white text-[#134229] shadow-xs'
                              : 'text-[#64748B]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    <select
                      value={studentClassFilter}
                      onChange={(e) => setStudentClassFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-[4px] bg-white"
                    >
                      <option value="all">
                        All {schoolClassNames.length} Classes ({students.length})
                      </option>
                      {schoolClassNames.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls} ({students.filter((s) => s.className === cls).length})
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px] overflow-x-auto">
                      {(['all', ...schoolLevels] as const).map((lvl) => (
                        <button
                          key={String(lvl)}
                          type="button"
                          onClick={() => setStudentLevelFilter(lvl)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-[3px] cursor-pointer whitespace-nowrap ${
                            studentLevelFilter === lvl
                              ? 'bg-white text-[#134229] shadow-xs'
                              : 'text-[#64748B]'
                          }`}
                        >
                          {lvl === 'all' ? 'All' : formatShsForm(lvl)}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIdCardTargetStudentId(null);
                        setRoute('id-cards');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>ID Cards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('alumni')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Promote / Alumni</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkImportOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Import CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportStudentsCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Index Number</th>
                        <th className="py-2.5 px-4">Name</th>
                        <th className="py-2.5 px-4">Class / Programme</th>
                        <th className="py-2.5 px-4 text-center">Form</th>
                        <th className="py-2.5 px-4 text-center">Standing</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedStudents.map((s) => (
                        <tr key={s.studentId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono-num font-semibold whitespace-nowrap">
                            {s.indexNumber}
                          </td>
                          <td className="py-2.5 px-4 uppercase">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={s.photoUrl || STUDENT_PASSPORT_PHOTO}
                                alt={s.name}
                                referrerPolicy="no-referrer"
                                className="w-7 h-8 rounded-[2px] object-cover border border-[#CBD6CF] shrink-0"
                              />
                              <span>{s.name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#475569]">
                            {s.className ? (
                              <span>
                                <strong className="text-[#134229]">{s.className}</strong> ·{' '}
                                {s.programme}
                              </span>
                            ) : (
                              s.programme
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <select
                              value={s.level}
                              disabled={busyKey === s.studentId}
                              onChange={(e) =>
                                handleUpdateStudent(s, {
                                  level: Number(e.target.value),
                                })
                              }
                              className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            >
                              {schoolLevels.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {formatShsForm(lvl)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <button
                              type="button"
                              disabled={busyKey === s.studentId}
                              onClick={() =>
                                handleUpdateStudent(s, { inSchool: !s.inSchool })
                              }
                              className={`text-xs font-semibold cursor-pointer ${
                                s.inSchool ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {s.inSchool
                                ? 'In school'
                                : s.isAlumni
                                ? `Alumni (${s.alumniYear || '2025'})`
                                : 'Completed'}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              onClick={() => {
                                setIdCardTargetStudentId(s.studentId);
                                setRoute('id-cards');
                              }}
                              title="Generate Official Student ID Card"
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#134229] hover:bg-[#EAF2EC] rounded cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>ID Card</span>
                            </button>
                            {onIssueStudentCredential && (
                              <button
                                type="button"
                                disabled={busyKey === `cred-${s.studentId}`}
                                onClick={() => handleIssueLoginForExistingStudent(s)}
                                title="Generate & hash a Student Portal login password"
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#134229] hover:bg-[#EAF2EC] rounded cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Issue Login</span>
                              </button>
                            )}
                            {s.studentId !== 'NATS-APT1-25-001' && (
                              <button
                                type="button"
                                disabled={busyKey === `del-${s.studentId}`}
                                onClick={() => handleDeleteStudent(s.studentId)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {!isFilteredRoster && filteredStudents.length > displayedStudents.length && (
                  <div className="p-3 bg-[#F8FAF8] border-t border-slate-100 flex items-center justify-between text-xs text-[#56665D]">
                    <span>
                      Showing {displayedStudents.length} of {filteredStudents.length}{' '}
                      students. Select a class or search above to filter.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAllStudents(true)}
                      className="px-3 py-1.5 bg-[#134229] text-white font-semibold rounded-[3px] cursor-pointer"
                    >
                      Show All ({filteredStudents.length})
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 1a. ADMISSIONS & CSSPS */}
          {route === 'admissions' &&
            onAddAdmission &&
            onUpdateAdmissionStatus &&
            onEnrollApplicant && (
              <AdmissionsPanel
                admissions={admissions}
                houses={houses}
                activeAcademicYear={portalConfig.activeAcademicYear}
                onAddAdmission={onAddAdmission}
                onUpdateStatus={onUpdateAdmissionStatus}
                onEnrollApplicant={onEnrollApplicant}
              />
            )}

          {/* 1b. STAFF & TEACHERS DIRECTORY */}
          {route === 'staff' && onAddStaff && onUpdateStaff && onDeleteStaff && (
            <StaffDirectoryPanel
              staff={staff}
              courses={courses}
              onAddStaff={onAddStaff}
              onUpdateStaff={onUpdateStaff}
              onDeleteStaff={onDeleteStaff}
            />
          )}

          {/* 1c. TIMETABLE & EXAM SCHEDULE */}
          {route === 'timetable' && onUpdateCourseSchedule && (
            <TimetableManagerPanel
              courses={courses}
              staff={staff}
              activeAcademicYear={portalConfig.activeAcademicYear}
              activeSemester={portalConfig.activeSemester}
              schoolType={school?.schoolType}
              onUpdateCourseSchedule={onUpdateCourseSchedule}
            />
          )}

          {/* 1d. BOARDING HOUSES & EXEAT REGISTER */}
          {route === 'boarding' &&
            onAddHouse &&
            onAssignStudentHouse &&
            onUpdateExeatStatus && (
              <BoardingExeatPanel
                houses={houses}
                students={students}
                exeats={exeats}
                onAddHouse={onAddHouse}
                onAssignStudentHouse={onAssignStudentHouse}
                onUpdateExeatStatus={onUpdateExeatStatus}
              />
            )}

          {/* 1e. LIBRARY & BOOK CIRCULATION */}
          {route === 'library' &&
            onAddLibraryBook &&
            onDeleteLibraryBook &&
            onIssueBook &&
            onReturnBook && (
              <LibraryManagerPanel
                books={libraryBooks}
                loans={libraryLoans}
                students={students}
                onAddBook={onAddLibraryBook}
                onDeleteBook={onDeleteLibraryBook}
                onIssueBook={onIssueBook}
                onReturnBook={onReturnBook}
              />
            )}

          {/* 1f. CONDUCT & DISCIPLINE */}
          {route === 'discipline' && onAddDisciplineRecord && (
            <DisciplinePanel
              records={disciplineRecords}
              students={students}
              canResolve
              onAddRecord={onAddDisciplineRecord}
              onUpdateRecord={onUpdateDisciplineRecord}
            />
          )}

          {/* 2a. STUDENT ID CARD GENERATOR */}
          {route === 'id-cards' && (
            <StudentIdCardGenerator
              students={students}
              portalConfig={portalConfig}
              schoolType={school?.schoolType}
              initialStudentId={idCardTargetStudentId}
              onUpdateStudentPhoto={onUpdateStudentPhoto}
              onNotify={(msg) => setFeedback(msg)}
            />
          )}

          {/* 2b. ALUMNI & PROMOTION */}
          {route === 'alumni' &&
            onPromoteStudents &&
            onUpdateAlumniProfile &&
            onAddAlumniRecord && (
              <AlumniPromotionPanel
                students={students}
                enrollments={enrollments}
                stpRecords={stpRecords}
                promotions={promotions}
                portalConfig={portalConfig}
                schoolType={school?.schoolType}
                onPromoteStudents={onPromoteStudents}
                onUpdateAlumniProfile={onUpdateAlumniProfile}
                onAddAlumniRecord={onAddAlumniRecord}
                onNotify={(msg) => setFeedback(msg)}
              />
            )}

          {/* 3. ACADEMIC RESULTS AUDIT & STP ASSESSMENT SHEETS */}
          {route === 'results' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
                  <button
                    type="button"
                    onClick={() => setResultsTab('stp')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                      resultsTab === 'stp'
                        ? 'bg-[#134229] text-white'
                        : 'text-[#4B5B52] hover:text-[#134229]'
                    }`}
                  >
                    STP Assessment Sheets ({schoolClassNames.length} Classes)
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultsTab('transcripts')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                      resultsTab === 'transcripts'
                        ? 'bg-[#134229] text-white'
                        : 'text-[#4B5B52] hover:text-[#134229]'
                    }`}
                  >
                    Course Transcript Oversight
                  </button>
                </div>
                <span className="text-xs text-[#56665D] tabular-nums">
                  {stpRecords.length} STP score entries saved
                </span>
              </div>

              {resultsTab === 'stp' ? (
                <StpAssessmentSheet
                  students={students}
                  enrollments={enrollments}
                  stpRecords={stpRecords}
                  academicYear={portalConfig.activeAcademicYear}
                  semester={portalConfig.activeSemester}
                  defaultFormTeacher={userDisplayName}
                  initialClass={stpTargetClass || undefined}
                  initialSubject={stpTargetSubject || undefined}
                  onSaveStpSheet={(records) => {
                    onSaveStpSheet?.(records);
                    if (records.length > 0) {
                      setFeedback(
                        `Saved STP Assessment Sheet for ${records[0].className} · ${records[0].subject}.`
                      );
                    }
                  }}
                />
              ) : (
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display font-semibold text-base text-[#1E293B]">
                        SHS Academic Transcripts &amp; Grade Oversight
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Audit or update Form 1–Form 3 student CA/Exam scores across Learning Area subjects.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-full sm:w-56">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                        <input
                          type="text"
                          value={resultQuery}
                          onChange={(e) => setResultQuery(e.target.value)}
                          placeholder="Filter index or subject..."
                          className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-[4px]"
                        />
                      </div>
                      <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px] overflow-x-auto max-w-full">
                        {(['all', ...schoolLevels] as const).map((lvl) => (
                          <button
                            key={String(lvl)}
                            type="button"
                            onClick={() => setResultLevelFilter(lvl)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-[3px] cursor-pointer whitespace-nowrap ${
                              resultLevelFilter === lvl
                                ? 'bg-white text-[#134229] shadow-xs'
                                : 'text-[#64748B]'
                            }`}
                          >
                            {lvl === 'all' ? 'All Forms' : formatShsForm(lvl)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-[12.5px] tabular-nums">
                      <thead>
                        <tr className="bg-[#16442B] text-white text-left">
                          <th className="py-2.5 px-4">Student</th>
                          <th className="py-2.5 px-4">Subject</th>
                          <th className="py-2.5 px-3 text-center">Form</th>
                          <th className="py-2.5 px-3 text-center">CA</th>
                          <th className="py-2.5 px-3 text-center">Exam</th>
                          <th className="py-2.5 px-3 text-center">Total</th>
                          <th className="py-2.5 px-3 text-center">WAEC Grade</th>
                          <th className="py-2.5 px-4 text-right">Update</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredEnrollments.map((enr) => {
                          const isRegistered =
                            enr.status === 'registered' || enr.status === 'graded';
                          const draft = gradeDrafts[enr.id] || {
                            ca: enr.caScore ?? 0,
                            exam: enr.examScore ?? 0,
                          };
                          const total = (Number(draft.ca) || 0) + (Number(draft.exam) || 0);
                          const waec = calculateGradeInfo(total, enr.credits);
                          const grade = waec.grade;

                          return (
                            <tr key={enr.id} className="hover:bg-slate-50">
                              <td className="py-2 px-4 font-mono-num whitespace-nowrap">
                                {enr.indexNumber || enr.studentId}
                              </td>
                              <td className="py-2 px-4">
                                <span className="font-semibold">{enr.courseCode}</span> ·{' '}
                                <span className="uppercase">{enr.courseTitle}</span>
                              </td>
                              <td className="py-2 px-3 text-center whitespace-nowrap">
                                {formatShsForm(enr.level)}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={40}
                                  disabled={!isRegistered}
                                  value={draft.ca}
                                  onChange={(e) =>
                                    setGradeDrafts((prev) => ({
                                      ...prev,
                                      [enr.id]: {
                                        ca: Number(e.target.value),
                                        exam: draft.exam,
                                      },
                                    }))
                                  }
                                  className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded disabled:bg-slate-100 disabled:text-slate-400"
                                />
                              </td>
                              <td className="py-2 px-3 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={60}
                                  disabled={!isRegistered}
                                  value={draft.exam}
                                  onChange={(e) =>
                                    setGradeDrafts((prev) => ({
                                      ...prev,
                                      [enr.id]: {
                                        ca: draft.ca,
                                        exam: Number(e.target.value),
                                      },
                                    }))
                                  }
                                  className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded disabled:bg-slate-100 disabled:text-slate-400"
                                />
                              </td>
                              <td className="py-2 px-3 text-center font-semibold">{total}</td>
                              <td
                                className={`py-2 px-3 text-center font-bold whitespace-nowrap ${
                                  grade === 'F9' || grade === 'F'
                                    ? 'text-red-600'
                                    : 'text-[#134229]'
                                }`}
                              >
                                {grade} ({waec.interpretation})
                              </td>
                              <td className="py-2 px-4 text-right whitespace-nowrap">
                                {isRegistered ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    {enr.status === 'graded' && onToggleEnrollmentReview && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const nextUnderReview = !enr.underReview;
                                          onToggleEnrollmentReview(enr.id, nextUnderReview);
                                          setFeedback(
                                            nextUnderReview
                                              ? `${enr.courseCode} placed under review and hidden from student transcript.`
                                              : `${enr.courseCode} result released to student portal.`
                                          );
                                        }}
                                        className={`px-2 py-1 text-xs rounded-[3px] border cursor-pointer ${
                                          enr.underReview
                                            ? 'bg-amber-50 border-amber-400 text-amber-800 hover:bg-amber-100'
                                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                                        }`}
                                        title={
                                          enr.underReview
                                            ? 'Release this result to the student'
                                            : 'Hold this result under review'
                                        }
                                      >
                                        {enr.underReview ? 'Release' : 'Hold'}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={busyKey === enr.id}
                                      onClick={() => handleAdminOverrideGrade(enr)}
                                      className="px-2.5 py-1 bg-[#134229] text-white text-xs rounded-[3px] hover:bg-[#0D301D] cursor-pointer disabled:opacity-50"
                                    >
                                      {busyKey === enr.id ? 'Saving...' : 'Save'}
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[11px] font-semibold text-red-600">
                                    Locked (Not Reg)
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. COURSE MOUNTING, LEARNING AREAS & TIMETABLES */}
          {route === 'courses' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
                  <button
                    type="button"
                    onClick={() => setCoursesTab('mounting')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                      coursesTab === 'mounting'
                        ? 'bg-[#134229] text-white'
                        : 'text-[#4B5B52] hover:text-[#134229]'
                    }`}
                  >
                    Course Mounting ({courses.filter((c) => c.isMounted !== false).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoursesTab('learning-areas')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                      coursesTab === 'learning-areas'
                        ? 'bg-[#134229] text-white'
                        : 'text-[#4B5B52] hover:text-[#134229]'
                    }`}
                  >
                    Learning Areas &amp; Subject Combinations ({LEARNING_AREAS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoursesTab('catalog')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                      coursesTab === 'catalog'
                        ? 'bg-[#134229] text-white'
                        : 'text-[#4B5B52] hover:text-[#134229]'
                    }`}
                  >
                    Course Catalog &amp; Timetables ({courses.length})
                  </button>
                </div>
                <span className="text-xs text-[#56665D]">
                  Mount Learning Area subjects by Form &amp; Semester
                </span>
              </div>

              {coursesTab === 'mounting' ? (
                <CourseMountingPanel
                  courses={courses}
                  portalConfig={portalConfig}
                  schoolType={school?.schoolType}
                  onToggleCourseMount={onToggleCourseMount}
                  onBulkMountCourses={onBulkMountCourses}
                  onFeedback={(msg) => setFeedback(msg)}
                />
              ) : coursesTab === 'learning-areas' ? (
                <LearningAreasMatrix
                  onOpenInStp={(className, subject) => {
                    setStpTargetClass(className);
                    setStpTargetSubject(subject);
                    setResultsTab('stp');
                    setRoute('results');
                  }}
                  onAddSubjectToCatalog={(subject, learningAreaName) => {
                    const cleanCode = subject
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 6);
                    setCourseCode(`NATS-${cleanCode}`);
                    setCourseTitle(`${subject} (${learningAreaName})`);
                    setCoursesTab('catalog');
                    setFeedback(
                      `Prepared "${subject}" from ${learningAreaName} for Course Catalog.`
                    );
                  }}
                />
              ) : (
                <>
                  <form
                    onSubmit={handleAddCourse}
                    className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4"
                  >
                    <h2 className="font-display font-semibold text-sm text-[#1E293B]">
                      Publish New Course &amp; Schedule
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input
                        required
                        value={courseCode}
                        onChange={(e) => setCourseCode(e.target.value)}
                        placeholder="Subject Code (e.g. SHS2-DCT)"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                      />
                      <input
                        required
                        value={courseTitle}
                        onChange={(e) => setCourseTitle(e.target.value)}
                        placeholder="Subject Title"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                      />
                      <input
                        value={courseLecturer}
                        onChange={(e) => setCourseLecturer(e.target.value)}
                        placeholder="Teacher Name"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={courseLevel}
                          onChange={(e) => setCourseLevel(Number(e.target.value))}
                          className="px-2.5 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                        >
                          {schoolLevels.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {formatShsForm(lvl)}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={courseCredits}
                          onChange={(e) => setCourseCredits(Number(e.target.value))}
                          className="px-2.5 py-2 text-xs border border-slate-300 rounded-[3px]"
                          title="Credits"
                        />
                      </div>
                      <select
                        value={courseDay}
                        onChange={(e) => setCourseDay(e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                      >
                        {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(
                          (day) => (
                            <option key={day} value={day}>
                              {day}
                            </option>
                          )
                        )}
                      </select>
                      <input
                        value={courseTime}
                        onChange={(e) => setCourseTime(e.target.value)}
                        placeholder="Time (e.g. 14:00 - 16:00)"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                      />
                      <input
                        value={courseVenue}
                        onChange={(e) => setCourseVenue(e.target.value)}
                        placeholder="Venue (e.g. ICT Lab 2)"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                      />
                      <button
                        type="submit"
                        disabled={busyKey === 'add-course'}
                        className="px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                      >
                        Add Course
                      </button>
                    </div>
                  </form>

                  <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#334155]">
                        School Course Catalog ({filteredCourses.length})
                      </span>
                      <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px] overflow-x-auto max-w-full">
                        {(['all', ...schoolLevels] as const).map((lvl) => (
                          <button
                            key={String(lvl)}
                            type="button"
                            onClick={() => setCourseLevelFilter(lvl)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-[3px] cursor-pointer whitespace-nowrap ${
                              courseLevelFilter === lvl
                                ? 'bg-white text-[#134229] shadow-xs'
                                : 'text-[#64748B]'
                            }`}
                          >
                            {lvl === 'all' ? 'All' : formatShsForm(lvl)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[13px] tabular-nums">
                        <thead>
                          <tr className="bg-[#16442B] text-white text-left">
                            <th className="py-2.5 px-4">Code</th>
                            <th className="py-2.5 px-4">Title</th>
                            <th className="py-2.5 px-4 text-center">Form</th>
                            <th className="py-2.5 px-4 text-center">Credits</th>
                            <th className="py-2.5 px-4">Teacher</th>
                            <th className="py-2.5 px-4">Lesson Schedule</th>
                            <th className="py-2.5 px-3 text-center">Mounting</th>
                            <th className="py-2.5 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredCourses.map((c) => {
                            const mounted = c.isMounted !== false;
                            return (
                            <tr key={c.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-4 font-semibold">{c.code}</td>
                              <td className="py-2.5 px-4 uppercase">{c.title}</td>
                              <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                {formatShsForm(c.level)}
                              </td>
                              <td className="py-2.5 px-4 text-center">{c.credits}</td>
                              <td className="py-2.5 px-4 text-[#475569]">{c.lecturerName}</td>
                              <td className="py-2.5 px-4 text-xs text-[#64748B]">
                                {c.scheduleDay} · {c.scheduleTime} ({c.venue})
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onToggleCourseMount(c.id, !mounted);
                                    setFeedback(
                                      `${!mounted ? 'Mounted' : 'Unmounted'} ${c.code}.`
                                    );
                                  }}
                                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-[3px] cursor-pointer ${
                                    mounted
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}
                                >
                                  {mounted ? 'Mounted' : 'Unmounted'}
                                </button>
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <button
                                  type="button"
                                  disabled={busyKey === `del-c-${c.id}`}
                                  onClick={() => handleDeleteCourse(c.id)}
                                  className="text-xs text-red-600 hover:underline cursor-pointer"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 5. FINANCE & FEE LEDGER */}
          {route === 'finance' && (
            <div className="space-y-5">
              <form
                onSubmit={handlePostLedgerEntry}
                className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4"
              >
                <h2 className="font-display font-semibold text-sm text-[#1E293B]">
                  Record Fee Payment or Tuition Bill
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <select
                    value={payStudentId}
                    onChange={(e) => setPayStudentId(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  >
                    {students.map((s) => (
                      <option key={s.studentId} value={s.studentId}>
                        {s.indexNumber} · {s.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={payType}
                    onChange={(e) => setPayType(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  >
                    <option value="School Fees">School Fees</option>
                    <option value="Resit Fee">Resit Fee</option>
                  </select>
                  <select
                    value={payIsBill ? 'bill' : 'payment'}
                    onChange={(e) => setPayIsBill(e.target.value === 'bill')}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  >
                    <option value="payment">Record Payment (Credit)</option>
                    <option value="bill">Post Fee Bill (Debit)</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                  />
                  <button
                    type="submit"
                    disabled={busyKey === 'post-ledger'}
                    className="px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                  >
                    Post Transaction
                  </button>
                </div>
              </form>

              <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1E293B]">
                    Fee Ledger Transactions ({ledger.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleExportLedgerCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Ledger CSV</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Student</th>
                      <th className="py-2.5 px-4">Level</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4 text-right">Bill</th>
                      <th className="py-2.5 px-4 text-right">Payment</th>
                      <th className="py-2.5 px-4 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledger.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="py-2 px-4">{row.date}</td>
                        <td className="py-2 px-4 font-mono-num">{row.studentId}</td>
                        <td className="py-2 px-4">{row.level}</td>
                        <td className="py-2 px-4">{row.type}</td>
                        <td className="py-2 px-4 text-right">{row.bill}</td>
                        <td className="py-2 px-4 text-right">{row.payment}</td>
                        <td className="py-2 px-4 text-right font-semibold">{row.balance}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. INDUSTRIAL LIAISON */}
          {route === 'liaison' && (
            <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <h2 className="font-display font-semibold text-base text-[#1E293B]">
                  Industrial Liaison Attachment &amp; Assumption Approvals
                </h2>
                <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px]">
                  {(['all', 'submitted', 'approved', 'rejected'] as const).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setLiaisonFilter(status)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-[3px] capitalize cursor-pointer ${
                          liaisonFilter === status
                            ? 'bg-white text-[#134229] shadow-xs'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {status}
                      </button>
                    )
                  )}
                </div>
              </div>
              {filteredLiaison.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No attachment letters or assumption forms matching this filter.
                </p>
              ) : (
                <div className="overflow-x-auto border border-slate-200">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Ref No</th>
                        <th className="py-2.5 px-4">Student</th>
                        <th className="py-2.5 px-4">Type</th>
                        <th className="py-2.5 px-4">Company &amp; Supervisor</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4 text-right">Decision</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLiaison.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono-num text-xs">
                            {sub.referenceNo || sub.id.slice(0, 8)}
                          </td>
                          <td className="py-2.5 px-4 font-mono-num text-xs">
                            {sub.studentId}
                          </td>
                          <td className="py-2.5 px-4 capitalize">{sub.type}</td>
                          <td className="py-2.5 px-4">
                            <strong>{sub.companyName}</strong> · {sub.townCity}
                            {sub.supervisorName && (
                              <span className="block text-xs text-slate-500">
                                Supervisor: {sub.supervisorName} ({sub.supervisorPhone})
                              </span>
                            )}
                          </td>
                          <td
                            className={`py-2.5 px-4 uppercase text-xs font-semibold ${
                              sub.status === 'approved'
                                ? 'text-emerald-700'
                                : sub.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-amber-700'
                            }`}
                          >
                            {sub.status}
                          </td>
                          <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={busyKey === sub.id}
                              onClick={() => handleLiaisonStatus(sub, 'approved')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white text-xs rounded-[3px] cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === sub.id}
                              onClick={() => handleLiaisonStatus(sub, 'rejected')}
                              className="px-2.5 py-1 bg-red-600 text-white text-xs rounded-[3px] cursor-pointer"
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 7. LECTURER EVALUATIONS */}
          {route === 'assessments' && (
            <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
              <h2 className="font-display font-semibold text-base text-[#1E293B] border-b border-slate-100 pb-3">
                School Teacher Evaluation Reports ({assessments.length})
              </h2>
              {assessments.length === 0 ? (
                <p className="text-sm text-[#64748B] py-8 text-center">
                  No student teacher assessments recorded yet. Activate the assessment
                  window under Portal Controls to collect evaluations.
                </p>
              ) : (
                <div className="overflow-x-auto border border-slate-200">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Subject</th>
                        <th className="py-2.5 px-4">Teacher</th>
                        <th className="py-2.5 px-3 text-center">Delivery</th>
                        <th className="py-2.5 px-3 text-center">Punctuality</th>
                        <th className="py-2.5 px-3 text-center">Clarity</th>
                        <th className="py-2.5 px-4">Student Comments</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assessments.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2.5 px-4 font-semibold">{a.courseCode}</td>
                          <td className="py-2.5 px-4">{a.lecturerName}</td>
                          <td className="py-2.5 px-3 text-center">{a.deliveryRating}/5</td>
                          <td className="py-2.5 px-3 text-center">
                            {a.punctualityRating}/5
                          </td>
                          <td className="py-2.5 px-3 text-center">{a.clarityRating}/5</td>
                          <td className="py-2.5 px-4 text-xs text-[#475569]">
                            {a.comments || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 7b. NOTICES & AUDIT LOG */}
          {route === 'notices' && (
            <div className="space-y-5">
              <form
                onSubmit={handlePublishNotice}
                className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Megaphone className="w-4 h-4 text-[#134229]" />
                  <h2 className="font-display font-semibold text-base text-[#1E293B]">
                    Broadcast School Notice &amp; Bulletin
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    placeholder="Notice title (e.g. Mid-Semester Exam Timetable)"
                    className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={noticeAudience}
                      onChange={(e) =>
                        setNoticeAudience(
                          e.target.value as 'all' | 'student' | 'teacher'
                        )
                      }
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    >
                      <option value="all">All Portals</option>
                      <option value="student">Students Only</option>
                      <option value="teacher">Teachers Only</option>
                    </select>
                    <select
                      value={noticePriority}
                      onChange={(e) =>
                        setNoticePriority(
                          e.target.value as 'normal' | 'academic' | 'urgent'
                        )
                      }
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    >
                      <option value="academic">Academic</option>
                      <option value="normal">General</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
                <textarea
                  required
                  rows={3}
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="Write official bulletin details for students and/or academic staff..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Publish Notice</span>
                  </button>
                </div>
              </form>

              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-3">
                <h3 className="font-display font-semibold text-sm text-[#1E293B] border-b border-slate-100 pb-2.5">
                  Published Notices ({announcements.length})
                </h3>
                {announcements.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-4 text-center">
                    No notices published yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[#1E293B] text-[13.5px]">
                              {ann.title}
                            </span>
                            <span
                              className={`font-semibold uppercase text-[10.5px] ${
                                ann.priority === 'urgent'
                                  ? 'text-red-700'
                                  : ann.priority === 'academic'
                                  ? 'text-[#134229]'
                                  : 'text-[#56665D]'
                              }`}
                            >
                              · {ann.priority} · {ann.audience}
                            </span>
                          </div>
                          <p className="text-xs text-[#475569] leading-relaxed">
                            {ann.body}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            Published by {ann.publishedBy} ·{' '}
                            {new Date(ann.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        {onDeleteAnnouncement && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteAnnouncement(ann.id);
                              setFeedback(`Removed notice "${ann.title}".`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer self-start shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center gap-2">
                  <History className="w-4 h-4 text-[#134229]" />
                  <h3 className="font-display font-semibold text-sm text-[#1E293B]">
                    System Activity Audit Log ({auditLogs.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[12.5px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Timestamp</th>
                        <th className="py-2.5 px-4">Actor</th>
                        <th className="py-2.5 px-4">Role</th>
                        <th className="py-2.5 px-4">Action</th>
                        <th className="py-2.5 px-4">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50">
                          <td className="py-2 px-4 text-xs text-[#64748B] whitespace-nowrap">
                            {new Date(entry.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2 px-4 font-mono-num text-xs font-semibold text-[#134229]">
                            {entry.actor}
                          </td>
                          <td className="py-2 px-4 uppercase text-xs font-semibold">
                            {entry.role}
                          </td>
                          <td className="py-2 px-4 font-medium text-[#1E293B]">
                            {entry.action}
                          </td>
                          <td className="py-2 px-4 text-xs text-[#475569]">
                            {entry.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 8. PORTAL SETTINGS & ROLES */}
          {route === 'settings' && (
            <div className="space-y-5">
              {school && onUpdateSchoolBranding && (
                <>
                  <SchoolAccessCodeCard
                    school={school}
                    onRotateCode={(newCode) =>
                      onUpdateSchoolBranding({
                        accessCode: newCode,
                        accessCodeUpdatedAt: new Date().toISOString(),
                      })
                    }
                  />
                  <SchoolBrandingCard
                    school={school}
                    onSave={onUpdateSchoolBranding}
                  />
                </>
              )}
              <form
                onSubmit={handleSaveSessionConfig}
                className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4"
              >
                <h2 className="font-display font-semibold text-base text-[#1E293B] border-b border-slate-100 pb-3">
                  Academic Session &amp; Semester Configuration
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Active Academic Year
                    </label>
                    <input
                      type="text"
                      value={academicYearDraft}
                      onChange={(e) => setAcademicYearDraft(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-[4px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1">
                      Active Semester
                    </label>
                    <select
                      value={semesterDraft}
                      onChange={(e) => setSemesterDraft(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-[4px] bg-white"
                    >
                      <option value={1}>Semester 1</option>
                      <option value={2}>Semester 2</option>
                      <option value={3}>Semester 3 (Supplementary)</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={busyKey === 'save-session'}
                      className="px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[4px] cursor-pointer"
                    >
                      Save Session
                    </button>
                  </div>
                </div>
              </form>

              {/* Admin & Staff Hashed Credentials (PBKDF2-SHA256) */}
              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="font-display font-semibold text-base text-[#1E293B] flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#134229]" />
                      <span>
                        Nkroful Agric Technical SHS · Admin &amp; Teacher Hashed Credentials (PBKDF2-SHA256)
                      </span>
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Nkroful Agric Technical SHS Admin and Teacher passwords are stored strictly as 100,000-iteration salted PBKDF2-SHA256 digests and verified in constant time.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Staff ID</th>
                        <th className="py-2.5 px-4">Role</th>
                        <th className="py-2.5 px-4">Account</th>
                        <th className="py-2.5 px-4">Salted Hash Digest</th>
                        <th className="py-2.5 px-4">Algorithm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staffCredentials.map((cred) => (
                        <tr key={cred.staffId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono-num font-semibold text-[#134229]">
                            {cred.staffId}
                          </td>
                          <td className="py-2.5 px-4 uppercase text-xs font-semibold">
                            {cred.role}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#475569]">
                            {cred.displayName} ({cred.email})
                          </td>
                          <td className="py-2.5 px-4 font-mono-num text-[11.5px] text-[#334155]">
                            {formatHashPreview(cred.salt, cred.passwordHash)}
                          </td>
                          <td className="py-2.5 px-4 text-xs font-semibold text-emerald-700">
                            {cred.algorithm}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <form
                  onSubmit={handleRotateStaffPassword}
                  className="bg-[#F8FAF8] border border-[#DFE6E1] rounded-[4px] p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#134229]">
                    <KeyRound className="w-4 h-4" />
                    <span>Rotate Admin or Teacher Password (Re-hash with Fresh Salt)</span>
                  </div>
                  {rotateError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-[3px]">
                      {rotateError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <select
                      value={rotateStaffId}
                      onChange={(e) => setRotateStaffId(e.target.value)}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white font-mono-num"
                    >
                      {staffCredentials.map((cred) => (
                        <option key={cred.staffId} value={cred.staffId}>
                          {cred.staffId} ({cred.role.toUpperCase()})
                        </option>
                      ))}
                    </select>
                    <input
                      type="password"
                      required
                      value={rotateCurrentPwd}
                      onChange={(e) => setRotateCurrentPwd(e.target.value)}
                      placeholder="Current password"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    />
                    <input
                      type="password"
                      required
                      value={rotateNewPwd}
                      onChange={(e) => setRotateNewPwd(e.target.value)}
                      placeholder="New password (min 6 chars)"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    />
                    <input
                      type="password"
                      required
                      value={rotateConfirmPwd}
                      onChange={(e) => setRotateConfirmPwd(e.target.value)}
                      placeholder="Confirm new password"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    />
                    <button
                      type="submit"
                      disabled={busyKey === 'rotate-staff-pwd'}
                      className="px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                    >
                      {busyKey === 'rotate-staff-pwd'
                        ? 'Hashing...'
                        : 'Update & Hash Password'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
                <div>
                  <h2 className="font-display font-semibold text-base text-[#1E293B]">
                    Authorize Teacher &amp; Admin Emails
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Pre-authorize staff emails and IDs for Teacher and Registrar Admin portal access.
                  </p>
                </div>

                <form
                  onSubmit={handleAddWhitelist}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1"
                >
                  <input
                    type="email"
                    required
                    value={whitelistEmail}
                    onChange={(e) => setWhitelistEmail(e.target.value)}
                    placeholder="Staff email (e.g. teacher@nats.edu.gh)"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                  />
                  <select
                    value={whitelistRole}
                    onChange={(e) =>
                      setWhitelistRole(e.target.value as 'teacher' | 'admin')
                    }
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  >
                    <option value="teacher">Teacher</option>
                    <option value="admin">Registrar Admin</option>
                  </select>
                  <input
                    type="text"
                    value={whitelistStaffId}
                    onChange={(e) => setWhitelistStaffId(e.target.value)}
                    placeholder="Staff ID (optional, e.g. NATS/FAC/CS/014)"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] font-mono-num"
                  />
                  <button
                    type="submit"
                    disabled={busyKey === 'add-whitelist'}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Authorize Staff Email</span>
                  </button>
                </form>

                {staffWhitelist.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200">
                    <table className="w-full text-[13px]">
                      <thead>
                        <tr className="bg-[#16442B] text-white text-left">
                          <th className="py-2.5 px-4">Authorized Email</th>
                          <th className="py-2.5 px-4">Staff ID</th>
                          <th className="py-2.5 px-4">Portal Access</th>
                          <th className="py-2.5 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {staffWhitelist.map((entry) => (
                          <tr key={entry.email} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-medium">{entry.email}</td>
                            <td className="py-2.5 px-4 font-mono-num text-xs text-[#475569]">
                              {entry.staffId || '-'}
                            </td>
                            <td className="py-2.5 px-4 uppercase text-xs font-semibold text-[#134229]">
                              {entry.role}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                disabled={busyKey === `wl-${entry.email}`}
                                onClick={() => handleRemoveWhitelist(entry.email)}
                                className="text-xs text-red-600 hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
                <h2 className="font-display font-semibold text-base text-[#1E293B] border-b border-slate-100 pb-3">
                  User Role Assignments (RBAC)
                </h2>
                <div className="overflow-x-auto border border-slate-200">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Name</th>
                        <th className="py-2.5 px-4">Email</th>
                        <th className="py-2.5 px-4">Current Role</th>
                        <th className="py-2.5 px-4 text-right">Assign Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-2.5 px-4 font-medium">{u.displayName}</td>
                          <td className="py-2.5 px-4 text-[#475569]">{u.email}</td>
                          <td className="py-2.5 px-4 uppercase text-xs font-semibold">
                            {u.role}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <select
                              value={u.role}
                              disabled={busyKey === u.uid}
                              onChange={(e) =>
                                handleUpdateUserRole(u.uid, e.target.value as PortalMode)
                              }
                              className="px-2.5 py-1 text-xs border border-slate-300 rounded-[3px] bg-white"
                            >
                              <option value="student">student</option>
                              <option value="teacher">teacher</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          {route === 'analytics' && (
            <AnalyticsReportsPanel
              school={school}
              academicYear={portalConfig.activeAcademicYear}
              semester={portalConfig.activeSemester}
              students={students}
              staff={staff}
              courses={courses}
              enrollments={enrollments}
              ledger={ledger}
              attendanceRecords={attendanceRecords}
              houses={houses}
              exeats={exeats}
              disciplineRecords={disciplineRecords}
              onOpenReportCard={(studentId) => {
                setReportCardStudentId(studentId);
                setRoute('report-cards');
              }}
            />
          )}

          {route === 'report-cards' && (
            <TerminalReportCardPanel
              school={school}
              academicYear={portalConfig.activeAcademicYear}
              semester={portalConfig.activeSemester}
              students={students}
              enrollments={enrollments}
              attendanceRecords={attendanceRecords}
              disciplineRecords={disciplineRecords}
              houses={houses}
              initialStudentId={reportCardStudentId}
            />
          )}
        </main>

        <AppFooter
          schoolName={school?.name}
          namespace={school?.databaseNamespace}
          onOpenSuperadmin={onOpenSaasConsole}
          compact
          className="pb-24 lg:pb-4 bg-[#F4F6F4]"
        />

        {/* Mobile Bottom Thumb-Zone Navigation */}
        <nav
          aria-label="Admin mobile navigation"
          className="lg:hidden no-print fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DFE6E1] min-h-16 safe-bottom px-1 grid grid-cols-5"
        >
          {[
            { id: 'overview' as const, label: 'Overview', icon: LayoutGrid },
            { id: 'students' as const, label: 'Students', icon: Users },
            { id: 'results' as const, label: 'Results', icon: GraduationCap },
            { id: 'notices' as const, label: 'Notices', icon: Megaphone },
          ].map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  active ? 'text-[#134229] font-semibold' : 'text-[#56665D]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#56665D] whitespace-nowrap cursor-pointer"
          >
            <Menu className="w-4 h-4 shrink-0" />
            <span>Menu</span>
          </button>
        </nav>
      </div>

      {bulkImportOpen && (
        <BulkStudentImportModal
          school={school}
          academicYear={portalConfig.activeAcademicYear}
          existingIndexNumbers={students.map((s) => s.indexNumber)}
          onAddStudent={onAddStudent}
          onClose={() => setBulkImportOpen(false)}
        />
      )}

      <GlobalQuickSearch
        open={quickSearchOpen}
        onClose={() => setQuickSearchOpen(false)}
        navItems={navItems.map((item) => ({ id: item.id, label: item.label }))}
        students={students}
        staff={staff}
        courses={courses}
        libraryBooks={libraryBooks}
        onNavigateRoute={(routeId) => {
          setRoute(routeId as AdminRoute);
          setMobileOpen(false);
        }}
        onSelectStudentReportCard={(studentId) => {
          setReportCardStudentId(studentId);
          setRoute('report-cards');
          setMobileOpen(false);
        }}
      />
    </div>
  );
};
