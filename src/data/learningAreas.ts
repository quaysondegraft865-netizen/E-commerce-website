import { Course } from '../types';

export type ProgrammeGroup =
  | 'AGRICULTURE'
  | 'APPLIED TECHNOLOGY'
  | 'BUSINESS'
  | 'GENERAL ARTS'
  | 'GENERAL SCIENCE'
  | 'HOME ECONOMICS'
  | 'VISUAL & PERFORMING ARTS';

export interface LearningAreaDefinition {
  id: string;
  name: string;
  courseCode: string;
  programmeGroup: ProgrammeGroup;
  coreSubjects: string[];
  compulsoryElectives: string[];
  electiveOptions: string[];
  mappedClasses: string[];
}

export const LEARNING_AREAS: LearningAreaDefinition[] = [
  {
    id: 'agriculture-1',
    name: 'AGRICULTURE 1',
    courseCode: 'AGR1',
    programmeGroup: 'AGRICULTURE',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
    ],
    compulsoryElectives: ['Agriculture', 'Chemistry', 'Physics'],
    electiveOptions: ['Add Mathematics', 'Computing'],
    mappedClasses: ['2 AGRIC 1', '3 AGRIC'],
  },
  {
    id: 'agriculture-2',
    name: 'AGRICULTURE 2',
    courseCode: 'AGR2',
    programmeGroup: 'AGRICULTURE',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'General Science',
      'English Language',
      'Core PEH',
      'Core ICT',
    ],
    compulsoryElectives: ['Agriculture', 'Chemistry', 'Physics'],
    electiveOptions: ['Add Mathematics', 'Elective PEH / Economics'],
    mappedClasses: ['2 AGRIC 2'],
  },
  {
    id: 'applied-technology-1',
    name: 'APPLIED TECHNOLOGY 1',
    courseCode: 'APT1',
    programmeGroup: 'APPLIED TECHNOLOGY',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Design and Communication Technology',
      'Physics',
      'Add Mathematics',
    ],
    electiveOptions: ['Automobile and Metal Work', 'Computing'],
    mappedClasses: ['2 APPLIED TECH 1', '3 APPLIED TECH'],
  },
  {
    id: 'applied-technology-2',
    name: 'APPLIED TECHNOLOGY 2',
    courseCode: 'APT2',
    programmeGroup: 'APPLIED TECHNOLOGY',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Design and Communication Technology',
      'Physics',
      'Add Mathematics',
    ],
    electiveOptions: ['Electrical and Electronics Technology', 'Computing'],
    mappedClasses: ['2 APPLIED TECH 2'],
  },
  {
    id: 'business',
    name: 'BUSINESS',
    courseCode: 'BUS',
    programmeGroup: 'BUSINESS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Business Management', 'Accounting', 'Economics'],
    electiveOptions: ['Computing', 'Add Mathematics'],
    mappedClasses: ['2 BUSINESS', '3 BUSINESS'],
  },
  {
    id: 'general-arts-1',
    name: 'GENERAL ARTS 1',
    courseCode: 'ART1',
    programmeGroup: 'GENERAL ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Economics', 'Government', 'Geography'],
    electiveOptions: ['Add Mathematics', 'Computing'],
    mappedClasses: ['2 ARTS 1', '3 ARTS 1'],
  },
  {
    id: 'general-arts-2',
    name: 'GENERAL ARTS 2',
    courseCode: 'ART2',
    programmeGroup: 'GENERAL ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Economics', 'History', 'Nzema'],
    electiveOptions: ['Geography', 'Performing Arts'],
    mappedClasses: ['2 ARTS 2', '3 ARTS 2'],
  },
  {
    id: 'general-arts-3',
    name: 'GENERAL ARTS 3',
    courseCode: 'ART3',
    programmeGroup: 'GENERAL ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Economics', 'History', 'Literature-in-English'],
    electiveOptions: ['Music', 'French'],
    mappedClasses: ['2 ARTS 3', '3 ARTS 3'],
  },
  {
    id: 'general-arts-4',
    name: 'GENERAL ARTS 4',
    courseCode: 'ART4',
    programmeGroup: 'GENERAL ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Economics', 'History', 'Government'],
    electiveOptions: ['Business Management', 'Food and Nutrition'],
    mappedClasses: ['2 ARTS 4', '3 ARTS 4'],
  },
  {
    id: 'general-arts-5',
    name: 'GENERAL ARTS 5',
    courseCode: 'ART5',
    programmeGroup: 'GENERAL ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Economics', 'History', 'CRS'],
    electiveOptions: ['Business Management', 'Art and Design Studio'],
    mappedClasses: ['2 ARTS 5', '3 ARTS 5'],
  },
  {
    id: 'general-arts-6',
    name: 'GENERAL ARTS 6',
    courseCode: 'ART6',
    programmeGroup: 'GENERAL ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Music', 'Literature-in-English', 'French'],
    electiveOptions: ['CRS', 'Computing'],
    mappedClasses: ['2 ARTS 6', '3 ARTS 6'],
  },
  {
    id: 'general-arts-7',
    name: 'GENERAL ARTS 7',
    courseCode: 'ART7',
    programmeGroup: 'GENERAL ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: ['Nzema', 'CRS', 'Literature-in-English'],
    electiveOptions: ['French', 'Performing Arts'],
    mappedClasses: [],
  },
  {
    id: 'general-science-1',
    name: 'GENERAL SCIENCE 1',
    courseCode: 'SCI1',
    programmeGroup: 'GENERAL SCIENCE',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'Core PEH',
      'Agricultural Science',
      'Core ICT',
    ],
    compulsoryElectives: ['Biology', 'Chemistry', 'Physics'],
    electiveOptions: ['Add Mathematics', 'Computing'],
    mappedClasses: ['2 SCIENCE 1', '3 SCIENCE 1'],
  },
  {
    id: 'general-science-2',
    name: 'GENERAL SCIENCE 2',
    courseCode: 'SCI2',
    programmeGroup: 'GENERAL SCIENCE',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'Core PEH',
      'Agricultural Science',
      'Core ICT',
    ],
    compulsoryElectives: ['Biology', 'Chemistry', 'Physics'],
    electiveOptions: ['Add Mathematics', 'Geography'],
    mappedClasses: ['2 SCIENCE 2', '3 SCIENCE 2'],
  },
  {
    id: 'home-economics-1',
    name: 'HOME ECONOMICS 1',
    courseCode: 'HEC1',
    programmeGroup: 'HOME ECONOMICS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Management-in-Living',
      'Food and Nutrition',
      'Elective ICT',
    ],
    electiveOptions: ['French / Art and Design Studio', 'Biology / Chemistry'],
    mappedClasses: ['2 H/E 1', '3 H/E 1'],
  },
  {
    id: 'home-economics-2',
    name: 'HOME ECONOMICS 2',
    courseCode: 'HEC2',
    programmeGroup: 'HOME ECONOMICS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Management-in-Living',
      'Food and Nutrition',
      'Biology',
    ],
    electiveOptions: ['Art and Design Studio', 'Elective PEH'],
    mappedClasses: ['2 H/E 2', '3 H/E 2'],
  },
  {
    id: 'home-economics-3',
    name: 'HOME ECONOMICS 3',
    courseCode: 'HEC3',
    programmeGroup: 'HOME ECONOMICS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Management-in-Living',
      'Clothing & Textiles',
      'Art and Design Studio',
    ],
    electiveOptions: ['Business Management', 'Biology / Chemistry'],
    mappedClasses: ['2 H/E 3', '3 H/E 3'],
  },
  {
    id: 'home-economics-4',
    name: 'HOME ECONOMICS 4',
    courseCode: 'HEC4',
    programmeGroup: 'HOME ECONOMICS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Management-in-Living',
      'Clothing / Textiles',
      'Biology',
    ],
    electiveOptions: ['Art and Design Studio', 'Elective PEH'],
    mappedClasses: ['2 H/E 4', '3 H/E 4'],
  },
  {
    id: 'visual-performing-arts-1',
    name: 'VISUAL & PERFORMING ARTS 1',
    courseCode: 'VPA1',
    programmeGroup: 'VISUAL & PERFORMING ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Art and Design Foundation',
      'Arts and Design Studio',
      'Design and Communication Technology',
    ],
    electiveOptions: ['Computing', 'Add Mathematics / Performing Arts'],
    mappedClasses: ['2 VISUAL ARTS 1', '3 VISUAL ARTS'],
  },
  {
    id: 'visual-performing-arts-2',
    name: 'VISUAL & PERFORMING ARTS 2',
    courseCode: 'VPA2',
    programmeGroup: 'VISUAL & PERFORMING ARTS',
    coreSubjects: [
      'Mathematics',
      'Social Studies',
      'English Language',
      'General Science',
      'Core PEH',
      'Core ICT',
      'Agricultural Science',
    ],
    compulsoryElectives: [
      'Art and Design Foundation',
      'Arts and Design Studio',
      'Design and Communication Technology',
    ],
    electiveOptions: ['Performing Art', 'Elective PEH'],
    mappedClasses: ['2 VISUAL ARTS 2'],
  },
];

