import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Layers,
  Pencil,
  Power,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatShsForm,
  getLevelsForSchoolType,
  getSubjectShortCode,
  LEARNING_AREAS,
  normalizeSubjectTitle,
} from '../data/learningAreas';
import { Course, PortalConfig } from '../types';
import { downloadCsv } from '../utils/csvExport';

interface CourseMountingPanelProps {
  courses: Course[];
  portalConfig: PortalConfig;
  schoolType?: string;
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
  onFeedback?: (message: string) => void;
}

export const CourseMountingPanel: React.FC<CourseMountingPanelProps> = ({
  courses,
  portalConfig,
  schoolType,
  onToggleCourseMount,
  onBulkMountCourses,
  onFeedback,
}) => {
  const schoolLevels = useMemo(() => getLevelsForSchoolType(schoolType), [schoolType]);
  // Batch Mount by Learning Area + Form + Semester
  const [mountForm, setMountForm] = useState<number>(
    () => schoolLevels[Math.min(1, schoolLevels.length - 1)] ?? 200
  );
  const [mountSemester, setMountSemester] = useState<number>(
    portalConfig.activeSemester || 1
  );
  const [mountYear, setMountYear] = useState<string>(
    portalConfig.activeAcademicYear || '2026/2027'
  );
  const [selectedAreaName, setSelectedAreaName] = useState<string>(
    LEARNING_AREAS[0].name
  );
  const [mountTeacher, setMountTeacher] = useState<string>('');
  const [mountVenue, setMountVenue] = useState<string>('');

  const selectedArea = useMemo(
    () =>
      LEARNING_AREAS.find((a) => a.name === selectedAreaName) ||
      LEARNING_AREAS[0],
    [selectedAreaName]
  );

  const defaultSelectedSubjectsForArea = (areaName: string): string[] => {
    const area = LEARNING_AREAS.find((a) => a.name === areaName);
    if (!area) return [];
    const unique = new Set<string>();
    [...area.coreSubjects, ...area.compulsoryElectives].forEach((s) =>
      unique.add(normalizeSubjectTitle(s))
    );
    return Array.from(unique);
  };

  const [checkedSubjects, setCheckedSubjects] = useState<string[]>(() =>
    defaultSelectedSubjectsForArea(LEARNING_AREAS[0].name)
  );

  // Directory filters
  const [query, setQuery] = useState('');
  const [formFilter, setFormFilter] = useState<number | 'all'>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'mounted' | 'unmounted'>(
    'all'
  );

  // Inline mounting edit modal/row state
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editTeacher, setEditTeacher] = useState('');
  const [editDay, setEditDay] = useState('Monday');
  const [editTime, setEditTime] = useState('07:30 - 09:00');
  const [editVenue, setEditVenue] = useState('');
  const [editSemester, setEditSemester] = useState(1);

  const areaAllSubjects = useMemo(() => {
    const items: {
      title: string;
      normalized: string;
      category: 'core' | 'compulsory' | 'elective';
    }[] = [];
    const seen = new Set<string>();
    const addList = (
      list: string[],
      category: 'core' | 'compulsory' | 'elective'
    ) => {
      list.forEach((raw) => {
        const normalized = normalizeSubjectTitle(raw);
        if (!seen.has(normalized)) {
          seen.add(normalized);
          items.push({ title: raw, normalized, category });
        }
      });
    };
    addList(selectedArea.coreSubjects, 'core');
    addList(selectedArea.compulsoryElectives, 'compulsory');
    addList(selectedArea.electiveOptions, 'elective');
    return items;
  }, [selectedArea]);

  const handleAreaChange = (nextAreaName: string) => {
    setSelectedAreaName(nextAreaName);
    setCheckedSubjects(defaultSelectedSubjectsForArea(nextAreaName));
  };

  const toggleCheckedSubject = (normalizedTitle: string) => {
    setCheckedSubjects((prev) =>
      prev.includes(normalizedTitle)
        ? prev.filter((item) => item !== normalizedTitle)
        : [...prev, normalizedTitle]
    );
  };

  const handleBatchMount = (mountAction: boolean) => {
    if (checkedSubjects.length === 0) return;
    const formNum = Math.round(mountForm / 100);
    const matchingExistingIds: string[] = [];
    const newCourses: Course[] = [];

    checkedSubjects.forEach((normalizedTitle) => {
      const existing = courses.find(
        (c) =>
          c.level === mountForm &&
          normalizeSubjectTitle(c.title) === normalizedTitle
      );
      if (existing) {
        matchingExistingIds.push(existing.id);
      } else if (mountAction) {
        const shortCode = getSubjectShortCode(normalizedTitle);
        const code = `SHS${formNum}-${shortCode}`;
        const meta = areaAllSubjects.find(
          (item) => item.normalized === normalizedTitle
        );
        newCourses.push({
          id: code,
          code,
          title: normalizedTitle,
          credits: meta?.category === 'core' ? 3 : 4,
          level: mountForm,
          semester: mountSemester,
          lecturerUid: 'lecturer-mensah',
          lecturerName: mountTeacher.trim() || 'Mr. Kwame Mensah',
          scheduleDay: 'Monday',
          scheduleTime: '08:00 - 09:30',
          venue: mountVenue.trim() || `Form ${formNum} Block 1`,
          examDate: '2026-11-18',
          examTime: '09:00',
          examVenue: 'Main Assembly Hall',
          outlineSummary: `Nkroful Agricultural SHS ${formatShsForm(
            mountForm
          )} curriculum for ${normalizedTitle}.`,
          isMounted: true,
          mountedAcademicYear: mountYear.trim() || portalConfig.activeAcademicYear,
          learningAreas: [selectedArea.name],
          subjectCategory: meta?.category || 'elective',
        });
      }
    });

    onBulkMountCourses({
      courseIds: matchingExistingIds,
      newCourses,
      mounted: mountAction,
      academicYear: mountYear.trim() || portalConfig.activeAcademicYear,
      semester: mountSemester,
      learningAreaName: selectedArea.name,
      lecturerName: mountTeacher.trim() || undefined,
      venue: mountVenue.trim() || undefined,
    });

    const affected = matchingExistingIds.length + newCourses.length;
    onFeedback?.(
      `${mountAction ? 'Mounted' : 'Unmounted'} ${affected} subject(s) for ${
        selectedArea.name
      } (${formatShsForm(mountForm)}, Semester ${mountSemester}).`
    );
  };

  const mountedCount = courses.filter((c) => c.isMounted !== false).length;
  const unmountedCount = courses.length - mountedCount;

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const isMounted = c.isMounted !== false;
      if (formFilter !== 'all' && c.level !== formFilter) return false;
      if (statusFilter === 'mounted' && !isMounted) return false;
      if (statusFilter === 'unmounted' && isMounted) return false;
      if (
        areaFilter !== 'all' &&
        !(c.learningAreas || []).includes(areaFilter)
      ) {
        return false;
      }
      if (q) {
        const hit =
          c.code.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.lecturerName.toLowerCase().includes(q) ||
          (c.venue || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [courses, formFilter, statusFilter, areaFilter, query]);

  const startInlineEdit = (c: Course) => {
    setEditingCourseId(c.id);
    setEditTeacher(c.lecturerName || 'Mr. Kwame Mensah');
    setEditDay(c.scheduleDay || 'Monday');
    setEditTime(c.scheduleTime || '08:00 - 09:30');
    setEditVenue(c.venue || 'Main Block');
    setEditSemester(c.semester || portalConfig.activeSemester || 1);
  };

  const saveInlineEdit = (c: Course) => {
    onToggleCourseMount(c.id, true, {
      lecturerName: editTeacher.trim() || c.lecturerName,
      scheduleDay: editDay,
      scheduleTime: editTime.trim() || c.scheduleTime,
      venue: editVenue.trim() || c.venue,
      semester: editSemester,
      mountedAcademicYear: portalConfig.activeAcademicYear,
    });
    setEditingCourseId(null);
    onFeedback?.(`Updated and mounted ${c.code} (${c.title}) for Semester ${editSemester}.`);
  };

  const handleExportMountedCsv = () => {
    const mountedRows = filteredCourses.filter((c) => c.isMounted !== false);
    downloadCsv(
      'nats_mounted_courses.csv',
      [
        'Code',
        'Subject Title',
        'SHS Form',
        'Semester',
        'Academic Year',
        'Category',
        'Teacher',
        'Schedule',
        'Venue',
        'Learning Areas',
      ],
      mountedRows.map((c) => [
        c.code,
        c.title,
        formatShsForm(c.level),
        `Semester ${c.semester}`,
        c.mountedAcademicYear || portalConfig.activeAcademicYear,
        (c.subjectCategory || 'elective').toUpperCase(),
        c.lecturerName,
        `${c.scheduleDay || 'TBA'} ${c.scheduleTime || ''}`.trim(),
        c.venue || 'TBA',
        (c.learningAreas || []).join('; '),
      ])
    );
    onFeedback?.(`Exported ${mountedRows.length} mounted subject(s) to CSV.`);
  };

  return (
    <div className="space-y-5">
      {/* Mounting Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 tabular-nums">
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4">
          <p className="text-[11px] font-medium text-[#56665D]">Mounted Subjects</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#134229]">
            {mountedCount}
          </p>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4">
          <p className="text-[11px] font-medium text-[#56665D]">Unmounted / Dormant</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#475569]">
            {unmountedCount}
          </p>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4">
          <p className="text-[11px] font-medium text-[#56665D]">Mounting Session</p>
          <p className="mt-1 text-base font-display font-bold text-[#1E293B]">
            {portalConfig.activeAcademicYear} · Sem {portalConfig.activeSemester}
          </p>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4">
          <p className="text-[11px] font-medium text-[#56665D]">Form Coverage</p>
          <p className="mt-1 text-xs font-semibold text-[#134229] leading-relaxed">
            {schoolLevels.map(
              (lvl) =>
                `${formatShsForm(lvl)}: ${
                  courses.filter((c) => c.level === lvl && c.isMounted !== false).length
                }`
            ).join(' · ')}
          </p>
        </div>
      </div>

      {/* Batch Course Mounting by Learning Area & Form */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#134229]" />
            <div>
              <h2 className="font-display font-semibold text-sm text-[#1E293B]">
                Mount Courses by Learning Area &amp; SHS Form
              </h2>
              <p className="text-[11.5px] text-[#56665D]">
                Select an SHS Form, Semester, and Learning Area to mount or unmount Core, Compulsory Elective, and Option subjects for student registration.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setCheckedSubjects(defaultSelectedSubjectsForArea(selectedArea.name))
              }
              className="px-2.5 py-1 text-[11px] font-semibold bg-[#EAF2EC] text-[#134229] rounded-[3px] hover:bg-[#DCE9E0] cursor-pointer"
            >
              Core + Compulsory
            </button>
            <button
              type="button"
              onClick={() =>
                setCheckedSubjects(areaAllSubjects.map((s) => s.normalized))
              }
              className="px-2.5 py-1 text-[11px] font-semibold bg-[#F1F5F9] text-[#334155] rounded-[3px] hover:bg-slate-200 cursor-pointer"
            >
              Select All ({areaAllSubjects.length})
            </button>
            <button
              type="button"
              onClick={() => setCheckedSubjects([])}
              className="px-2.5 py-1 text-[11px] font-medium text-[#64748B] hover:text-slate-900 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Learning Area
            </label>
            <select
              value={selectedAreaName}
              onChange={(e) => handleAreaChange(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px] bg-white font-medium"
            >
              {LEARNING_AREAS.map((area) => (
                <option key={area.id} value={area.name}>
                  {area.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Target SHS Form
            </label>
            <select
              value={mountForm}
              onChange={(e) => setMountForm(Number(e.target.value))}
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
              Academic Year &amp; Semester
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={mountYear}
                onChange={(e) => setMountYear(e.target.value)}
                placeholder="2026/2027"
                className="px-2.5 py-2 text-xs border border-slate-300 rounded-[3px]"
              />
              <select
                value={mountSemester}
                onChange={(e) => setMountSemester(Number(e.target.value))}
                className="px-2 py-2 text-xs border border-slate-300 rounded-[3px] bg-white"
              >
                <option value={1}>Sem 1</option>
                <option value={2}>Sem 2</option>
                <option value={3}>Sem 3</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Assign Teacher (Optional)
            </label>
            <input
              type="text"
              value={mountTeacher}
              onChange={(e) => setMountTeacher(e.target.value)}
              placeholder="Keep default or assign..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Venue / Block (Optional)
            </label>
            <input
              type="text"
              value={mountVenue}
              onChange={(e) => setMountVenue(e.target.value)}
              placeholder="e.g. Science Lab / Block 2"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
            />
          </div>
        </div>

        {/* Selectable Subject Chips */}
        <div className="bg-[#F8FAF8] border border-[#DFE6E1] rounded-[4px] p-3.5 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#134229]">
            {selectedArea.name} Subjects ({checkedSubjects.length} of{' '}
            {areaAllSubjects.length} selected for {formatShsForm(mountForm)})
          </p>
          <div className="flex flex-wrap gap-2">
            {areaAllSubjects.map((item) => {
              const checked = checkedSubjects.includes(item.normalized);
              const existing = courses.find(
                (c) =>
                  c.level === mountForm &&
                  normalizeSubjectTitle(c.title) === item.normalized
              );
              const alreadyMounted = existing && existing.isMounted !== false;
              return (
                <button
                  key={item.normalized}
                  type="button"
                  onClick={() => toggleCheckedSubject(item.normalized)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-[3px] border transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#134229] text-white border-[#134229]'
                      : 'bg-white text-[#334155] border-slate-300 hover:border-[#134229]'
                  }`}
                >
                  <span>{item.normalized}</span>
                  <span
                    className={`text-[9.5px] uppercase font-bold px-1 py-0.5 rounded-[2px] ${
                      checked
                        ? 'bg-white/20 text-[#F2DC5D]'
                        : item.category === 'core'
                        ? 'bg-[#EAF2EC] text-[#134229]'
                        : item.category === 'compulsory'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.category === 'core'
                      ? 'CORE'
                      : item.category === 'compulsory'
                      ? 'COMP'
                      : 'OPT'}
                  </span>
                  {alreadyMounted && (
                    <CheckCircle2
                      className={`w-3 h-3 shrink-0 ${
                        checked ? 'text-[#F2DC5D]' : 'text-emerald-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#56665D]">
            Mounted subjects become immediately visible to students in{' '}
            <strong>Register Courses</strong> and lesson timetables.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checkedSubjects.length === 0}
              onClick={() => handleBatchMount(false)}
              className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-[3px] cursor-pointer disabled:opacity-40"
            >
              Unmount Selected ({checkedSubjects.length})
            </button>
            <button
              type="button"
              disabled={checkedSubjects.length === 0}
              onClick={() => handleBatchMount(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134229] hover:bg-[#0D301D] text-white rounded-[3px] cursor-pointer disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Mount Selected for {formatShsForm(mountForm)} ({checkedSubjects.length})
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Course Mounting Directory Table */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search code, subject, teacher..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-[4px]"
              />
            </div>

            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-[4px] bg-white max-w-[220px]"
            >
              <option value="all">All Learning Areas</option>
              {LEARNING_AREAS.map((area) => (
                <option key={area.id} value={area.name}>
                  {area.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px]">
              {(['all', ...schoolLevels] as const).map((lvl) => (
                <button
                  key={String(lvl)}
                  type="button"
                  onClick={() => setFormFilter(lvl)}
                  className={`px-2 py-1 text-xs font-medium rounded-[3px] cursor-pointer whitespace-nowrap ${
                    formFilter === lvl
                      ? 'bg-white text-[#134229] shadow-xs'
                      : 'text-[#64748B]'
                  }`}
                >
                  {lvl === 'all' ? 'All' : formatShsForm(lvl)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px]">
              {(['all', 'mounted', 'unmounted'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 text-xs font-medium rounded-[3px] capitalize cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-[#134229] shadow-xs'
                      : 'text-[#64748B]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportMountedCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] rounded-[3px] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="px-4 py-2.5 bg-[#F8FAF8] border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#4B5B52] tabular-nums">
            Showing <strong>{filteredCourses.length}</strong> subject(s) ·{' '}
            <strong>
              {filteredCourses.filter((c) => c.isMounted !== false).length}
            </strong>{' '}
            mounted
          </span>
          {filteredCourses.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onBulkMountCourses({
                    courseIds: filteredCourses.map((c) => c.id),
                    mounted: true,
                    academicYear: portalConfig.activeAcademicYear,
                    semester: portalConfig.activeSemester,
                    learningAreaName: areaFilter !== 'all' ? areaFilter : undefined,
                  });
                  onFeedback?.(
                    `Mounted all ${filteredCourses.length} filtered subject(s).`
                  );
                }}
                className="px-2.5 py-1 bg-[#134229] text-white font-semibold rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
              >
                Mount Filtered
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkMountCourses({
                    courseIds: filteredCourses.map((c) => c.id),
                    mounted: false,
                    academicYear: portalConfig.activeAcademicYear,
                    semester: portalConfig.activeSemester,
                    learningAreaName: areaFilter !== 'all' ? areaFilter : undefined,
                  });
                  onFeedback?.(
                    `Unmounted ${filteredCourses.length} filtered subject(s).`
                  );
                }}
                className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 font-semibold rounded-[3px] hover:bg-slate-50 cursor-pointer"
              >
                Unmount Filtered
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px] tabular-nums">
            <thead>
              <tr className="bg-[#16442B] text-white text-left">
                <th className="py-2.5 px-4">Code</th>
                <th className="py-2.5 px-4">Subject &amp; Learning Areas</th>
                <th className="py-2.5 px-3 text-center">Form / Sem</th>
                <th className="py-2.5 px-4">Teacher &amp; Venue</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Mount Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No subjects match the current mounting filter.
                  </td>
                </tr>
              ) : (
                filteredCourses.map((c) => {
                  const mounted = c.isMounted !== false;
                  const isEditing = editingCourseId === c.id;
                  return (
                    <React.Fragment key={c.id}>
                      <tr className={mounted ? 'hover:bg-slate-50' : 'bg-slate-50/70'}>
                        <td className="py-2.5 px-4 font-mono-num font-semibold whitespace-nowrap text-[#1E293B]">
                          {c.code}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#1E293B] uppercase">
                            {c.title}
                          </div>
                          <div className="text-[11px] text-[#56665D] mt-0.5 line-clamp-1">
                            {c.learningAreas && c.learningAreas.length > 0
                              ? `${c.learningAreas.slice(0, 3).join(', ')}${
                                  c.learningAreas.length > 3
                                    ? ` +${c.learningAreas.length - 3} more`
                                    : ''
                                }`
                              : 'General SHS Subject'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <span className="font-medium text-[#1E293B]">
                            {formatShsForm(c.level)}
                          </span>
                          <span className="block text-[11px] text-[#56665D]">
                            Sem {c.semester} · {c.mountedAcademicYear || portalConfig.activeAcademicYear}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-xs">
                          <div className="font-medium text-[#334155]">
                            {c.lecturerName}
                          </div>
                          <div className="text-[11px] text-[#64748B]">
                            {c.scheduleDay || 'TBA'} · {c.scheduleTime || 'TBA'} ·{' '}
                            {c.venue || 'TBA'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-[3px] ${
                              mounted
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {mounted ? 'Mounted' : 'Unmounted'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              isEditing ? setEditingCourseId(null) : startInlineEdit(c)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#334155] bg-slate-100 hover:bg-slate-200 rounded-[3px] cursor-pointer"
                          >
                            {isEditing ? (
                              <>
                                <X className="w-3 h-3" />
                                <span>Cancel</span>
                              </>
                            ) : (
                              <>
                                <Pencil className="w-3 h-3" />
                                <span>Schedule</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onToggleCourseMount(c.id, !mounted, {
                                mountedAcademicYear: portalConfig.activeAcademicYear,
                                semester: portalConfig.activeSemester,
                              });
                              onFeedback?.(
                                `${!mounted ? 'Mounted' : 'Unmounted'} ${c.code} (${
                                  c.title
                                }).`
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[3px] cursor-pointer ${
                              mounted
                                ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                : 'bg-[#134229] text-white hover:bg-[#0D301D]'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            <span>{mounted ? 'Unmount' : 'Mount'}</span>
                          </button>
                        </td>
                      </tr>
                      {isEditing && (
                        <tr className="bg-[#F4F7F5]">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#56665D] mb-1">
                                  Teacher
                                </label>
                                <input
                                  type="text"
                                  value={editTeacher}
                                  onChange={(e) => setEditTeacher(e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-[3px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#56665D] mb-1">
                                  Day
                                </label>
                                <select
                                  value={editDay}
                                  onChange={(e) => setEditDay(e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-[3px]"
                                >
                                  {[
                                    'Monday',
                                    'Tuesday',
                                    'Wednesday',
                                    'Thursday',
                                    'Friday',
                                  ].map((d) => (
                                    <option key={d} value={d}>
                                      {d}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#56665D] mb-1">
                                  Time
                                </label>
                                <input
                                  type="text"
                                  value={editTime}
                                  onChange={(e) => setEditTime(e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-[3px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#56665D] mb-1">
                                  Venue
                                </label>
                                <input
                                  type="text"
                                  value={editVenue}
                                  onChange={(e) => setEditVenue(e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-[3px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#56665D] mb-1">
                                  Semester
                                </label>
                                <select
                                  value={editSemester}
                                  onChange={(e) =>
                                    setEditSemester(Number(e.target.value))
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-[3px]"
                                >
                                  <option value={1}>Semester 1</option>
                                  <option value={2}>Semester 2</option>
                                  <option value={3}>Semester 3</option>
                                </select>
                              </div>
                              <button
                                type="button"
                                onClick={() => saveInlineEdit(c)}
                                className="px-3 py-1.5 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[3px] cursor-pointer"
                              >
                                Save &amp; Mount
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
