import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Announcement,
  AuditLogEntry,
  Course,
  Enrollment,
  LedgerEntry,
  PortalConfig,
  StudentProfile,
} from '../types';
import { buildShsInitialCourses } from './learningAreas';

export const STUDENT_PASSPORT_PHOTO = '/src/assets/images/student_passport_photo_1796865042707.jpg';
export const LECTURER_AVATAR_PHOTO = '/src/assets/images/lecturer_avatar_photo_1796865042471.jpg';
export const ADMIN_AVATAR_PHOTO = '/src/assets/images/admin_avatar_photo_1796865043193.jpg';

export const DEFAULT_STUDENT_ID = 'NATS-APT1-25-001';
export const DEFAULT_STUDENT_INDEX = 'NATS/APT1/25/001';

export interface WaecGradeResult {
  grade: string;
  pointPerCredit: number;
  gp: number;
  waecValue: number;
  interpretation: string;
}

export function calculateGradeInfo(
  totalScore: number,
  _credits = 1
): WaecGradeResult {
  const score = Math.round(Number(totalScore) || 0);
  if (score >= 75) {
    return {
      grade: 'A1',
      pointPerCredit: 1,
      gp: 1,
      waecValue: 1,
      interpretation: 'Excellent',
    };
  }
  if (score >= 70) {
    return {
      grade: 'B2',
      pointPerCredit: 2,
      gp: 2,
      waecValue: 2,
      interpretation: 'Very Good',
    };
  }
  if (score >= 65) {
    return {
      grade: 'B3',
      pointPerCredit: 3,
      gp: 3,
      waecValue: 3,
      interpretation: 'Good',
    };
  }
  if (score >= 60) {
    return {
      grade: 'C4',
      pointPerCredit: 4,
      gp: 4,
      waecValue: 4,
      interpretation: 'Credit',
    };
  }
  if (score >= 55) {
    return {
      grade: 'C5',
      pointPerCredit: 5,
      gp: 5,
      waecValue: 5,
      interpretation: 'Credit',
    };
  }
  if (score >= 50) {
    return {
      grade: 'C6',
      pointPerCredit: 6,
      gp: 6,
      waecValue: 6,
      interpretation: 'Credit',
    };
  }
  if (score >= 45) {
    return {
      grade: 'D7',
      pointPerCredit: 7,
      gp: 7,
      waecValue: 7,
      interpretation: 'Pass',
    };
  }
  if (score >= 40) {
    return {
      grade: 'E8',
      pointPerCredit: 8,
      gp: 8,
      waecValue: 8,
      interpretation: 'Pass',
    };
  }
  return {
    grade: 'F9',
    pointPerCredit: 9,
    gp: 9,
    waecValue: 9,
    interpretation: 'Fail',
  };
}

export function getClassification(aggregate: number): string {
  if (aggregate <= 12) return 'Distinction';
  if (aggregate <= 20) return 'Very Good';
  if (aggregate <= 28) return 'Credit Pass';
  if (aggregate <= 36) return 'Pass Standing';
  return 'Needs Support';
}

export function calculateWaecAggregate(
  items: { totalScore?: number; grade?: string }[]
): {
  aggregate: number;
  subjectCount: number;
  usedCount: number;
  averageScore: number;
  creditsCount: number;
  passesCount: number;
  standing: string;
} {
  if (items.length === 0) {
    return {
      aggregate: 0,
      subjectCount: 0,
      usedCount: 0,
      averageScore: 0,
      creditsCount: 0,
      passesCount: 0,
      standing: 'Pending',
    };
  }

  const scored = items.map((item) => {
    const score = Number(item.totalScore) || 0;
    const info = calculateGradeInfo(score, 1);
    return { score, val: info.waecValue };
  });

  const sortedVals = scored.map((s) => s.val).sort((a, b) => a - b);
  const bestSix = sortedVals.slice(0, 6);
  const aggregate = bestSix.reduce((sum, v) => sum + v, 0);
  const totalScoreSum = scored.reduce((sum, s) => sum + s.score, 0);
  const averageScore = totalScoreSum / scored.length;
  const creditsCount = scored.filter((s) => s.val <= 6).length;
  const passesCount = scored.filter((s) => s.val <= 8).length;

  const normalizedForStanding =
    bestSix.length > 0 && bestSix.length < 6
      ? Math.round((aggregate / bestSix.length) * 6)
      : aggregate;

  return {
    aggregate,
    subjectCount: scored.length,
    usedCount: bestSix.length,
    averageScore,
    creditsCount,
    passesCount,
    standing: getClassification(normalizedForStanding),
  };
}