export const PROGRAMME_GROUPS: ProgrammeGroup[] = [
  'AGRICULTURE',
  'APPLIED TECHNOLOGY',
  'BUSINESS',
  'GENERAL ARTS',
  'GENERAL SCIENCE',
  'HOME ECONOMICS',
  'VISUAL & PERFORMING ARTS',
];

export function expandSlashSubjects(subjects: string[]): string[] {
  const expanded: string[] = [];
  for (const item of subjects) {
    if (item.includes('/')) {
      const parts = item
        .split('/')
        .map((p) => p.trim())
        .filter(Boolean);
      // Keep "Clothing / Textiles" intact as one subject, split true alternatives
      if (item.toUpperCase().includes('CLOTHING / TEXTILES')) {
        expanded.push('Clothing & Textiles');
      } else {
        expanded.push(...parts);
      }
    } else {
      expanded.push(item);
    }
  }
  return Array.from(new Set(expanded));
}

export function normalizeSubjectTitle(subject: string): string {
  const upper = subject.trim().toUpperCase().replace(/\s+/g, ' ');
  if (upper === 'ARTS AND DESIGN STUDIO') return 'ART AND DESIGN STUDIO';
  if (upper === 'PERFORMING ART') return 'PERFORMING ARTS';
  if (upper === 'CLOTHING / TEXTILES' || upper === 'CLOTHING &TEXTILES') {
    return 'CLOTHING & TEXTILES';
  }
  return upper;
}

