import React, { useEffect, useRef, useState } from 'react';
import { Banknote, BookOpen, GraduationCap, Home, Menu } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  buildDefaultStudent,
  buildInitialEnrollments,
  buildInitialLedger,
  calculateGradeInfo,
  DEFAULT_STUDENT_ID,
  DEFAULT_STUDENT_INDEX,
  INITIAL_ALUMNI_STUDENTS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_COURSES,
  INITIAL_PORTAL_CONFIG,
  STUDENT_PASSPORT_PHOTO,
} from './data/seedData';
import {
  formatShsForm,
  getGraduationLevelForSchoolType,
  getNextLevel,
  getPrevLevel,
  isBasicSchoolType,
} from './data/learningAreas';
import { buildShsClassStudents } from './data/shsClassesRoster';
import {
  INITIAL_ADMISSIONS,
  INITIAL_ASSIGNMENTS,
  INITIAL_ASSIGNMENT_SUBMISSIONS,
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_DISCIPLINE,
  INITIAL_EXEATS,
  INITIAL_HOUSES,
  INITIAL_LIBRARY_BOOKS,
  INITIAL_LIBRARY_LOANS,
  INITIAL_STAFF,
} from './data/smsSeedData';
import {
  AdmissionApplication,
  Announcement,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AuditLogEntry,
  BoardingHouse,
  Course,
  DemoStudentCredential,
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
  PortalSession,
  PortalStoreState,
  PromotionRecord,
  SchoolPlan,
  SchoolTenant,
  SchoolType,
  StaffCredential,
  StaffMember,
  StaffWhitelistEntry,
  StpScoreRecord,
  StudentProfile,
  StudentRoute,
  SupportMessage,
  UserAccount,
} from './types';
import {
  hashPassword,
  SEEDED_CREDENTIAL_HASHES,
  verifyPassword,
} from './utils/credentials';
import {
  buildTenantSeedState,
  DEFAULT_SCHOOL_ID,
  deleteSchoolFromFirestore,
  deleteTenantDatabase,
  ensureTenantAccessCodes,
  exportTenantBackup,
  findTenantByAccessCode,
  generateSchoolAccessCode,
  getInitialActiveSchoolId,
  INITIAL_SCHOOL_TENANTS,
  isSuperAdminEmail,
  loadSchoolRegistry,
  loadSupportMessages,
  loadTenantDatabase,
  normalizeSchoolAccessCode,
  persistActiveSchoolId,
  PLAN_QUOTAS,
  pullSchoolFromFirestore,
  pullSchoolRegistryFromFirestore,
  pushSchoolToFirestore,
  saveSchoolRegistry,
  saveSupportMessages,
  saveTenantDatabase,
  slugifySchoolId,
  SUPERADMIN_PROFILE,
} from './utils/tenantDatabase';
import { AppFooter } from './components/AppFooter';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { StudentSidebar } from './components/StudentSidebar';
import { StudentDashboard } from './components/StudentDashboard';
import { StudentTranscript } from './components/StudentTranscript';
import { StudentPayments } from './components/StudentPayments';
import { LiaisonForms } from './components/LiaisonForms';
import { StudentSecondaryViews } from './components/StudentSecondaryViews';
import { StudentSmsViews } from './components/StudentSmsViews';
import { SuperadminLogin } from './components/SuperadminLogin';
import { TeacherPortal } from './components/TeacherPortal';
import { AdminPortal } from './components/AdminPortal';
import { LoginPage } from './components/LoginPage';
import { SaasConsole } from './components/SaasConsole';
import { SetSchoolCredentialPayload } from './components/SuperadminCredentialsPanel';

const PORTAL_SESSION_KEY = 'nats_portal_session_v1';
const SUPERADMIN_SESSION_KEY = 'edusaas_superadmin_unlocked_v1';

function makeAuditEntry(
  actor: string,
  role: PortalMode,
  action: string,
  details: string
): AuditLogEntry {
  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    actor,
    role,
    action,
    details,
    createdAt: new Date().toISOString(),
  };
}

function buildInitialStoreState(): PortalStoreState {
  const defaultStudentUid = 'student-demo-uid';
  const defaultStudent = buildDefaultStudent(defaultStudentUid);
  const shsStudents = buildShsClassStudents().filter(
    (s) => s.studentId !== DEFAULT_STUDENT_ID
  );

  return {
    portalConfig: INITIAL_PORTAL_CONFIG,
    students: [defaultStudent, ...shsStudents, ...INITIAL_ALUMNI_STUDENTS],
    courses: INITIAL_COURSES,
    enrollments: buildInitialEnrollments(defaultStudentUid).map((e, i) => ({
      id: `seed_enr_${i}`,
      ...e,
    })),
    ledger: buildInitialLedger(defaultStudentUid).map((l, i) => ({
      id: `${DEFAULT_STUDENT_ID}_led_${String(i).padStart(2, '0')}`,
      ...l,
    })),
    liaisonSubmissions: [],
    assessments: [],
    announcements: INITIAL_ANNOUNCEMENTS,
    attendanceRecords: INITIAL_ATTENDANCE_RECORDS,
    auditLogs: INITIAL_AUDIT_LOGS,
    stpRecords: [],
    promotions: [],
    staff: INITIAL_STAFF,
    admissions: INITIAL_ADMISSIONS,
    houses: INITIAL_HOUSES,
    exeats: INITIAL_EXEATS,
    libraryBooks: INITIAL_LIBRARY_BOOKS,
    libraryLoans: INITIAL_LIBRARY_LOANS,
    disciplineRecords: INITIAL_DISCIPLINE,
    assignments: INITIAL_ASSIGNMENTS,
    assignmentSubmissions: INITIAL_ASSIGNMENT_SUBMISSIONS,
    usersList: [
      {
        uid: defaultStudentUid,
        email: 'nats.apt1.25.001@nats.edu.gh',
        displayName: 'ACKAH CLINTON',
        role: 'student',
        indexNumber: DEFAULT_STUDENT_INDEX,
      },
      {
        uid: 'teacher-demo-uid',
        email: 'kwame.mensah@nats.edu.gh',
        displayName: 'Dr. Kwame Mensah',
        role: 'teacher',
        indexNumber: 'NATS/FAC/CS/014',
      },
      {
        uid: 'admin-demo-uid',
        email: 'registrar@nats.edu.gh',
        displayName: 'Nkroful Agric Technical SHS Admin',
        role: 'admin',
        indexNumber: 'NATS/REG/ADM/001',
      },
    ],
    staffWhitelist: [
      {
        email: 'kwame.mensah@nats.edu.gh',
        role: 'teacher',
        staffId: 'NATS/FAC/CS/014',
      },
      {
        email: 'registrar@nats.edu.gh',
        role: 'admin',
        staffId: 'NATS/REG/ADM/001',
      },
    ],
    staffCredentials: [
      {
        staffId: 'NATS/REG/ADM/001',
        role: 'admin',
        displayName: 'Nkroful Agric Technical SHS Admin',
        email: 'registrar@nats.edu.gh',
        salt: SEEDED_CREDENTIAL_HASHES.admin.salt,
        passwordHash: SEEDED_CREDENTIAL_HASHES.admin.passwordHash,
        algorithm: 'PBKDF2-SHA256',
      },
      {
        staffId: 'NATS/FAC/CS/014',
        role: 'teacher',
        displayName: 'Dr. Kwame Mensah',
        email: 'kwame.mensah@nats.edu.gh',
        salt: SEEDED_CREDENTIAL_HASHES.teacher.salt,
        passwordHash: SEEDED_CREDENTIAL_HASHES.teacher.passwordHash,
        algorithm: 'PBKDF2-SHA256',
      },
    ],
    demoStudents: [
      {
        studentId: DEFAULT_STUDENT_ID,
        indexNumber: DEFAULT_STUDENT_INDEX,
        salt: SEEDED_CREDENTIAL_HASHES.student.salt,
        passwordHash: SEEDED_CREDENTIAL_HASHES.student.passwordHash,
        algorithm: 'PBKDF2-SHA256',
        name: 'ACKAH CLINTON',
        programme: 'APPLIED TECHNOLOGY 1',
        level: 200,
      },
    ],
  };
}

function isLegacyUniversityCourseCode(code?: string): boolean {
  if (!code) return false;
  const upper = code.toUpperCase();
  return (
    upper.startsWith('BTIT') ||
    upper.startsWith('BTMS') ||
    upper === 'IND301'
  );
}