export const INITIAL_PORTAL_CONFIG: PortalConfig = {
  sessionOpen: true,
  registrationOpen: true,
  assessmentOpen: false,
  activeAcademicYear: '2026/2027',
  activeSemester: 1,
  updatedBy: 'system',
};

export function buildDefaultStudent(ownerUid: string): StudentProfile {
  return {
    studentId: DEFAULT_STUDENT_ID,
    ownerUid,
    indexNumber: DEFAULT_STUDENT_INDEX,
    name: 'ACKAH CLINTON',
    gender: 'MALE',
    certificate: 'WASSCE / SHS',
    programme: 'APPLIED TECHNOLOGY 1',
    className: '2 APPLIED TECH 1',
    session: 'REGULAR',
    gradYear: '2028-09-01',
    dob: '15-05-2009',
    level: 200,
    inSchool: true,
    photoUrl: STUDENT_PASSPORT_PHOTO,
  };
}

export const INITIAL_COURSES: Course[] = buildShsInitialCourses();

export function buildInitialEnrollments(
  studentUid: string
): Omit<Enrollment, 'id' | 'updatedAt'>[] {
  const makeEntry = (
    courseCode: string,
    courseTitle: string,
    credits: number,
    academicYear: string,
    level: number,
    semester: number,
    caScore: number,
    examScore: number,
    underReview = false
  ): Omit<Enrollment, 'id' | 'updatedAt'> => {
    const totalScore = caScore + examScore;
    const { grade, gp } = calculateGradeInfo(totalScore, credits);
    return {
      studentId: DEFAULT_STUDENT_ID,
      studentUid,
      studentName: 'ACKAH CLINTON',
      indexNumber: DEFAULT_STUDENT_INDEX,
      courseId: courseCode,
      courseCode,
      courseTitle,
      credits,
      academicYear,
      level,
      semester,
      caScore,
      examScore,
      totalScore,
      grade,
      gradePoint: gp,
      underReview,
      status: 'graded',
    };
  };

  return [
    // Form 1 (2025/2026) — Applied Technology 1 Subject Combination
    makeEntry('SHS1-MATH', 'MATHEMATICS', 3, '2025/2026', 100, 2, 32, 46),
    makeEntry('SHS1-ENGL', 'ENGLISH LANGUAGE', 3, '2025/2026', 100, 2, 30, 44),
    makeEntry('SHS1-SOCS', 'SOCIAL STUDIES', 3, '2025/2026', 100, 2, 31, 45),
    makeEntry('SHS1-GSCI', 'GENERAL SCIENCE', 3, '2025/2026', 100, 2, 29, 43),
    makeEntry('SHS1-CPEH', 'CORE PEH', 3, '2025/2026', 100, 2, 34, 46),
    makeEntry('SHS1-CICT', 'CORE ICT', 3, '2025/2026', 100, 2, 33, 47),
    makeEntry('SHS1-AGSC', 'AGRICULTURAL SCIENCE', 3, '2025/2026', 100, 2, 31, 42),
    makeEntry('SHS1-DCT', 'DESIGN AND COMMUNICATION TECHNOLOGY', 4, '2025/2026', 100, 2, 35, 49),
    makeEntry('SHS1-PHYS', 'PHYSICS', 4, '2025/2026', 100, 2, 28, 40),
    makeEntry('SHS1-ADDM', 'ADD MATHEMATICS', 4, '2025/2026', 100, 2, 27, 39),
    makeEntry('SHS1-AMW', 'AUTOMOBILE AND METAL WORK', 4, '2025/2026', 100, 2, 36, 48, true),
    makeEntry('SHS1-COMP', 'COMPUTING', 4, '2025/2026', 100, 2, 34, 46, true),

    // Form 2 (2026/2027 Semester 1) — Applied Technology 1 Subject Combination
    makeEntry('SHS2-MATH', 'MATHEMATICS', 3, '2026/2027', 200, 1, 31, 45),
    makeEntry('SHS2-ENGL', 'ENGLISH LANGUAGE', 3, '2026/2027', 200, 1, 29, 43),
    makeEntry('SHS2-SOCS', 'SOCIAL STUDIES', 3, '2026/2027', 200, 1, 32, 46),
    makeEntry('SHS2-GSCI', 'GENERAL SCIENCE', 3, '2026/2027', 200, 1, 30, 42),
    makeEntry('SHS2-DCT', 'DESIGN AND COMMUNICATION TECHNOLOGY', 4, '2026/2027', 200, 1, 36, 50),
    makeEntry('SHS2-PHYS', 'PHYSICS', 4, '2026/2027', 200, 1, 28, 41),
    makeEntry('SHS2-ADDM', 'ADD MATHEMATICS', 4, '2026/2027', 200, 1, 26, 38),
    makeEntry('SHS2-AMW', 'AUTOMOBILE AND METAL WORK', 4, '2026/2027', 200, 1, 37, 49),
  ];
}