export const ALL_LEARNING_AREA_SUBJECTS: string[] = Array.from(
  new Set(
    LEARNING_AREAS.flatMap((area) => [
      ...area.coreSubjects,
      ...area.compulsoryElectives,
      ...expandSlashSubjects(area.electiveOptions),
    ]).map(normalizeSubjectTitle)
  )
).sort();

export const SHS_FORMS = [100, 200, 300] as const;
export const KG_LEVELS = [1, 2] as const;
export const PRIMARY_LEVELS = [10, 20, 30, 40, 50, 60] as const;
export const JHS_LEVELS = [70, 80, 90] as const;
export const BASIC_LEVELS = [
  ...KG_LEVELS,
  ...PRIMARY_LEVELS,
  ...JHS_LEVELS,
] as const;
export const ALL_EDUCATION_LEVELS = [
  ...BASIC_LEVELS,
  ...SHS_FORMS,
] as const;

export const BASIC_SCHOOL_TYPES = [
  'KG - JHS (Basic School)',
  'KG - Primary',
  'Primary - JHS',
  'Junior High School (JHS)',
  'Kindergarten (KG)',
] as const;

export function isBasicSchoolType(schoolType?: string): boolean {
  if (!schoolType) return false;
  return (
    schoolType === 'KG - JHS (Basic School)' ||
    schoolType === 'KG - Primary' ||
    schoolType === 'Primary - JHS' ||
    schoolType === 'Junior High School (JHS)' ||
    schoolType === 'Kindergarten (KG)'
  );
}

