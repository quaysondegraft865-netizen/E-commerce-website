import { LEARNING_AREAS } from '../data/learningAreas';

export interface ProgrammeDefinition {
  programme: string;
  classCode: string;
  courseCode: string;
  classLabel: string;
}

export const PROGRAMME_CATALOG: ProgrammeDefinition[] = [
  ...LEARNING_AREAS.map((area) => ({
    programme: area.name,
    classCode: 'NATS',
    courseCode: area.courseCode,
    classLabel: area.name,
  })),
  {
    programme: 'APPLIED TECHNOLOGY',
    classCode: 'NATS',
    courseCode: 'APT',
    classLabel: 'Applied Technology (General)',
  },
  {
    programme: 'GENERAL AGRICULTURE',
    classCode: 'NATS',
    courseCode: 'AGR',
    classLabel: 'General Agriculture (General)',
  },
  {
    programme: 'GENERAL ARTS',
    classCode: 'NATS',
    courseCode: 'ART',
    classLabel: 'General Arts (General)',
  },
  {
    programme: 'HOME ECONOMICS',
    classCode: 'NATS',
    courseCode: 'HEC',
    classLabel: 'Home Economics (General)',
  },
  {
    programme: 'GENERAL SCIENCE',
    classCode: 'NATS',
    courseCode: 'SCI',
    classLabel: 'General Science (General)',
  },
  {
    programme: 'VISUAL & PERFORMING ARTS',
    classCode: 'NATS',
    courseCode: 'VPA',
    classLabel: 'Visual & Performing Arts (General)',
  },
];

// Pre-computed PBKDF2-SHA256 (100,000 iterations, 16-byte salt) digests for initial seeded demo accounts
export const SEEDED_CREDENTIAL_HASHES = {
  admin: {
    salt: '1590f335b592a7d343f1f7111569158c',
    passwordHash:
      '252d8d433f07eefb04a2e3dd17e4723640b13e65cb0f7590dc93158b121cb99f',
  },
  teacher: {
    salt: 'c08705d611cb6ffa76595f92e47ca91e',
    passwordHash:
      '739397209101f1a14e935f80577ef0c6e805e8143e7b20fe3cd64070182e09f3',
  },
  student: {
    salt: '112e03da71c4b4b53be297574b5be139',
    passwordHash:
      '6d8030e1ebdfce9b706905a48ccd3ad63cba1b982f55639ee0e42157e9c2d446',
  },
} as const;

const PBKDF2_ITERATIONS = 100000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^a-fA-F0-9]/g, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function hashPassword(
  password: string,
  saltHex?: string
): Promise<{
  salt: string;
  passwordHash: string;
  algorithm: 'PBKDF2-SHA256';
}> {
  const salt = saltHex || generateSaltHex(16);
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const saltBytes = hexToBytes(salt);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return {
    salt,
    passwordHash: bytesToHex(new Uint8Array(derivedBits)),
    algorithm: 'PBKDF2-SHA256',
  };
}

export async function verifyPassword(
  candidatePassword: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  if (!candidatePassword || !saltHex || !expectedHashHex) return false;
  try {
    const { passwordHash } = await hashPassword(candidatePassword, saltHex);
    if (passwordHash.length !== expectedHashHex.length) return false;
    let diff = 0;
    for (let i = 0; i < passwordHash.length; i++) {
      diff |= passwordHash.charCodeAt(i) ^ expectedHashHex.charCodeAt(i);
    }
    return diff === 0;
  } catch {
    return false;
  }
}

export function formatHashPreview(salt: string, passwordHash: string): string {
  return `pbkdf2-sha256$100k$${salt.slice(0, 8)}...$${passwordHash.slice(0, 12)}...`;
}

function resolveClassAndCourseCodes(programme: string): {
  classCode: string;
  courseCode: string;
} {
  const normalized = programme.trim().toUpperCase();
  const learningArea = LEARNING_AREAS.find(
    (a) => a.name.toUpperCase() === normalized
  );
  if (learningArea) {
    return { classCode: 'NATS', courseCode: learningArea.courseCode };
  }

  const exact = PROGRAMME_CATALOG.find((p) => p.programme === normalized);
  if (exact) {
    return { classCode: 'NATS', courseCode: exact.courseCode };
  }

  const words = normalized
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0 && w !== 'AND' && w !== 'OF' && w !== 'IN');

  const lastWord = words[words.length - 1] || 'GEN';
  const courseCode =
    words.length >= 3
      ? `${words[0][0]}${words[1][0]}${lastWord[0]}`
      : lastWord.slice(0, 3).padEnd(3, 'S');

  return { classCode: 'NATS', courseCode };
}

export function generateStudentIndexNumber({
  programme,
  level,
  activeAcademicYear,
  existingIndexNumbers,
  courseCodeOverride,
}: {
  programme: string;
  level: number;
  activeAcademicYear: string;
  existingIndexNumbers: string[];
  courseCodeOverride?: string;
}): string {
  const { classCode, courseCode } = resolveClassAndCourseCodes(programme);
  const resolvedCourseCode = (courseCodeOverride || courseCode).toUpperCase();

  // Extract 2-digit current academic year start (e.g. "2026/2027" -> 26)
  const yearMatch = activeAcademicYear.match(/(\d{4})/);
  const activeStartShort = yearMatch ? Number(yearMatch[1].slice(2, 4)) : 26;
  const levelOffset = Math.max(0, Math.floor((Number(level) || 100) / 100) - 1);
  const cohortYear = String(Math.max(10, activeStartShort - levelOffset)).padStart(
    2,
    '0'
  );

  const prefix = `${classCode}/${resolvedCourseCode}/${cohortYear}/`;
  let maxSeq = 0;

  for (const existing of existingIndexNumbers) {
    const upper = existing.trim().toUpperCase();
    if (upper.startsWith(prefix)) {
      const seqPart = Number(upper.slice(prefix.length));
      if (!Number.isNaN(seqPart) && seqPart > maxSeq) {
        maxSeq = seqPart;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `${prefix}${nextSeq}`;
}

export function generateClassCoursePassword(indexNumber: string): string {
  const parts = indexNumber.trim().toUpperCase().split('/');
  const prefixCode = (parts[0] || 'NATS').slice(0, 4);
  const courseCode = (parts[1] || 'GEN').slice(0, 4);
  const yearCode = (parts[2] || '26').slice(0, 2);

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBytes = new Uint8Array(4);
  crypto.getRandomValues(randomBytes);
  const suffix = Array.from(randomBytes)
    .map((b) => alphabet[b % alphabet.length])
    .join('');

  return `${prefixCode}-${courseCode}${yearCode}-${suffix}`;
}

export function generateStaffTemporaryPassword(
  staffId: string,
  role: 'admin' | 'teacher'
): string {
  const parts = staffId.trim().toUpperCase().split('/');
  const prefixCode = (parts[0] || 'SCH').replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'SCH';
  const roleTag = role === 'admin' ? 'ADM' : 'TCH';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBytes = new Uint8Array(6);
  crypto.getRandomValues(randomBytes);
  const suffix = Array.from(randomBytes)
    .map((b) => alphabet[b % alphabet.length])
    .join('');
  return `${prefixCode}-${roleTag}-${suffix}`;
}