export function buildInitialLedger(
  studentUid: string
): Omit<LedgerEntry, 'id' | 'createdAt'>[] {
  return [
    {
      studentId: DEFAULT_STUDENT_ID,
      studentUid,
      date: '30-09-2026',
      level: 'Form 2',
      type: 'SHS School Fees & PTA',
      fees: 1200,
      bill: 1200,
      payment: 0,
      balance: 1200,
      category: 'tuition',
    },
    {
      studentId: DEFAULT_STUDENT_ID,
      studentUid,
      date: '02-06-2026',
      level: 'Form 1',
      type: 'SHS School Fees & PTA',
      fees: 1150,
      bill: 1150,
      payment: 1150,
      balance: 0,
      category: 'tuition',
    },
  ];
}

let seedingPromise: Promise<void> | null = null;

export async function ensureSeededDatabase(
  uid: string,
  email: string,
  displayName: string
): Promise<void> {
  if (seedingPromise) return seedingPromise;
  seedingPromise = (async () => {
    try {
      const configRef = doc(db, 'portalConfig', 'global');
      const configSnap = await getDoc(configRef);
      if (configSnap.exists()) {
        return;
      }
      const batch1 = writeBatch(db);
      batch1.set(configRef, {
        ...INITIAL_PORTAL_CONFIG,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });

      const studentRef = doc(db, 'students', DEFAULT_STUDENT_ID);
      batch1.set(studentRef, {
        ...buildDefaultStudent(uid),
        updatedAt: serverTimestamp(),
      });

      for (const course of INITIAL_COURSES) {
        const { id: courseDocId, ...courseFields } = course;
        const courseRef = doc(db, 'courses', courseDocId);
        batch1.set(courseRef, {
          ...courseFields,
          updatedAt: serverTimestamp(),
        });
      }

      await batch1.commit();

      const batch2 = writeBatch(db);
      const enrollments = buildInitialEnrollments(uid);
      enrollments.forEach((enr, idx) => {
        const enrRef = doc(db, 'enrollments', `${DEFAULT_STUDENT_ID}_${enr.courseId}_${idx}`);
        batch2.set(enrRef, {
          ...enr,
          updatedAt: serverTimestamp(),
        });
      });

      const ledgerEntries = buildInitialLedger(uid);
      ledgerEntries.forEach((entry, idx) => {
        const ledRef = doc(
          db,
          'ledger',
          `${DEFAULT_STUDENT_ID}_led_${String(idx).padStart(2, '0')}`
        );
        batch2.set(ledRef, {
          ...entry,
          createdAt: serverTimestamp(),
        });
      });

      await batch2.commit();
    } catch (error) {
      seedingPromise = null;
      handleFirestoreError(error, OperationType.WRITE, 'portalConfig/global');
    }
  })();
  return seedingPromise;
}

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann_welcome_2026',
    title: '2026/2027 Semester 1 Subject Registration & STP Notice',
    body: 'Form 1, Form 2, and Form 3 students are advised to verify their Learning Area subject combinations (Core, Compulsory Electives & Elective Options) and check their class timetables.',
    audience: 'all',
    priority: 'academic',
    pinned: true,
    publishedBy: 'Academic Affairs · Nkroful Agric Technical SHS',
    createdAt: '2026-09-28T09:00:00.000Z',
  },
  {
    id: 'ann_liaison_2026',
    title: 'Applied Technology & Agric Practical Fieldwork Letters Open',
    body: 'Form 2 and Form 3 practical attachment and fieldwork letters are now available through the School Liaison & Practicals section.',
    audience: 'student',
    priority: 'normal',
    pinned: false,
    publishedBy: 'Academic & Practicals Office',
    createdAt: '2026-10-02T11:30:00.000Z',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'audit_seed_01',
    actor: 'NATS/REG/ADM/001',
    role: 'admin',
    action: 'Academic Session Activated',
    details: 'Opened Academic Session 2026/2027 (Semester 1) for Form 1, Form 2 & Form 3.',
    createdAt: '2026-09-28T08:45:00.000Z',
  },
];