export function getLevelsForSchoolType(schoolType?: string): number[] {
  switch (schoolType) {
    case 'KG - JHS (Basic School)':
      return [...BASIC_LEVELS];
    case 'KG - Primary':
      return [...KG_LEVELS, ...PRIMARY_LEVELS];
    case 'Primary - JHS':
      return [...PRIMARY_LEVELS, ...JHS_LEVELS];
    case 'Junior High School (JHS)':
      return [...JHS_LEVELS];
    case 'Kindergarten (KG)':
      return [...KG_LEVELS];
    default:
      return [...SHS_FORMS];
  }
}

export function getGraduationLevelForSchoolType(schoolType?: string): number {
  const levels = getLevelsForSchoolType(schoolType);
  return levels[levels.length - 1] ?? 300;
}

export function getStageLabel(level: number): 'KG' | 'Primary' | 'JHS' | 'SHS' {
  if (level <= 2) return 'KG';
  if (level <= 60) return 'Primary';
  if (level <= 90) return 'JHS';
  return 'SHS';
}

export function getNextLevel(level: number, schoolType?: string): number | null {
  const levels = getLevelsForSchoolType(schoolType);
  const idx = levels.indexOf(level);
  if (idx !== -1) {
    return idx < levels.length - 1 ? levels[idx + 1] : null;
  }
  const allIdx = (ALL_EDUCATION_LEVELS as readonly number[]).indexOf(level);
  if (allIdx !== -1 && allIdx < ALL_EDUCATION_LEVELS.length - 1) {
    const next = ALL_EDUCATION_LEVELS[allIdx + 1];
    return levels.includes(next) ? next : null;
  }
  return null;
}

export function getPrevLevel(level: number, schoolType?: string): number {
  const levels = getLevelsForSchoolType(schoolType);
  const idx = levels.indexOf(level);
  if (idx > 0) return levels[idx - 1];
  if (idx === 0) return levels[0];
  const allIdx = (ALL_EDUCATION_LEVELS as readonly number[]).indexOf(level);
  if (allIdx > 0) return ALL_EDUCATION_LEVELS[allIdx - 1];
  return level;
}

export function formatShsForm(level: number): string {
  if (level === 1) return 'KG 1';
  if (level === 2) return 'KG 2';
  if (level === 10) return 'Basic 1';
  if (level === 20) return 'Basic 2';
  if (level === 30) return 'Basic 3';
  if (level === 40) return 'Basic 4';
  if (level === 50) return 'Basic 5';
  if (level === 60) return 'Basic 6';
  if (level === 70) return 'JHS 1';
  if (level === 80) return 'JHS 2';
  if (level === 90) return 'JHS 3';
  if (level <= 100) return 'Form 1';
  if (level <= 200) return 'Form 2';
  return 'Form 3';
}

export function formatLevelShort(level: number): string {
  if (level === 1) return 'KG1';
  if (level === 2) return 'KG2';
  if (level === 10) return 'B1';
  if (level === 20) return 'B2';
  if (level === 30) return 'B3';
  if (level === 40) return 'B4';
  if (level === 50) return 'B5';
  if (level === 60) return 'B6';
  if (level === 70) return 'JHS1';
  if (level === 80) return 'JHS2';
  if (level === 90) return 'JHS3';
  if (level <= 100) return 'SHS1';
  if (level <= 200) return 'SHS2';
  return 'SHS3';
}

export function getTermLabel(schoolType?: string): 'Term' | 'Semester' {
  return isBasicSchoolType(schoolType) ? 'Term' : 'Semester';
}

export const KG_CURRICULUM_SUBJECTS: string[] = [
  'Language & Literacy',
  'Numeracy',
  'Our World & Our People',
  'Creative Arts',
  'Physical Development',
];

