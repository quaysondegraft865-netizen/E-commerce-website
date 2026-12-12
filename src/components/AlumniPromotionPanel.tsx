import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckSquare,
  Download,
  GraduationCap,
  History,
  Plus,
  RotateCcw,
  Save,
  Search,
  Square,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  formatShsForm,
  getGraduationLevelForSchoolType,
  getLevelsForSchoolType,
  getNextLevel,
  LEARNING_AREAS,
} from '../data/learningAreas';
import { STUDENT_PASSPORT_PHOTO } from '../data/seedData';
import {
  Enrollment,
  PortalConfig,
  PromotionRecord,
  StpScoreRecord,
  StudentProfile,
} from '../types';
import { downloadCsv } from '../utils/csvExport';

interface AlumniPromotionPanelProps {
  students: StudentProfile[];
  enrollments: Enrollment[];
  stpRecords: StpScoreRecord[];
  promotions: PromotionRecord[];
  portalConfig: PortalConfig;
  schoolType?: string;
  onPromoteStudents: (payload: {
    studentIds: string[];
    action: 'promote' | 'graduate' | 'retain' | 'revert';
    alumniYear?: string;
    academicYear?: string;
    className?: string;
  }) => void;
  onUpdateAlumniProfile: (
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
  onAddAlumniRecord: (alumni: Omit<StudentProfile, 'updatedAt'>) => void;
  onNotify: (message: string) => void;
}

const ALUMNI_STATUS_LABELS: Record<
  NonNullable<StudentProfile['alumniStatus']>,
  string
> = {
  completed: 'Completed SHS',
  'higher-edu': 'Higher Education',
  employed: 'Employed',
  entrepreneur: 'Entrepreneur / Trade',
};

export const AlumniPromotionPanel: React.FC<AlumniPromotionPanelProps> = ({
  students,
  enrollments,
  stpRecords,
  promotions,
  portalConfig,
  schoolType,
  onPromoteStudents,
  onUpdateAlumniProfile,
  onAddAlumniRecord,
  onNotify,
}) => {
  const schoolLevels = useMemo(() => getLevelsForSchoolType(schoolType), [schoolType]);
  const gradLevel = useMemo(
    () => getGraduationLevelForSchoolType(schoolType),
    [schoolType]
  );
  const [activeTab, setActiveTab] = useState<'promotion' | 'alumni'>('promotion');

  // Promotion filters & selection
  const [sourceForm, setSourceForm] = useState<number>(
    () => schoolLevels[Math.max(0, schoolLevels.length - 2)] ?? 200
  );
  const [sourceClass, setSourceClass] = useState<string>('all');
  const [promoQuery, setPromoQuery] = useState('');
  const [targetCohortYear, setTargetCohortYear] = useState('2026');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAllPromoRows, setShowAllPromoRows] = useState(false);

  // Alumni filters & inline drafts
  const [alumniQuery, setAlumniQuery] = useState('');
  const [alumniYearFilter, setAlumniYearFilter] = useState<string>('all');
  const [alumniStatusFilter, setAlumniStatusFilter] = useState<string>('all');
  const [alumniDrafts, setAlumniDrafts] = useState<
    Record<
      string,
      {
        alumniStatus: NonNullable<StudentProfile['alumniStatus']>;
        alumniContact: string;
        alumniNotes: string;
      }
    >
  >({});