export const INITIAL_ALUMNI_STUDENTS: StudentProfile[] = [
  {
    studentId: 'NATS-AGR1-24-012',
    ownerUid: 'alumni-nats-agr1-24-012',
    indexNumber: 'NATS/AGR1/24/012',
    name: 'MENSAH EMMANUEL KOFI',
    gender: 'MALE',
    certificate: 'WASSCE / SHS',
    programme: 'AGRICULTURE 1',
    className: '3 AGRIC 1 (2024)',
    session: 'REGULAR',
    gradYear: '2024-09-01',
    level: 300,
    inSchool: false,
    isAlumni: true,
    alumniYear: '2024',
    alumniStatus: 'higher-edu',
    alumniContact: '+233 24 412 8890',
    alumniNotes: 'BSc Agriculture · KNUST Kumasi',
    photoUrl: STUDENT_PASSPORT_PHOTO,
  },
  {
    studentId: 'NATS-APT1-24-031',
    ownerUid: 'alumni-nats-apt1-24-031',
    indexNumber: 'NATS/APT1/24/031',
    name: 'QUAICOE PRISCILLA ABA',
    gender: 'FEMALE',
    certificate: 'WASSCE / SHS',
    programme: 'APPLIED TECHNOLOGY 1',
    className: '3 APPLIED TECH 1 (2024)',
    session: 'REGULAR',
    gradYear: '2024-09-01',
    level: 300,
    inSchool: false,
    isAlumni: true,
    alumniYear: '2024',
    alumniStatus: 'employed',
    alumniContact: '+233 55 819 3304',
    alumniNotes: 'Mechanical Engineering Technician · Takoradi Port Workshop',
    photoUrl: STUDENT_PASSPORT_PHOTO,
  },
  {
    studentId: 'NATS-BUS-25-019',
    ownerUid: 'alumni-nats-bus-25-019',
    indexNumber: 'NATS/BUS/25/019',
    name: 'ARTHUR BERNARD KWEKU',
    gender: 'MALE',
    certificate: 'WASSCE / SHS',
    programme: 'BUSINESS',
    className: '3 BUSINESS (2025)',
    session: 'REGULAR',
    gradYear: '2025-09-01',
    level: 300,
    inSchool: false,
    isAlumni: true,
    alumniYear: '2025',
    alumniStatus: 'higher-edu',
    alumniContact: '+233 20 944 1270',
    alumniNotes: 'BCom Accounting · University of Cape Coast',
    photoUrl: STUDENT_PASSPORT_PHOTO,
  },
  {
    studentId: 'NATS-HEC1-25-008',
    ownerUid: 'alumni-nats-hec1-25-008',
    indexNumber: 'NATS/HEC1/25/008',
    name: 'ACKAH COMFORT MAAME',
    gender: 'FEMALE',
    certificate: 'WASSCE / SHS',
    programme: 'HOME ECONOMICS 1',
    className: '3 HOME ECONS 1 (2025)',
    session: 'REGULAR',
    gradYear: '2025-09-01',
    level: 300,
    inSchool: false,
    isAlumni: true,
    alumniYear: '2025',
    alumniStatus: 'entrepreneur',
    alumniContact: '+233 27 603 5519',
    alumniNotes: 'Founder · Nzema Hospitality & Catering Services',
    photoUrl: STUDENT_PASSPORT_PHOTO,
  },
];