export const LOWER_PRIMARY_SUBJECTS: string[] = [
  'English Language',
  'Mathematics',
  'Science',
  'Ghanaian Language',
  'Our World & Our People',
  'History',
  'Creative Arts',
  'Religious & Moral Education',
  'Physical Education',
];

export const UPPER_PRIMARY_SUBJECTS: string[] = [
  'English Language',
  'Mathematics',
  'Science',
  'Ghanaian Language',
  'Computing',
  'Our World & Our People',
  'History',
  'Creative Arts',
  'Religious & Moral Education',
  'French',
  'Physical Education',
];

export const JHS_SUBJECTS: string[] = [
  'English Language',
  'Mathematics',
  'Integrated Science',
  'Social Studies',
  'Ghanaian Language',
  'Computing',
  'Career Technology',
  'Creative Arts & Design',
  'Religious & Moral Education',
  'French',
  'Physical & Health Education',
];

export function getSubjectsForBasicLevel(level: number): string[] {
  if (level <= 2) return KG_CURRICULUM_SUBJECTS;
  if (level <= 30) return LOWER_PRIMARY_SUBJECTS;
  if (level <= 60) return UPPER_PRIMARY_SUBJECTS;
  return JHS_SUBJECTS;
}

export function getBasicClassNamesForLevels(levels: number[]): string[] {
  return levels.map((lvl) => `${formatShsForm(lvl).toUpperCase()} A`);
}

export function getLearningAreaForClass(
  className?: string,
  programme?: string
): LearningAreaDefinition | undefined {
  if (className) {
    const normClass = className.trim().toUpperCase();
    const byMapped = LEARNING_AREAS.find((a) =>
      a.mappedClasses.some((c) => c.toUpperCase() === normClass)
    );
    if (byMapped) return byMapped;

    const byAreaName = LEARNING_AREAS.find(
      (a) => a.name.toUpperCase() === normClass
    );
    if (byAreaName) return byAreaName;
  }

  if (programme) {
    const normProg = programme.trim().toUpperCase();
    const exactName = LEARNING_AREAS.find(
      (a) => a.name.toUpperCase() === normProg
    );
    if (exactName) return exactName;

    const byGroup = LEARNING_AREAS.find(
      (a) =>
        normProg.includes(a.programmeGroup) ||
        (a.programmeGroup === 'AGRICULTURE' && normProg.includes('AGRIC')) ||
        (a.programmeGroup === 'VISUAL & PERFORMING ARTS' &&
          normProg.includes('VISUAL ARTS'))
    );
    if (byGroup) return byGroup;
  }

  return undefined;
}

const SUBJECT_CODE_MAP: Record<string, string> = {
  MATHEMATICS: 'MATH',
  'SOCIAL STUDIES': 'SOCS',
  'ENGLISH LANGUAGE': 'ENGL',
  'GENERAL SCIENCE': 'GSCI',
  'CORE PEH': 'CPEH',
  'CORE ICT': 'CICT',
  'AGRICULTURAL SCIENCE': 'AGSC',
  AGRICULTURE: 'AGRI',
  CHEMISTRY: 'CHEM',
  PHYSICS: 'PHYS',
  BIOLOGY: 'BIOL',
  'ADD MATHEMATICS': 'ADDM',
  COMPUTING: 'COMP',
  'ELECTIVE PEH': 'EPEH',
  ECONOMICS: 'ECON',
  'DESIGN AND COMMUNICATION TECHNOLOGY': 'DCT',
  'AUTOMOBILE AND METAL WORK': 'AMW',
  'ELECTRICAL AND ELECTRONICS TECHNOLOGY': 'EET',
  'BUSINESS MANAGEMENT': 'BMGT',
  ACCOUNTING: 'ACCT',
  GOVERNMENT: 'GOVT',
  GEOGRAPHY: 'GEOG',
  HISTORY: 'HIST',
  NZEMA: 'NZEM',
  'PERFORMING ARTS': 'PART',
  'LITERATURE-IN-ENGLISH': 'LITI',
  MUSIC: 'MUSC',
  FRENCH: 'FREN',
  'FOOD AND NUTRITION': 'FDNT',
  CRS: 'CRLS',
  'ART AND DESIGN STUDIO': 'ADST',
  'ART AND DESIGN FOUNDATION': 'ADFN',
  'MANAGEMENT-IN-LIVING': 'MLIV',
  'ELECTIVE ICT': 'EICT',
  'CLOTHING & TEXTILES': 'CLTX',
};

