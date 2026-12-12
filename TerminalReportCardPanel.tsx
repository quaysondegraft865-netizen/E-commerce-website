import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Printer, Search } from 'lucide-react';
import {
  AttendanceRecord,
  BoardingHouse,
  DisciplineRecord,
  Enrollment,
  SchoolTenant,
  StudentProfile,
} from '../types';
import { STUDENT_PASSPORT_PHOTO } from '../data/seedData';
import { SchoolLogo } from './SchoolLogo';

interface TerminalReportCardPanelProps {
  school?: SchoolTenant;
  academicYear: string;
  semester: number;
  students: StudentProfile[];
  enrollments: Enrollment[];
  attendanceRecords: AttendanceRecord[];
  disciplineRecords: DisciplineRecord[];
  houses: BoardingHouse[];
  initialStudentId?: string | null;
}

const GRADE_TO_POINT: Record<string, { num: number; remark: string }> = {
  A1: { num: 1, remark: 'Excellent' },
  B2: { num: 2, remark: 'Very Good' },
  B3: { num: 3, remark: 'Good' },
  C4: { num: 4, remark: 'Credit' },
  C5: { num: 5, remark: 'Credit' },
  C6: { num: 6, remark: 'Credit' },
  D7: { num: 7, remark: 'Pass' },
  E8: { num: 8, remark: 'Pass' },
  F9: { num: 9, remark: 'Fail' },
};

