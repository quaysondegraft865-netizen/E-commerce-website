import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AdmissionApplication,
  Assignment,
  BoardingHouse,
  DisciplineRecord,
  Enrollment,
  LedgerEntry,
  LibraryBook,
  PortalStoreState,
  SchoolPlan,
  SchoolStatus,
  SchoolTenant,
  SchoolType,
  StaffMember,
  StudentProfile,
  SupportMessage,
  TenantSliceId,
} from '../types';
import {
  calculateGradeInfo,
  INITIAL_COURSES,
  INITIAL_PORTAL_CONFIG,
  STUDENT_PASSPORT_PHOTO,
} from '../data/seedData';
import {
  formatShsForm,
  getLevelsForSchoolType,
  getStageLabel,
  getSubjectsForBasicLevel,
  isBasicSchoolType,
} from '../data/learningAreas';
import { SEEDED_CREDENTIAL_HASHES } from './credentials';

export const DEFAULT_SCHOOL_ID = 'nats';
export const REGISTRY_STORAGE_KEY = 'edusaas_registry_v1';
export const ACTIVE_SCHOOL_KEY = 'edusaas_active_school_v1';
export const LEGACY_NATS_STATE_KEY = 'nats_portal_state_v1';

export const SUPPORT_MESSAGES_KEY = 'edusaas_support_messages_v1';

export const SUPERADMIN_PROFILE = {
  name: 'De-graft Quayson',
  title: 'Superadmin & Platform Architect',
  staffId: 'SAAS/SUP/ADM/001',
  email: 'quaysondegraft865@gmail.com',
  altEmail: 'ohenebaquayson@gmail.com',
} as const;