function parseNatsStoreState(raw: string | null): PortalStoreState {
  const fallback = buildInitialStoreState();
  try {
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PortalStoreState>;

    const cleanedDemoStudents: DemoStudentCredential[] =
      Array.isArray(parsed.demoStudents) && parsed.demoStudents.length > 0
        ? parsed.demoStudents
            .filter(
              (entry) =>
                entry.studentId !== 'BC-ITS-23-122' &&
                entry.indexNumber.toUpperCase() !== 'BC/ITS/23/122'
            )
            .map((entry) => {
              const legacy = entry as DemoStudentCredential & { password?: string };
              return {
                studentId: legacy.studentId,
                indexNumber: legacy.indexNumber,
                salt: legacy.salt || SEEDED_CREDENTIAL_HASHES.student.salt,
                passwordHash:
                  legacy.passwordHash || SEEDED_CREDENTIAL_HASHES.student.passwordHash,
                algorithm: 'PBKDF2-SHA256',
                name: legacy.name,
                programme: legacy.programme,
                level: Math.min(300, Math.max(100, Number(legacy.level) || 100)),
                createdAt: legacy.createdAt,
              };
            })
        : [];
    const hasDefaultDemo = cleanedDemoStudents.some(
      (s) => s.studentId === DEFAULT_STUDENT_ID
    );
    const migratedDemoStudents = hasDefaultDemo
      ? cleanedDemoStudents
      : [...fallback.demoStudents, ...cleanedDemoStudents];

    const normalizeStaffId = (id?: string) => {
      if (!id) return id;
      if (id.toUpperCase() === 'TTU/REG/ADM/001') return 'NATS/REG/ADM/001';
      if (id.toUpperCase() === 'TTU/FAC/CS/014') return 'NATS/FAC/CS/014';
      return id;
    };

    const migratedStaffCreds: StaffCredential[] =
      Array.isArray(parsed.staffCredentials) && parsed.staffCredentials.length > 0
        ? parsed.staffCredentials
            .filter((c) => Boolean(c.salt && c.passwordHash))
            .map((c) => ({
              ...c,
              staffId: normalizeStaffId(c.staffId) || c.staffId,
            }))
        : fallback.staffCredentials;

    const migratedUsersList =
      Array.isArray(parsed.usersList) && parsed.usersList.length > 0
        ? parsed.usersList
            .filter((u) => u.indexNumber?.toUpperCase() !== 'BC/ITS/23/122')
            .map((u) => ({
              ...u,
              indexNumber: normalizeStaffId(u.indexNumber),
            }))
        : fallback.usersList;

    const migratedWhitelist = Array.isArray(parsed.staffWhitelist)
      ? parsed.staffWhitelist.map((w) => ({
          ...w,
          staffId: normalizeStaffId(w.staffId),
        }))
      : fallback.staffWhitelist;

    const existingStudents =
      Array.isArray(parsed.students) && parsed.students.length > 0
        ? parsed.students
            .filter(
              (s) =>
                s.studentId !== 'BC-ITS-23-122' &&
                s.indexNumber.toUpperCase() !== 'BC/ITS/23/122' &&
                s.className !== '2 ADDITIONAL CLASS' &&
                !s.studentId.startsWith('NATS-CLS20-')
            )
            .map((s) =>
              s.studentId === DEFAULT_STUDENT_ID
                ? {
                    ...s,
                    certificate: 'WASSCE / SHS',
                    programme: 'APPLIED TECHNOLOGY 1',
                    className: '2 APPLIED TECH 1',
                    level: 200,
                  }
                : {
                    ...s,
                    certificate:
                      s.certificate === 'BACHELOR OF TECHNOLOGY'
                        ? 'WASSCE / SHS'
                        : s.certificate,
                    level: Math.min(300, Math.max(100, Number(s.level) || 200)),
                  }
            )
        : [fallback.students[0]];
    const existingIds = new Set(existingStudents.map((s) => s.studentId));
    const missingShsStudents = fallback.students.filter(
      (s) => !existingIds.has(s.studentId)
    );

    const fallbackCourseMap = new Map(fallback.courses.map((c) => [c.id, c]));
    const parsedCourses = Array.isArray(parsed.courses)
      ? parsed.courses
          .filter((c) => !isLegacyUniversityCourseCode(c.code) && c.level <= 300)
          .map((c) => {
            const fb = fallbackCourseMap.get(c.id);
            return {
              ...c,
              isMounted: c.isMounted ?? true,
              mountedAcademicYear:
                c.mountedAcademicYear ??
                fb?.mountedAcademicYear ??
                fallback.portalConfig.activeAcademicYear,
              learningAreas: c.learningAreas ?? fb?.learningAreas,
              subjectCategory: c.subjectCategory ?? fb?.subjectCategory,
            };
          })
      : [];
    const existingCourseIds = new Set(parsedCourses.map((c) => c.id));
    const mergedCourses = [
      ...parsedCourses,
      ...fallback.courses.filter((c) => !existingCourseIds.has(c.id)),
    ];

    const parsedEnrollments = Array.isArray(parsed.enrollments)
      ? parsed.enrollments
          .filter(
            (e) =>
              e.studentId !== 'BC-ITS-23-122' &&
              e.indexNumber?.toUpperCase() !== 'BC/ITS/23/122' &&
              !isLegacyUniversityCourseCode(e.courseCode) &&
              e.level <= 300
          )
          .map((e) => {
            if (e.status !== 'graded' || typeof e.totalScore !== 'number') {
              return e;
            }
            const waec = calculateGradeInfo(e.totalScore, e.credits);
            const defaultUnderReview =
              e.studentId === DEFAULT_STUDENT_ID &&
              e.academicYear === '2025/2026' &&
              e.semester === 2 &&
              (e.courseCode === 'SHS1-AMW' || e.courseCode === 'SHS1-COMP');
            return {
              ...e,
              grade: waec.grade,
              gradePoint: waec.gp,
              underReview: e.underReview ?? defaultUnderReview,
            };
          })
      : [];
    const mergedEnrollments =
      parsedEnrollments.length > 0 ? parsedEnrollments : fallback.enrollments;

    const parsedLedger = Array.isArray(parsed.ledger)
      ? parsed.ledger.filter(
          (l) =>
            l.studentId !== 'BC-ITS-23-122' &&
            !String(l.level).toUpperCase().endsWith('BT')
        )
      : [];
    const mergedLedger = parsedLedger.length > 0 ? parsedLedger : fallback.ledger;

    return {
      portalConfig: {
        ...fallback.portalConfig,
        ...(parsed.portalConfig || {}),
        sessionOpen: parsed.portalConfig?.sessionOpen ?? true,
      },
      students: [...existingStudents, ...missingShsStudents].map((s) =>
        s.studentId === DEFAULT_STUDENT_ID
          ? {
              ...s,
              residency: s.residency ?? 'boarding',
              houseId: s.houseId ?? 'house_nkrumah',
              dormRoom: s.dormRoom ?? 'Dorm A-4',
              guardianName: s.guardianName ?? 'Mr. John Ackah',
              guardianPhone: s.guardianPhone ?? '0244-782-154',
            }
          : s
      ),
      courses: mergedCourses,
      enrollments: mergedEnrollments,
      ledger: mergedLedger,
      liaisonSubmissions: Array.isArray(parsed.liaisonSubmissions)
        ? parsed.liaisonSubmissions
        : fallback.liaisonSubmissions,
      assessments: Array.isArray(parsed.assessments)
        ? parsed.assessments
        : fallback.assessments,
      usersList: migratedUsersList,
      staffWhitelist: migratedWhitelist,
      staffCredentials:
        migratedStaffCreds.length > 0
          ? migratedStaffCreds
          : fallback.staffCredentials,
      demoStudents: migratedDemoStudents,
      announcements:
        Array.isArray(parsed.announcements) && parsed.announcements.length > 0
          ? parsed.announcements
          : fallback.announcements,
      attendanceRecords:
        Array.isArray(parsed.attendanceRecords) && parsed.attendanceRecords.length > 0
          ? parsed.attendanceRecords
          : fallback.attendanceRecords,
      auditLogs:
        Array.isArray(parsed.auditLogs) && parsed.auditLogs.length > 0
          ? parsed.auditLogs
          : fallback.auditLogs,
      stpRecords: Array.isArray(parsed.stpRecords)
        ? parsed.stpRecords.map((rec) => {
            if (rec.totalScore <= 0) return rec;
            const waec = calculateGradeInfo(rec.totalScore, 1);
            return { ...rec, grade: waec.grade };
          })
        : fallback.stpRecords,
      promotions: Array.isArray(parsed.promotions)
        ? parsed.promotions
        : fallback.promotions,
      staff: Array.isArray(parsed.staff) ? parsed.staff : fallback.staff,
      admissions: Array.isArray(parsed.admissions) ? parsed.admissions : fallback.admissions,
      houses: Array.isArray(parsed.houses) ? parsed.houses : fallback.houses,
      exeats: Array.isArray(parsed.exeats) ? parsed.exeats : fallback.exeats,
      libraryBooks: Array.isArray(parsed.libraryBooks)
        ? parsed.libraryBooks
        : fallback.libraryBooks,
      libraryLoans: Array.isArray(parsed.libraryLoans)
        ? parsed.libraryLoans
        : fallback.libraryLoans,
      disciplineRecords: Array.isArray(parsed.disciplineRecords)
        ? parsed.disciplineRecords
        : fallback.disciplineRecords,
      assignments: Array.isArray(parsed.assignments)
        ? parsed.assignments
        : fallback.assignments,
      assignmentSubmissions: Array.isArray(parsed.assignmentSubmissions)
        ? parsed.assignmentSubmissions
        : fallback.assignmentSubmissions,
    };
  } catch {
    return fallback;
  }
}