export const TerminalReportCardPanel: React.FC<TerminalReportCardPanelProps> = ({
  school,
  academicYear,
  semester,
  students,
  enrollments,
  attendanceRecords,
  disciplineRecords,
  houses,
  initialStudentId,
}) => {
  const activeStudents = useMemo(
    () => students.filter((s) => !s.isAlumni && s.inSchool),
    [students]
  );

  // Prefer a student who already has graded enrollments as default preview
  const defaultStudentId = useMemo(() => {
    if (initialStudentId && activeStudents.some((s) => s.studentId === initialStudentId)) {
      return initialStudentId;
    }
    const gradedStudentIds = new Set(enrollments.map((e) => e.studentId));
    const withGrades = activeStudents.find((s) => gradedStudentIds.has(s.studentId));
    return withGrades?.studentId || activeStudents[0]?.studentId || '';
  }, [initialStudentId, activeStudents, enrollments]);

  const [selectedId, setSelectedId] = useState(defaultStudentId);
  const [search, setSearch] = useState('');
  const [formFilter, setFormFilter] = useState<'all' | 100 | 200 | 300>('all');
  const [formTeacherRemark, setFormTeacherRemark] = useState(
    'Shows steady academic focus and participates constructively in class activities.'
  );
  const [headmasterRemark, setHeadmasterRemark] = useState(
    'Commendable effort this term. Keep striving for WAEC excellence.'
  );
  const [nextTermDate, setNextTermDate] = useState('2026-09-07');

  useEffect(() => {
    if (initialStudentId && activeStudents.some((s) => s.studentId === initialStudentId)) {
      setSelectedId(initialStudentId);
    }
  }, [initialStudentId, activeStudents]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeStudents
      .filter((s) => {
        if (formFilter !== 'all' && s.level !== formFilter) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.indexNumber.toLowerCase().includes(q) ||
          (s.className || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 80);
  }, [activeStudents, search, formFilter]);

  const student = useMemo(
    () => activeStudents.find((s) => s.studentId === selectedId) || activeStudents[0],
    [activeStudents, selectedId]
  );

  const primaryColor = school?.primaryColor || '#134229';
  const accentColor = school?.accentColor || '#E8CA43';

  // Compute per-subject class average for comparison
  const subjectAverages = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const e of enrollments) {
      if (e.underReview || typeof e.totalScore !== 'number') continue;
      const key = e.courseCode.toUpperCase();
      const prev = map.get(key) || { sum: 0, count: 0 };
      map.set(key, { sum: prev.sum + e.totalScore, count: prev.count + 1 });
    }
    const avg = new Map<string, number>();
    for (const [k, v] of map.entries()) {
      avg.set(k, Math.round((v.sum / v.count) * 10) / 10);
    }
    return avg;
  }, [enrollments]);

  const studentEnrollments = useMemo(() => {
    if (!student) return [];
    return enrollments.filter((e) => e.studentId === student.studentId);
  }, [enrollments, student]);

  const summary = useMemo(() => {
    const released = studentEnrollments.filter(
      (e) => !e.underReview && typeof e.totalScore === 'number' && e.grade
    );
    const totalScore = released.reduce((s, e) => s + (e.totalScore || 0), 0);
    const average = released.length > 0 ? (totalScore / released.length).toFixed(1) : '—';

    const points = released
      .map((e) => GRADE_TO_POINT[(e.grade || '').toUpperCase()]?.num ?? 9)
      .sort((a, b) => a - b);
    const bestSix =
      points.length >= 6
        ? String(points.slice(0, 6).reduce((a, b) => a + b, 0))
        : points.length > 0
        ? `${points.reduce((a, b) => a + b, 0)} (${points.length} subj)`
        : '—';

    const att = student
      ? attendanceRecords.filter((a) => a.studentId === student.studentId)
      : [];
    const presentDays = att.filter((a) => a.status === 'present' || a.status === 'late').length;

    const disc = student
      ? disciplineRecords.filter((d) => d.studentId === student.studentId)
      : [];
    const commendations = disc.filter((d) => d.severity === 'commendation').length;
    const infractions = disc.filter((d) => d.severity !== 'commendation').length;
    const conductLabel =
      infractions === 0 && commendations > 0
        ? 'Exemplary'
        : infractions === 0
        ? 'Satisfactory'
        : infractions === 1
        ? 'Needs Attention'
        : 'Under Guidance';

    return {
      releasedCount: released.length,
      heldCount: studentEnrollments.filter((e) => e.underReview).length,
      average,
      bestSix,
      presentDays,
      totalAttDays: att.length,
      conductLabel,
    };
  }, [studentEnrollments, attendanceRecords, disciplineRecords, student]);

  const houseName = useMemo(() => {
    if (!student?.houseId) return student?.residency === 'day' ? 'Day Student' : 'Unassigned';
    return houses.find((h) => h.id === student.houseId)?.name || 'Boarding';
  }, [houses, student]);

  return (
    <div className="space-y-5">
      {/* Controls Bar (hidden when printing) */}
      <div className="no-print bg-white border border-[#DFE6E1] rounded-[4px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#14221B] flex items-center gap-2">
              <FileText className="w-5 h-5" style={{ color: primaryColor }} />
              <span>Terminal Report Card Studio</span>
            </h2>
            <p className="text-xs text-[#56665D]">
              Generate and print official WAEC A1–F9 terminal report sheets branded with your school crest and motto.
            </p>
          </div>
          <button
            type="button"
            disabled={!student}
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-[4px] cursor-pointer hover:opacity-95 disabled:opacity-40 self-start sm:self-auto whitespace-nowrap"
            style={{ backgroundColor: primaryColor }}
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          <div className="md:col-span-4 relative">
            <Search className="w-3.5 h-3.5 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, index, or class..."
              className="w-full pl-8 pr-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white focus:outline-none focus:border-[#134229]"
            />
          </div>
          <select
            value={String(formFilter)}
            onChange={(e) =>
              setFormFilter(
                e.target.value === 'all' ? 'all' : (Number(e.target.value) as 100 | 200 | 300)
              )
            }
            aria-label="Filter by form"
            className="md:col-span-2 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
          >
            <option value="all">All Forms</option>
            <option value="100">Form 1</option>
            <option value="200">Form 2</option>
            <option value="300">Form 3</option>
          </select>
          <select
            value={student?.studentId || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Select student report card"
            className="md:col-span-4 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white font-mono-num"
          >
            {filteredStudents.map((s) => (
              <option key={s.studentId} value={s.studentId}>
                {s.indexNumber} — {s.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={nextTermDate}
            onChange={(e) => setNextTermDate(e.target.value)}
            aria-label="Next term reopening date"
            title="Next term reopening date"
            className="md:col-span-2 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white font-mono-num"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-[#3C4B43]">Form Teacher&apos;s Remarks</span>
            <input
              value={formTeacherRemark}
              onChange={(e) => setFormTeacherRemark(e.target.value)}
              className="w-full px-3 py-1.5 border border-[#CED7D1] rounded-[4px]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-[#3C4B43]">Headmaster / Headmistress Remarks</span>
            <input
              value={headmasterRemark}
              onChange={(e) => setHeadmasterRemark(e.target.value)}
              className="w-full px-3 py-1.5 border border-[#CED7D1] rounded-[4px]"
            />
          </label>
        </div>
      </div>

      {/* Printable Report Sheet */}
      {!student ? (
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-10 text-center text-xs text-[#56665D]">
          No active students found in this school database.
        </div>
      ) : (
        <article className="print-container bg-white border border-[#CBD6CF] rounded-[4px] shadow-xs max-w-[900px] mx-auto overflow-hidden">
          {/* Branded School Letterhead */}
          <div
            className="px-6 py-5 text-white flex items-center justify-between gap-4"
            style={{
              backgroundColor: primaryColor,
              borderBottom: `4px solid ${accentColor}`,
            }}
          >
            <SchoolLogo school={school} variant="dark" className="w-16 h-16 shrink-0" />
            <div className="text-center flex-1 min-w-0">
              <p className="text-[10.5px] uppercase tracking-[0.2em] text-white/80">
                Ghana Education Service · Senior High School
              </p>
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight leading-tight mt-0.5">
                {school?.name || 'Nkroful Agricultural Technical SHS'}
              </h1>
              {school?.motto && (
                <p className="text-xs italic mt-0.5" style={{ color: accentColor }}>
                  &ldquo;{school.motto}&rdquo;
                </p>
              )}
              <p className="text-[11px] text-white/80 mt-0.5">
                {[school?.town, school?.region, school?.phone].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="w-14 h-16 rounded-[4px] overflow-hidden border border-white/40 bg-white shrink-0">
              <img
                src={student.photoUrl || STUDENT_PASSPORT_PHOTO}
                alt={student.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          <div className="p-6 space-y-5 text-xs text-[#14221B]">
            <div className="text-center pb-2 border-b border-[#DCE3DF]">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
                Student Terminal Academic Report
              </h2>
              <p className="text-[11px] text-[#56665D] font-mono-num mt-0.5">
                Academic Year: {academicYear} · Semester {semester} · Next Term Begins: {nextTermDate}
              </p>
            </div>

            {/* Bio Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAF8] border border-[#E2E8E4] rounded-[4px] p-3.5">
              <div className="col-span-2">
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">Student Name</p>
                <p className="font-bold text-[13px] mt-0.5">{student.name}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">Index Number</p>
                <p className="font-mono-num font-bold mt-0.5">{student.indexNumber}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">Gender</p>
                <p className="font-medium mt-0.5">{student.gender}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">Programme</p>
                <p className="font-medium mt-0.5">{student.programme}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">Form / Class</p>
                <p className="font-medium mt-0.5">
                  {student.className || `Form ${Math.max(1, Math.floor(student.level / 100))}`}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">House / Status</p>
                <p className="font-medium mt-0.5">{houseName}</p>
              </div>
            </div>

            {/* WAEC Scores Table */}
            <div className="overflow-x-auto border border-[#CBD6CF]">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-[#EEF3F0] text-[#14221B] border-b border-[#CBD6CF]">
                    <th className="py-2 px-3 font-bold">Code</th>
                    <th className="py-2 px-3 font-bold">Subject</th>
                    <th className="py-2 px-3 font-bold text-right">CA (40)</th>
                    <th className="py-2 px-3 font-bold text-right">Exam (60)</th>
                    <th className="py-2 px-3 font-bold text-right">Total (100)</th>
                    <th className="py-2 px-3 font-bold text-right">Class Avg</th>
                    <th className="py-2 px-3 font-bold text-center">Grade</th>
                    <th className="py-2 px-3 font-bold">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E4]">
                  {studentEnrollments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-6 px-3 text-center text-[#56665D]">
                        No subjects registered or graded for this student yet.
                      </td>
                    </tr>
                  ) : (
                    studentEnrollments.map((enr) => {
                      const info = GRADE_TO_POINT[(enr.grade || '').toUpperCase()];
                      const clsAvg = subjectAverages.get(enr.courseCode.toUpperCase());
                      return (
                        <tr key={enr.id}>
                          <td className="py-2 px-3 font-mono-num font-semibold">
                            {enr.courseCode}
                          </td>
                          <td className="py-2 px-3 font-medium">{enr.courseTitle}</td>
                          {enr.underReview ? (
                            <td
                              colSpan={6}
                              className="py-2 px-3 text-center text-[11px] font-semibold text-amber-800 bg-amber-50/70"
                            >
                              RESULT UNDER REVIEW — WITHHELD BY ACADEMIC BOARD
                            </td>
                          ) : (
                            <>
                              <td className="py-2 px-3 text-right font-mono-num">
                                {enr.caScore ?? '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono-num">
                                {enr.examScore ?? '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono-num font-bold">
                                {enr.totalScore ?? '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono-num text-[#56665D]">
                                {clsAvg !== undefined ? clsAvg.toFixed(1) : '—'}
                              </td>
                              <td className="py-2 px-3 text-center font-mono-num font-bold">
                                {enr.grade || '—'}
                              </td>
                              <td className="py-2 px-3 text-[#3C4B43]">
                                {info?.remark || 'Registered'}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#CBD6CF] divide-y sm:divide-y-0 sm:divide-x divide-[#CBD6CF]">
              <div className="p-3 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">
                  Overall Average
                </p>
                <p className="font-mono-num text-base font-bold mt-0.5">
                  {summary.average === '—' ? '—' : `${summary.average}%`}
                </p>
              </div>
              <div className="p-3 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">
                  Best-6 Aggregate
                </p>
                <p className="font-mono-num text-base font-bold mt-0.5">{summary.bestSix}</p>
              </div>
              <div className="p-3 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">Attendance</p>
                <p className="font-mono-num text-base font-bold mt-0.5">
                  {summary.totalAttDays > 0
                    ? `${summary.presentDays} / ${summary.totalAttDays}`
                    : '—'}
                </p>
              </div>
              <div className="p-3 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#56665D]">Conduct</p>
                <p className="text-sm font-bold mt-1">{summary.conductLabel}</p>
              </div>
            </div>

            {/* Remarks & Signatures */}
            <div className="space-y-3 pt-1">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#56665D]">
                  Form Teacher&apos;s Remarks
                </p>
                <p className="mt-1 pb-1.5 border-b border-dotted border-[#8C9B92] text-[#14221B]">
                  {formTeacherRemark}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#56665D]">
                  Headmaster / Headmistress Remarks
                </p>
                <p className="mt-1 pb-1.5 border-b border-dotted border-[#8C9B92] text-[#14221B]">
                  {headmasterRemark}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-[11px] text-[#4B5B52]">
              <div>
                <div className="border-t border-[#4B5B52] pt-1.5 font-medium">
                  Form Teacher&apos;s Signature &amp; Date
                </div>
              </div>
              <div>
                <div className="border-t border-[#4B5B52] pt-1.5 font-medium">
                  Headmaster / Registrar Stamp &amp; Signature
                </div>
              </div>
            </div>

            <p className="text-[10px] text-center text-[#6B7B72] pt-2 border-t border-[#EFF3F0]">
              WAEC Grading Key: A1 (80–100) · B2 (70–79) · B3 (65–69) · C4 (60–64) · C5 (55–59) · C6 (50–54) · D7 (45–49) · E8 (40–44) · F9 (0–39)
            </p>
          </div>
        </article>
      )}
    </div>
  );
};