export function loadSupportMessages(): SupportMessage[] {
  try {
    const raw = window.localStorage.getItem(SUPPORT_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SupportMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSupportMessages(messages: SupportMessage[]): void {
  try {
    window.localStorage.setItem(SUPPORT_MESSAGES_KEY, JSON.stringify(messages));
  } catch {
    // Ignore storage quota errors
  }
}

const SUPER_ADMIN_EMAILS = new Set([
  'ohenebaquayson@gmail.com',
  'quaysondegraft865@gmail.com',
]);

export function isSuperAdminEmail(email?: string | null): boolean {
  return Boolean(email && SUPER_ADMIN_EMAILS.has(email.trim().toLowerCase()));
}

export function getSchoolDbKey(schoolId: string): string {
  return `edusaas_db_school_${schoolId}`;
}

export function slugifySchoolId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned.length >= 2 ? cleaned : `school-${Date.now().toString(36)}`;
}

// Excludes visually ambiguous characters (0, O, 1, I, L) for noticeboard readability.
const ACCESS_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomCodeSegment(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ACCESS_CODE_ALPHABET[bytes[i] % ACCESS_CODE_ALPHABET.length];
  }
  return out;
}

export function normalizeSchoolAccessCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatAccessCodePrefix(rawPrefix: string): string {
  const cleaned = rawPrefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return cleaned.length >= 2 ? cleaned : 'SCH';
}

export function generateSchoolAccessCode(
  schoolCode: string,
  existingCodes: Iterable<string> = []
): string {
  const prefix = formatAccessCodePrefix(schoolCode);
  const taken = new Set<string>();
  for (const c of existingCodes) {
    const norm = normalizeSchoolAccessCode(c);
    if (norm) taken.add(norm);
  }
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const candidate = `${prefix}-${randomCodeSegment(4)}-${randomCodeSegment(4)}`;
    if (!taken.has(normalizeSchoolAccessCode(candidate))) {
      return candidate;
    }
  }
  return `${prefix}-${randomCodeSegment(4)}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

export function findTenantByAccessCode(
  tenants: SchoolTenant[],
  rawInput: string
): SchoolTenant | undefined {
  const target = normalizeSchoolAccessCode(rawInput);
  if (target.length < 6) return undefined;
  return tenants.find((t) => normalizeSchoolAccessCode(t.accessCode) === target);
}

export function buildSchoolPortalShareUrl(accessCode: string): string {
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('code', accessCode.trim().toUpperCase());
    return url.toString();
  } catch {
    return `?code=${encodeURIComponent(accessCode.trim().toUpperCase())}`;
  }
}

export function getDefaultAccessCodeForId(schoolId: string): string | undefined {
  return INITIAL_SCHOOL_TENANTS.find((t) => t.id === schoolId)?.accessCode;
}

export function ensureTenantAccessCodes(tenants: SchoolTenant[]): {
  list: SchoolTenant[];
  changed: boolean;
} {
  let changed = false;
  const taken = new Set<string>();
  const list = tenants.map((t) => {
    const existing = typeof t.accessCode === 'string' ? t.accessCode.trim().toUpperCase() : '';
    const norm = normalizeSchoolAccessCode(existing);
    if (existing && norm.length >= 6 && !taken.has(norm)) {
      taken.add(norm);
      if (existing !== t.accessCode) {
        changed = true;
        return { ...t, accessCode: existing };
      }
      return t;
    }
    const seeded = getDefaultAccessCodeForId(t.id);
    const nextCode =
      seeded && !taken.has(normalizeSchoolAccessCode(seeded))
        ? seeded
        : generateSchoolAccessCode(t.code || t.shortName || t.id, taken);
    taken.add(normalizeSchoolAccessCode(nextCode));
    changed = true;
    return {
      ...t,
      accessCode: nextCode,
      accessCodeUpdatedAt: t.accessCodeUpdatedAt || t.updatedAt || new Date().toISOString(),
    };
  });
  return { list, changed };
}

export function darkenHex(hex: string, factor = 0.72): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#0B2B1A';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const SCHOOL_THEME_PRESETS = [
  { label: 'Forest Green & Gold', primary: '#134229', accent: '#E8CA43' },
  { label: 'Royal Navy & Gold', primary: '#1B365D', accent: '#D9A441' },
  { label: 'Heritage Burgundy & Gold', primary: '#6B1D2F', accent: '#E3BE57' },
  { label: 'Deep Teal & Amber', primary: '#114B5F', accent: '#E4B363' },
  { label: 'Oxford Slate & Brass', primary: '#253237', accent: '#D4AF37' },
  { label: 'Mahogany & Sand', primary: '#582F0E', accent: '#DDB892' },
];

export const PLAN_QUOTAS: Record<SchoolPlan, { label: string; maxStudents: number }> = {
  starter: { label: 'Starter', maxStudents: 500 },
  standard: { label: 'Standard', maxStudents: 1500 },
  enterprise: { label: 'Enterprise', maxStudents: 3500 },
};

export const INITIAL_SCHOOL_TENANTS: SchoolTenant[] = [
  {
    id: 'nats',
    code: 'NATS',
    accessCode: 'NATS-4K8P-9M2X',
    accessCodeUpdatedAt: '2026-12-10T08:00:00.000Z',
    name: 'Nkroful Agricultural Technical SHS',
    shortName: 'NKROFUL AGRIC TECHNICAL SHS',
    slug: 'nats',
    region: 'Western Region',
    town: 'Nkroful',
    schoolType: 'Mixed SHS/TVET',
    motto: 'Knowledge, Integrity, Service',
    primaryColor: '#134229',
    accentColor: '#E8CA43',
    adminEmail: 'ohenebaquayson@gmail.com',
    phone: '0312-094-410',
    plan: 'enterprise',
    status: 'active',
    maxStudents: 3500,
    databaseNamespace: 'schools/nats',
    defaultStudentId: 'NATS/APT1/25/001',
    defaultTeacherId: 'NATS/FAC/CS/014',
    defaultAdminId: 'NATS/REG/ADM/001',
    createdAt: '2025-09-01T08:00:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
  },
  {
    id: 'gsts',
    code: 'GSTS',
    accessCode: 'GSTS-7R3N-5V8Q',
    accessCodeUpdatedAt: '2026-12-10T08:00:00.000Z',
    name: 'Ghana Secondary Technical School',
    shortName: 'GSTS TAKORADI',
    slug: 'gsts',
    region: 'Western Region',
    town: 'Takoradi',
    schoolType: 'Boys SHS',
    motto: 'Mente Manuque',
    primaryColor: '#1B365D',
    accentColor: '#D9A441',
    adminEmail: 'admin@gsts.edu.gh',
    phone: '0312-022-531',
    plan: 'enterprise',
    status: 'active',
    maxStudents: 3500,
    databaseNamespace: 'schools/gsts',
    defaultStudentId: 'GSTS/GSC1/25/001',
    defaultTeacherId: 'GSTS/FAC/CS/014',
    defaultAdminId: 'GSTS/REG/ADM/001',
    createdAt: '2026-01-12T09:00:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
  },
  {
    id: 'ahgs',
    code: 'AHGS',
    accessCode: 'AHGS-2W9C-6T4H',
    accessCodeUpdatedAt: '2026-12-10T08:00:00.000Z',
    name: "Ahantaman Girls' Senior High School",
    shortName: "AHANTAMAN GIRLS' SHS",
    slug: 'ahgs',
    region: 'Western Region',
    town: 'Ketan-Sekondi',
    schoolType: 'Girls SHS',
    motto: 'Perseverance Conquers All',
    primaryColor: '#6B1D2F',
    accentColor: '#E3BE57',
    adminEmail: 'admin@ahgs.edu.gh',
    phone: '0312-046-119',
    plan: 'standard',
    status: 'active',
    maxStudents: 1500,
    databaseNamespace: 'schools/ahgs',
    defaultStudentId: 'AHGS/BUS1/25/001',
    defaultTeacherId: 'AHGS/FAC/CS/014',
    defaultAdminId: 'AHGS/REG/ADM/001',
    createdAt: '2026-03-04T10:30:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
  },
  {
    id: 'dmbs',
    code: 'DMBS',
    accessCode: 'DMBS-5B8K-2J9R',
    accessCodeUpdatedAt: '2026-12-10T08:00:00.000Z',
    name: 'De-graft Model Basic School (KG–JHS)',
    shortName: 'DE-GRAFT MODEL BASIC',
    slug: 'dmbs',
    region: 'Western Region',
    town: 'Takoradi',
    schoolType: 'KG - JHS (Basic School)',
    motto: 'Foundations for Excellence',
    primaryColor: '#0F4C5C',
    accentColor: '#E3B23C',
    adminEmail: 'admin@dmbs.edu.gh',
    phone: '0312-088-240',
    plan: 'standard',
    status: 'active',
    maxStudents: 1500,
    databaseNamespace: 'schools/dmbs',
    defaultStudentId: 'DMBS/JHS3/25/001',
    defaultTeacherId: 'DMBS/FAC/CS/014',
    defaultAdminId: 'DMBS/REG/ADM/001',
    createdAt: '2026-05-10T08:00:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
  },
];

export function buildTenantSeedState(
  tenant: SchoolTenant,
  mode: 'starter' | 'empty',
  buildNatsDefault: () => PortalStoreState
): PortalStoreState {
  if (tenant.id === DEFAULT_SCHOOL_ID && mode === 'starter') {
    return buildNatsDefault();
  }

  const code = tenant.code.toUpperCase();
  const domain = `${tenant.slug}.edu.gh`;
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const primaryStudentIndex = tenant.defaultStudentId || `${code}/GEN1/25/001`;
  const primaryStudentId = primaryStudentIndex.replace(/\//g, '-');
  const teacherStaffId = tenant.defaultTeacherId || `${code}/FAC/CS/014`;
  const adminStaffId = tenant.defaultAdminId || `${code}/REG/ADM/001`;

  const baseSecurity = {
    usersList: [
      {
        uid: `${tenant.id}-admin-uid`,
        email: tenant.adminEmail || `admin@${domain}`,
        displayName: `${code} Headmaster / Registrar`,
        role: 'admin' as const,
        createdAt: now,
        updatedAt: now,
      },
      {
        uid: `${tenant.id}-teacher-uid`,
        email: `teacher@${domain}`,
        displayName: `${code} Senior Teacher`,
        role: 'teacher' as const,
        createdAt: now,
        updatedAt: now,
      },
      ...(mode === 'starter'
        ? [
            {
              uid: `${tenant.id}-student-uid`,
              email: `student@${domain}`,
              displayName:
                tenant.id === 'gsts'
                  ? 'MENSAH, KWESI KOJO'
                  : tenant.id === 'ahgs'
                  ? 'QUANSAH, ABENA SERWAA'
                  : `ADDO, SAMUEL (${code})`,
              role: 'student' as const,
              indexNumber: primaryStudentIndex,
              createdAt: now,
              updatedAt: now,
            },
          ]
        : []),
    ],
    staffWhitelist: [
      { email: tenant.adminEmail || `admin@${domain}`, role: 'admin' as const, staffId: adminStaffId, createdAt: now },
      { email: 'ohenebaquayson@gmail.com', role: 'admin' as const, staffId: adminStaffId, createdAt: now },
      { email: `teacher@${domain}`, role: 'teacher' as const, staffId: teacherStaffId, createdAt: now },
    ],
    staffCredentials: [
      {
        staffId: teacherStaffId,
        role: 'teacher' as const,
        displayName: `${code} Senior Teacher`,
        email: `teacher@${domain}`,
        salt: SEEDED_CREDENTIAL_HASHES.teacher.salt,
        passwordHash: SEEDED_CREDENTIAL_HASHES.teacher.passwordHash,
        algorithm: 'PBKDF2-SHA256' as const,
        updatedAt: now,
      },
      {
        staffId: adminStaffId,
        role: 'admin' as const,
        displayName: `${code} Registrar`,
        email: tenant.adminEmail || `admin@${domain}`,
        salt: SEEDED_CREDENTIAL_HASHES.admin.salt,
        passwordHash: SEEDED_CREDENTIAL_HASHES.admin.passwordHash,
        algorithm: 'PBKDF2-SHA256' as const,
        updatedAt: now,
      },
    ],
    demoStudents:
      mode === 'starter'
        ? [
            {
              studentId: primaryStudentId,
              indexNumber: primaryStudentIndex,
              salt: SEEDED_CREDENTIAL_HASHES.student.salt,
              passwordHash: SEEDED_CREDENTIAL_HASHES.student.passwordHash,
              algorithm: 'PBKDF2-SHA256' as const,
              name:
                tenant.id === 'gsts'
                  ? 'MENSAH, KWESI KOJO'
                  : tenant.id === 'ahgs'
                  ? 'QUANSAH, ABENA SERWAA'
                  : `ADDO, SAMUEL KWAME`,
              programme:
                tenant.id === 'gsts'
                  ? 'GENERAL SCIENCE'
                  : tenant.id === 'ahgs'
                  ? 'BUSINESS'
                  : 'GENERAL SCIENCE',
              level: 100,
              createdAt: now,
            },
          ]
        : [],
  };

  if (mode === 'empty') {
    return {
      portalConfig: {
        ...INITIAL_PORTAL_CONFIG,
        updatedBy: tenant.adminEmail || `admin@${domain}`,
        updatedAt: now,
      },
      students: [],
      courses: INITIAL_COURSES.slice(0, 12).map((c) => ({ ...c, isMounted: true })),
      enrollments: [],
      ledger: [],
      liaisonSubmissions: [],
      assessments: [],
      ...baseSecurity,
      announcements: [
        {
          id: `${tenant.id}_ann_welcome`,
          title: `Welcome to ${tenant.name} Portal`,
          body: `Your isolated school database (${tenant.databaseNamespace}) has been provisioned. Begin by adding staff, admitting students, and mounting semester subjects.`,
          audience: 'all',
          priority: 'academic',
          pinned: true,
          publishedBy: 'System Provisioner',
          createdAt: now,
        },
      ],
      attendanceRecords: [],
      auditLogs: [
        {
          id: `${tenant.id}_audit_init`,
          actor: 'Platform Super Admin',
          role: 'admin',
          action: 'Provisioned Isolated School Database',
          details: `Created clean tenant database at ${tenant.databaseNamespace}`,
          createdAt: now,
        },
      ],
      stpRecords: [],
      promotions: [],
      staff: [],
      admissions: [],
      houses: [],
      exeats: [],
      libraryBooks: [],
      libraryLoans: [],
      disciplineRecords: [],
      assignments: [],
      assignmentSubmissions: [],
    };
  }

  // Starter Basic School (KG - Primary - JHS) template scoped to this school
  if (isBasicSchoolType(tenant.schoolType)) {
    const basicLevels = getLevelsForSchoolType(tenant.schoolType);
    const pupilNamePool: {
      name: string;
      gender: 'MALE' | 'FEMALE';
      guardian: string;
      phone: string;
    }[] = [
      { name: 'QUAYSON, EMMANUEL KWESI', gender: 'MALE', guardian: 'Mr. Stephen Quayson', phone: '0244-512-101' },
      { name: 'MENSAH, ABIGAIL AFUA', gender: 'FEMALE', guardian: 'Mrs. Grace Mensah', phone: '0543-618-202' },
      { name: 'BOATENG, DANIEL KOFI', gender: 'MALE', guardian: 'Mr. Samuel Boateng', phone: '0208-721-303' },
      { name: 'OSEI, AKOSUA SERWAA', gender: 'FEMALE', guardian: 'Mrs. Vida Osei', phone: '0552-834-404' },
      { name: 'AMOAH, CALEB YAW', gender: 'MALE', guardian: 'Mr. Isaac Amoah', phone: '0249-945-505' },
      { name: 'TETTEH, PRISCILLA AMA', gender: 'FEMALE', guardian: 'Mrs. Beatrice Tetteh', phone: '0277-312-606' },
      { name: 'APPIAH, JOSHUA KWAME', gender: 'MALE', guardian: 'Mr. Peter Appiah', phone: '0241-423-707' },
      { name: 'DARKO, HANNAH EFUA', gender: 'FEMALE', guardian: 'Mrs. Lydia Darko', phone: '0547-534-808' },
      { name: 'KODJO, NATHANIEL', gender: 'MALE', guardian: 'Mr. Francis Kodjo', phone: '0205-645-909' },
      { name: 'GYAMFI, MIRIAM', gender: 'FEMALE', guardian: 'Mrs. Esther Gyamfi', phone: '0558-756-010' },
      { name: 'BONSRAH, MICHAEL', gender: 'MALE', guardian: 'Mr. Eric Bonsrah', phone: '0246-867-111' },
    ];

    const basicStudents: StudentProfile[] = basicLevels.map((lvl, idx) => {
      const entry = pupilNamePool[idx % pupilNamePool.length];
      const formLabel = formatShsForm(lvl);
      const className = `${formLabel.toUpperCase()} A`;
      const stage = getStageLabel(lvl);
      const indexNumber =
        idx === 0
          ? primaryStudentIndex
          : `${code}/${stage.toUpperCase()}/25/${String(idx + 1).padStart(3, '0')}`;
      const studentId = indexNumber.replace(/\//g, '-');
      const birthYear = lvl <= 2 ? 2021 : lvl <= 30 ? 2018 : lvl <= 60 ? 2015 : 2012;
      return {
        studentId,
        ownerUid: idx === 0 ? `${tenant.id}-student-uid` : `${tenant.id}-stu-${idx + 1}`,
        indexNumber,
        name: entry.name,
        gender: entry.gender,
        certificate: stage === 'JHS' ? 'BECE (NaCCA)' : 'NaCCA Basic',
        programme: stage === 'KG' ? 'EARLY CHILDHOOD' : stage === 'Primary' ? 'PRIMARY BASIC' : 'JHS BASIC',
        session: 'REGULAR',
        dob: `${birthYear}-0${(idx % 9) + 1}-15`,
        level: lvl,
        className,
        inSchool: true,
        residency: 'day',
        guardianName: entry.guardian,
        guardianPhone: entry.phone,
        track: 'Single',
        photoUrl: STUDENT_PASSPORT_PHOTO,
        updatedAt: now,
      };
    });

    // Mount authentic NaCCA subjects for each level in this Basic School
    const basicCourses = basicLevels.flatMap((lvl) => {
      const subjects = getSubjectsForBasicLevel(lvl);
      const stage = getStageLabel(lvl).toUpperCase();
      return subjects.slice(0, lvl <= 2 ? 5 : 7).map((subject, sIdx) => {
        const subCode = subject
          .replace(/[^A-Za-z]/g, '')
          .slice(0, 4)
          .toUpperCase();
        return {
          id: `${tenant.id}_crs_${lvl}_${sIdx}`,
          code: `${stage}${lvl}-${subCode}`,
          title: subject.toUpperCase(),
          credits: 2,
          level: lvl,
          semester: 1,
          lecturerUid: `${tenant.id}-teacher-uid`,
          lecturerName: lvl <= 2 ? 'Ms. Grace Mensah' : lvl <= 60 ? 'Mr. Daniel Owusu' : 'Mr. Kwame Asante',
          scheduleDay: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][sIdx % 5],
          scheduleTime: sIdx % 2 === 0 ? '08:00 AM – 09:00 AM' : '10:30 AM – 11:30 AM',
          venue: `${formatShsForm(lvl)} Block`,
          isMounted: true,
          mountedAcademicYear: '2025/2026',
          subjectCategory: 'core' as const,
          updatedAt: now,
        };
      });
    });

    const leadPupil = basicStudents[0];
    const leadCourses = basicCourses.filter((c) => c.level === leadPupil.level);
    const basicEnrollments: Enrollment[] = leadCourses.map((c, idx) => {
      const caScore = 24 + ((idx * 3) % 14);
      const examScore = 44 + ((idx * 5) % 15);
      const total = Math.min(100, caScore + examScore);
      const gradeInfo = calculateGradeInfo(total);
      return {
        id: `${tenant.id}_enr_${idx}`,
        studentId: leadPupil.studentId,
        studentUid: leadPupil.ownerUid,
        studentName: leadPupil.name,
        indexNumber: leadPupil.indexNumber,
        courseId: c.id,
        courseCode: c.code,
        courseTitle: c.title,
        credits: c.credits,
        academicYear: '2025/2026',
        level: leadPupil.level,
        semester: 1,
        caScore,
        examScore,
        totalScore: total,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gp,
        status: 'graded',
        updatedAt: now,
      };
    });

    const basicLedger: LedgerEntry[] = [
      {
        id: `${tenant.id}_led_01`,
        studentId: leadPupil.studentId,
        studentUid: leadPupil.ownerUid,
        date: '2025-09-12',
        level: formatShsForm(leadPupil.level),
        type: 'Term 1 Tuition & PTA Levy',
        fees: 650,
        bill: 650,
        payment: 0,
        balance: 650,
        category: 'tuition',
      },
      {
        id: `${tenant.id}_led_02`,
        studentId: leadPupil.studentId,
        studentUid: leadPupil.ownerUid,
        date: '2025-09-25',
        level: formatShsForm(leadPupil.level),
        type: 'Parent Payment (MoMo)',
        fees: 0,
        bill: 0,
        payment: 500,
        balance: 150,
        category: 'tuition',
      },
    ];

    const basicStaff: StaffMember[] = [
      {
        id: `${tenant.id}_stf_1`,
        staffId: adminStaffId,
        name: `Headteacher — ${tenant.shortName}`,
        gender: 'MALE',
        email: tenant.adminEmail || `admin@${domain}`,
        phone: tenant.phone || '0312-000-001',
        department: 'Administration',
        roleTitle: 'Headteacher',
        category: 'non-teaching',
        qualification: 'M.Ed Educational Leadership',
        status: 'active',
        dateJoined: '2020-09-01',
        salaryGrade: 'GES Level 21',
      },
      {
        id: `${tenant.id}_stf_2`,
        staffId: teacherStaffId,
        name: 'Mr. Kwame Asante',
        gender: 'MALE',
        email: `teacher@${domain}`,
        phone: '0244-111-222',
        department: 'Basic Education',
        roleTitle: 'Class Teacher / Form Master',
        category: 'teaching',
        qualification: 'B.Ed Basic Education',
        assignedClass: `${formatShsForm(basicLevels[0]).toUpperCase()} A`,
        status: 'active',
        dateJoined: '2022-01-15',
        salaryGrade: 'GES Level 16',
      },
    ];

    const basicAnnouncements = [
      {
        id: `${tenant.id}_ann_1`,
        title: `Welcome to ${tenant.name}`,
        body: `This portal is configured for ${tenant.schoolType} (${basicLevels.map(formatShsForm).join(', ')}). Manage pupils, attendance, SBA/STP scores, terminal reports, and fees across every level.`,
        audience: 'all' as const,
        priority: 'academic' as const,
        pinned: true,
        publishedBy: 'Headteacher',
        createdAt: now,
      },
    ];

    return {
      portalConfig: {
        ...INITIAL_PORTAL_CONFIG,
        activeAcademicYear: '2025/2026',
        activeSemester: 1,
        updatedBy: `seed@${domain}`,
      },
      students: basicStudents,
      courses: basicCourses,
      enrollments: basicEnrollments,
      ledger: basicLedger,
      liaisonSubmissions: [],
      assessments: [],
      ...baseSecurity,
      announcements: basicAnnouncements,
      attendanceRecords: [],
      auditLogs: [
        {
          id: `${tenant.id}_aud_1`,
          actor: 'Superadmin',
          role: 'admin',
          action: 'Basic School Provisioned',
          details: `Created isolated KG–JHS database for ${tenant.name} (${tenant.schoolType}).`,
          createdAt: now,
        },
      ],
      stpRecords: [],
      promotions: [],
      staff: basicStaff,
      admissions: [],
      houses: [],
      exeats: [],
      libraryBooks: [],
      libraryLoans: [],
      disciplineRecords: [],
      assignments: [],
      assignmentSubmissions: [],
    };
  }

  // Starter SHS template scoped exclusively to this school
  const isBoys = tenant.schoolType === 'Boys SHS';
  const isGirls = tenant.schoolType === 'Girls SHS';
  const prog =
    tenant.id === 'gsts'
      ? 'GENERAL SCIENCE'
      : tenant.id === 'ahgs'
      ? 'BUSINESS'
      : 'GENERAL SCIENCE';
  const progCode =
    tenant.id === 'gsts' ? 'GSC1' : tenant.id === 'ahgs' ? 'BUS1' : 'GSC1';

  const houses: BoardingHouse[] = isBoys
    ? [
        {
          id: `${tenant.id}_h1`,
          name: 'Guggisberg House',
          gender: 'MALE',
          houseMaster: 'Mr. Samuel Tetteh',
          phone: '0244-210-101',
          capacity: 220,
          roomsCount: 14,
          motto: 'Excellence First',
        },
        {
          id: `${tenant.id}_h2`,
          name: 'Kofi Annan House',
          gender: 'MALE',
          houseMaster: 'Mr. Bernard Koomson',
          phone: '0244-210-202',
          capacity: 200,
          roomsCount: 12,
          motto: 'Integrity & Vision',
        },
      ]
    : isGirls
    ? [
        {
          id: `${tenant.id}_h1`,
          name: 'Nana Yaa House',
          gender: 'FEMALE',
          houseMaster: 'Mrs. Rebecca Baidoo',
          phone: '0244-310-101',
          capacity: 190,
          roomsCount: 12,
          motto: 'Grace & Diligence',
        },
        {
          id: `${tenant.id}_h2`,
          name: 'Ama Ata Aidoo House',
          gender: 'FEMALE',
          houseMaster: 'Ms. Vivian Osei',
          phone: '0244-310-202',
          capacity: 180,
          roomsCount: 11,
          motto: 'Wisdom & Strength',
        },
      ]
    : [
        {
          id: `${tenant.id}_h1`,
          name: 'Unity House',
          gender: 'MALE',
          houseMaster: 'Mr. Patrick Ofori',
          phone: '0244-410-101',
          capacity: 160,
          roomsCount: 10,
          motto: 'Service & Honour',
        },
        {
          id: `${tenant.id}_h2`,
          name: 'Heritage House',
          gender: 'FEMALE',
          houseMaster: 'Mrs. Linda Asare',
          phone: '0244-410-202',
          capacity: 160,
          roomsCount: 10,
          motto: 'Truth & Light',
        },
      ];

  const sampleNames: { name: string; gender: 'MALE' | 'FEMALE'; guardian: string; phone: string }[] =
    tenant.id === 'gsts'
      ? [
          { name: 'MENSAH, KWESI KOJO', gender: 'MALE', guardian: 'Mr. Joseph Mensah', phone: '0244-601-112' },
          { name: 'APPIAH, DERRICK YAW', gender: 'MALE', guardian: 'Mr. Charles Appiah', phone: '0208-412-908' },
          { name: 'OPOKU, NATHANIEL', gender: 'MALE', guardian: 'Mrs. Agnes Opoku', phone: '0543-990-144' },
          { name: 'KWARTENG, PRINCE', gender: 'MALE', guardian: 'Mr. Isaac Kwarteng', phone: '0249-128-776' },
        ]
      : tenant.id === 'ahgs'
      ? [
          { name: 'QUANSAH, ABENA SERWAA', gender: 'FEMALE', guardian: 'Mrs. Dorcas Quansah', phone: '0244-702-331' },
          { name: 'BENTIL, EUNICE EFUA', gender: 'FEMALE', guardian: 'Mr. Robert Bentil', phone: '0552-419-820' },
          { name: 'DARKO, BELINDA AMA', gender: 'FEMALE', guardian: 'Mrs. Grace Darko', phone: '0207-663-509' },
          { name: 'NYARKO, COMFORT', gender: 'FEMALE', guardian: 'Mr. Felix Nyarko', phone: '0541-334-210' },
        ]
      : [
          { name: 'ADDO, SAMUEL KWAME', gender: isGirls ? 'FEMALE' : 'MALE', guardian: 'Mr. David Addo', phone: '0244-815-101' },
          { name: 'OWUSU, ABIGAIL AMA', gender: isBoys ? 'MALE' : 'FEMALE', guardian: 'Mrs. Sarah Owusu', phone: '0542-918-204' },
          { name: 'ASANTE, KELVIN', gender: isGirls ? 'FEMALE' : 'MALE', guardian: 'Mr. George Asante', phone: '0209-331-415' },
        ];

  const students: StudentProfile[] = sampleNames.map((entry, idx) => {
    const indexNumber =
      idx === 0
        ? primaryStudentIndex
        : `${code}/${progCode}/25/${String(idx + 1).padStart(3, '0')}`;
    const studentId = indexNumber.replace(/\//g, '-');
    const assignedHouse = houses.find((h) => h.gender === entry.gender) || houses[0];
    return {
      studentId,
      ownerUid: idx === 0 ? `${tenant.id}-student-uid` : `${tenant.id}-stu-${idx + 1}`,
      indexNumber,
      name: entry.name,
      gender: entry.gender,
      certificate: 'WASSCE (SHS)',
      programme: prog,
      session: 'REGULAR',
      dob: `2009-0${idx + 3}-14`,
      level: idx < 3 ? 100 : 200,
      className: `${idx < 3 ? '1' : '2'} ${prog}`,
      inSchool: true,
      residency: 'boarding',
      houseId: assignedHouse?.id,
      dormRoom: `Dorm ${String.fromCharCode(65 + (idx % 3))}-${idx + 2}`,
      guardianName: entry.guardian,
      guardianPhone: entry.phone,
      track: 'Single',
      photoUrl: STUDENT_PASSPORT_PHOTO,
      updatedAt: now,
    };
  });

  const lead = students[0];
  const sampleSubjects = [
    ['SHS1-MATH', 'MATHEMATICS', 34, 48, false],
    ['SHS1-ENGL', 'ENGLISH LANGUAGE', 31, 45, false],
    ['SHS1-SOCS', 'SOCIAL STUDIES', 33, 47, false],
    ['SHS1-GSCI', 'GENERAL SCIENCE', 32, 46, false],
    ['SHS1-CICT', 'CORE ICT', 35, 50, false],
    ['SHS1-PHYS', 'PHYSICS', 30, 44, true],
  ] as const;

  const enrollments: Enrollment[] = sampleSubjects.map(([subCode, title, ca, exam, underReview], i) => {
    const total = ca + exam;
    const { grade, gp } = calculateGradeInfo(total, 3);
    return {
      id: `${tenant.id}_enr_${i}`,
      studentId: lead.studentId,
      studentUid: lead.ownerUid,
      studentName: lead.name,
      indexNumber: lead.indexNumber,
      courseId: subCode,
      courseCode: subCode,
      courseTitle: title,
      credits: 3,
      academicYear: '2025/2026',
      level: 100,
      semester: 2,
      caScore: ca,
      examScore: exam,
      totalScore: total,
      grade,
      gradePoint: gp,
      underReview,
      status: 'graded',
      updatedAt: now,
    };
  });

  const ledger: LedgerEntry[] = [
    {
      id: `${lead.studentId}_led_01`,
      studentId: lead.studentId,
      studentUid: lead.ownerUid,
      date: '2026-01-18',
      level: 'Form 1',
      type: `${code} Semester 1 Prospectus & PTA Levy`,
      fees: 650,
      bill: 650,
      payment: 0,
      balance: 650,
      category: 'tuition',
      createdAt: now,
    },
    {
      id: `${lead.studentId}_led_02`,
      studentId: lead.studentId,
      studentUid: lead.ownerUid,
      date: '2026-01-24',
      level: 'Form 1',
      type: 'GCB Bank Fee Payment Receipt',
      fees: 0,
      bill: 0,
      payment: 500,
      balance: 150,
      category: 'tuition',
      createdAt: now,
    },
  ];

  const staff: StaffMember[] = [
    {
      id: `${tenant.id}_stf_1`,
      staffId: adminStaffId,
      name: `${houses[0]?.houseMaster || 'Mr. Kofi Boateng'}`,
      gender: 'MALE',
      email: tenant.adminEmail || `admin@${domain}`,
      phone: tenant.phone || '0312-000-100',
      department: 'Administration',
      roleTitle: isGirls ? 'Headmistress' : 'Headmaster',
      category: 'non-teaching',
      qualification: 'M.Ed Educational Administration',
      status: 'active',
      dateJoined: '2019-09-01',
      salaryGrade: 'Director II',
    },
    {
      id: `${tenant.id}_stf_2`,
      staffId: teacherStaffId,
      name: 'Mr. Emmanuel K. Osei',
      gender: 'MALE',
      email: `eosei@${domain}`,
      phone: '0244-550-211',
      department: 'Mathematics',
      roleTitle: 'HOD, Mathematics',
      category: 'teaching',
      qualification: 'M.Phil Mathematics Education',
      assignedClass: `1 ${prog}`,
      status: 'active',
      dateJoined: '2020-02-10',
      salaryGrade: 'Assistant Director II',
    },
    {
      id: `${tenant.id}_stf_3`,
      staffId: `${code}/FAC/EN/019`,
      name: 'Mrs. Hannah E. Mensah',
      gender: 'FEMALE',
      email: `hmensah@${domain}`,
      phone: '0548-221-903',
      department: 'Languages',
      roleTitle: 'English Language Teacher',
      category: 'teaching',
      qualification: 'B.A English Education',
      status: 'active',
      dateJoined: '2021-09-06',
      salaryGrade: 'Principal Superintendent',
    },
  ];

  const admissions: AdmissionApplication[] = [
    {
      id: `${tenant.id}_adm_1`,
      applicationNo: `${code}-ADM-2026-001`,
      applicantName: isGirls ? 'TETTEH, NAOMI' : 'BAAH, MICHAEL KOFI',
      gender: isGirls ? 'FEMALE' : 'MALE',
      dob: '2010-03-11',
      jhsAttended: `${tenant.town} Model JHS`,
      beceIndex: '0409112026011',
      beceAggregate: 12,
      programme: prog,
      learningAreaCode: progCode,
      residency: 'boarding',
      track: 'Single',
      guardianName: isGirls ? 'Mrs. Mary Tetteh' : 'Mr. Stephen Baah',
      guardianPhone: '0246-440-118',
      targetLevel: 100,
      status: 'admitted',
      remarks: 'CSSPS placement verified.',
      appliedAt: today,
    },
  ];

  const libraryBooks: LibraryBook[] = [
    {
      id: `${tenant.id}_lib_1`,
      isbn: '978-9988-1-4401-2',
      title: 'Core Mathematics for Senior High Schools (Book 1)',
      author: 'J. B. Ofosu & A. A. Hesse',
      category: 'Mathematics',
      courseCode: 'SHS1-MATH',
      shelf: 'A-01',
      totalCopies: 25,
      availableCopies: 23,
      publishedYear: 2023,
    },
    {
      id: `${tenant.id}_lib_2`,
      isbn: '978-9988-3-3104-6',
      title: 'New School Physics for Senior Secondary Schools',
      author: 'M. W. Anyakoha',
      category: 'Science',
      courseCode: 'SHS1-PHYS',
      shelf: 'S-02',
      totalCopies: 20,
      availableCopies: 18,
      publishedYear: 2023,
    },
  ];

  const assignments: Assignment[] = [
    {
      id: `${tenant.id}_asg_1`,
      courseId: 'SHS1-MATH',
      courseCode: 'SHS1-MATH',
      courseTitle: 'MATHEMATICS',
      title: `${code} Problem Set 1: Algebraic Expressions`,
      type: 'homework',
      instructions: 'Complete questions 1 to 10 in your exercise book and summarize your final answers below.',
      dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      maxScore: 20,
      academicYear: '2025/2026',
      semester: 2,
      createdBy: 'Mr. Emmanuel K. Osei',
      status: 'open',
      createdAt: now,
    },
  ];

  const disciplineRecords: DisciplineRecord[] = [
    {
      id: `${tenant.id}_disc_1`,
      studentId: lead.studentId,
      indexNumber: lead.indexNumber,
      studentName: lead.name,
      className: lead.className,
      date: today,
      category: 'Leadership',
      severity: 'commendation',
      summary: `Represented ${tenant.name} at the regional science and quiz rehearsal.`,
      actionTaken: 'Commendation logged in cumulative record.',
      guardianNotified: true,
      status: 'resolved',
      reportedBy: 'Mr. Emmanuel K. Osei',
      createdAt: now,
    },
  ];

  return {
    portalConfig: {
      ...INITIAL_PORTAL_CONFIG,
      updatedBy: tenant.adminEmail || `admin@${domain}`,
      updatedAt: now,
    },
    students,
    courses: INITIAL_COURSES.slice(0, 14).map((c) => ({ ...c, isMounted: true })),
    enrollments,
    ledger,
    liaisonSubmissions: [],
    assessments: [],
    ...baseSecurity,
    announcements: [
      {
        id: `${tenant.id}_ann_1`,
        title: `${tenant.name} — 2025/2026 Semester 2 Notice`,
        body: `Welcome to the official ${tenant.name} portal. Course registration, WAEC provisional transcripts, assignments, and boarding requests are active for this term.`,
        audience: 'all',
        priority: 'academic',
        pinned: true,
        publishedBy: `${code} Academic Office`,
        createdAt: now,
      },
    ],
    attendanceRecords: [
      {
        id: `${tenant.id}_att_1`,
        courseId: 'SHS1-MATH',
        courseCode: 'SHS1-MATH',
        studentId: lead.studentId,
        indexNumber: lead.indexNumber,
        studentName: lead.name,
        date: today,
        status: 'present',
        recordedBy: 'Mr. Emmanuel K. Osei',
        updatedAt: now,
      },
    ],
    auditLogs: [
      {
        id: `${tenant.id}_audit_1`,
        actor: 'Platform Super Admin',
        role: 'admin',
        action: 'Provisioned School Database',
        details: `Initialized isolated database ${tenant.databaseNamespace} with starter SHS records.`,
        createdAt: now,
      },
    ],
    stpRecords: [],
    promotions: [],
    staff,
    admissions,
    houses,
    exeats: [],
    libraryBooks,
    libraryLoans: [],
    disciplineRecords,
    assignments,
    assignmentSubmissions: [],
  };
}

export function loadSchoolRegistry(): SchoolTenant[] {
  try {
    const raw = window.localStorage.getItem(REGISTRY_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(REGISTRY_STORAGE_KEY, JSON.stringify(INITIAL_SCHOOL_TENANTS));
      return INITIAL_SCHOOL_TENANTS;
    }
    const parsed = JSON.parse(raw) as SchoolTenant[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_SCHOOL_TENANTS;
    }
    const { list, changed } = ensureTenantAccessCodes(parsed);
    if (changed) {
      window.localStorage.setItem(REGISTRY_STORAGE_KEY, JSON.stringify(list));
    }
    return list;
  } catch {
    return INITIAL_SCHOOL_TENANTS;
  }
}

export function saveSchoolRegistry(tenants: SchoolTenant[]): void {
  try {
    window.localStorage.setItem(REGISTRY_STORAGE_KEY, JSON.stringify(tenants));
  } catch {
    // Ignore storage quota errors
  }
}

export function getInitialActiveSchoolId(tenants: SchoolTenant[]): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code')?.trim();
    if (codeParam) {
      const codeMatch = findTenantByAccessCode(tenants, codeParam);
      if (codeMatch) return codeMatch.id;
    }
    const slugParam = params.get('school')?.trim().toLowerCase();
    if (slugParam) {
      const match = tenants.find((t) => t.slug === slugParam || t.id === slugParam);
      if (match) return match.id;
    }
    const saved = window.localStorage.getItem(ACTIVE_SCHOOL_KEY);
    if (saved && tenants.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore environment access issues
  }
  return tenants[0]?.id || DEFAULT_SCHOOL_ID;
}

export function persistActiveSchoolId(schoolId: string): void {
  try {
    window.localStorage.setItem(ACTIVE_SCHOOL_KEY, schoolId);
    const url = new URL(window.location.href);
    url.searchParams.set('school', schoolId);
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history API issues inside sandboxed iframes
  }
}

export function loadTenantDatabase(
  tenant: SchoolTenant,
  buildNatsDefault: () => PortalStoreState,
  parseLegacyNats: (raw: string | null) => PortalStoreState
): PortalStoreState {
  const key = getSchoolDbKey(tenant.id);
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      if (tenant.id === DEFAULT_SCHOOL_ID) {
        return parseLegacyNats(raw);
      }
      const fallback = buildTenantSeedState(tenant, 'starter', buildNatsDefault);
      const parsed = JSON.parse(raw) as Partial<PortalStoreState>;
      return {
        ...fallback,
        ...parsed,
        portalConfig: { ...fallback.portalConfig, ...(parsed.portalConfig || {}) },
      };
    }

    // One-time seamless migration for existing Nkroful database into isolated namespace
    if (tenant.id === DEFAULT_SCHOOL_ID) {
      const legacy = window.localStorage.getItem(LEGACY_NATS_STATE_KEY);
      const migrated = parseLegacyNats(legacy);
      window.localStorage.setItem(key, JSON.stringify(migrated));
      return migrated;
    }

    const seeded = buildTenantSeedState(tenant, 'starter', buildNatsDefault);
    window.localStorage.setItem(key, JSON.stringify(seeded));
    return seeded;
  } catch {
    return buildTenantSeedState(tenant, 'starter', buildNatsDefault);
  }
}

export function saveTenantDatabase(schoolId: string, state: PortalStoreState): void {
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(getSchoolDbKey(schoolId), serialized);
    if (schoolId === DEFAULT_SCHOOL_ID) {
      window.localStorage.setItem(LEGACY_NATS_STATE_KEY, serialized);
    }
  } catch {
    // Ignore quota errors
  }
}

export function deleteTenantDatabase(schoolId: string): void {
  try {
    window.localStorage.removeItem(getSchoolDbKey(schoolId));
  } catch {
    // Ignore
  }
}

export interface TenantMetricsSnapshot {
  students: number;
  alumni: number;
  staff: number;
  courses: number;
  pendingAdmissions: number;
  feesCollected: number;
  storageKb: number;
  initialized: boolean;
}

export function readTenantMetrics(schoolId: string, fallbackTenant?: SchoolTenant): TenantMetricsSnapshot {
  try {
    const raw =
      window.localStorage.getItem(getSchoolDbKey(schoolId)) ||
      (schoolId === DEFAULT_SCHOOL_ID ? window.localStorage.getItem(LEGACY_NATS_STATE_KEY) : null);
    if (!raw) {
      return {
        students: fallbackTenant?.studentCount ?? 0,
        alumni: 0,
        staff: fallbackTenant?.staffCount ?? 0,
        courses: fallbackTenant?.courseCount ?? 0,
        pendingAdmissions: 0,
        feesCollected: 0,
        storageKb: 0,
        initialized: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PortalStoreState>;
    const allStudents = Array.isArray(parsed.students) ? parsed.students : [];
    const activeStudents = allStudents.filter((s) => !s.isAlumni && s.inSchool).length;
    const alumni = allStudents.filter((s) => s.isAlumni).length;
    const staff = Array.isArray(parsed.staff) ? parsed.staff.length : 0;
    const courses = Array.isArray(parsed.courses) ? parsed.courses.length : 0;
    const pendingAdmissions = Array.isArray(parsed.admissions)
      ? parsed.admissions.filter((a) => a.status === 'pending' || a.status === 'shortlisted').length
      : 0;
    const feesCollected = Array.isArray(parsed.ledger)
      ? parsed.ledger.reduce((sum, l) => sum + (Number(l.payment) || 0), 0)
      : 0;
    return {
      students: activeStudents,
      alumni,
      staff,
      courses,
      pendingAdmissions,
      feesCollected,
      storageKb: Math.max(1, Math.round((raw.length * 2) / 1024)),
      initialized: true,
    };
  } catch {
    return {
      students: 0,
      alumni: 0,
      staff: 0,
      courses: 0,
      pendingAdmissions: 0,
      feesCollected: 0,
      storageKb: 0,
      initialized: false,
    };
  }
}

export interface TenantCredentialEntry {
  key: string;
  schoolId: string;
  role: 'admin' | 'teacher' | 'student';
  loginId: string;
  displayName: string;
  subtitle: string;
  email?: string;
  studentId?: string;
  programme?: string;
  level?: number;
  hasLogin: boolean;
  salt?: string;
  passwordHash?: string;
  algorithm?: 'PBKDF2-SHA256';
  updatedAt?: string;
  isDefaultAccount: boolean;
}

const ROLE_ORDER: Record<TenantCredentialEntry['role'], number> = {
  admin: 0,
  teacher: 1,
  student: 2,
};

export function buildTenantCredentialDirectory(
  tenant: SchoolTenant,
  state: PortalStoreState
): TenantCredentialEntry[] {
  const entries: TenantCredentialEntry[] = [];
  const seenStaffIds = new Set<string>();
  const staffById = new Map<string, StaffMember>();

  for (const member of state.staff || []) {
    if (member.staffId) {
      staffById.set(member.staffId.trim().toUpperCase(), member);
    }
  }

  for (const cred of state.staffCredentials || []) {
    const normId = cred.staffId.trim().toUpperCase();
    seenStaffIds.add(normId);
    const hr = staffById.get(normId);
    const subtitleParts = [
      hr?.roleTitle || (cred.role === 'admin' ? 'School Administrator' : 'Teaching Staff'),
      hr?.department,
      cred.email,
    ].filter(Boolean);
    entries.push({
      key: `staff:${normId}`,
      schoolId: tenant.id,
      role: cred.role,
      loginId: cred.staffId,
      displayName: cred.displayName || hr?.name || cred.staffId,
      subtitle: subtitleParts.join(' · '),
      email: cred.email || hr?.email,
      hasLogin: true,
      salt: cred.salt,
      passwordHash: cred.passwordHash,
      algorithm: cred.algorithm,
      updatedAt: cred.updatedAt,
      isDefaultAccount:
        normId === tenant.defaultAdminId.trim().toUpperCase() ||
        normId === tenant.defaultTeacherId.trim().toUpperCase(),
    });
  }

  for (const member of state.staff || []) {
    const normId = member.staffId.trim().toUpperCase();
    if (!normId || seenStaffIds.has(normId)) continue;
    seenStaffIds.add(normId);
    const looksAdmin =
      member.category === 'non-teaching' &&
      /head|registrar|bursar|admin|principal|accountant/i.test(
        `${member.roleTitle} ${member.department}`
      );
    const inferredRole: 'admin' | 'teacher' = looksAdmin ? 'admin' : 'teacher';
    const subtitleParts = [member.roleTitle, member.department, member.email].filter(Boolean);
    entries.push({
      key: `staff:${normId}`,
      schoolId: tenant.id,
      role: inferredRole,
      loginId: member.staffId,
      displayName: member.name,
      subtitle: subtitleParts.join(' · '),
      email: member.email,
      hasLogin: false,
      isDefaultAccount:
        normId === tenant.defaultAdminId.trim().toUpperCase() ||
        normId === tenant.defaultTeacherId.trim().toUpperCase(),
    });
  }

  const seenStudentIds = new Set<string>();
  const studentByIndex = new Map<string, StudentProfile>();
  for (const stu of state.students || []) {
    if (stu.indexNumber) {
      studentByIndex.set(stu.indexNumber.trim().toUpperCase(), stu);
    }
  }

  for (const cred of state.demoStudents || []) {
    const normIdx = cred.indexNumber.trim().toUpperCase();
    seenStudentIds.add(normIdx);
    const profile = studentByIndex.get(normIdx);
    const formNum = Math.max(1, Math.min(3, Math.floor((profile?.level || cred.level || 100) / 100)));
    const subtitleParts = [
      profile?.className || `Form ${formNum}`,
      profile?.programme || cred.programme,
      profile?.isAlumni ? 'Alumni' : null,
    ].filter(Boolean);
    entries.push({
      key: `student:${normIdx}`,
      schoolId: tenant.id,
      role: 'student',
      loginId: cred.indexNumber,
      displayName: profile?.name || cred.name,
      subtitle: subtitleParts.join(' · '),
      studentId: profile?.studentId || cred.studentId,
      programme: profile?.programme || cred.programme,
      level: profile?.level || cred.level,
      hasLogin: true,
      salt: cred.salt,
      passwordHash: cred.passwordHash,
      algorithm: cred.algorithm,
      updatedAt: cred.createdAt,
      isDefaultAccount: normIdx === tenant.defaultStudentId.trim().toUpperCase(),
    });
  }

  for (const stu of state.students || []) {
    const normIdx = stu.indexNumber.trim().toUpperCase();
    if (!normIdx || seenStudentIds.has(normIdx)) continue;
    seenStudentIds.add(normIdx);
    const formNum = Math.max(1, Math.min(3, Math.floor((stu.level || 100) / 100)));
    const subtitleParts = [
      stu.className || `Form ${formNum}`,
      stu.programme,
      stu.isAlumni ? 'Alumni' : null,
    ].filter(Boolean);
    entries.push({
      key: `student:${normIdx}`,
      schoolId: tenant.id,
      role: 'student',
      loginId: stu.indexNumber,
      displayName: stu.name,
      subtitle: subtitleParts.join(' · '),
      studentId: stu.studentId,
      programme: stu.programme,
      level: stu.level,
      hasLogin: false,
      isDefaultAccount: normIdx === tenant.defaultStudentId.trim().toUpperCase(),
    });
  }

  entries.sort((a, b) => {
    if (a.hasLogin !== b.hasLogin) return a.hasLogin ? -1 : 1;
    if (ROLE_ORDER[a.role] !== ROLE_ORDER[b.role]) {
      return ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
    }
    if (a.isDefaultAccount !== b.isDefaultAccount) return a.isDefaultAccount ? -1 : 1;
    return a.displayName.localeCompare(b.displayName);
  });

  return entries;
}

export function exportTenantBackup(tenant: SchoolTenant, state: PortalStoreState): void {
  const payload = {
    format: 'edusaas-tenant-backup-v1',
    exportedAt: new Date().toISOString(),
    tenant,
    database: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${tenant.slug}-database-backup.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// --- Firestore Cloud Multi-Tenant Isolation Layer ---

function splitStateIntoSlices(state: PortalStoreState): Record<TenantSliceId, unknown> {
  return {
    config: {
      portalConfig: state.portalConfig,
      announcements: state.announcements,
      auditLogs: state.auditLogs,
      promotions: state.promotions,
    },
    students: state.students,
    courses: state.courses,
    enrollments: state.enrollments,
    ledger: state.ledger,
    academics: {
      assessments: state.assessments,
      attendanceRecords: state.attendanceRecords,
      stpRecords: state.stpRecords,
      assignments: state.assignments,
      assignmentSubmissions: state.assignmentSubmissions,
    },
    operations: {
      staff: state.staff,
      admissions: state.admissions,
      houses: state.houses,
      exeats: state.exeats,
      libraryBooks: state.libraryBooks,
      libraryLoans: state.libraryLoans,
      disciplineRecords: state.disciplineRecords,
      liaisonSubmissions: state.liaisonSubmissions,
    },
    security: {
      usersList: state.usersList,
      staffWhitelist: state.staffWhitelist,
      staffCredentials: state.staffCredentials,
      demoStudents: state.demoStudents,
    },
  };
}

export async function pushSchoolToFirestore(
  tenant: SchoolTenant,
  state: PortalStoreState,
  actorEmail: string
): Promise<void> {
  const now = new Date().toISOString();
  const activeStudents = state.students.filter((s) => !s.isAlumni && s.inSchool).length;
  const tenantDoc = {
    id: tenant.id,
    code: tenant.code,
    accessCode: tenant.accessCode,
    accessCodeUpdatedAt: tenant.accessCodeUpdatedAt || tenant.updatedAt || now,
    name: tenant.name,
    shortName: tenant.shortName,
    slug: tenant.slug,
    region: tenant.region,
    town: tenant.town,
    schoolType: tenant.schoolType as SchoolType,
    motto: tenant.motto || '',
    primaryColor: tenant.primaryColor,
    accentColor: tenant.accentColor,
    logoUrl:
      tenant.logoUrl && tenant.logoUrl.length <= 180000 ? tenant.logoUrl : '',
    adminEmail: tenant.adminEmail,
    phone: tenant.phone || '',
    plan: tenant.plan as SchoolPlan,
    status: tenant.status as SchoolStatus,
    maxStudents: tenant.maxStudents,
    databaseNamespace: `schools/${tenant.id}`,
    defaultStudentId: tenant.defaultStudentId,
    defaultTeacherId: tenant.defaultTeacherId,
    defaultAdminId: tenant.defaultAdminId,
    studentCount: activeStudents,
    staffCount: state.staff.length,
    courseCount: state.courses.length,
    createdAt: tenant.createdAt,
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, 'schools', tenant.id), tenantDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `schools/${tenant.id}`);
  }

  const slices = splitStateIntoSlices(state);
  try {
    const batch = writeBatch(db);
    (Object.keys(slices) as TenantSliceId[]).forEach((sliceId) => {
      const ref = doc(db, 'schools', tenant.id, 'slices', sliceId);
      batch.set(ref, {
        schoolId: tenant.id,
        sliceId,
        payload: JSON.stringify(slices[sliceId]),
        updatedBy: actorEmail,
        updatedAt: now,
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `schools/${tenant.id}/slices`);
  }
}

export async function pullSchoolFromFirestore(
  schoolId: string
): Promise<Partial<PortalStoreState> | null> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'schools', schoolId, 'slices'),
        where('schoolId', '==', schoolId)
      )
    );
    if (snap.empty) return null;
    const rawSlices: Partial<Record<TenantSliceId, unknown>> = {};
    snap.forEach((d) => {
      const data = d.data() as { sliceId: TenantSliceId; payload: string };
      rawSlices[data.sliceId] = JSON.parse(data.payload);
    });
    const config = (rawSlices.config as Record<string, unknown>) || {};
    const academics = (rawSlices.academics as Record<string, unknown>) || {};
    const operations = (rawSlices.operations as Record<string, unknown>) || {};
    const security = (rawSlices.security as Record<string, unknown>) || {};
    return {
      ...(config as Partial<PortalStoreState>),
      ...(academics as Partial<PortalStoreState>),
      ...(operations as Partial<PortalStoreState>),
      ...(security as Partial<PortalStoreState>),
      ...(Array.isArray(rawSlices.students) ? { students: rawSlices.students } : {}),
      ...(Array.isArray(rawSlices.courses) ? { courses: rawSlices.courses } : {}),
      ...(Array.isArray(rawSlices.enrollments) ? { enrollments: rawSlices.enrollments } : {}),
      ...(Array.isArray(rawSlices.ledger) ? { ledger: rawSlices.ledger } : {}),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `schools/${schoolId}/slices`);
  }
}

export async function pullSchoolRegistryFromFirestore(
  userEmail: string
): Promise<SchoolTenant[]> {
  try {
    const colRef = collection(db, 'schools');
    const q = isSuperAdminEmail(userEmail)
      ? colRef
      : query(colRef, where('adminEmail', '==', userEmail));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SchoolTenant);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'schools');
  }
}

export async function deleteSchoolFromFirestore(schoolId: string): Promise<void> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'schools', schoolId, 'slices'),
        where('schoolId', '==', schoolId)
      )
    );
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'schools', schoolId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `schools/${schoolId}`);
  }
}