const CORE_SET = new Set([
  'MATHEMATICS',
  'SOCIAL STUDIES',
  'ENGLISH LANGUAGE',
  'GENERAL SCIENCE',
  'CORE PEH',
  'CORE ICT',
  'AGRICULTURAL SCIENCE',
]);

const LECTURERS_CYCLE = [
  { uid: 'lecturer-mensah', name: 'Mr. Kwame Mensah' },
  { uid: 'lecturer-appiah', name: 'Mrs. Grace Appiah' },
  { uid: 'lecturer-boateng', name: 'Mr. Emmanuel Boateng' },
  { uid: 'lecturer-ackah', name: 'Mr. Stephen Ackah' },
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const TIMES = [
  '07:30 - 09:00',
  '09:15 - 10:45',
  '11:00 - 12:30',
  '13:15 - 14:45',
];

export function getSubjectShortCode(subjectTitle: string): string {
  const normalized = normalizeSubjectTitle(subjectTitle);
  return (
    SUBJECT_CODE_MAP[normalized] ||
    normalized.replace(/[^A-Z0-9]/g, '').slice(0, 4)
  );
}

export function buildShsInitialCourses(): Course[] {
  const result: Course[] = [];
  const levels = [100, 200, 300] as const;

  levels.forEach((level) => {
    const formNum = Math.round(level / 100);
    ALL_LEARNING_AREA_SUBJECTS.forEach((subjectTitle, idx) => {
      const shortCode = getSubjectShortCode(subjectTitle);
      const code = `SHS${formNum}-${shortCode}`;
      const lecturer = LECTURERS_CYCLE[idx % LECTURERS_CYCLE.length];
      const day = DAYS[idx % DAYS.length];
      const time = TIMES[(idx + formNum) % TIMES.length];
      const isCore = CORE_SET.has(subjectTitle);

      const matchingAreas = LEARNING_AREAS.filter(
        (area) =>
          area.coreSubjects.some((s) => s.toUpperCase() === subjectTitle) ||
          area.compulsoryElectives.some((s) => s.toUpperCase() === subjectTitle) ||
          area.electiveOptions.some((s) => s.toUpperCase() === subjectTitle)
      ).map((area) => area.name);

      const isCompulsorySomewhere = LEARNING_AREAS.some((area) =>
        area.compulsoryElectives.some((s) => s.toUpperCase() === subjectTitle)
      );

      result.push({
        id: code,
        code,
        title: subjectTitle,
        credits: isCore ? 3 : 4,
        level,
        semester: 1,
        lecturerUid: lecturer.uid,
        lecturerName: lecturer.name,
        scheduleDay: day,
        scheduleTime: time,
        venue: `Form ${formNum} Block ${(idx % 4) + 1}`,
        examDate: `2026-11-${String(10 + (idx % 18)).padStart(2, '0')}`,
        examTime: idx % 2 === 0 ? '08:30' : '13:00',
        examVenue: 'Main Assembly Hall',
        outlineSummary: `Nkroful Agricultural SHS Form ${formNum} ${
          isCore ? 'Core' : 'Elective'
        } curriculum for ${subjectTitle} (STP continuous assessment & WASSCE preparation).`,
        isMounted: true,
        mountedAcademicYear: '2026/2027',
        learningAreas: matchingAreas,
        subjectCategory: isCore
          ? 'core'
          : isCompulsorySomewhere
          ? 'compulsory'
          : 'elective',
      });
    });
  });

  return result;
}