function loadSession(): PortalSession | null {
  try {
    const raw = window.localStorage.getItem(PORTAL_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PortalSession;
    if (
      parsed &&
      (parsed.portalMode === 'student' ||
        parsed.portalMode === 'teacher' ||
        parsed.portalMode === 'admin') &&
      parsed.userUid
    ) {
      if (parsed.studentId === 'BC-ITS-23-122') {
        return {
          ...parsed,
          studentId: DEFAULT_STUDENT_ID,
          userDisplayName: 'ACKAH CLINTON',
          userEmail: 'nats.apt1.25.001@nats.edu.gh',
        };
      }
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function MainPortalApp() {
  const [tenants, setTenants] = useState<SchoolTenant[]>(() => loadSchoolRegistry());
  const [activeSchoolId, setActiveSchoolId] = useState<string>(() =>
    getInitialActiveSchoolId(loadSchoolRegistry())
  );
  const activeSchool =
    tenants.find((t) => t.id === activeSchoolId) ||
    tenants[0] ||
    INITIAL_SCHOOL_TENANTS[0];

  const [superadminUnlocked, setSuperadminUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SUPERADMIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [loginPreferredPortal, setLoginPreferredPortal] =
    useState<PortalMode>('student');
  const [loginNeedsSchoolCode, setLoginNeedsSchoolCode] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get('code')?.trim();
      if (codeParam && findTenantByAccessCode(tenants, codeParam)) return false;
      if (params.get('school')) return false;
      if (loadSession()) return false;
    } catch {
      // ignore URL access issues
    }
    return true;
  });
  const [pageView, setPageView] = useState<
    'landing' | 'portal' | 'superadmin-login' | 'saas'
  >(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get('view') === 'saas' ||
        window.location.hash.trim().toLowerCase() === '#superadmin'
      ) {
        return window.sessionStorage.getItem(SUPERADMIN_SESSION_KEY) === 'true'
          ? 'saas'
          : 'superadmin-login';
      }
      const codeParam = params.get('code')?.trim();
      if (codeParam && findTenantByAccessCode(tenants, codeParam)) return 'portal';
      if (params.get('school')) return 'portal';
      if (loadSession()) return 'portal';
    } catch {
      // ignore URL access issues
    }
    return 'landing';
  });
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>(() =>
    loadSupportMessages()
  );
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudBusy, setCloudBusy] = useState<string | null>(null);

  const loadedSchoolIdRef = useRef<string>(activeSchool.id);
  const [store, setStore] = useState<PortalStoreState>(() =>
    loadTenantDatabase(activeSchool, buildInitialStoreState, parseNatsStoreState)
  );
  const [session, setSession] = useState<PortalSession | null>(() => {
    const saved = loadSession();
    if (!saved) return null;
    if (saved.schoolId && saved.schoolId !== activeSchool.id) return null;
    if (!saved.schoolId && activeSchool.id !== DEFAULT_SCHOOL_ID) return null;
    return saved.schoolId ? saved : { ...saved, schoolId: activeSchool.id };
  });
  const [studentRoute, setStudentRoute] = useState<StudentRoute>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    saveSchoolRegistry(tenants);
  }, [tenants]);

  useEffect(() => {
    saveSupportMessages(supportMessages);
  }, [supportMessages]);

  useEffect(() => {
    try {
      if (superadminUnlocked) {
        window.sessionStorage.setItem(SUPERADMIN_SESSION_KEY, 'true');
      } else {
        window.sessionStorage.removeItem(SUPERADMIN_SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [superadminUnlocked]);

  useEffect(() => {
    if (loadedSchoolIdRef.current !== activeSchool.id) return;
    saveTenantDatabase(activeSchool.id, store);
  }, [activeSchool.id, store]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const email = user?.email || null;
      setCloudUserEmail(email);
      if (email && isSuperAdminEmail(email)) {
        setSuperadminUnlocked(true);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(PORTAL_SESSION_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(PORTAL_SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [session]);

  const [previousView, setPreviousView] = useState<'portal' | 'saas' | null>(null);

  const openLandingPage = () => {
    if (pageView === 'portal' || pageView === 'saas') {
      setPreviousView(pageView);
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('school');
      url.searchParams.delete('view');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors inside iframes
    }
    setPageView('landing');
  };

  const openSuperadminArea = () => {
    setPageView(superadminUnlocked ? 'saas' : 'superadmin-login');
  };

  const handleSuperadminCredentialsSignIn = async (
    staffId: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanId = staffId.trim().toUpperCase();
    const isIdValid =
      cleanId === SUPERADMIN_PROFILE.staffId ||
      cleanId === SUPERADMIN_PROFILE.email.toUpperCase() ||
      cleanId === SUPERADMIN_PROFILE.altEmail.toUpperCase();
    if (!isIdValid) {
      return {
        ok: false,
        error: `Superadmin access is restricted to ${SUPERADMIN_PROFILE.name} (${SUPERADMIN_PROFILE.staffId}).`,
      };
    }
    const validPassword = await verifyPassword(
      password,
      SEEDED_CREDENTIAL_HASHES.admin.salt,
      SEEDED_CREDENTIAL_HASHES.admin.passwordHash
    );
    if (!validPassword) {
      return { ok: false, error: 'Incorrect Superadmin password.' };
    }
    setSuperadminUnlocked(true);
    setPageView('saas');
    return { ok: true };
  };

  const handleSuperadminGoogleSignIn = async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    setCloudBusy('Verifying Google account...');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const email = cred.user.email;
      if (!isSuperAdminEmail(email)) {
        await signOut(auth);
        return {
          ok: false,
          error: `Only ${SUPERADMIN_PROFILE.name}'s authorized Google account (${SUPERADMIN_PROFILE.email}) can enter the Superadmin Console.`,
        };
      }
      setSuperadminUnlocked(true);
      setPageView('saas');
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Google sign-in was cancelled.',
      };
    } finally {
      setCloudBusy(null);
    }
  };

  const handleSuperadminLogout = () => {
    setSuperadminUnlocked(false);
    openLandingPage();
  };

  const handleSubmitSupportMessage = (
    payload: Omit<SupportMessage, 'id' | 'status' | 'createdAt'>
  ) => {
    const entry: SupportMessage = {
      ...payload,
      id: `sup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setSupportMessages((prev) => [entry, ...prev]);
  };

  const handleToggleSupportStatus = (messageId: string) => {
    setSupportMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, status: m.status === 'open' ? 'resolved' : 'open' }
          : m
      )
    );
  };

  const handleDeleteSupportMessage = (messageId: string) => {
    setSupportMessages((prev) => prev.filter((m) => m.id !== messageId));
  };

  const switchToSchool = (
    schoolId: string,
    preferredPortal?: PortalMode,
    overrideTenants?: SchoolTenant[]
  ) => {
    const list = overrideTenants || tenants;
    const target = list.find((t) => t.id === schoolId);
    if (!target) return;

    if (loadedSchoolIdRef.current === activeSchool.id) {
      saveTenantDatabase(activeSchool.id, store);
    }
    const nextDb = loadTenantDatabase(
      target,
      buildInitialStoreState,
      parseNatsStoreState
    );
    loadedSchoolIdRef.current = target.id;
    persistActiveSchoolId(target.id);
    setActiveSchoolId(target.id);
    setStore(nextDb);
    setSession(null);
    setAuthError(null);
    if (preferredPortal) setLoginPreferredPortal(preferredPortal);
    setLoginNeedsSchoolCode(false);
    setStudentRoute('dashboard');
    setMobileSidebarOpen(false);
    setPageView('portal');
  };

  const openPortalGateway = () => {
    setAuthError(null);
    if (!session) {
      setLoginNeedsSchoolCode(true);
    }
    setPageView('portal');
  };

  const handleEnterSchoolAdmin = (schoolId: string) => {
    const target = tenants.find((t) => t.id === schoolId);
    if (!target) return;
    switchToSchool(schoolId, 'admin');
    setSession({
      schoolId: target.id,
      portalMode: 'admin',
      userUid: `${target.id}-admin-uid`,
      userEmail: target.adminEmail,
      userDisplayName: `${target.code} Registrar`,
    });
  };

  const handleCreateSchool = (payload: {
    name: string;
    shortName: string;
    code: string;
    accessCode?: string;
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
    seedMode: 'starter' | 'empty';
  }): SchoolTenant => {
    const baseSlug = slugifySchoolId(payload.slug || payload.shortName || payload.name);
    let uniqueId = baseSlug;
    let suffix = 2;
    while (tenants.some((t) => t.id === uniqueId || t.slug === uniqueId)) {
      uniqueId = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    const cleanCode = (payload.code || uniqueId.slice(0, 4))
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    const existingCodes = tenants.map((t) => t.accessCode);
    const requestedAccess = payload.accessCode?.trim().toUpperCase() || '';
    const isRequestedValid =
      /^[A-Z0-9]{2,6}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(requestedAccess) &&
      !existingCodes.some(
        (c) => normalizeSchoolAccessCode(c) === normalizeSchoolAccessCode(requestedAccess)
      );
    const generatedAccessCode = isRequestedValid
      ? requestedAccess
      : generateSchoolAccessCode(cleanCode || 'SHS', existingCodes);
    const now = new Date().toISOString();
    const progCode = isBasicSchoolType(payload.schoolType)
      ? payload.schoolType === 'Kindergarten (KG)'
        ? 'KG1'
        : payload.schoolType === 'Junior High School (JHS)'
        ? 'JHS1'
        : 'BSC1'
      : payload.schoolType === 'Girls SHS'
      ? 'BUS1'
      : 'GSC1';
    const newTenant: SchoolTenant = {
      id: uniqueId,
      code: cleanCode || (isBasicSchoolType(payload.schoolType) ? 'BSC' : 'SHS'),
      accessCode: generatedAccessCode,
      accessCodeUpdatedAt: now,
      name: payload.name.trim(),
      shortName: payload.shortName.trim() || payload.name.trim(),
      slug: uniqueId,
      region: payload.region,
      town: payload.town.trim() || payload.region.replace(' Region', ''),
      schoolType: payload.schoolType,
      motto: payload.motto.trim(),
      primaryColor: payload.primaryColor,
      accentColor: payload.accentColor,
      logoUrl: payload.logoUrl || undefined,
      adminEmail: payload.adminEmail.trim() || `admin@${uniqueId}.edu.gh`,
      phone: payload.phone.trim() || '0312-000-000',
      plan: payload.plan,
      status: 'active',
      maxStudents: PLAN_QUOTAS[payload.plan].maxStudents,
      databaseNamespace: `schools/${uniqueId}`,
      defaultStudentId: `${cleanCode || 'SHS'}/${progCode}/25/001`,
      defaultTeacherId: `${cleanCode || 'SHS'}/FAC/CS/014`,
      defaultAdminId: `${cleanCode || 'SHS'}/REG/ADM/001`,
      createdAt: now,
      updatedAt: now,
    };

    const seeded = buildTenantSeedState(
      newTenant,
      payload.seedMode,
      buildInitialStoreState
    );
    saveTenantDatabase(newTenant.id, seeded);
    setTenants((prev) => [...prev, newTenant]);
    return newTenant;
  };

  const handleUpdateSchool = (schoolId: string, updates: Partial<SchoolTenant>) => {
    const now = new Date().toISOString();
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== schoolId) return t;
        let nextAccessCode = t.accessCode;
        let nextAccessCodeUpdatedAt = t.accessCodeUpdatedAt;
        if (typeof updates.accessCode === 'string') {
          const candidate = updates.accessCode.trim().toUpperCase();
          const otherCodes = prev
            .filter((other) => other.id !== schoolId)
            .map((other) => other.accessCode);
          const collides = otherCodes.some(
            (c) => normalizeSchoolAccessCode(c) === normalizeSchoolAccessCode(candidate)
          );
          if (
            /^[A-Z0-9]{2,6}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(candidate) &&
            !collides &&
            candidate !== t.accessCode
          ) {
            nextAccessCode = candidate;
            nextAccessCodeUpdatedAt = now;
          } else if (collides) {
            nextAccessCode = generateSchoolAccessCode(t.code, otherCodes);
            nextAccessCodeUpdatedAt = now;
          }
        }
        return {
          ...t,
          ...updates,
          accessCode: nextAccessCode,
          accessCodeUpdatedAt: nextAccessCodeUpdatedAt,
          maxStudents: updates.plan
            ? updates.maxStudents ?? PLAN_QUOTAS[updates.plan].maxStudents
            : updates.maxStudents ?? t.maxStudents,
          updatedAt: now,
        };
      })
    );
  };

  const handleDeleteSchool = (schoolId: string) => {
    const remaining = tenants.filter((t) => t.id !== schoolId);
    if (remaining.length === 0) return;
    deleteTenantDatabase(schoolId);
    if (cloudUserEmail && isSuperAdminEmail(cloudUserEmail)) {
      void deleteSchoolFromFirestore(schoolId).catch(() => {
        // Ignore remote deletion error when tenant was local-only
      });
    }
    setTenants(remaining);
    if (activeSchool.id === schoolId) {
      const next = remaining[0];
      const nextDb = loadTenantDatabase(
        next,
        buildInitialStoreState,
        parseNatsStoreState
      );
      loadedSchoolIdRef.current = next.id;
      persistActiveSchoolId(next.id);
      setActiveSchoolId(next.id);
      setStore(nextDb);
      setSession(null);
    }
  };

  const handleResetSchoolDb = (schoolId: string) => {
    const target = tenants.find((t) => t.id === schoolId);
    if (!target) return;
    const fresh = buildTenantSeedState(target, 'starter', buildInitialStoreState);
    saveTenantDatabase(schoolId, fresh);
    if (activeSchool.id === schoolId) {
      setStore(fresh);
      setSession(null);
    }
  };

  const handleLoadSchoolDatabaseForSuperadmin = (
    schoolId: string
  ): PortalStoreState | null => {
    if (!superadminUnlocked) return null;
    const target = tenants.find((t) => t.id === schoolId);
    if (!target) return null;
    return activeSchool.id === schoolId
      ? store
      : loadTenantDatabase(target, buildInitialStoreState, parseNatsStoreState);
  };

  const handleSetSchoolCredentialForSuperadmin = async (
    payload: SetSchoolCredentialPayload
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!superadminUnlocked) {
      return { ok: false, error: 'Superadmin authentication is required.' };
    }
    const target = tenants.find((t) => t.id === payload.schoolId);
    if (!target) {
      return { ok: false, error: 'Selected school database was not found.' };
    }
    const cleanId = payload.loginId.trim().toUpperCase();
    const trimmedPassword = payload.newPassword.trim();
    if (!cleanId) {
      return { ok: false, error: 'A valid Login ID or Index Number is required.' };
    }
    if (trimmedPassword.length < 6) {
      return { ok: false, error: 'Temporary password must be at least 6 characters.' };
    }

    const currentDb =
      activeSchool.id === target.id
        ? store
        : loadTenantDatabase(target, buildInitialStoreState, parseNatsStoreState);
    const now = new Date().toISOString();
    const { salt, passwordHash, algorithm } = await hashPassword(trimmedPassword);
    let nextDb: PortalStoreState;

    if (payload.role === 'student') {
      const existingStudent = currentDb.students.find(
        (s) => s.indexNumber.trim().toUpperCase() === cleanId
      );
      const studentId =
        existingStudent?.studentId || payload.studentId || cleanId.replace(/\//g, '-');
      const ownerUid = existingStudent?.ownerUid || `student-${studentId}`;
      const displayName = existingStudent?.name || payload.displayName.trim() || cleanId;
      const programme = existingStudent?.programme || payload.programme || 'GENERAL SCIENCE';
      const level = existingStudent?.level || payload.level || 100;

      const updatedCred: DemoStudentCredential = {
        studentId,
        indexNumber: existingStudent?.indexNumber || cleanId,
        salt,
        passwordHash,
        algorithm,
        name: displayName,
        programme,
        level,
        createdAt: now,
      };
      const updatedUser: UserAccount = {
        uid: ownerUid,
        email: `${cleanId.toLowerCase().replace(/[^a-z0-9]/g, '.')}@${target.slug}.edu.gh`,
        displayName,
        role: 'student',
        indexNumber: updatedCred.indexNumber,
        updatedAt: now,
      };

      nextDb = {
        ...currentDb,
        demoStudents: [
          updatedCred,
          ...currentDb.demoStudents.filter(
            (d) =>
              d.indexNumber.trim().toUpperCase() !== cleanId && d.studentId !== studentId
          ),
        ],
        usersList: [
          updatedUser,
          ...currentDb.usersList.filter(
            (u) =>
              u.uid !== ownerUid &&
              (u.indexNumber || '').trim().toUpperCase() !== cleanId
          ),
        ],
        auditLogs: [
          makeAuditEntry(
            `${SUPERADMIN_PROFILE.name} (${SUPERADMIN_PROFILE.staffId})`,
            'admin',
            payload.isNewLogin ? 'Superadmin Issued Student Login' : 'Superadmin Reset Student Password',
            `Stored fresh PBKDF2-SHA256 credential hash for ${displayName} (${updatedCred.indexNumber})`
          ),
          ...currentDb.auditLogs,
        ].slice(0, 100),
      };
    } else {
      const existingStaffCred = currentDb.staffCredentials.find(
        (c) => c.staffId.trim().toUpperCase() === cleanId
      );
      if (payload.isNewLogin && existingStaffCred) {
        return {
          ok: false,
          error: `A login for ${cleanId} already exists. Use Reset Password instead.`,
        };
      }
      const displayName =
        payload.displayName.trim() || existingStaffCred?.displayName || cleanId;
      const email =
        (payload.email || existingStaffCred?.email || '').trim().toLowerCase() ||
        `${cleanId.toLowerCase().replace(/[^a-z0-9]/g, '.')}@${target.slug}.edu.gh`;

      const updatedStaffCred: StaffCredential = {
        staffId: existingStaffCred?.staffId || cleanId,
        role: payload.role,
        displayName,
        email,
        salt,
        passwordHash,
        algorithm,
        updatedAt: now,
      };
      const updatedWhitelist: StaffWhitelistEntry = {
        email,
        role: payload.role,
        staffId: updatedStaffCred.staffId,
        createdAt: now,
      };
      const staffUid = `${target.id}-${payload.role}-${cleanId
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')}`;
      const updatedUser: UserAccount = {
        uid: staffUid,
        email,
        displayName,
        role: payload.role,
        updatedAt: now,
      };

      nextDb = {
        ...currentDb,
        staffCredentials: [
          updatedStaffCred,
          ...currentDb.staffCredentials.filter(
            (c) => c.staffId.trim().toUpperCase() !== cleanId
          ),
        ],
        staffWhitelist: [
          updatedWhitelist,
          ...currentDb.staffWhitelist.filter(
            (w) =>
              (w.staffId || '').trim().toUpperCase() !== cleanId &&
              w.email.trim().toLowerCase() !== email
          ),
        ],
        usersList: [
          updatedUser,
          ...currentDb.usersList.filter(
            (u) => u.uid !== staffUid && u.email.trim().toLowerCase() !== email
          ),
        ],
        auditLogs: [
          makeAuditEntry(
            `${SUPERADMIN_PROFILE.name} (${SUPERADMIN_PROFILE.staffId})`,
            'admin',
            payload.isNewLogin
              ? `Superadmin Issued ${payload.role === 'admin' ? 'Admin' : 'Teacher'} Login`
              : `Superadmin Reset ${payload.role === 'admin' ? 'Admin' : 'Teacher'} Password`,
            `Stored fresh PBKDF2-SHA256 credential hash for ${displayName} (${updatedStaffCred.staffId})`
          ),
          ...currentDb.auditLogs,
        ].slice(0, 100),
      };
    }

    saveTenantDatabase(target.id, nextDb);
    if (activeSchool.id === target.id) {
      setStore(nextDb);
    }
    return { ok: true };
  };

  const handleBackupSchoolDb = (schoolId: string) => {
    const target = tenants.find((t) => t.id === schoolId);
    if (!target) return;
    const stateToExport =
      activeSchool.id === schoolId
        ? store
        : loadTenantDatabase(target, buildInitialStoreState, parseNatsStoreState);
    exportTenantBackup(target, stateToExport);
  };

  const handleRestoreSchoolDb = async (
    schoolId: string,
    file: File
  ): Promise<string> => {
    const target = tenants.find((t) => t.id === schoolId);
    if (!target) throw new Error('Target school was not found.');
    const text = await file.text();
    const parsed = JSON.parse(text) as { database?: PortalStoreState } & Partial<PortalStoreState>;
    const candidate = (parsed.database || parsed) as Partial<PortalStoreState>;
    if (!candidate.portalConfig || !Array.isArray(candidate.students)) {
      throw new Error('Backup JSON does not contain a valid school database snapshot.');
    }
    const base = buildTenantSeedState(target, 'empty', buildInitialStoreState);
    const restored: PortalStoreState = {
      ...base,
      ...candidate,
      portalConfig: { ...base.portalConfig, ...candidate.portalConfig },
    };
    saveTenantDatabase(schoolId, restored);
    if (activeSchool.id === schoolId) {
      setStore(restored);
    }
    return `Restored ${restored.students.length} student records into ${target.shortName}.`;
  };

  const handleGoogleSignIn = async () => {
    setCloudBusy('Signing in with Google...');
    try {
      await signInWithPopup(auth, googleProvider);
    } finally {
      setCloudBusy(null);
    }
  };

  const handleGoogleSignOut = async () => {
    setCloudBusy('Disconnecting cloud session...');
    try {
      await signOut(auth);
    } finally {
      setCloudBusy(null);
    }
  };

  const handleSyncSchoolToCloud = async (schoolId: string) => {
    const target = tenants.find((t) => t.id === schoolId);
    if (!target || !cloudUserEmail) return;
    setCloudBusy(`Pushing ${target.shortName} database to Firestore...`);
    try {
      const dbState =
        activeSchool.id === schoolId
          ? store
          : loadTenantDatabase(target, buildInitialStoreState, parseNatsStoreState);
      await pushSchoolToFirestore(target, dbState, cloudUserEmail);
      handleUpdateSchool(schoolId, { updatedAt: new Date().toISOString() });
    } finally {
      setCloudBusy(null);
    }
  };

  const handlePullSchoolFromCloud = async (schoolId: string) => {
    const target = tenants.find((t) => t.id === schoolId);
    if (!target) return;
    setCloudBusy(`Pulling ${target.shortName} database from Firestore...`);
    try {
      const remote = await pullSchoolFromFirestore(schoolId);
      if (!remote) return;
      const base = buildTenantSeedState(target, 'empty', buildInitialStoreState);
      const merged: PortalStoreState = {
        ...base,
        ...remote,
        portalConfig: { ...base.portalConfig, ...(remote.portalConfig || {}) },
      };
      saveTenantDatabase(schoolId, merged);
      if (activeSchool.id === schoolId) {
        setStore(merged);
      }
      handleUpdateSchool(schoolId, { updatedAt: new Date().toISOString() });
    } finally {
      setCloudBusy(null);
    }
  };

  const handleSyncAllToCloud = async () => {
    if (!cloudUserEmail) return;
    setCloudBusy(`Syncing all ${tenants.length} school databases to Firestore...`);
    try {
      const now = new Date().toISOString();
      for (const tenant of tenants) {
        const dbState =
          activeSchool.id === tenant.id
            ? store
            : loadTenantDatabase(tenant, buildInitialStoreState, parseNatsStoreState);
        await pushSchoolToFirestore(tenant, dbState, cloudUserEmail);
      }
      setTenants((prev) => prev.map((t) => ({ ...t, updatedAt: now })));
    } finally {
      setCloudBusy(null);
    }
  };

  const handlePullRegistryFromCloud = async () => {
    if (!cloudUserEmail) return;
    setCloudBusy('Loading school registry from Firestore...');
    try {
      const remoteTenants = await pullSchoolRegistryFromFirestore(cloudUserEmail);
      if (remoteTenants.length === 0) return;
      setTenants((prev) => {
        const map = new Map(prev.map((t) => [t.id, t]));
        remoteTenants.forEach((rt) => map.set(rt.id, rt));
        return ensureTenantAccessCodes(Array.from(map.values())).list;
      });
    } finally {
      setCloudBusy(null);
    }
  };

  const handleSignIn = async (
    identifier: string,
    password: string
  ): Promise<void> => {
    const cleanId = identifier.trim().toUpperCase();
    setAuthError(null);

    if (activeSchool.status === 'suspended') {
      setAuthError(
        `${activeSchool.shortName} portal is currently suspended. Contact the platform administrator.`
      );
      return;
    }

    setSigningIn(true);

    try {
      const staffCred = store.staffCredentials.find(
        (c) => c.staffId.toUpperCase() === cleanId
      );
      if (staffCred) {
        const validStaff = await verifyPassword(
          password,
          staffCred.salt,
          staffCred.passwordHash
        );
        if (!validStaff) {
          setAuthError('Invalid ID or password. Please verify your credentials and try again.');
          return;
        }
        setSession({
          schoolId: activeSchool.id,
          portalMode: staffCred.role,
          userUid: `${activeSchool.id}-${staffCred.role}-uid`,
          userEmail: staffCred.email,
          userDisplayName: staffCred.displayName,
        });
        return;
      }

      const matched = store.demoStudents.find(
        (s) => s.indexNumber.toUpperCase() === cleanId
      );
      const validStudent =
        matched &&
        (await verifyPassword(password, matched.salt, matched.passwordHash));

      if (!validStudent || !matched) {
        setAuthError('Invalid ID or password. Please verify your credentials and try again.');
        return;
      }

      const profile = store.students.find((s) => s.studentId === matched.studentId);
      setSession({
        schoolId: activeSchool.id,
        portalMode: 'student',
        userUid: profile?.ownerUid || `student-${matched.studentId}`,
        userEmail: `${matched.indexNumber
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '.')}@${activeSchool.slug}.edu.gh`,
        userDisplayName: profile?.name || matched.name,
        studentId: matched.studentId,
      });
      setStudentRoute('dashboard');
    } finally {
      setSigningIn(false);
    }
  };

  const handleCreateDemoStudent = async (payload: {
    name: string;
    indexNumber: string;
    programme: string;
    level: number;
    password: string;
    photoUrl?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const normalizedIndex = payload.indexNumber.trim().toUpperCase();
    const duplicate = store.demoStudents.some(
      (s) => s.indexNumber.toUpperCase() === normalizedIndex
    );
    if (duplicate) {
      return {
        ok: false,
        error: `A student account with index number ${normalizedIndex} already exists.`,
      };
    }

    const { salt, passwordHash, algorithm } = await hashPassword(payload.password);

    const studentId = normalizedIndex.replace(/[^a-zA-Z0-9_-]/g, '-');
    const ownerUid = `student-${studentId}`;
    const today = new Date();
    const formattedDate = `${String(today.getDate()).padStart(2, '0')}-${String(
      today.getMonth() + 1
    ).padStart(2, '0')}-${today.getFullYear()}`;

    const resolvedLevel = Math.min(300, Math.max(100, Number(payload.level) || 100));
    const newProfile: StudentProfile = {
      studentId,
      ownerUid,
      indexNumber: normalizedIndex,
      name: payload.name.trim().toUpperCase(),
      gender: 'MALE',
      certificate: 'WASSCE / SHS',
      programme: payload.programme.trim().toUpperCase(),
      session: 'REGULAR',
      gradYear:
        resolvedLevel >= 300
          ? '2027-09-01'
          : resolvedLevel >= 200
          ? '2028-09-01'
          : '2029-09-01',
      dob: '2009-04-15',
      level: resolvedLevel,
      inSchool: true,
      photoUrl: payload.photoUrl || STUDENT_PASSPORT_PHOTO,
    };

    const newDemoCred: DemoStudentCredential = {
      studentId,
      indexNumber: normalizedIndex,
      salt,
      passwordHash,
      algorithm,
      name: newProfile.name,
      programme: newProfile.programme,
      level: newProfile.level,
      createdAt: new Date().toISOString(),
    };

    const newUser: UserAccount = {
      uid: ownerUid,
      email: `${normalizedIndex.toLowerCase().replace(/[^a-z0-9]/g, '.')}@nats.edu.gh`,
      displayName: newProfile.name,
      role: 'student',
      indexNumber: normalizedIndex,
    };

    const initialFeeEntry: LedgerEntry = {
      id: `${studentId}_led_00`,
      studentId,
      studentUid: ownerUid,
      date: formattedDate,
      level: formatShsForm(newProfile.level),
      type: 'SHS School Fees & PTA',
      fees: 1200,
      bill: 1200,
      payment: 0,
      balance: 1200,
      category: 'tuition',
    };

    setStore((prev) => ({
      ...prev,
      students: [newProfile, ...prev.students],
      demoStudents: [newDemoCred, ...prev.demoStudents],
      usersList: [newUser, ...prev.usersList],
      ledger: [initialFeeEntry, ...prev.ledger],
    }));

    setSession({
      portalMode: 'student',
      userUid: ownerUid,
      userEmail: newUser.email,
      userDisplayName: newProfile.name,
      studentId,
    });
    setStudentRoute('dashboard');
    setAuthError(null);
    return { ok: true };
  };

  const handleLogout = () => {
    setSession(null);
    setAuthError(null);
    setStudentRoute('dashboard');
    setMobileSidebarOpen(false);
  };

  const handleSwitchPortal = (mode: PortalMode) => {
    setSession((prev) => (prev ? { ...prev, portalMode: mode } : prev));
  };

  // Student mutations
  const handleRegisterCourse = (course: Course) => {
    if (!session) return;
    const targetStudent =
      (session.studentId
        ? store.students.find((s) => s.studentId === session.studentId)
        : null) ||
      store.students.find((s) => s.studentId === DEFAULT_STUDENT_ID) ||
      store.students[0];
    if (!targetStudent) return;

    const alreadyRegistered = store.enrollments.some(
      (e) =>
        e.studentId === targetStudent.studentId &&
        e.courseCode === course.code &&
        e.academicYear === store.portalConfig.activeAcademicYear &&
        e.semester === store.portalConfig.activeSemester
    );
    if (alreadyRegistered) return;

    const newEnrollment: Enrollment = {
      id: `${targetStudent.studentId}_${course.code}_${Date.now()}`,
      studentId: targetStudent.studentId,
      studentUid: targetStudent.ownerUid,
      studentName: targetStudent.name,
      indexNumber: targetStudent.indexNumber,
      courseId: course.id,
      courseCode: course.code,
      courseTitle: course.title,
      credits: course.credits,
      academicYear: store.portalConfig.activeAcademicYear,
      level: targetStudent.level,
      semester: store.portalConfig.activeSemester,
      status: 'registered',
    };

    setStore((prev) => ({
      ...prev,
      enrollments: [...prev.enrollments, newEnrollment],
      auditLogs: [
        makeAuditEntry(
          targetStudent.name,
          'student',
          'Registered Course (YES)',
          `${targetStudent.indexNumber} registered ${course.code} · ${course.title} (${formatShsForm(targetStudent.level)})`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleDropCourse = (enrollmentId: string) => {
    setStore((prev) => ({
      ...prev,
      enrollments: prev.enrollments.filter((e) => e.id !== enrollmentId),
    }));
  };

  const handleRegisterResit = (failedEnrollment: Enrollment) => {
    const newResit: Enrollment = {
      id: `${failedEnrollment.studentId}_RESIT_${failedEnrollment.courseCode}_${Date.now()}`,
      studentId: failedEnrollment.studentId,
      studentUid: failedEnrollment.studentUid,
      studentName: failedEnrollment.studentName,
      indexNumber: failedEnrollment.indexNumber,
      courseId: failedEnrollment.courseId,
      courseCode: failedEnrollment.courseCode,
      courseTitle: `${failedEnrollment.courseTitle} (RESIT)`,
      credits: failedEnrollment.credits,
      academicYear: store.portalConfig.activeAcademicYear,
      level: failedEnrollment.level,
      semester: store.portalConfig.activeSemester,
      isResit: true,
      status: 'resit',
    };

    const today = new Date();
    const formattedDate = `${String(today.getDate()).padStart(2, '0')}-${String(
      today.getMonth() + 1
    ).padStart(2, '0')}-${today.getFullYear()}`;

    const resitLedgerEntry: LedgerEntry = {
      id: `${failedEnrollment.studentId}_resit_led_${Date.now()}`,
      studentId: failedEnrollment.studentId,
      studentUid: failedEnrollment.studentUid,
      date: formattedDate,
      level: formatShsForm(failedEnrollment.level),
      type: `Resit Fee - ${failedEnrollment.courseCode}`,
      fees: 50,
      bill: 50,
      payment: 0,
      balance: 50,
      category: 'resit',
    };

    setStore((prev) => ({
      ...prev,
      enrollments: [...prev.enrollments, newResit],
      ledger: [resitLedgerEntry, ...prev.ledger],
    }));
  };

  const handleSubmitAssessment = (
    payload: Omit<LecturerAssessment, 'id' | 'createdAt'>
  ) => {
    const newAssessment: LecturerAssessment = {
      ...payload,
      id: `assess_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      assessments: [newAssessment, ...prev.assessments],
    }));
  };

  const handleOpenRegistration = () => {
    setStore((prev) => ({
      ...prev,
      portalConfig: {
        ...prev.portalConfig,
        registrationOpen: true,
        updatedBy: session?.userUid || 'system',
      },
    }));
  };

  const handleSubmitLiaison = (
    submission: Omit<LiaisonSubmission, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const newSubmission: LiaisonSubmission = {
      ...submission,
      id: `liaison_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      liaisonSubmissions: [newSubmission, ...prev.liaisonSubmissions],
    }));
  };

  // Teacher & Admin grade / outline / attendance mutations
  const handleSaveGrade = (
    enrollmentId: string,
    caScore: number,
    examScore: number
  ) => {
    const actor = session?.userDisplayName || 'Academic Staff';
    const role: PortalMode = session?.portalMode || 'teacher';
    setStore((prev) => {
      const target = prev.enrollments.find((e) => e.id === enrollmentId);
      if (
        !target ||
        (target.status !== 'registered' && target.status !== 'graded')
      ) {
        return prev;
      }
      const totalScore = caScore + examScore;
      const audit = [
        makeAuditEntry(
          actor,
          role,
          'Updated Academic Grade (WAEC)',
          `${target.courseCode} for ${target.indexNumber || target.studentId}: ${totalScore}/100`
        ),
        ...prev.auditLogs,
      ].slice(0, 100);
      return {
        ...prev,
        enrollments: prev.enrollments.map((enr) => {
          if (enr.id !== enrollmentId) return enr;
          const { grade, gp } = calculateGradeInfo(totalScore, enr.credits);
          return {
            ...enr,
            caScore,
            examScore,
            totalScore,
            grade,
            gradePoint: gp,
            status: 'graded',
          };
        }),
        auditLogs: audit,
      };
    });
  };

  const handleToggleEnrollmentReview = (
    enrollmentId: string,
    underReview: boolean
  ) => {
    const actor = session?.userDisplayName || 'Administrator';
    const role: PortalMode = session?.portalMode || 'admin';
    setStore((prev) => {
      const target = prev.enrollments.find((e) => e.id === enrollmentId);
      if (!target || target.status !== 'graded') {
        return prev;
      }
      const audit = [
        makeAuditEntry(
          actor,
          role,
          underReview
            ? 'Placed Result Under Review'
            : 'Released Subject Result',
          `${target.courseCode} for ${target.indexNumber || target.studentId} (${target.academicYear} Sem ${target.semester})`
        ),
        ...prev.auditLogs,
      ].slice(0, 100);
      return {
        ...prev,
        enrollments: prev.enrollments.map((enr) =>
          enr.id === enrollmentId
            ? { ...enr, underReview, updatedAt: new Date().toISOString() }
            : enr
        ),
        auditLogs: audit,
      };
    });
  };

  const handleSaveOutline = (courseId: string, outlineSummary: string) => {
    setStore((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId ? { ...c, outlineSummary } : c
      ),
    }));
  };

  // Staff Directory handlers
  const handleAddStaff = (member: Omit<StaffMember, 'id'>) => {
    const actor = session?.userDisplayName || 'Administrator';
    setStore((prev) => ({
      ...prev,
      staff: [{ id: `stf_${Date.now()}`, ...member }, ...prev.staff],
      auditLogs: [
        makeAuditEntry(actor, 'admin', 'Added Staff Member', `${member.name} (${member.staffId})`),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleUpdateStaff = (id: string, updates: Partial<Omit<StaffMember, 'id'>>) => {
    setStore((prev) => ({
      ...prev,
      staff: prev.staff.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
  };

  const handleDeleteStaff = (id: string) => {
    const actor = session?.userDisplayName || 'Administrator';
    setStore((prev) => {
      const target = prev.staff.find((m) => m.id === id);
      return {
        ...prev,
        staff: prev.staff.filter((m) => m.id !== id),
        auditLogs: target
          ? [
              makeAuditEntry(actor, 'admin', 'Removed Staff Record', `${target.name} (${target.staffId})`),
              ...prev.auditLogs,
            ].slice(0, 100)
          : prev.auditLogs,
      };
    });
  };

  // Admissions handlers
  const handleAddAdmission = (
    app: Omit<AdmissionApplication, 'id' | 'applicationNo' | 'status' | 'appliedAt'>
  ) => {
    const actor = session?.userDisplayName || 'Administrator';
    setStore((prev) => {
      const seq = String(prev.admissions.length + 30).padStart(3, '0');
      const entry: AdmissionApplication = {
        id: `adm_${Date.now()}`,
        applicationNo: `NATS-ADM-2026-${seq}`,
        status: 'pending',
        appliedAt: new Date().toISOString().slice(0, 10),
        ...app,
      };
      return {
        ...prev,
        admissions: [entry, ...prev.admissions],
        auditLogs: [
          makeAuditEntry(actor, 'admin', 'Recorded Admission Application', `${entry.applicantName} (${entry.applicationNo})`),
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  const handleUpdateAdmissionStatus = (
    id: string,
    status: AdmissionApplication['status'],
    remarks?: string
  ) => {
    setStore((prev) => ({
      ...prev,
      admissions: prev.admissions.map((a) =>
        a.id === id ? { ...a, status, remarks: remarks ?? a.remarks } : a
      ),
    }));
  };

  const handleEnrollApplicant = (payload: {
    applicationId: string;
    houseId?: string;
    dormRoom?: string;
    initialFeeBill?: number;
  }): string | null => {
    const target = store.admissions.find((a) => a.id === payload.applicationId);
    if (!target || target.status === 'enrolled') return null;
    const actor = session?.userDisplayName || 'Administrator';
    const yearShort = (store.portalConfig.activeAcademicYear || '2025/2026').slice(2, 4);
    const seq = String(store.students.length + 1).padStart(3, '0');
    const code = (target.learningAreaCode || 'GEN1').toUpperCase();
    const indexNumber = `NATS/${code}/${yearShort}/${seq}`;
    const studentId = indexNumber.replace(/\//g, '-');
    const formPrefix = target.targetLevel === 200 ? '2' : target.targetLevel === 300 ? '3' : '1';
    const newStudent: StudentProfile = {
      studentId,
      ownerUid: `student-${studentId.toLowerCase()}`,
      indexNumber,
      name: target.applicantName,
      gender: target.gender,
      certificate: 'WASSCE (SHS)',
      programme: target.programme,
      session: 'REGULAR',
      dob: target.dob,
      level: target.targetLevel,
      className: `${formPrefix} ${target.programme}`,
      inSchool: true,
      residency: target.residency,
      houseId: payload.houseId,
      dormRoom: payload.dormRoom,
      guardianName: target.guardianName,
      guardianPhone: target.guardianPhone,
      track: target.track,
      photoUrl: STUDENT_PASSPORT_PHOTO,
      updatedAt: new Date().toISOString(),
    };
    const bill = payload.initialFeeBill || 0;
    const newLedger: LedgerEntry[] =
      bill > 0
        ? [
            {
              id: `${studentId}_led_01`,
              studentId,
              studentUid: newStudent.ownerUid,
              date: new Date().toISOString().slice(0, 10),
              level: formatShsForm(target.targetLevel),
              type: 'Admission Prospectus & PTA Levy',
              fees: bill,
              bill,
              payment: 0,
              balance: bill,
              category: 'tuition',
              createdAt: new Date().toISOString(),
            },
          ]
        : [];

    setStore((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      ledger: [...newLedger, ...prev.ledger],
      admissions: prev.admissions.map((a) =>
        a.id === target.id
          ? { ...a, status: 'enrolled', enrolledIndexNumber: indexNumber }
          : a
      ),
      auditLogs: [
        makeAuditEntry(actor, 'admin', 'Enrolled Admitted Student', `${newStudent.name} assigned ${indexNumber}`),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
    return indexNumber;
  };

  // Timetable slot update handler
  const handleUpdateCourseSchedule = (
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
  ) => {
    const actor = session?.userDisplayName || 'Administrator';
    setStore((prev) => {
      const target = prev.courses.find((c) => c.id === courseId);
      return {
        ...prev,
        courses: prev.courses.map((c) => (c.id === courseId ? { ...c, ...updates } : c)),
        auditLogs: target
          ? [
              makeAuditEntry(actor, 'admin', 'Updated Timetable Slot', `${target.code} (${updates.scheduleDay || target.scheduleDay || ''} ${updates.scheduleTime || target.scheduleTime || ''})`),
              ...prev.auditLogs,
            ].slice(0, 100)
          : prev.auditLogs,
      };
    });
  };

  // Boarding & Exeat handlers
  const handleAddHouse = (house: Omit<BoardingHouse, 'id'>) => {
    const actor = session?.userDisplayName || 'Administrator';
    setStore((prev) => ({
      ...prev,
      houses: [...prev.houses, { id: `house_${Date.now()}`, ...house }],
      auditLogs: [
        makeAuditEntry(actor, 'admin', 'Added Boarding House', `${house.name} (${house.capacity} beds)`),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleAssignStudentHouse = (
    studentId: string,
    payload: {
      residency: 'boarding' | 'day';
      houseId?: string;
      dormRoom?: string;
      guardianName?: string;
      guardianPhone?: string;
    }
  ) => {
    setStore((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.studentId === studentId ? { ...s, ...payload, updatedAt: new Date().toISOString() } : s
      ),
    }));
  };

  const handleRequestExeat = (payload: {
    reason: string;
    destination: string;
    departureDate: string;
    returnDate: string;
    guardianName: string;
    guardianPhone: string;
  }) => {
    const student =
      (session?.studentId
        ? store.students.find((s) => s.studentId === session.studentId)
        : null) || store.students.find((s) => s.studentId === DEFAULT_STUDENT_ID);
    if (!student) return;
    const houseName =
      student.residency === 'day'
        ? 'Day Student'
        : store.houses.find((h) => h.id === student.houseId)?.name || 'Nkrumah House';
    setStore((prev) => ({
      ...prev,
      exeats: [
        {
          id: `ext_${Date.now()}`,
          passNo: `EX-2026-${String(prev.exeats.length + 105)}`,
          studentId: student.studentId,
          indexNumber: student.indexNumber,
          studentName: student.name,
          houseName,
          status: 'pending',
          createdAt: new Date().toISOString(),
          ...payload,
        },
        ...prev.exeats,
      ],
    }));
  };

  const handleUpdateExeatStatus = (
    id: string,
    status: ExeatRequest['status'],
    remarks?: string
  ) => {
    const actor = session?.userDisplayName || 'Housemaster';
    setStore((prev) => ({
      ...prev,
      exeats: prev.exeats.map((ex) =>
        ex.id === id
          ? {
              ...ex,
              status,
              approvedBy: status === 'approved' ? actor : ex.approvedBy,
              remarks: remarks ?? ex.remarks,
              returnedAt: status === 'returned' ? new Date().toISOString() : ex.returnedAt,
            }
          : ex
      ),
      auditLogs: [
        makeAuditEntry(actor, 'admin', `Exeat Pass ${status}`, `Pass ID ${id}`),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  // Library handlers
  const handleAddLibraryBook = (book: Omit<LibraryBook, 'id' | 'availableCopies'>) => {
    const actor = session?.userDisplayName || 'Librarian';
    setStore((prev) => ({
      ...prev,
      libraryBooks: [
        { id: `lib_${Date.now()}`, availableCopies: book.totalCopies, ...book },
        ...prev.libraryBooks,
      ],
      auditLogs: [
        makeAuditEntry(actor, 'admin', 'Added Library Title', `${book.title} (${book.totalCopies} copies)`),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleDeleteLibraryBook = (bookId: string) => {
    setStore((prev) => ({
      ...prev,
      libraryBooks: prev.libraryBooks.filter((b) => b.id !== bookId),
    }));
  };

  const handleIssueBook = (payload: { bookId: string; studentId: string; dueDate: string }) => {
    const actor = session?.userDisplayName || 'Librarian';
    setStore((prev) => {
      const book = prev.libraryBooks.find((b) => b.id === payload.bookId);
      const student = prev.students.find((s) => s.studentId === payload.studentId);
      if (!book || book.availableCopies <= 0 || !student) return prev;
      const loan: LibraryLoan = {
        id: `loan_${Date.now()}`,
        bookId: book.id,
        bookTitle: book.title,
        isbn: book.isbn,
        studentId: student.studentId,
        indexNumber: student.indexNumber,
        studentName: student.name,
        issuedDate: new Date().toISOString().slice(0, 10),
        dueDate: payload.dueDate,
        status: 'borrowed',
        issuedBy: actor,
      };
      return {
        ...prev,
        libraryBooks: prev.libraryBooks.map((b) =>
          b.id === book.id ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
        ),
        libraryLoans: [loan, ...prev.libraryLoans],
        auditLogs: [
          makeAuditEntry(actor, 'admin', 'Issued Library Book', `${book.title} → ${student.indexNumber}`),
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  const handleReturnBook = (loanId: string) => {
    const actor = session?.userDisplayName || 'Librarian';
    setStore((prev) => {
      const loan = prev.libraryLoans.find((l) => l.id === loanId);
      if (!loan || loan.status === 'returned') return prev;
      return {
        ...prev,
        libraryLoans: prev.libraryLoans.map((l) =>
          l.id === loanId
            ? { ...l, status: 'returned', returnedDate: new Date().toISOString().slice(0, 10) }
            : l
        ),
        libraryBooks: prev.libraryBooks.map((b) =>
          b.id === loan.bookId
            ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) }
            : b
        ),
        auditLogs: [
          makeAuditEntry(actor, 'admin', 'Returned Library Book', `${loan.bookTitle} ← ${loan.indexNumber}`),
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  // Discipline / Conduct handlers
  const handleAddDisciplineRecord = (
    record: Omit<DisciplineRecord, 'id' | 'reportedBy' | 'createdAt' | 'status'>
  ) => {
    const actor = session?.userDisplayName || 'Staff Member';
    const role: PortalMode = session?.portalMode || 'teacher';
    setStore((prev) => ({
      ...prev,
      disciplineRecords: [
        {
          id: `disc_${Date.now()}`,
          reportedBy: actor,
          status: record.severity === 'commendation' ? 'resolved' : 'open',
          createdAt: new Date().toISOString(),
          ...record,
        },
        ...prev.disciplineRecords,
      ],
      auditLogs: [
        makeAuditEntry(actor, role, 'Logged Conduct Record', `${record.studentName} · ${record.category}`),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleUpdateDisciplineRecord = (
    id: string,
    updates: Partial<Pick<DisciplineRecord, 'status' | 'guardianNotified' | 'actionTaken'>>
  ) => {
    setStore((prev) => ({
      ...prev,
      disciplineRecords: prev.disciplineRecords.map((r) =>
        r.id === id ? { ...r, ...updates } : r
      ),
    }));
  };

  // Assignments & Submissions handlers
  const handleCreateAssignment = (
    payload: Omit<Assignment, 'id' | 'createdBy' | 'status' | 'createdAt'>
  ) => {
    const actor = session?.userDisplayName || 'Subject Teacher';
    setStore((prev) => ({
      ...prev,
      assignments: [
        {
          id: `asg_${Date.now()}`,
          createdBy: actor,
          status: 'open',
          createdAt: new Date().toISOString(),
          ...payload,
        },
        ...prev.assignments,
      ],
    }));
  };

  const handleToggleAssignmentStatus = (assignmentId: string) => {
    setStore((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId ? { ...a, status: a.status === 'open' ? 'closed' : 'open' } : a
      ),
    }));
  };

  const handleDeleteAssignment = (assignmentId: string) => {
    setStore((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== assignmentId),
      assignmentSubmissions: prev.assignmentSubmissions.filter(
        (s) => s.assignmentId !== assignmentId
      ),
    }));
  };

  const handleSubmitAssignment = (payload: {
    assignmentId: string;
    responseText: string;
    attachmentRef?: string;
  }) => {
    const student =
      (session?.studentId
        ? store.students.find((s) => s.studentId === session.studentId)
        : null) || store.students.find((s) => s.studentId === DEFAULT_STUDENT_ID);
    if (!student) return;
    setStore((prev) => {
      const existing = prev.assignmentSubmissions.find(
        (s) => s.assignmentId === payload.assignmentId && s.studentId === student.studentId
      );
      if (existing) {
        return {
          ...prev,
          assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
            s.id === existing.id
              ? {
                  ...s,
                  responseText: payload.responseText,
                  attachmentRef: payload.attachmentRef,
                  submittedAt: new Date().toISOString(),
                  status: 'submitted',
                }
              : s
          ),
        };
      }
      return {
        ...prev,
        assignmentSubmissions: [
          {
            id: `sub_${Date.now()}`,
            assignmentId: payload.assignmentId,
            studentId: student.studentId,
            indexNumber: student.indexNumber,
            studentName: student.name,
            responseText: payload.responseText,
            attachmentRef: payload.attachmentRef,
            submittedAt: new Date().toISOString(),
            status: 'submitted',
          },
          ...prev.assignmentSubmissions,
        ],
      };
    });
  };

  const handleGradeSubmission = (submissionId: string, score: number, feedback: string) => {
    const actor = session?.userDisplayName || 'Subject Teacher';
    setStore((prev) => ({
      ...prev,
      assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              score,
              feedback,
              gradedBy: actor,
              gradedAt: new Date().toISOString(),
              status: 'graded',
            }
          : s
      ),
    }));
  };

  const handleSaveAttendance = (
    records: Omit<AttendanceRecord, 'id' | 'updatedAt'>[]
  ) => {
    if (records.length === 0) return;
    const now = new Date().toISOString();
    const actor = session?.userDisplayName || 'Dr. Kwame Mensah';
    setStore((prev) => {
      const map = new Map(prev.attendanceRecords.map((r) => [r.id, r]));
      records.forEach((rec) => {
        const id = `${rec.courseId}_${rec.date}_${rec.studentId}`;
        map.set(id, { ...rec, id, updatedAt: now });
      });
      const sample = records[0];
      return {
        ...prev,
        attendanceRecords: Array.from(map.values()),
        auditLogs: [
          makeAuditEntry(
            actor,
            session?.portalMode || 'teacher',
            'Saved Attendance Register',
            `${sample.courseCode} (${sample.date}) · ${records.length} student(s)`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  const handleUpdateStudentPhoto = (photoUrl: string) => {
    if (!session) return;
    const targetId =
      session.studentId ||
      store.students.find((s) => s.studentId === DEFAULT_STUDENT_ID)?.studentId ||
      store.students[0]?.studentId;
    if (!targetId) return;
    setStore((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.studentId === targetId
          ? { ...s, photoUrl, updatedAt: new Date().toISOString() }
          : s
      ),
      auditLogs: [
        makeAuditEntry(
          session.userDisplayName,
          'student',
          'Updated Passport Photo',
          `Updated student ID passport portrait for ${targetId}`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleUpdateStudentPhotoById = (studentId: string, photoUrl: string) => {
    setStore((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.studentId === studentId
          ? { ...s, photoUrl, updatedAt: new Date().toISOString() }
          : s
      ),
      auditLogs: [
        makeAuditEntry(
          session?.userDisplayName || 'NATS/REG/ADM/001',
          'admin',
          'Updated ID Passport Photo',
          `Updated ID card passport portrait for ${studentId}`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleSaveStpSheet = (
    records: Omit<StpScoreRecord, 'updatedAt'>[]
  ) => {
    if (records.length === 0) return;
    const now = new Date().toISOString();
    const actor = session?.userDisplayName || 'Academic Staff';
    setStore((prev) => {
      const studentLevelMap = new Map(
        prev.students.map((s) => [s.studentId, s.level])
      );
      const registeredPairs = new Set(
        prev.enrollments
          .filter((e) => e.status === 'registered' || e.status === 'graded')
          .map((e) => `${e.studentId}__${e.level}`)
      );

      const eligibleRecords = records.filter((rec) => {
        const lvl = studentLevelMap.get(rec.studentId);
        return lvl !== undefined && registeredPairs.has(`${rec.studentId}__${lvl}`);
      });

      if (eligibleRecords.length === 0) return prev;

      const map = new Map(prev.stpRecords.map((r) => [r.id, r]));
      eligibleRecords.forEach((rec) => {
        const waec = calculateGradeInfo(rec.totalScore, 1);
        map.set(rec.id, {
          ...rec,
          grade: waec.grade,
          updatedBy: actor,
          updatedAt: now,
        });
      });
      const sample = eligibleRecords[0];
      return {
        ...prev,
        stpRecords: Array.from(map.values()),
        auditLogs: [
          makeAuditEntry(
            actor,
            session?.portalMode || 'teacher',
            'Saved STP Assessment Sheet',
            `${sample.className} · ${sample.subject} (${eligibleRecords.length} registered students)`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  const handleIssueStudentCredential = async (
    student: StudentProfile,
    password: string
  ): Promise<void> => {
    const { salt, passwordHash, algorithm } = await hashPassword(password);
    const newDemo: DemoStudentCredential = {
      studentId: student.studentId,
      indexNumber: student.indexNumber,
      salt,
      passwordHash,
      algorithm,
      name: student.name,
      programme: student.programme,
      level: student.level,
      createdAt: new Date().toISOString(),
    };
    const newUser: UserAccount = {
      uid: student.ownerUid,
      email: `${student.indexNumber
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '.')}@nats.edu.gh`,
      displayName: student.name,
      role: 'student',
      indexNumber: student.indexNumber,
    };
    setStore((prev) => ({
      ...prev,
      demoStudents: [
        newDemo,
        ...prev.demoStudents.filter((d) => d.studentId !== student.studentId),
      ],
      usersList: [
        newUser,
        ...prev.usersList.filter((u) => u.uid !== student.ownerUid),
      ],
      auditLogs: [
        makeAuditEntry(
          session?.userDisplayName || 'NATS/REG/ADM/001',
          'admin',
          'Issued Student Login',
          `Generated PBKDF2-SHA256 login for ${student.name} (${student.indexNumber})`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  // Admin mutations
  const handleTogglePortalFlag = (
    field: 'sessionOpen' | 'registrationOpen' | 'assessmentOpen',
    nextVal: boolean
  ) => {
    setStore((prev) => ({
      ...prev,
      portalConfig: {
        ...prev.portalConfig,
        [field]: nextVal,
        updatedBy: session?.userUid || 'admin-demo-uid',
      },
      auditLogs: [
        makeAuditEntry(
          session?.userDisplayName || 'NATS/REG/ADM/001',
          'admin',
          'Toggled Portal Window',
          `${field} set to ${nextVal ? 'OPEN/ACTIVE' : 'CLOSED/INACTIVE'}`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleSaveSessionConfig = (academicYear: string, semester: number) => {
    setStore((prev) => ({
      ...prev,
      portalConfig: {
        ...prev.portalConfig,
        activeAcademicYear: academicYear,
        activeSemester: semester,
        updatedBy: session?.userUid || 'admin-demo-uid',
      },
    }));
  };

  const handleAddStudent = async (
    student: Omit<StudentProfile, 'updatedAt'>,
    password: string
  ): Promise<void> => {
    const { salt, passwordHash, algorithm } = await hashPassword(password);
    const newDemo: DemoStudentCredential = {
      studentId: student.studentId,
      indexNumber: student.indexNumber,
      salt,
      passwordHash,
      algorithm,
      name: student.name,
      programme: student.programme,
      level: student.level,
      createdAt: new Date().toISOString(),
    };
    const newUser: UserAccount = {
      uid: student.ownerUid,
      email: `${student.indexNumber
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '.')}@nats.edu.gh`,
      displayName: student.name,
      role: 'student',
      indexNumber: student.indexNumber,
    };
    setStore((prev) => ({
      ...prev,
      students: [
        student,
        ...prev.students.filter((s) => s.studentId !== student.studentId),
      ],
      demoStudents: [
        newDemo,
        ...prev.demoStudents.filter((d) => d.studentId !== student.studentId),
      ],
      usersList: [
        newUser,
        ...prev.usersList.filter((u) => u.uid !== student.ownerUid),
      ],
      auditLogs: [
        makeAuditEntry(
          session?.userDisplayName || 'NATS/REG/ADM/001',
          'admin',
          'Enrolled New Student',
          `${student.name} (${student.indexNumber}) · Level ${student.level}`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleUpdateStudent = (
    studentId: string,
    updates: Partial<Pick<StudentProfile, 'level' | 'inSchool'>>
  ) => {
    setStore((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.studentId === studentId
          ? {
              ...s,
              ...updates,
              isAlumni:
                updates.inSchool === false
                  ? true
                  : updates.inSchool === true
                  ? false
                  : s.isAlumni,
              alumniYear:
                updates.inSchool === false && !s.alumniYear
                  ? String(new Date().getFullYear())
                  : s.alumniYear,
            }
          : s
      ),
    }));
  };

  const shiftClassNameForForm = (
    className: string | undefined,
    toLevel: number
  ): string | undefined => {
    if (!className) return className;
    if (toLevel < 100) {
      const targetForm = formatShsForm(toLevel).toUpperCase();
      if (/^(KG\s*[12]|BASIC\s*[1-6]|JHS\s*[1-3])/i.test(className)) {
        return className.replace(
          /^(KG\s*[12]|BASIC\s*[1-6]|JHS\s*[1-3])/i,
          targetForm
        );
      }
      return `${targetForm} A`;
    }
    const targetPrefix = toLevel === 100 ? '1 ' : toLevel === 200 ? '2 ' : '3 ';
    if (/^[123]\s+/.test(className)) {
      return className.replace(/^[123]\s+/, targetPrefix);
    }
    return className;
  };

  const handlePromoteStudents = (payload: {
    studentIds: string[];
    action: 'promote' | 'graduate' | 'retain' | 'revert';
    alumniYear?: string;
    academicYear?: string;
    className?: string;
  }) => {
    if (payload.studentIds.length === 0) return;
    const idSet = new Set(payload.studentIds);
    const now = new Date().toISOString();
    const actor = session?.userDisplayName || 'NATS/REG/ADM/001';
    const gradCohort = payload.alumniYear?.trim() || '2026';
    const activeYr =
      payload.academicYear?.trim() || store.portalConfig.activeAcademicYear;
    const schoolType = activeSchool.schoolType;
    const gradLevel = getGraduationLevelForSchoolType(schoolType);

    setStore((prev) => {
      const affected = prev.students.filter((s) => idSet.has(s.studentId));
      if (affected.length === 0) return prev;
      const sampleFromLevel = affected[0].level;

      let toLabel = formatShsForm(sampleFromLevel);
      if (payload.action === 'graduate') {
        toLabel = `Alumni (${gradCohort})`;
      } else if (payload.action === 'promote') {
        const nextSample = getNextLevel(sampleFromLevel, schoolType);
        toLabel =
          nextSample === null || sampleFromLevel >= gradLevel
            ? `Alumni (${gradCohort})`
            : formatShsForm(nextSample);
      } else if (payload.action === 'revert') {
        toLabel =
          affected[0].isAlumni || !affected[0].inSchool
            ? `${formatShsForm(gradLevel)} (Restored)`
            : formatShsForm(getPrevLevel(sampleFromLevel, schoolType));
      } else if (payload.action === 'retain') {
        toLabel = `${formatShsForm(sampleFromLevel)} (Retained)`;
      }

      const nextStudents = prev.students.map((s) => {
        if (!idSet.has(s.studentId)) return s;
        if (payload.action === 'retain') {
          return { ...s, promotedAt: now, updatedAt: now };
        }
        const nextLevel = getNextLevel(s.level, schoolType);
        if (
          payload.action === 'graduate' ||
          (payload.action === 'promote' && (nextLevel === null || s.level >= gradLevel))
        ) {
          return {
            ...s,
            inSchool: false,
            isAlumni: true,
            alumniYear: gradCohort,
            alumniStatus: s.alumniStatus || 'completed',
            gradYear: `${gradCohort}-09-01`,
            promotedAt: now,
            updatedAt: now,
          };
        }
        if (payload.action === 'promote' && nextLevel !== null) {
          return {
            ...s,
            level: nextLevel,
            className: shiftClassNameForForm(s.className, nextLevel),
            inSchool: true,
            isAlumni: false,
            promotedAt: now,
            updatedAt: now,
          };
        }
        // revert
        if (s.isAlumni || !s.inSchool) {
          return {
            ...s,
            level: gradLevel,
            inSchool: true,
            isAlumni: false,
            updatedAt: now,
          };
        }
        const prevLevel = getPrevLevel(s.level, schoolType);
        return {
          ...s,
          level: prevLevel,
          className: shiftClassNameForForm(s.className, prevLevel),
          updatedAt: now,
        };
      });

      const promoRecord: PromotionRecord = {
        id: `promo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        studentCount: affected.length,
        fromLevel: sampleFromLevel,
        toLabel,
        academicYear: activeYr,
        className: payload.className,
        promotedBy: actor,
        createdAt: now,
      };

      return {
        ...prev,
        students: nextStudents,
        promotions: [promoRecord, ...prev.promotions].slice(0, 50),
        auditLogs: [
          makeAuditEntry(
            actor,
            'admin',
            payload.action === 'graduate'
              ? 'Graduated Cohort to Alumni'
              : payload.action === 'revert'
              ? 'Reverted Student Promotion'
              : payload.action === 'retain'
              ? 'Retained Students in Form'
              : 'Promoted Students',
            `${affected.length} student(s) · ${formatShsForm(sampleFromLevel)} → ${toLabel} (${activeYr})`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  const handleUpdateAlumniProfile = (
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
  ) => {
    const actor = session?.userDisplayName || 'NATS/REG/ADM/001';
    setStore((prev) => {
      const target = prev.students.find((s) => s.studentId === studentId);
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.studentId === studentId
            ? {
                ...s,
                ...updates,
                gradYear: updates.alumniYear
                  ? `${updates.alumniYear}-09-01`
                  : s.gradYear,
                updatedAt: new Date().toISOString(),
              }
            : s
        ),
        auditLogs: target
          ? [
              makeAuditEntry(
                actor,
                'admin',
                'Updated Alumni Record',
                `${target.name} (${target.indexNumber}) · ${
                  updates.alumniStatus || target.alumniStatus || 'completed'
                }`
              ),
              ...prev.auditLogs,
            ].slice(0, 100)
          : prev.auditLogs,
      };
    });
  };

  const handleAddAlumniRecord = (alumni: Omit<StudentProfile, 'updatedAt'>) => {
    const actor = session?.userDisplayName || 'NATS/REG/ADM/001';
    const record: StudentProfile = {
      ...alumni,
      inSchool: false,
      isAlumni: true,
      level: 300,
      updatedAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      students: [
        record,
        ...prev.students.filter((s) => s.studentId !== record.studentId),
      ],
      auditLogs: [
        makeAuditEntry(
          actor,
          'admin',
          'Registered Alumni Record',
          `${record.name} (${record.indexNumber}) · Class of ${record.alumniYear || '2025'}`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleDeleteStudent = (studentId: string) => {
    setStore((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.studentId !== studentId),
      demoStudents: prev.demoStudents.filter((d) => d.studentId !== studentId),
    }));
  };

  const handleAddCourse = (course: Course) => {
    const prepared: Course = {
      ...course,
      isMounted: course.isMounted ?? true,
      mountedAcademicYear:
        course.mountedAcademicYear || store.portalConfig.activeAcademicYear,
    };
    setStore((prev) => ({
      ...prev,
      courses: [prepared, ...prev.courses.filter((c) => c.id !== prepared.id)],
      auditLogs: [
        makeAuditEntry(
          session?.userDisplayName || 'NATS/REG/ADM/001',
          'admin',
          'Published & Mounted Course',
          `${prepared.code} · ${prepared.title} (${formatShsForm(prepared.level)})`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleToggleCourseMount = (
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
  ) => {
    const actor = session?.userDisplayName || 'NATS/REG/ADM/001';
    setStore((prev) => {
      const target = prev.courses.find((c) => c.id === courseId);
      const nextCourses = prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              ...updates,
              isMounted: mounted,
              mountedAcademicYear:
                updates?.mountedAcademicYear ??
                c.mountedAcademicYear ??
                prev.portalConfig.activeAcademicYear,
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      return {
        ...prev,
        courses: nextCourses,
        auditLogs: target
          ? [
              makeAuditEntry(
                actor,
                'admin',
                mounted ? 'Mounted Subject' : 'Unmounted Subject',
                `${target.code} · ${target.title} (${formatShsForm(target.level)})`
              ),
              ...prev.auditLogs,
            ].slice(0, 100)
          : prev.auditLogs,
      };
    });
  };

  const handleBulkMountCourses = (payload: {
    courseIds: string[];
    newCourses?: Course[];
    mounted: boolean;
    academicYear: string;
    semester: number;
    learningAreaName?: string;
    lecturerName?: string;
    venue?: string;
  }) => {
    const idSet = new Set(payload.courseIds);
    const actor = session?.userDisplayName || 'NATS/REG/ADM/001';
    const now = new Date().toISOString();
    setStore((prev) => {
      const updated = prev.courses.map((c) => {
        if (!idSet.has(c.id)) return c;
        const mergedAreas =
          payload.learningAreaName &&
          payload.learningAreaName !== 'ALL' &&
          !(c.learningAreas || []).includes(payload.learningAreaName)
            ? [...(c.learningAreas || []), payload.learningAreaName]
            : c.learningAreas;
        return {
          ...c,
          isMounted: payload.mounted,
          mountedAcademicYear: payload.academicYear,
          semester: payload.semester,
          lecturerName: payload.lecturerName?.trim() || c.lecturerName,
          venue: payload.venue?.trim() || c.venue,
          learningAreas: mergedAreas,
          updatedAt: now,
        };
      });
      const existingIds = new Set(updated.map((c) => c.id));
      const added = (payload.newCourses || []).filter((nc) => !existingIds.has(nc.id));
      return {
        ...prev,
        courses: [...added, ...updated],
        auditLogs: [
          makeAuditEntry(
            actor,
            'admin',
            payload.mounted ? 'Mounted Courses Batch' : 'Unmounted Courses Batch',
            `${payload.mounted ? 'Mounted' : 'Unmounted'} ${
              payload.courseIds.length + added.length
            } subject(s)${
              payload.learningAreaName ? ` for ${payload.learningAreaName}` : ''
            } (${payload.academicYear} Sem ${payload.semester})`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  const handleDeleteCourse = (courseId: string) => {
    setStore((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
    }));
  };

  const handlePostLedgerEntry = (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => {
    const newEntry: LedgerEntry = {
      ...entry,
      id: `${entry.studentId}_led_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      ledger: [newEntry, ...prev.ledger],
    }));
  };

  const handleUpdateLiaisonStatus = (
    submissionId: string,
    nextStatus: 'approved' | 'rejected'
  ) => {
    setStore((prev) => ({
      ...prev,
      liaisonSubmissions: prev.liaisonSubmissions.map((s) =>
        s.id === submissionId ? { ...s, status: nextStatus } : s
      ),
    }));
  };

  const handleUpdateUserRole = (targetUid: string, role: PortalMode) => {
    setStore((prev) => ({
      ...prev,
      usersList: prev.usersList.map((u) =>
        u.uid === targetUid ? { ...u, role } : u
      ),
    }));
  };

  const handleAddWhitelist = (entry: Omit<StaffWhitelistEntry, 'createdAt'>) => {
    setStore((prev) => ({
      ...prev,
      staffWhitelist: [
        entry,
        ...prev.staffWhitelist.filter((w) => w.email !== entry.email),
      ],
    }));
  };

  const handleRemoveWhitelist = (email: string) => {
    setStore((prev) => ({
      ...prev,
      staffWhitelist: prev.staffWhitelist.filter((w) => w.email !== email),
    }));
  };

  const handleRotateStaffPassword = async (
    staffId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = store.staffCredentials.find(
      (c) => c.staffId.toUpperCase() === staffId.toUpperCase()
    );
    if (!target) {
      return { ok: false, error: 'Selected staff credential was not found.' };
    }
    const validCurrent = await verifyPassword(
      currentPassword,
      target.salt,
      target.passwordHash
    );
    if (!validCurrent) {
      return { ok: false, error: 'Current password did not verify against stored hash.' };
    }
    const { salt, passwordHash, algorithm } = await hashPassword(newPassword);
    setStore((prev) => ({
      ...prev,
      staffCredentials: prev.staffCredentials.map((c) =>
        c.staffId === target.staffId
          ? {
              ...c,
              salt,
              passwordHash,
              algorithm,
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
      auditLogs: [
        makeAuditEntry(
          session?.userDisplayName || 'NATS/REG/ADM/001',
          'admin',
          'Rotated Staff Password',
          `Re-hashed PBKDF2-SHA256 credentials for ${target.staffId}`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
    return { ok: true };
  };

  const handlePublishAnnouncement = (
    payload: Omit<Announcement, 'id' | 'createdAt'>
  ) => {
    const newNotice: Announcement = {
      ...payload,
      id: `notice_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      announcements: [newNotice, ...prev.announcements],
      auditLogs: [
        makeAuditEntry(
          session?.userDisplayName || 'NATS/REG/ADM/001',
          'admin',
          'Published School Notice',
          `"${payload.title}" (${payload.audience} · ${payload.priority})`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  };

  const handleDeleteAnnouncement = (id: string) => {
    setStore((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
  };

  if (pageView === 'landing') {
    return (
      <LandingPage
        onOpenPortal={openPortalGateway}
        onOpenSuperadmin={openSuperadminArea}
        onGoBack={
          previousView === 'saas' && superadminUnlocked
            ? () => setPageView('saas')
            : previousView === 'portal' && session
            ? () => setPageView('portal')
            : undefined
        }
        backLabel={
          previousView === 'saas'
            ? 'Back to Superadmin Console'
            : `Back to ${activeSchool.shortName}`
        }
      />
    );
  }

  if ((pageView === 'saas' || pageView === 'superadmin-login') && !superadminUnlocked) {
    return (
      <SuperadminLogin
        onBackToLanding={openPortalGateway}
        onSignInWithCredentials={handleSuperadminCredentialsSignIn}
        onSignInWithGoogle={handleSuperadminGoogleSignIn}
        busy={Boolean(cloudBusy)}
      />
    );
  }

  if (pageView === 'saas' || pageView === 'superadmin-login') {
    return (
      <SaasConsole
        tenants={tenants}
        activeSchoolId={activeSchool.id}
        cloudUserEmail={cloudUserEmail}
        cloudBusy={cloudBusy}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        onSyncAllToCloud={handleSyncAllToCloud}
        onPullRegistryFromCloud={handlePullRegistryFromCloud}
        onSyncSchoolToCloud={handleSyncSchoolToCloud}
        onPullSchoolFromCloud={handlePullSchoolFromCloud}
        onOpenSchoolPortal={(id) => switchToSchool(id, 'student')}
        onEnterSchoolAdmin={handleEnterSchoolAdmin}
        onCreateSchool={handleCreateSchool}
        onUpdateSchool={handleUpdateSchool}
        onDeleteSchool={handleDeleteSchool}
        onResetSchoolDb={handleResetSchoolDb}
        onBackupSchoolDb={handleBackupSchoolDb}
        onRestoreSchoolDb={handleRestoreSchoolDb}
        onLoadSchoolDatabase={handleLoadSchoolDatabaseForSuperadmin}
        onSetSchoolCredential={handleSetSchoolCredentialForSuperadmin}
        onBackToLanding={openLandingPage}
        onSuperadminLogout={handleSuperadminLogout}
        supportMessages={supportMessages}
        onToggleSupportStatus={handleToggleSupportStatus}
        onDeleteSupportMessage={handleDeleteSupportMessage}
      />
    );
  }

  if (!session) {
    return (
      <LoginPage
        school={activeSchool}
        schools={tenants}
        initialPortal={loginPreferredPortal}
        startWithSchoolCode={loginNeedsSchoolCode}
        isSuperadminAuthenticated={superadminUnlocked}
        onSelectSchool={(id) => switchToSchool(id)}
        onBackToLanding={openLandingPage}
        onOpenSaasConsole={openSuperadminArea}
        onSubmitSupportMessage={handleSubmitSupportMessage}
        portalConfig={store.portalConfig}
        existingIndexNumbers={store.students.map((s) => s.indexNumber)}
        onSignIn={handleSignIn}
        onCreateDemoStudent={handleCreateDemoStudent}
        signingIn={signingIn}
        authError={authError}
        onClearError={() => setAuthError(null)}
      />
    );
  }

  const baseUser = store.usersList.find((u) => u.uid === session.userUid);
  const isAdmin =
    baseUser?.role === 'admin' ||
    session.userUid === 'admin-demo-uid' ||
    session.userUid === `${activeSchool.id}-admin-uid`;
  const isStaff =
    isAdmin ||
    baseUser?.role === 'teacher' ||
    session.userUid === 'teacher-demo-uid' ||
    session.userUid === `${activeSchool.id}-teacher-uid`;

  const activeStudent =
    (session.studentId
      ? store.students.find((s) => s.studentId === session.studentId)
      : null) ||
    (activeSchool.id === DEFAULT_SCHOOL_ID
      ? store.students.find((s) => s.studentId === DEFAULT_STUDENT_ID)
      : null) ||
    store.students[0] ||
    buildDefaultStudent(session.userUid);

  const studentEnrollments = store.enrollments.filter(
    (e) => e.studentId === activeStudent.studentId
  );
  const studentLedger = store.ledger.filter(
    (l) => l.studentId === activeStudent.studentId
  );
  const studentLiaison = store.liaisonSubmissions.filter(
    (s) => s.studentId === activeStudent.studentId
  );

  // Teacher Portal
  if (session.portalMode === 'teacher' && isStaff) {
    return (
      <TeacherPortal
        school={activeSchool}
        onBackToLanding={openLandingPage}
        userDisplayName={session.userDisplayName}
        userEmail={session.userEmail}
        courses={store.courses}
        enrollments={store.enrollments}
        assessments={store.assessments}
        students={store.students}
        stpRecords={store.stpRecords}
        academicYear={store.portalConfig.activeAcademicYear}
        semester={store.portalConfig.activeSemester}
        announcements={store.announcements}
        attendanceRecords={store.attendanceRecords}
        assignments={store.assignments}
        assignmentSubmissions={store.assignmentSubmissions}
        disciplineRecords={store.disciplineRecords}
        canSwitchPortal={isStaff}
        canSwitchAdmin={isAdmin}
        onSaveGrade={handleSaveGrade}
        onSaveOutline={handleSaveOutline}
        onSaveAttendance={handleSaveAttendance}
        onSaveStpSheet={handleSaveStpSheet}
        onCreateAssignment={handleCreateAssignment}
        onToggleAssignmentStatus={handleToggleAssignmentStatus}
        onDeleteAssignment={handleDeleteAssignment}
        onGradeSubmission={handleGradeSubmission}
        onAddDisciplineRecord={handleAddDisciplineRecord}
        onSwitchPortal={handleSwitchPortal}
        onLogout={handleLogout}
      />
    );
  }

  // Admin Portal
  if (session.portalMode === 'admin' && isAdmin) {
    return (
      <AdminPortal
        school={activeSchool}
        onUpdateSchoolBranding={(updates) => handleUpdateSchool(activeSchool.id, updates)}
        onBackToLanding={openLandingPage}
        onOpenSaasConsole={superadminUnlocked ? openSuperadminArea : undefined}
        userUid={session.userUid}
        userEmail={session.userEmail}
        userDisplayName={session.userDisplayName}
        portalConfig={store.portalConfig}
        students={store.students}
        courses={store.courses}
        enrollments={store.enrollments}
        ledger={store.ledger}
        liaisonSubmissions={store.liaisonSubmissions}
        assessments={store.assessments}
        users={store.usersList}
        staffWhitelist={store.staffWhitelist}
        staffCredentials={store.staffCredentials}
        announcements={store.announcements}
        auditLogs={store.auditLogs}
        stpRecords={store.stpRecords}
        attendanceRecords={store.attendanceRecords}
        onTogglePortalFlag={handleTogglePortalFlag}
        onSaveSessionConfig={handleSaveSessionConfig}
        onAddStudent={handleAddStudent}
        onIssueStudentCredential={handleIssueStudentCredential}
        onUpdateStudent={handleUpdateStudent}
        onUpdateStudentPhoto={handleUpdateStudentPhotoById}
        onDeleteStudent={handleDeleteStudent}
        promotions={store.promotions}
        onPromoteStudents={handlePromoteStudents}
        onUpdateAlumniProfile={handleUpdateAlumniProfile}
        onAddAlumniRecord={handleAddAlumniRecord}
        onAddCourse={handleAddCourse}
        onDeleteCourse={handleDeleteCourse}
        onToggleCourseMount={handleToggleCourseMount}
        onBulkMountCourses={handleBulkMountCourses}
        onOverrideGrade={handleSaveGrade}
        onToggleEnrollmentReview={handleToggleEnrollmentReview}
        onSaveStpSheet={handleSaveStpSheet}
        onPostLedgerEntry={handlePostLedgerEntry}
        onUpdateLiaisonStatus={handleUpdateLiaisonStatus}
        onUpdateUserRole={handleUpdateUserRole}
        onAddWhitelist={handleAddWhitelist}
        onRemoveWhitelist={handleRemoveWhitelist}
        onRotateStaffPassword={handleRotateStaffPassword}
        onPublishAnnouncement={handlePublishAnnouncement}
        onDeleteAnnouncement={handleDeleteAnnouncement}
        staff={store.staff}
        admissions={store.admissions}
        houses={store.houses}
        exeats={store.exeats}
        libraryBooks={store.libraryBooks}
        libraryLoans={store.libraryLoans}
        disciplineRecords={store.disciplineRecords}
        onAddStaff={handleAddStaff}
        onUpdateStaff={handleUpdateStaff}
        onDeleteStaff={handleDeleteStaff}
        onAddAdmission={handleAddAdmission}
        onUpdateAdmissionStatus={handleUpdateAdmissionStatus}
        onEnrollApplicant={handleEnrollApplicant}
        onUpdateCourseSchedule={handleUpdateCourseSchedule}
        onAddHouse={handleAddHouse}
        onAssignStudentHouse={handleAssignStudentHouse}
        onUpdateExeatStatus={handleUpdateExeatStatus}
        onAddLibraryBook={handleAddLibraryBook}
        onDeleteLibraryBook={handleDeleteLibraryBook}
        onIssueBook={handleIssueBook}
        onReturnBook={handleReturnBook}
        onAddDisciplineRecord={handleAddDisciplineRecord}
        onUpdateDisciplineRecord={handleUpdateDisciplineRecord}
        onSwitchPortal={handleSwitchPortal}
        onLogout={handleLogout}
      />
    );
  }

  // Industrial Liaison full-header layout
  if (
    studentRoute === 'attachment-letter' ||
    studentRoute === 'assumption-form'
  ) {
    return (
      <LiaisonForms
        mode={studentRoute === 'attachment-letter' ? 'attachment' : 'assumption'}
        student={activeStudent}
        userUid={session.userUid}
        submissions={studentLiaison}
        onSubmitLiaison={handleSubmitLiaison}
        onNavigate={setStudentRoute}
        onToggleSidebar={() => setStudentRoute('dashboard')}
      />
    );
  }

  // Default Student Portal Layout
  return (
    <div className="min-h-dvh w-full flex bg-[#F4F6F4] overflow-x-clip">
      <StudentSidebar
        school={activeSchool}
        onBackToLanding={openLandingPage}
        activeRoute={studentRoute}
        onNavigate={setStudentRoute}
        onLogout={handleLogout}
        portalMode={session.portalMode}
        canSwitchPortal={isStaff}
        canSwitchAdmin={isAdmin}
        onSwitchPortal={handleSwitchPortal}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top header */}
        <header
          style={{
            backgroundColor: activeSchool.primaryColor,
            borderBottomColor: activeSchool.accentColor,
          }}
          className="lg:hidden no-print sticky top-0 z-30 safe-top text-white border-b-2"
        >
          <div className="px-4 h-14 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-white/90 hover:bg-white/10 rounded -ml-2 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display font-bold text-xs text-white uppercase tracking-wide truncate">
              {activeSchool.shortName}
            </span>
            <button
              type="button"
              onClick={() => setStudentRoute('check-status')}
              className="w-8 h-8 rounded-full overflow-hidden border border-[#E8CA43]/70 bg-[#0B2B1A] shrink-0 cursor-pointer"
              title="View Passport & ID Card"
              aria-label="View Passport & ID Card"
            >
              <img
                src={activeStudent.photoUrl || STUDENT_PASSPORT_PHOTO}
                alt={activeStudent.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 pb-24 lg:pb-7 max-w-[1380px] w-full mx-auto">
          {studentRoute === 'dashboard' && (
            <StudentDashboard
              student={activeStudent}
              portalConfig={store.portalConfig}
              enrollments={studentEnrollments}
              assessments={store.assessments}
              announcements={store.announcements}
              attendanceRecords={store.attendanceRecords.filter(
                (r) => r.studentId === activeStudent.studentId
              )}
              onNavigate={setStudentRoute}
            />
          )}

          {studentRoute === 'check-results' && (
            <StudentTranscript
              student={activeStudent}
              enrollments={studentEnrollments}
            />
          )}

          {studentRoute === 'view-payments' && (
            <StudentPayments
              ledger={studentLedger}
              enrollments={studentEnrollments}
            />
          )}

          {(studentRoute === 'assignments' ||
            studentRoute === 'my-attendance' ||
            studentRoute === 'campus-life' ||
            studentRoute === 'e-library') && (
            <StudentSmsViews
              route={studentRoute}
              student={activeStudent}
              assignments={store.assignments}
              submissions={store.assignmentSubmissions}
              attendanceRecords={store.attendanceRecords}
              houses={store.houses}
              exeats={store.exeats}
              disciplineRecords={store.disciplineRecords}
              libraryBooks={store.libraryBooks}
              libraryLoans={store.libraryLoans}
              onSubmitAssignment={handleSubmitAssignment}
              onRequestExeat={handleRequestExeat}
            />
          )}

          {studentRoute !== 'dashboard' &&
            studentRoute !== 'check-results' &&
            studentRoute !== 'view-payments' &&
            studentRoute !== 'assignments' &&
            studentRoute !== 'my-attendance' &&
            studentRoute !== 'campus-life' &&
            studentRoute !== 'e-library' && (
              <StudentSecondaryViews
                route={studentRoute}
                student={activeStudent}
                userUid={session.userUid}
                portalConfig={store.portalConfig}
                courses={store.courses}
                enrollments={studentEnrollments}
                assessments={store.assessments}
                canManageRegistration={isAdmin}
                onRegisterCourse={handleRegisterCourse}
                onDropCourse={handleDropCourse}
                onRegisterResit={handleRegisterResit}
                onSubmitAssessment={handleSubmitAssessment}
                onOpenRegistration={handleOpenRegistration}
                onUpdateStudentPhoto={handleUpdateStudentPhoto}
                onNavigate={setStudentRoute}
              />
            )}
        </main>

        <AppFooter
          schoolName={activeSchool.name}
          namespace={activeSchool.databaseNamespace}
          onContactSupport={openLandingPage}
          compact
          className="pb-24 lg:pb-4 bg-[#F4F6F4]"
        />

        {/* Mobile Bottom Thumb-Zone Navigation */}
        <nav
          aria-label="Student mobile navigation"
          className="lg:hidden no-print fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DFE6E1] min-h-16 safe-bottom px-1 grid grid-cols-5"
        >
          {[
            { id: 'dashboard' as const, label: 'Home', icon: Home },
            { id: 'check-results' as const, label: 'Results', icon: GraduationCap },
            { id: 'register-courses' as const, label: 'Courses', icon: BookOpen },
            { id: 'view-payments' as const, label: 'Fees', icon: Banknote },
          ].map((item) => {
            const Icon = item.icon;
            const active = studentRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStudentRoute(item.id)}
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
            onClick={() => setMobileSidebarOpen(true)}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#56665D] whitespace-nowrap cursor-pointer"
          >
            <Menu className="w-4 h-4 shrink-0" />
            <span>Menu</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainPortalApp />
    </ErrorBoundary>
  );
}