  // Register past student / alumni form
  const [showAddAlumni, setShowAddAlumni] = useState(false);
  const [newAlumniName, setNewAlumniName] = useState('');
  const [newAlumniIndex, setNewAlumniIndex] = useState('');
  const [newAlumniGender, setNewAlumniGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [newAlumniProgramme, setNewAlumniProgramme] = useState(
    LEARNING_AREAS[0]?.name || 'AGRICULTURE 1'
  );
  const [newAlumniYear, setNewAlumniYear] = useState('2025');
  const [newAlumniStatus, setNewAlumniStatus] = useState<
    NonNullable<StudentProfile['alumniStatus']>
  >('completed');
  const [newAlumniContact, setNewAlumniContact] = useState('');
  const [newAlumniNotes, setNewAlumniNotes] = useState('');

  const activeStudents = useMemo(
    () => students.filter((s) => s.inSchool && !s.isAlumni),
    [students]
  );

  const alumniList = useMemo(
    () => students.filter((s) => s.isAlumni || !s.inSchool),
    [students]
  );

  const form3Candidates = useMemo(
    () => activeStudents.filter((s) => s.level === 300),
    [activeStudents]
  );

  // Precompute student average scores across graded enrollments & STP records
  const studentAvgMap = useMemo(() => {
    const bucket = new Map<string, { sum: number; count: number }>();
    enrollments.forEach((e) => {
      if (e.status === 'graded' && typeof e.totalScore === 'number') {
        const cur = bucket.get(e.studentId) || { sum: 0, count: 0 };
        cur.sum += e.totalScore;
        cur.count += 1;
        bucket.set(e.studentId, cur);
      }
    });
    stpRecords.forEach((r) => {
      if (typeof r.totalScore === 'number' && r.totalScore > 0) {
        const cur = bucket.get(r.studentId) || { sum: 0, count: 0 };
        cur.sum += r.totalScore;
        cur.count += 1;
        bucket.set(r.studentId, cur);
      }
    });
    const result = new Map<string, number>();
    bucket.forEach((val, key) => {
      if (val.count > 0) {
        result.set(key, Number((val.sum / val.count).toFixed(1)));
      }
    });
    return result;
  }, [enrollments, stpRecords]);

  // Available classes within the selected source Form
  const availableFormClasses = useMemo(() => {
    const names = new Set<string>();
    activeStudents
      .filter((s) => s.level === sourceForm && s.className)
      .forEach((s) => {
        if (s.className) names.add(s.className);
      });
    return Array.from(names).sort();
  }, [activeStudents, sourceForm]);

  const promoCandidates = useMemo(() => {
    const q = promoQuery.trim().toLowerCase();
    return activeStudents.filter((s) => {
      if (s.level !== sourceForm) return false;
      if (sourceClass !== 'all' && s.className !== sourceClass) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.indexNumber.toLowerCase().includes(q) ||
        s.programme.toLowerCase().includes(q) ||
        (s.className || '').toLowerCase().includes(q)
      );
    });
  }, [activeStudents, sourceForm, sourceClass, promoQuery]);

  const displayedPromoCandidates =
    sourceClass !== 'all' || promoQuery.trim().length > 0 || showAllPromoRows
      ? promoCandidates
      : promoCandidates.slice(0, 60);

  const selectedSet = new Set(selectedIds);

