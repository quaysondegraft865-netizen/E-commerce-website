import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Download, Lock, Printer, Save, Search } from 'lucide-react';
import {
  expandSlashSubjects,
  getLearningAreaForClass,
} from '../data/learningAreas';
import { calculateGradeInfo } from '../data/seedData';
import { SHS_CLASS_NAMES, SHS_SUBJECT_PRESETS } from '../data/shsClassesRoster';
import { Enrollment, StpScoreRecord, StudentProfile } from '../types';
import { downloadCsv } from '../utils/csvExport';

interface StpAssessmentSheetProps {
  students: StudentProfile[];
  enrollments?: Enrollment[];
  stpRecords: StpScoreRecord[];
  academicYear: string;
  semester: number;
  defaultFormTeacher?: string;
  initialClass?: string;
  initialSubject?: string;
  onSaveStpSheet: (records: Omit<StpScoreRecord, 'updatedAt'>[]) => void;
}

interface ScoreDraft {
  indClass: number;
  midSem: number;
  portfolio: number;
  groupProject: number;
  supervisedExam: number;
}

function clampScore(value: number, max: number): number {
  if (Number.isNaN(value) || value < 0) return 0;
  if (value > max) return max;
  return Math.round(value * 10) / 10;
}

export const StpAssessmentSheet: React.FC<StpAssessmentSheetProps> = ({
  students,
  enrollments = [],
  stpRecords,
  academicYear,
  semester,
  defaultFormTeacher = '',
  initialClass,
  initialSubject,
  onSaveStpSheet,
}) => {
  const availableClasses = useMemo(() => {
    const extra = Array.from(
      new Set(students.map((s) => s.className).filter((c): c is string => Boolean(c)))
    ).filter((c) => !SHS_CLASS_NAMES.includes(c));
    return [...SHS_CLASS_NAMES, ...extra];
  }, [students]);

  const [selectedClass, setSelectedClass] = useState<string>(
    initialClass || availableClasses[0] || '2 APPLIED TECH 1'
  );
  const [subject, setSubject] = useState<string>(
    initialSubject || 'MATHEMATICS'
  );
  const [formTeacher, setFormTeacher] = useState<string>(defaultFormTeacher);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [drafts, setDrafts] = useState<Record<string, ScoreDraft>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialClass) {
      setSelectedClass(initialClass);
      setSavedNotice(null);
    }
  }, [initialClass]);

  useEffect(() => {
    if (initialSubject) {
      setSubject(initialSubject);
      setSavedNotice(null);
    }
  }, [initialSubject]);

  const matchedLearningArea = useMemo(
    () => getLearningAreaForClass(selectedClass),
    [selectedClass]
  );

  const classStudents = useMemo(() => {
    const list = students.filter((s) => s.className === selectedClass);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.indexNumber.toLowerCase().includes(q)
    );
  }, [students, selectedClass, searchQuery]);

  const classTotalCount = useMemo(
    () => students.filter((s) => s.className === selectedClass).length,
    [students, selectedClass]
  );

  const registeredStudentIds = useMemo(() => {
    const activePairs = new Set(
      enrollments
        .filter((e) => e.status === 'registered' || e.status === 'graded')
        .map((e) => `${e.studentId}__${e.level}`)
    );
    return new Set(
      students
        .filter((s) => activePairs.has(`${s.studentId}__${s.level}`))
        .map((s) => s.studentId)
    );
  }, [students, enrollments]);

  const classRegisteredCount = useMemo(
    () =>
      students.filter(
        (s) => s.className === selectedClass && registeredStudentIds.has(s.studentId)
      ).length,
    [students, selectedClass, registeredStudentIds]
  );

  const normalizedSubject = subject.trim().toUpperCase() || 'GENERAL SUBJECT';

  const getScoreForStudent = (student: StudentProfile): ScoreDraft => {
    const key = `${selectedClass}__${normalizedSubject}__${student.studentId}`;
    if (drafts[key]) return drafts[key];
    const saved = stpRecords.find((r) => r.id === key);
    if (saved) {
      return {
        indClass: saved.indClass,
        midSem: saved.midSem,
        portfolio: saved.portfolio,
        groupProject: saved.groupProject,
        supervisedExam: saved.supervisedExam,
      };
    }
    return {
      indClass: 0,
      midSem: 0,
      portfolio: 0,
      groupProject: 0,
      supervisedExam: 0,
    };
  };

  const updateField = (
    student: StudentProfile,
    field: keyof ScoreDraft,
    rawVal: string,
    max: number
  ) => {
    if (!registeredStudentIds.has(student.studentId)) return;
    const key = `${selectedClass}__${normalizedSubject}__${student.studentId}`;
    const current = getScoreForStudent(student);
    const clamped = clampScore(Number(rawVal), max);
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        ...current,
        [field]: clamped,
      },
    }));
  };

  const handleSaveAll = () => {
    const fullClassRoster = students.filter((s) => s.className === selectedClass);
    const eligibleRoster = fullClassRoster.filter((s) =>
      registeredStudentIds.has(s.studentId)
    );
    if (eligibleRoster.length === 0) {
      setSavedNotice(
        `Blocked: No students in ${selectedClass} have registered yet. Result and STP upload cannot open until students register.`
      );
      return;
    }

    const payload: Omit<StpScoreRecord, 'updatedAt'>[] = eligibleRoster.map(
      (student) => {
        const sc = getScoreForStudent(student);
        const totalScore =
          sc.indClass +
          sc.midSem +
          sc.portfolio +
          sc.groupProject +
          sc.supervisedExam;
        const { grade } = calculateGradeInfo(totalScore, 1);
        return {
          id: `${selectedClass}__${normalizedSubject}__${student.studentId}`,
          className: selectedClass,
          subject: normalizedSubject,
          formTeacher: formTeacher.trim() || undefined,
          academicYear,
          semester,
          studentId: student.studentId,
          indexNumber: student.indexNumber,
          studentName: student.name,
          indClass: sc.indClass,
          midSem: sc.midSem,
          portfolio: sc.portfolio,
          groupProject: sc.groupProject,
          supervisedExam: sc.supervisedExam,
          totalScore,
          grade,
        };
      }
    );

    onSaveStpSheet(payload);
    setSavedNotice(
      `Saved WAEC STP Assessment Sheet for ${selectedClass} · ${normalizedSubject} (${payload.length} registered student(s); ${
        fullClassRoster.length - payload.length
      } unregistered locked).`
    );
  };

  const handleExportCsv = () => {
    const fullClassRoster = students.filter((s) => s.className === selectedClass);
    const rows = fullClassRoster.map((student, idx) => {
      const sc = getScoreForStudent(student);
      const total =
        sc.indClass +
        sc.midSem +
        sc.portfolio +
        sc.groupProject +
        sc.supervisedExam;
      const { grade } = calculateGradeInfo(total, 1);
      return [
        idx + 1,
        student.indexNumber,
        student.name,
        sc.indClass,
        sc.midSem,
        sc.portfolio,
        sc.groupProject,
        sc.supervisedExam,
        total,
        grade,
      ];
    });

    downloadCsv(
      `STP_${selectedClass.replace(/[^A-Z0-9]+/gi, '_')}_${normalizedSubject.replace(
        /[^A-Z0-9]+/gi,
        '_'
      )}.csv`,
      [
        'N/S',
        'INDEX NUMBER',
        'NAME OF STUDENTS',
        'INDIVIDUAL CLASS ASSESSMENT (15)',
        'MID-SEM EXAMS (15)',
        'PORTFOLIO/PRACTICAL (10)',
        'GROUP PROJECT (20)',
        'SUPERVISED IND. EXAMS (40)',
        'TOTAL (100)',
        'GRADE',
      ],
      rows
    );
  };

  const gradedInSheetCount = useMemo(() => {
    const fullClassRoster = students.filter((s) => s.className === selectedClass);
    return fullClassRoster.filter((student) => {
      const sc = getScoreForStudent(student);
      return (
        sc.indClass +
          sc.midSem +
          sc.portfolio +
          sc.groupProject +
          sc.supervisedExam >
        0
      );
    }).length;
  }, [students, selectedClass, drafts, stpRecords, normalizedSubject]);

  return (
    <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
      {/* Official STP Header */}
      <div className="bg-[#134229] text-white px-4 sm:px-6 py-4 border-b-2 border-[#E8CA43]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg tracking-wide uppercase">
              Nkroful Agric. Senior High School
            </h2>
            <p className="text-xs text-[#E8CA43] font-semibold uppercase tracking-wider mt-0.5">
              Assessment Sheet From STP ·{' '}
              {semester === 1 ? 'First Semester' : `Semester ${semester}`}{' '}
              {academicYear} · NOV, 2026
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-[3px] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-[3px] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sheet</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#E8CA43] hover:bg-[#dfc035] text-[#134229] text-xs font-bold rounded-[3px] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save STP Sheet</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sheet Filters & Metadata */}
      <div className="p-4 sm:p-5 bg-[#F8FAF8] border-b border-[#DFE6E1] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#56665D] mb-1">
              Class ({classTotalCount} students)
            </label>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3 py-2 text-xs font-semibold text-[#14221B] bg-white border border-slate-300 rounded-[4px]"
            >
              {availableClasses.map((cls) => {
                const count = students.filter((s) => s.className === cls).length;
                return (
                  <option key={cls} value={cls}>
                    {cls} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#56665D] mb-1">
              Subject
            </label>
            <input
              list="nats-shs-subjects"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setSavedNotice(null);
              }}
              placeholder="Enter subject name"
              className="w-full px-3 py-2 text-xs font-semibold text-[#14221B] bg-white border border-slate-300 rounded-[4px]"
            />
            <datalist id="nats-shs-subjects">
              {SHS_SUBJECT_PRESETS.map((subj) => (
                <option key={subj} value={subj} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#56665D] mb-1">
              Form Teacher
            </label>
            <input
              type="text"
              value={formTeacher}
              onChange={(e) => setFormTeacher(e.target.value)}
              placeholder="Enter form teacher name"
              className="w-full px-3 py-2 text-xs text-[#14221B] bg-white border border-slate-300 rounded-[4px]"
            />
          </div>

          <div className="no-print">
            <label className="block text-[11px] font-semibold uppercase text-[#56665D] mb-1">
              Filter Students
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or NATS index..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-[4px]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#56665D] tabular-nums">
          <span>
            FORM TEACHER: <strong className="text-[#14221B]">{formTeacher || '—'}</strong> ·
            CLASS: <strong className="text-[#14221B]">{selectedClass}</strong> · SUBJECT:{' '}
            <strong className="text-[#14221B]">{normalizedSubject}</strong>
            {matchedLearningArea && (
              <>
                {' '}
                · AREA:{' '}
                <strong className="text-[#134229]">{matchedLearningArea.name}</strong>
              </>
            )}
          </span>
          <span>
            Registered (Unlocked):{' '}
            <strong className="text-[#134229]">{classRegisteredCount}</strong> /{' '}
            {classTotalCount} · Scored:{' '}
            <strong className="text-[#134229]">{gradedInSheetCount}</strong>
          </span>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-[4px] px-3 py-2 text-[11.5px] text-amber-900 flex items-center gap-2 no-print">
          <Lock className="w-3.5 h-3.5 shrink-0 text-amber-700" />
          <span>
            Only students whose Registration Status is <strong>YES</strong> are unlocked for STP and exam score entry. Students who fail to register remain locked for both Teachers and Admin.
          </span>
        </div>

        {matchedLearningArea && (
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-3 space-y-2 no-print">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#134229]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {matchedLearningArea.name} Subject Combination (Tap to Select Subject)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {matchedLearningArea.coreSubjects.map((s) => {
                const upper = s.toUpperCase();
                const active = normalizedSubject === upper;
                return (
                  <button
                    key={`core-${s}`}
                    type="button"
                    onClick={() => {
                      setSubject(upper);
                      setSavedNotice(null);
                    }}
                    className={`px-2 py-1 text-[11px] font-medium rounded-[3px] border cursor-pointer ${
                      active
                        ? 'bg-[#134229] text-white border-[#134229]'
                        : 'bg-[#F8FAF8] text-[#1E293B] border-slate-300 hover:border-[#134229]'
                    }`}
                  >
                    Core: {s}
                  </button>
                );
              })}
              {matchedLearningArea.compulsoryElectives.map((s) => {
                const expanded = expandSlashSubjects([s]);
                return expanded.map((sub) => {
                  const upper = sub.toUpperCase();
                  const active = normalizedSubject === upper;
                  return (
                    <button
                      key={`comp-${sub}`}
                      type="button"
                      onClick={() => {
                        setSubject(upper);
                        setSavedNotice(null);
                      }}
                      className={`px-2 py-1 text-[11px] font-semibold rounded-[3px] border cursor-pointer ${
                        active
                          ? 'bg-[#134229] text-white border-[#134229]'
                          : 'bg-[#EAF2EC] text-[#134229] border-[#B8D1BF] hover:bg-[#DCE9E0]'
                      }`}
                    >
                      Compulsory: {sub}
                    </button>
                  );
                });
              })}
              {expandSlashSubjects(matchedLearningArea.electiveOptions).map((sub) => {
                const upper = sub.toUpperCase();
                const active = normalizedSubject === upper;
                return (
                  <button
                    key={`opt-${sub}`}
                    type="button"
                    onClick={() => {
                      setSubject(upper);
                      setSavedNotice(null);
                    }}
                    className={`px-2 py-1 text-[11px] font-medium rounded-[3px] border cursor-pointer ${
                      active
                        ? 'bg-[#134229] text-white border-[#134229]'
                        : 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-400'
                    }`}
                  >
                    Option: {sub}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {savedNotice && (
          <div
            className={`px-3 py-2 rounded-[4px] text-xs font-medium no-print border ${
              savedNotice.startsWith('Blocked:')
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {savedNotice}
          </div>
        )}
      </div>

      {/* STP Score Entry Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px] tabular-nums">
          <thead>
            <tr className="bg-[#16442B] text-white text-left">
              <th className="py-2.5 px-3 text-center w-12">N/S</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Index Number</th>
              <th className="py-2.5 px-3 min-w-[190px]">Name of Students</th>
              <th className="py-2.5 px-2 text-center whitespace-nowrap">Reg</th>
              <th className="py-2.5 px-2 text-center whitespace-nowrap">
                Ind. Class
                <span className="block text-[10px] font-normal text-[#E8CA43]">(15)</span>
              </th>
              <th className="py-2.5 px-2 text-center whitespace-nowrap">
                Mid-Sem
                <span className="block text-[10px] font-normal text-[#E8CA43]">(15)</span>
              </th>
              <th className="py-2.5 px-2 text-center whitespace-nowrap">
                Portfolio/Prac
                <span className="block text-[10px] font-normal text-[#E8CA43]">(10)</span>
              </th>
              <th className="py-2.5 px-2 text-center whitespace-nowrap">
                Group Proj
                <span className="block text-[10px] font-normal text-[#E8CA43]">(20)</span>
              </th>
              <th className="py-2.5 px-2 text-center whitespace-nowrap">
                Supervised Exam
                <span className="block text-[10px] font-normal text-[#E8CA43]">(40)</span>
              </th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Total (100)</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">WAEC Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {classStudents.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-xs text-slate-500">
                  No students match "{searchQuery}" in {selectedClass}.
                </td>
              </tr>
            ) : (
              classStudents.map((student, idx) => {
                const isRegistered = registeredStudentIds.has(student.studentId);
                const sc = getScoreForStudent(student);
                const total =
                  Math.round(
                    (sc.indClass +
                      sc.midSem +
                      sc.portfolio +
                      sc.groupProject +
                      sc.supervisedExam) *
                      10
                  ) / 10;
                const { grade } = calculateGradeInfo(total, 1);

                return (
                  <tr
                    key={student.studentId}
                    className={
                      isRegistered ? 'hover:bg-[#F7FAF8]' : 'bg-slate-50/70'
                    }
                  >
                    <td className="py-2 px-3 text-center text-[#56665D] font-medium">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 font-mono-num text-xs font-semibold text-[#134229] whitespace-nowrap">
                      {student.indexNumber}
                    </td>
                    <td className="py-2 px-3 font-medium text-[#14221B] uppercase">
                      {student.name}
                    </td>
                    <td className="py-2 px-2 text-center whitespace-nowrap">
                      {isRegistered ? (
                        <span className="text-[11px] font-bold text-emerald-700">
                          YES
                        </span>
                      ) : (
                        <span
                          title="Student has not registered courses; STP & Result upload is locked"
                          className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-red-700"
                        >
                          <Lock className="w-3 h-3" />
                          <span>NO</span>
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={15}
                        step="0.5"
                        disabled={!isRegistered}
                        value={sc.indClass}
                        onChange={(e) =>
                          updateField(student, 'indClass', e.target.value, 15)
                        }
                        aria-label={`${student.name} Individual Class Assessment`}
                        className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded-[3px] focus:outline-none focus:border-[#134229] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={15}
                        step="0.5"
                        disabled={!isRegistered}
                        value={sc.midSem}
                        onChange={(e) =>
                          updateField(student, 'midSem', e.target.value, 15)
                        }
                        aria-label={`${student.name} Mid-Sem Exams`}
                        className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded-[3px] focus:outline-none focus:border-[#134229] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step="0.5"
                        disabled={!isRegistered}
                        value={sc.portfolio}
                        onChange={(e) =>
                          updateField(student, 'portfolio', e.target.value, 10)
                        }
                        aria-label={`${student.name} Portfolio Practical`}
                        className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded-[3px] focus:outline-none focus:border-[#134229] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step="0.5"
                        disabled={!isRegistered}
                        value={sc.groupProject}
                        onChange={(e) =>
                          updateField(student, 'groupProject', e.target.value, 20)
                        }
                        aria-label={`${student.name} Group Project`}
                        className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded-[3px] focus:outline-none focus:border-[#134229] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={40}
                        step="0.5"
                        disabled={!isRegistered}
                        value={sc.supervisedExam}
                        onChange={(e) =>
                          updateField(student, 'supervisedExam', e.target.value, 40)
                        }
                        aria-label={`${student.name} Supervised Ind. Exams`}
                        className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded-[3px] focus:outline-none focus:border-[#134229] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-2 px-3 text-center font-bold text-[#14221B]">
                      {isRegistered ? total : '—'}
                    </td>
                    <td
                      className={`py-2 px-3 text-center font-bold ${
                        !isRegistered
                          ? 'text-red-600 text-[11px]'
                          : total === 0
                          ? 'text-slate-400'
                          : grade === 'F9' || grade === 'F'
                          ? 'text-red-600'
                          : 'text-[#134229]'
                      }`}
                    >
                      {!isRegistered ? 'LOCKED' : total === 0 ? '-' : grade}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