  const toggleSelect = (studentId: string) => {
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(promoCandidates.map((s) => s.studentId));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleBatchAction = (
    action: 'promote' | 'graduate' | 'retain' | 'revert',
    overrideIds?: string[]
  ) => {
    const ids = overrideIds || selectedIds;
    if (ids.length === 0) return;
    onPromoteStudents({
      studentIds: ids,
      action,
      alumniYear: targetCohortYear,
      academicYear: portalConfig.activeAcademicYear,
      className: sourceClass !== 'all' ? sourceClass : undefined,
    });
    if (!overrideIds) setSelectedIds([]);
    const nextFromSource = getNextLevel(sourceForm, schoolType);
    const actionLabel =
      action === 'graduate' || (action === 'promote' && (nextFromSource === null || sourceForm >= gradLevel))
        ? `Graduated ${ids.length} student(s) to Alumni Class of ${targetCohortYear}.`
        : action === 'promote' && nextFromSource !== null
        ? `Promoted ${ids.length} student(s) from ${formatShsForm(sourceForm)} to ${formatShsForm(
            nextFromSource
          )}.`
        : action === 'revert'
        ? `Reverted ${ids.length} student(s) back one level.`
        : `Logged retention in ${formatShsForm(sourceForm)} for ${ids.length} student(s).`;
    onNotify(actionLabel);
  };

  // Alumni filtering
  const alumniYears = useMemo(() => {
    const yrs = new Set<string>();
    alumniList.forEach((a) => {
      if (a.alumniYear) yrs.add(a.alumniYear);
    });
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [alumniList]);

  const filteredAlumni = useMemo(() => {
    const q = alumniQuery.trim().toLowerCase();
    return alumniList.filter((a) => {
      if (alumniYearFilter !== 'all' && (a.alumniYear || '') !== alumniYearFilter)
        return false;
      const status = a.alumniStatus || 'completed';
      if (alumniStatusFilter !== 'all' && status !== alumniStatusFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.indexNumber.toLowerCase().includes(q) ||
        a.programme.toLowerCase().includes(q) ||
        (a.alumniNotes || '').toLowerCase().includes(q)
      );
    });
  }, [alumniList, alumniQuery, alumniYearFilter, alumniStatusFilter]);

  const handleSaveAlumniRow = (student: StudentProfile) => {
    const draft = alumniDrafts[student.studentId] || {
      alumniStatus: student.alumniStatus || 'completed',
      alumniContact: student.alumniContact || '',
      alumniNotes: student.alumniNotes || '',
    };
    onUpdateAlumniProfile(student.studentId, {
      alumniStatus: draft.alumniStatus,
      alumniContact: draft.alumniContact.trim(),
      alumniNotes: draft.alumniNotes.trim(),
    });
    onNotify(`Updated alumni tracker details for ${student.name}.`);
  };

  const handleCreateAlumniSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlumniName.trim() || !newAlumniIndex.trim()) return;
    const normalizedIdx = newAlumniIndex.trim().toUpperCase();
    const studentId = normalizedIdx.replace(/[^a-zA-Z0-9_-]/g, '-');
    onAddAlumniRecord({
      studentId,
      ownerUid: `alumni-${studentId}`,
      indexNumber: normalizedIdx,
      name: newAlumniName.trim().toUpperCase(),
      gender: newAlumniGender,
      certificate: 'WASSCE / SHS',
      programme: newAlumniProgramme.trim().toUpperCase(),
      className: `3 ${newAlumniProgramme.trim().toUpperCase()} (${newAlumniYear})`,
      session: 'REGULAR',
      gradYear: `${newAlumniYear}-09-01`,
      level: 300,
      inSchool: false,
      isAlumni: true,
      alumniYear: newAlumniYear.trim() || '2025',
      alumniStatus: newAlumniStatus,
      alumniContact: newAlumniContact.trim() || undefined,
      alumniNotes: newAlumniNotes.trim() || undefined,
      photoUrl: STUDENT_PASSPORT_PHOTO,
    });
    setNewAlumniName('');
    setNewAlumniIndex('');
    setNewAlumniContact('');
    setNewAlumniNotes('');
    setShowAddAlumni(false);
    onNotify(`Added ${normalizedIdx} to Nkroful Agric Technical SHS Alumni Directory.`);
  };

  const handleExportAlumniCsv = () => {
    downloadCsv(
      'nats_alumni_directory.csv',
      [
        'Index Number',
        'Full Name',
        'Learning Area',
        'Cohort Year',
        'Post-SHS Status',
        'Contact',
        'Notes / Institution',
      ],
      filteredAlumni.map((a) => [
        a.indexNumber,
        a.name,
        a.programme,
        a.alumniYear || (a.gradYear ? a.gradYear.slice(0, 4) : '2025'),
        ALUMNI_STATUS_LABELS[a.alumniStatus || 'completed'],
        a.alumniContact || '',
        a.alumniNotes || '',
      ])
    );
    onNotify(`Exported ${filteredAlumni.length} alumni record(s) to CSV.`);
  };

  return (
    <div className="space-y-5">
      {/* 4 KPI Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 tabular-nums">
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex items-center gap-3.5">
          <Users className="w-7 h-7 text-[#134229] stroke-[1.6] shrink-0" />
          <div>
            <p className="text-xs text-[#64748B]">Active Form 1–3</p>
            <p className="mt-0.5 text-xl font-display font-bold text-[#1E293B]">
              {activeStudents.length}
            </p>
          </div>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex items-center gap-3.5">
          <TrendingUp className="w-7 h-7 text-[#134229] stroke-[1.6] shrink-0" />
          <div>
            <p className="text-xs text-[#64748B]">Form 3 Graduating</p>
            <p className="mt-0.5 text-xl font-display font-bold text-[#1E293B]">
              {form3Candidates.length}
            </p>
          </div>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex items-center gap-3.5">
          <Award className="w-7 h-7 text-[#134229] stroke-[1.6] shrink-0" />
          <div>
            <p className="text-xs text-[#64748B]">Registered Alumni</p>
            <p className="mt-0.5 text-xl font-display font-bold text-[#1E293B]">
              {alumniList.length}
            </p>
          </div>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex items-center gap-3.5">
          <History className="w-7 h-7 text-[#134229] stroke-[1.6] shrink-0" />
          <div>
            <p className="text-xs text-[#64748B]">Promotion Batches</p>
            <p className="mt-0.5 text-xl font-display font-bold text-[#1E293B]">
              {promotions.length}
            </p>
          </div>
        </div>
      </div>

      {/* Sub-view Segmented Bar */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
          <button
            type="button"
            onClick={() => setActiveTab('promotion')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap ${
              activeTab === 'promotion'
                ? 'bg-[#134229] text-white'
                : 'text-[#4B5B52] hover:text-[#134229]'
            }`}
          >
            Class Promotion Engine
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('alumni')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap ${
              activeTab === 'alumni'
                ? 'bg-[#134229] text-white'
                : 'text-[#4B5B52] hover:text-[#134229]'
            }`}
          >
            Alumni Directory ({alumniList.length})
          </button>
        </div>

        <span className="text-xs text-[#56665D]">
          Academic Session {portalConfig.activeAcademicYear} · Form 1 → Form 2 → Form 3 → Alumni
        </span>
      </div>

      {activeTab === 'promotion' ? (
        <div className="space-y-5">
          {/* Batch Promotion Controls */}
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display font-semibold text-base text-[#1E293B]">
                  Batch Student Promotion &amp; Graduation
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Select a Form or Class to promote students to the next SHS Form or graduate Form 3 cohorts into the Alumni Directory.
                </p>
              </div>
              <div className="text-xs font-semibold text-[#134229] tabular-nums">
                {selectedIds.length} selected
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                  Source SHS Form
                </label>
                <div className="grid grid-cols-3 gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
                  {schoolLevels.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setSourceForm(lvl);
                        setSourceClass('all');
                        setSelectedIds([]);
                      }}
                      className={`py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap ${
                        sourceForm === lvl
                          ? 'bg-[#134229] text-white'
                          : 'text-[#4B5B52] hover:text-[#134229]'
                      }`}
                    >
                      {formatShsForm(lvl)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                  Filter by Class
                </label>
                <select
                  value={sourceClass}
                  onChange={(e) => {
                    setSourceClass(e.target.value);
                    setSelectedIds([]);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[4px] bg-white"
                >
                  <option value="all">
                    All {formatShsForm(sourceForm)} Classes ({promoCandidates.length})
                  </option>
                  {availableFormClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                  Search Student / Index
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={promoQuery}
                    onChange={(e) => setPromoQuery(e.target.value)}
                    placeholder="Name or NATS index..."
                    className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-[4px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#56665D] mb-1">
                  Graduating Cohort Year (For Form 3)
                </label>
                <input
                  type="text"
                  value={targetCohortYear}
                  onChange={(e) => setTargetCohortYear(e.target.value)}
                  placeholder="2026"
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-[4px]"
                />
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  disabled={promoCandidates.length === 0}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#F4F7F5] hover:bg-[#EAF2EC] text-[#134229] border border-[#CBD6CF] rounded-[4px] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  Select All ({promoCandidates.length})
                </button>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  disabled={selectedIds.length === 0}
                  className="px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-slate-100 border border-slate-200 rounded-[4px] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  Clear Selection
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => handleBatchAction('revert')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#475569] bg-slate-100 hover:bg-slate-200 rounded-[4px] cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Step Back</span>
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => handleBatchAction('retain')}
                  className="px-3 py-2 text-xs font-semibold text-[#134229] bg-[#EAF2EC] hover:bg-[#DCE9E0] rounded-[4px] cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  Retain in {formatShsForm(sourceForm)}
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() =>
                    handleBatchAction(sourceForm >= gradLevel ? 'graduate' : 'promote')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134229] hover:bg-[#0D301D] text-white rounded-[4px] cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  {sourceForm >= gradLevel ? (
                    <>
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Graduate Selected to Alumni ({selectedIds.length})</span>
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>
                        Promote to {formatShsForm(getNextLevel(sourceForm, schoolType) ?? gradLevel)} ({selectedIds.length})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Student Promotion Candidate Table */}
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
            {promoCandidates.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <p className="text-sm font-medium text-[#1E293B]">
                  No active students found in {formatShsForm(sourceForm)} matching your filter.
                </p>
                <p className="text-xs text-[#64748B]">
                  Switch Forms above or enroll new students under Students Directory.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4 w-10">
                          <button
                            type="button"
                            onClick={() =>
                              selectedIds.length === promoCandidates.length
                                ? handleClearSelection()
                                : handleSelectAllFiltered()
                            }
                            aria-label="Toggle select all"
                            className="cursor-pointer flex items-center"
                          >
                            {selectedIds.length > 0 &&
                            selectedIds.length === promoCandidates.length ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </th>
                        <th className="py-2.5 px-4">Index Number</th>
                        <th className="py-2.5 px-4">Student</th>
                        <th className="py-2.5 px-4">Class &amp; Learning Area</th>
                        <th className="py-2.5 px-4 text-center">Avg Score</th>
                        <th className="py-2.5 px-4">Next Destination</th>
                        <th className="py-2.5 px-4 text-right">Quick Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedPromoCandidates.map((s) => {
                        const checked = selectedSet.has(s.studentId);
                        const avg = studentAvgMap.get(s.studentId);
                        const nextLvl = getNextLevel(s.level, schoolType);
                        const nextDestination =
                          nextLvl === null || s.level >= gradLevel
                            ? `Alumni · Class of ${targetCohortYear}`
                            : formatShsForm(nextLvl);
                        return (
                          <tr
                            key={s.studentId}
                            className={checked ? 'bg-[#F4F7F5]' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 px-4">
                              <button
                                type="button"
                                onClick={() => toggleSelect(s.studentId)}
                                className="text-[#134229] cursor-pointer flex items-center"
                                aria-label={`Select ${s.name}`}
                              >
                                {checked ? (
                                  <CheckSquare className="w-4 h-4" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400" />
                                )}
                              </button>
                            </td>
                            <td className="py-2.5 px-4 font-mono-num font-semibold whitespace-nowrap">
                              {s.indexNumber}
                            </td>
                            <td className="py-2.5 px-4 uppercase font-medium text-[#1E293B]">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={s.photoUrl || STUDENT_PASSPORT_PHOTO}
                                  alt={s.name}
                                  referrerPolicy="no-referrer"
                                  className="w-6 h-7 rounded-[2px] object-cover border border-[#CBD6CF] shrink-0"
                                />
                                <span>{s.name}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-4 text-xs text-[#475569]">
                              {s.className ? `${s.className} · ` : ''}
                              {s.programme}
                            </td>
                            <td className="py-2.5 px-4 text-center font-mono-num text-xs">
                              {typeof avg === 'number' ? `${avg}%` : '—'}
                            </td>
                            <td className="py-2.5 px-4 text-xs font-medium text-[#134229]">
                              {nextDestination}
                            </td>
                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  handleBatchAction(
                                    s.level >= gradLevel ? 'graduate' : 'promote',
                                    [s.studentId]
                                  )
                                }
                                className="px-2.5 py-1 text-xs font-semibold text-[#134229] bg-[#EAF2EC] hover:bg-[#DCE9E0] rounded-[3px] cursor-pointer"
                              >
                                {s.level >= gradLevel ? 'Graduate' : 'Promote'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {promoCandidates.length > displayedPromoCandidates.length && (
                  <div className="p-3 bg-[#F8FAF8] border-t border-slate-100 flex items-center justify-between text-xs text-[#56665D]">
                    <span>
                      Showing {displayedPromoCandidates.length} of{' '}
                      {promoCandidates.length} students in {formatShsForm(sourceForm)}.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAllPromoRows(true)}
                      className="px-3 py-1.5 bg-[#134229] text-white font-semibold rounded-[3px] cursor-pointer"
                    >
                      Show All ({promoCandidates.length})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Promotion Batch Log */}
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-[#1E293B]">
                Recent Promotion &amp; Graduation Batches ({promotions.length})
              </h3>
            </div>
            {promotions.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                No promotion batches processed yet in this session. Select students above and click Promote or Graduate.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[12.5px] tabular-nums">
                  <thead>
                    <tr className="bg-[#F4F7F5] text-[#14221B] border-b border-[#DFE6E1] text-left">
                      <th className="py-2 px-4">Date</th>
                      <th className="py-2 px-4">Transition</th>
                      <th className="py-2 px-4">Class Scope</th>
                      <th className="py-2 px-4 text-center">Students</th>
                      <th className="py-2 px-4">Academic Year</th>
                      <th className="py-2 px-4">Processed By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {promotions.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 px-4 text-xs text-[#64748B] whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2 px-4 font-semibold text-[#134229]">
                          {formatShsForm(p.fromLevel)} → {p.toLabel}
                        </td>
                        <td className="py-2 px-4 text-xs text-[#475569]">
                          {p.className || 'Multiple / Selected'}
                        </td>
                        <td className="py-2 px-4 text-center font-semibold">
                          {p.studentCount}
                        </td>
                        <td className="py-2 px-4 font-mono-num">{p.academicYear}</td>
                        <td className="py-2 px-4 text-xs text-[#475569]">
                          {p.promotedBy}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ALUMNI DIRECTORY & POST-SHS TRACKER */
        <div className="space-y-5">
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display font-semibold text-base text-[#1E293B]">
                  Nkroful Agric Technical SHS Alumni Directory
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Track past students, graduation cohorts, Old Students Association contacts, and tertiary or career placements.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAlumni((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[4px] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddAlumni ? 'Close Form' : 'Register Alumni'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportAlumniCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] text-xs font-semibold rounded-[4px] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {showAddAlumni && (
              <form
                onSubmit={handleCreateAlumniSubmit}
                className="bg-[#F8FAF8] border border-[#DFE6E1] rounded-[4px] p-4 space-y-3"
              >
                <h3 className="text-xs font-semibold text-[#134229]">
                  Add Past Student to Alumni Directory
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    required
                    value={newAlumniName}
                    onChange={(e) => setNewAlumniName(e.target.value)}
                    placeholder="Full Name (SURNAME, FIRST)"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  />
                  <input
                    required
                    value={newAlumniIndex}
                    onChange={(e) => setNewAlumniIndex(e.target.value.toUpperCase())}
                    placeholder="Index No (e.g. NATS/AGR1/23/014)"
                    className="px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-[3px] bg-white"
                  />
                  <select
                    value={newAlumniProgramme}
                    onChange={(e) => setNewAlumniProgramme(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  >
                    {LEARNING_AREAS.map((area) => (
                      <option key={area.id} value={area.name}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newAlumniGender}
                      onChange={(e) =>
                        setNewAlumniGender(e.target.value as 'MALE' | 'FEMALE')
                      }
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                    >
                      <option value="MALE">MALE</option>
                      <option value="FEMALE">FEMALE</option>
                    </select>
                    <input
                      value={newAlumniYear}
                      onChange={(e) => setNewAlumniYear(e.target.value)}
                      placeholder="Year (2025)"
                      className="px-2.5 py-2 text-xs font-mono-num border border-slate-300 rounded-[3px] bg-white"
                    />
                  </div>
                  <select
                    value={newAlumniStatus}
                    onChange={(e) =>
                      setNewAlumniStatus(
                        e.target.value as NonNullable<StudentProfile['alumniStatus']>
                      )
                    }
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  >
                    {Object.entries(ALUMNI_STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={newAlumniContact}
                    onChange={(e) => setNewAlumniContact(e.target.value)}
                    placeholder="Phone or Email"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  />
                  <input
                    value={newAlumniNotes}
                    onChange={(e) => setNewAlumniNotes(e.target.value)}
                    placeholder="University / Employer / Notes"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                  >
                    Save Alumni Record
                  </button>
                </div>
              </form>
            )}

            {/* Alumni Search & Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={alumniQuery}
                  onChange={(e) => setAlumniQuery(e.target.value)}
                  placeholder="Search alumni name, index, or placement..."
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-[4px]"
                />
              </div>
              <select
                value={alumniYearFilter}
                onChange={(e) => setAlumniYearFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-[4px] bg-white"
              >
                <option value="all">All Graduating Years ({alumniList.length})</option>
                {alumniYears.map((yr) => (
                  <option key={yr} value={yr}>
                    Class of {yr} (
                    {alumniList.filter((a) => a.alumniYear === yr).length})
                  </option>
                ))}
              </select>
              <select
                value={alumniStatusFilter}
                onChange={(e) => setAlumniStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-[4px] bg-white"
              >
                <option value="all">All Post-SHS Destinations</option>
                {Object.entries(ALUMNI_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
            {filteredAlumni.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <p className="text-sm font-medium text-[#1E293B]">
                  No alumni records match your current search or cohort filter.
                </p>
                <p className="text-xs text-[#64748B]">
                  Graduate a Form 3 class in the Class Promotion Engine or register a past student above.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] tabular-nums">
                  <thead>
                    <tr className="bg-[#16442B] text-white text-left">
                      <th className="py-2.5 px-4">Index Number</th>
                      <th className="py-2.5 px-4">Alumnus / Alumna</th>
                      <th className="py-2.5 px-4">Learning Area · Cohort</th>
                      <th className="py-2.5 px-4">Post-SHS Status</th>
                      <th className="py-2.5 px-4">Contact</th>
                      <th className="py-2.5 px-4">Tertiary / Career Placement</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAlumni.map((a) => {
                      const draft = alumniDrafts[a.studentId] || {
                        alumniStatus: a.alumniStatus || 'completed',
                        alumniContact: a.alumniContact || '',
                        alumniNotes: a.alumniNotes || '',
                      };
                      const cohortYr =
                        a.alumniYear || (a.gradYear ? a.gradYear.slice(0, 4) : '2025');
                      return (
                        <tr key={a.studentId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono-num font-semibold whitespace-nowrap">
                            {a.indexNumber}
                          </td>
                          <td className="py-2.5 px-4 uppercase font-medium">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={a.photoUrl || STUDENT_PASSPORT_PHOTO}
                                alt={a.name}
                                referrerPolicy="no-referrer"
                                className="w-6 h-7 rounded-[2px] object-cover border border-[#CBD6CF] shrink-0"
                              />
                              <span>{a.name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#475569]">
                            {a.programme} · Class of {cohortYr}
                          </td>
                          <td className="py-2.5 px-4">
                            <select
                              value={draft.alumniStatus}
                              onChange={(e) =>
                                setAlumniDrafts((prev) => ({
                                  ...prev,
                                  [a.studentId]: {
                                    ...draft,
                                    alumniStatus: e.target.value as NonNullable<
                                      StudentProfile['alumniStatus']
                                    >,
                                  },
                                }))
                              }
                              className="px-2 py-1 text-xs border border-slate-300 rounded-[3px] bg-white"
                            >
                              {Object.entries(ALUMNI_STATUS_LABELS).map(([k, label]) => (
                                <option key={k} value={k}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-4">
                            <input
                              type="text"
                              value={draft.alumniContact}
                              onChange={(e) =>
                                setAlumniDrafts((prev) => ({
                                  ...prev,
                                  [a.studentId]: {
                                    ...draft,
                                    alumniContact: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Phone / email"
                              className="w-36 px-2 py-1 text-xs border border-slate-300 rounded-[3px] bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-4">
                            <input
                              type="text"
                              value={draft.alumniNotes}
                              onChange={(e) =>
                                setAlumniDrafts((prev) => ({
                                  ...prev,
                                  [a.studentId]: {
                                    ...draft,
                                    alumniNotes: e.target.value,
                                  },
                                }))
                              }
                              placeholder="University or employer..."
                              className="w-48 px-2 py-1 text-xs border border-slate-300 rounded-[3px] bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handleSaveAlumniRow(a)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                            >
                              <Save className="w-3 h-3" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBatchAction('revert', [a.studentId])}
                              title="Restore back to active Form 3 roster"
                              className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 hover:bg-slate-200 text-[#475569] text-xs font-medium rounded-[3px] cursor-pointer"
                            >
                              <UserCheck className="w-3 h-3" />
                              <span>Restore</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
