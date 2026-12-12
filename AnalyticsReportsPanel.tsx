import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  Building2,
  CalendarCheck,
  Download,
  GraduationCap,
  Search,
  Users,
} from 'lucide-react';
import {
  AttendanceRecord,
  BoardingHouse,
  Course,
  DisciplineRecord,
  Enrollment,
  ExeatRequest,
  LedgerEntry,
  SchoolTenant,
  StaffMember,
  StudentProfile,
} from '../types';
import { downloadCsv } from '../utils/csvExport';

interface AnalyticsReportsPanelProps {
  school?: SchoolTenant;
  academicYear: string;
  semester: number;
  students: StudentProfile[];
  staff: StaffMember[];
  courses: Course[];
  enrollments: Enrollment[];
  ledger: LedgerEntry[];
  attendanceRecords: AttendanceRecord[];
  houses: BoardingHouse[];
  exeats: ExeatRequest[];
  disciplineRecords: DisciplineRecord[];
  onOpenReportCard?: (studentId: string) => void;
}

const WAEC_BANDS = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6', 'D7', 'E8', 'F9'] as const;

const BAND_COLORS: Record<(typeof WAEC_BANDS)[number], string> = {
  A1: '#134229',
  B2: '#1A5A38',
  B3: '#227247',
  C4: '#2E8B57',
  C5: '#4A9E6D',
  C6: '#6FB38B',
  D7: '#D99B26',
  E8: '#C96A22',
  F9: '#B91C1C',
};

export const AnalyticsReportsPanel: React.FC<AnalyticsReportsPanelProps> = ({
  school,
  academicYear,
  semester,
  students,
  staff,
  courses,
  enrollments,
  ledger,
  attendanceRecords,
  houses,
  exeats,
  disciplineRecords,
  onOpenReportCard,
}) => {
  const [riskSearch, setRiskSearch] = useState('');
  const [formFilter, setFormFilter] = useState<'all' | 100 | 200 | 300>('all');
  const [debtorSearch, setDebtorSearch] = useState('');

  const schoolCode = (school?.code || 'SCH').toLowerCase();
  const primaryColor = school?.primaryColor || '#134229';

  const activeStudents = useMemo(
    () =>
      students.filter((s) => {
        if (s.isAlumni || !s.inSchool) return false;
        if (formFilter !== 'all' && s.level !== formFilter) return false;
        return true;
      }),
    [students, formFilter]
  );

  const activeStudentIds = useMemo(
    () => new Set(activeStudents.map((s) => s.studentId)),
    [activeStudents]
  );

  const enrollmentStats = useMemo(() => {
    let male = 0;
    let female = 0;
    let boarding = 0;
    let day = 0;
    const byForm: Record<100 | 200 | 300, { total: number; male: number; female: number }> = {
      100: { total: 0, male: 0, female: 0 },
      200: { total: 0, male: 0, female: 0 },
      300: { total: 0, male: 0, female: 0 },
    };
    const progMap = new Map<string, number>();

    for (const s of activeStudents) {
      if (s.gender === 'FEMALE') female += 1;
      else male += 1;
      if (s.residency === 'day') day += 1;
      else boarding += 1;

      const lvl: 100 | 200 | 300 = s.level === 200 ? 200 : s.level === 300 ? 300 : 100;
      byForm[lvl].total += 1;
      if (s.gender === 'FEMALE') byForm[lvl].female += 1;
      else byForm[lvl].male += 1;

      const prog = s.programme || 'UNASSIGNED';
      progMap.set(prog, (progMap.get(prog) || 0) + 1);
    }

    const programmes = Array.from(progMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return { total: activeStudents.length, male, female, boarding, day, byForm, programmes };
  }, [activeStudents]);

  const gradeStats = useMemo(() => {
    const counts: Record<(typeof WAEC_BANDS)[number], number> = {
      A1: 0,
      B2: 0,
      B3: 0,
      C4: 0,
      C5: 0,
      C6: 0,
      D7: 0,
      E8: 0,
      F9: 0,
    };
    let gradedTotal = 0;
    let scoreSum = 0;
    let underReviewCount = 0;

    for (const e of enrollments) {
      if (formFilter !== 'all' && !activeStudentIds.has(e.studentId)) continue;
      if (e.underReview) underReviewCount += 1;
      const g = (e.grade || '').toUpperCase() as (typeof WAEC_BANDS)[number];
      if (g in counts) {
        counts[g] += 1;
        gradedTotal += 1;
        if (typeof e.totalScore === 'number') scoreSum += e.totalScore;
      }
    }

    const creditPasses =
      counts.A1 + counts.B2 + counts.B3 + counts.C4 + counts.C5 + counts.C6;
    const totalPasses = creditPasses + counts.D7 + counts.E8;
    const maxCount = Math.max(1, ...WAEC_BANDS.map((b) => counts[b]));

    return {
      counts,
      gradedTotal,
      underReviewCount,
      creditRate: gradedTotal > 0 ? Math.round((creditPasses / gradedTotal) * 1000) / 10 : 0,
      passRate: gradedTotal > 0 ? Math.round((totalPasses / gradedTotal) * 1000) / 10 : 0,
      meanScore: gradedTotal > 0 ? Math.round((scoreSum / gradedTotal) * 10) / 10 : 0,
      maxCount,
    };
  }, [enrollments, formFilter, activeStudentIds]);

  const financeStats = useMemo(() => {
    let billed = 0;
    let collected = 0;
    let tuitionBilled = 0;
    let resitBilled = 0;
    const balanceByStudent = new Map<string, { billed: number; paid: number }>();

    for (const l of ledger) {
      if (formFilter !== 'all' && !activeStudentIds.has(l.studentId)) continue;
      const b = Number(l.bill) || 0;
      const p = Number(l.payment) || 0;
      billed += b;
      collected += p;
      if (l.category === 'resit') resitBilled += b;
      else tuitionBilled += b;
      const prev = balanceByStudent.get(l.studentId) || { billed: 0, paid: 0 };
      balanceByStudent.set(l.studentId, { billed: prev.billed + b, paid: prev.paid + p });
    }

    const studentMap = new Map(students.map((s) => [s.studentId, s]));
    const debtors = Array.from(balanceByStudent.entries())
      .map(([studentId, totals]) => {
        const balance = totals.billed - totals.paid;
        const profile = studentMap.get(studentId);
        return {
          studentId,
          indexNumber: profile?.indexNumber || studentId,
          name: profile?.name || studentId,
          className: profile?.className || `Form ${Math.max(1, Math.floor((profile?.level || 100) / 100))}`,
          billed: totals.billed,
          paid: totals.paid,
          balance,
        };
      })
      .filter((d) => d.balance > 0)
      .sort((a, b) => b.balance - a.balance);

    const outstanding = Math.max(0, billed - collected);
    const collectionRate = billed > 0 ? Math.min(100, Math.round((collected / billed) * 1000) / 10) : 0;

    return { billed, collected, outstanding, collectionRate, tuitionBilled, resitBilled, debtors };
  }, [ledger, students, formFilter, activeStudentIds]);

  const attendanceStats = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    for (const a of attendanceRecords) {
      if (formFilter !== 'all' && !activeStudentIds.has(a.studentId)) continue;
      if (a.status === 'present') present += 1;
      else if (a.status === 'late') late += 1;
      else if (a.status === 'absent') absent += 1;
    }
    const total = present + late + absent;
    const rate = total > 0 ? Math.round(((present + late) / total) * 1000) / 10 : 0;
    return { present, late, absent, total, rate };
  }, [attendanceRecords, formFilter, activeStudentIds]);

  const boardingStats = useMemo(() => {
    const totalCapacity = houses.reduce((sum, h) => sum + (Number(h.capacity) || 0), 0);
    const allBoarders = students.filter(
      (s) => !s.isAlumni && s.inSchool && s.residency !== 'day'
    ).length;
    const activeExeats = exeats.filter((e) => e.status === 'approved').length;
    const occupancy =
      totalCapacity > 0 ? Math.min(100, Math.round((allBoarders / totalCapacity) * 100)) : 0;
    return { totalCapacity, allBoarders, activeExeats, occupancy, houseCount: houses.length };
  }, [houses, students, exeats]);

  const atRiskStudents = useMemo(() => {
    const scoresByStudent = new Map<string, { sum: number; count: number; weak: number }>();
    for (const e of enrollments) {
      if (!activeStudentIds.has(e.studentId)) continue;
      if (typeof e.totalScore !== 'number' || e.status !== 'graded') continue;
      const cur = scoresByStudent.get(e.studentId) || { sum: 0, count: 0, weak: 0 };
      cur.sum += e.totalScore;
      cur.count += 1;
      const g = (e.grade || '').toUpperCase();
      if (g === 'D7' || g === 'E8' || g === 'F9') cur.weak += 1;
      scoresByStudent.set(e.studentId, cur);
    }

    const absencesByStudent = new Map<string, number>();
    for (const a of attendanceRecords) {
      if (a.status === 'absent' && activeStudentIds.has(a.studentId)) {
        absencesByStudent.set(a.studentId, (absencesByStudent.get(a.studentId) || 0) + 1);
      }
    }

    const conductByStudent = new Map<string, number>();
    for (const d of disciplineRecords) {
      if (
        d.status === 'open' &&
        (d.severity === 'moderate' || d.severity === 'major') &&
        activeStudentIds.has(d.studentId)
      ) {
        conductByStudent.set(d.studentId, (conductByStudent.get(d.studentId) || 0) + 1);
      }
    }

    const flagged: {
      student: StudentProfile;
      avgScore: number | null;
      weakSubjects: number;
      absences: number;
      openConduct: number;
      reasons: string[];
      severity: 'high' | 'watch';
    }[] = [];

    for (const student of activeStudents) {
      const sc = scoresByStudent.get(student.studentId);
      const avgScore = sc && sc.count > 0 ? Math.round((sc.sum / sc.count) * 10) / 10 : null;
      const weakSubjects = sc?.weak || 0;
      const absences = absencesByStudent.get(student.studentId) || 0;
      const openConduct = conductByStudent.get(student.studentId) || 0;

      const reasons: string[] = [];
      if (avgScore !== null && avgScore < 50) reasons.push(`Low avg (${avgScore}%)`);
      if (weakSubjects >= 2) reasons.push(`${weakSubjects} D7–F9 grades`);
      if (absences >= 2) reasons.push(`${absences} absences`);
      if (openConduct >= 1) reasons.push(`${openConduct} open conduct case`);

      if (reasons.length > 0) {
        flagged.push({
          student,
          avgScore,
          weakSubjects,
          absences,
          openConduct,
          reasons,
          severity:
            (avgScore !== null && avgScore < 40) || openConduct >= 1 || reasons.length >= 2
              ? 'high'
              : 'watch',
        });
      }
    }

    return flagged.sort((a, b) => {
      if (a.severity !== b.severity) return a.severity === 'high' ? -1 : 1;
      return b.reasons.length - a.reasons.length;
    });
  }, [activeStudents, activeStudentIds, enrollments, attendanceRecords, disciplineRecords]);

  const visibleRisk = useMemo(() => {
    const q = riskSearch.trim().toLowerCase();
    if (!q) return atRiskStudents.slice(0, 15);
    return atRiskStudents
      .filter(
        (r) =>
          r.student.name.toLowerCase().includes(q) ||
          r.student.indexNumber.toLowerCase().includes(q) ||
          (r.student.className || '').toLowerCase().includes(q)
      )
      .slice(0, 25);
  }, [atRiskStudents, riskSearch]);

  const visibleDebtors = useMemo(() => {
    const q = debtorSearch.trim().toLowerCase();
    if (!q) return financeStats.debtors.slice(0, 10);
    return financeStats.debtors
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.indexNumber.toLowerCase().includes(q) ||
          d.className.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [financeStats.debtors, debtorSearch]);

  const exportGradeSummary = () => {
    downloadCsv(
      `${schoolCode}-waec-grade-distribution.csv`,
      ['WAEC Grade', 'Count', 'Share (%)'],
      WAEC_BANDS.map((band) => [
        band,
        gradeStats.counts[band],
        gradeStats.gradedTotal > 0
          ? ((gradeStats.counts[band] / gradeStats.gradedTotal) * 100).toFixed(1)
          : '0.0',
      ])
    );
  };

  const exportArrearsReport = () => {
    downloadCsv(
      `${schoolCode}-fee-arrears-report.csv`,
      ['Index Number', 'Student Name', 'Class', 'Total Billed (GHS)', 'Total Paid (GHS)', 'Balance (GHS)'],
      financeStats.debtors.map((d) => [
        d.indexNumber,
        d.name,
        d.className,
        d.billed.toFixed(2),
        d.paid.toFixed(2),
        d.balance.toFixed(2),
      ])
    );
  };

  const exportRiskReport = () => {
    downloadCsv(
      `${schoolCode}-at-risk-students.csv`,
      ['Priority', 'Index Number', 'Student Name', 'Class', 'Average (%)', 'D7-F9 Count', 'Absences', 'Open Conduct', 'Flags'],
      atRiskStudents.map((r) => [
        r.severity.toUpperCase(),
        r.student.indexNumber,
        r.student.name,
        r.student.className || `Level ${r.student.level}`,
        r.avgScore ?? 'N/A',
        r.weakSubjects,
        r.absences,
        r.openConduct,
        r.reasons.join('; '),
      ])
    );
  };

  const exportEnrollmentReport = () => {
    downloadCsv(
      `${schoolCode}-programme-enrollment.csv`,
      ['Programme / Learning Area', 'Active Students', 'Share (%)'],
      enrollmentStats.programmes.map((p) => [
        p.name,
        p.count,
        enrollmentStats.total > 0 ? ((p.count / enrollmentStats.total) * 100).toFixed(1) : '0.0',
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Cohort Filter */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#14221B] flex items-center gap-2">
            <BarChart3 className="w-5 h-5" style={{ color: primaryColor }} />
            <span>Executive Analytics &amp; Reports</span>
          </h2>
          <p className="text-xs text-[#56665D] mt-0.5">
            {school?.name || 'School'} · {academicYear} (Semester {semester}) · Live metrics across{' '}
            <span className="font-mono-num">{enrollmentStats.total.toLocaleString()}</span> active students,{' '}
            <span className="font-mono-num">{staff.length}</span> staff, and{' '}
            <span className="font-mono-num">{courses.filter((c) => c.isMounted !== false).length}</span> mounted subjects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex bg-[#E7EDE9] p-0.5 rounded-[4px]">
            {(
              [
                ['all', 'All Forms'],
                [100, 'Form 1'],
                [200, 'Form 2'],
                [300, 'Form 3'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={String(val)}
                type="button"
                onClick={() => setFormFilter(val)}
                className={`px-3 py-1.5 rounded-[3px] font-medium cursor-pointer whitespace-nowrap ${
                  formFilter === val ? 'bg-white text-[#14221B] shadow-xs' : 'text-[#56665D]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportEnrollmentReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#CED7D1] hover:bg-[#F4F7F5] rounded-[4px] font-medium text-[#14221B] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Enrollment</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#56665D] flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-[#134229]" />
            <span>WAEC Credit Rate (A1–C6)</span>
          </p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
            {gradeStats.gradedTotal > 0 ? `${gradeStats.creditRate}%` : '—'}
          </p>
          <p className="text-[11px] text-[#56665D] mt-0.5 font-mono-num">
            Mean {gradeStats.meanScore}% · {gradeStats.gradedTotal} graded
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#56665D] flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5 text-[#134229]" />
            <span>Fee Collection Rate</span>
          </p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
            {financeStats.billed > 0 ? `${financeStats.collectionRate}%` : '—'}
          </p>
          <p className="text-[11px] text-[#56665D] mt-0.5 font-mono-num">
            GH₵ {financeStats.collected.toLocaleString()} / {financeStats.billed.toLocaleString()}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#56665D] flex items-center gap-1.5">
            <CalendarCheck className="w-3.5 h-3.5 text-[#134229]" />
            <span>Attendance Rate</span>
          </p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
            {attendanceStats.total > 0 ? `${attendanceStats.rate}%` : '—'}
          </p>
          <p className="text-[11px] text-[#56665D] mt-0.5 font-mono-num">
            {attendanceStats.present} present · {attendanceStats.late} late · {attendanceStats.absent} absent
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#56665D] flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#134229]" />
            <span>Boarding Occupancy</span>
          </p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
            {boardingStats.totalCapacity > 0 ? `${boardingStats.occupancy}%` : '—'}
          </p>
          <p className="text-[11px] text-[#56665D] mt-0.5 font-mono-num">
            {boardingStats.houseCount} houses · {boardingStats.activeExeats} active exeats
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* WAEC A1–F9 Grade Distribution */}
        <section className="lg:col-span-7 bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#14221B]">
                WAEC A1–F9 Grade Distribution
              </h3>
              <p className="text-[11.5px] text-[#56665D]">
                Overall pass rate (A1–E8):{' '}
                <span className="font-mono-num font-semibold text-[#14221B]">
                  {gradeStats.passRate}%
                </span>
                {gradeStats.underReviewCount > 0 && (
                  <>
                    {' '}·{' '}
                    <span className="text-amber-700 font-medium">
                      {gradeStats.underReviewCount} under review
                    </span>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={exportGradeSummary}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#2D3C34] bg-white border border-[#CED7D1] hover:bg-[#F4F7F5] rounded-[3px] cursor-pointer"
            >
              <Download className="w-3 h-3" />
              CSV
            </button>
          </div>

          {gradeStats.gradedTotal === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[#6B7B72] bg-[#FAFBF9] border border-dashed border-[#DCE3DF] rounded-[4px]">
              No graded WAEC scores recorded for the selected cohort yet.
            </div>
          ) : (
            <div className="h-52 flex items-end justify-between gap-2 sm:gap-3 pt-6 pb-1 px-2 bg-[#FAFBF9] border border-[#E7EDE9] rounded-[4px]">
              {WAEC_BANDS.map((band) => {
                const count = gradeStats.counts[band];
                const pct = Math.round((count / gradeStats.maxCount) * 100);
                const share = ((count / gradeStats.gradedTotal) * 100).toFixed(0);
                return (
                  <div
                    key={band}
                    className="flex-1 flex flex-col items-center h-full justify-end group"
                    title={`${band}: ${count} scripts (${share}%)`}
                  >
                    <span className="font-mono-num text-[10.5px] font-semibold text-[#3C4B43] mb-1">
                      {count}
                    </span>
                    <div className="w-full max-w-[42px] bg-[#E7EDE9] rounded-t-[3px] flex items-end h-[135px] overflow-hidden">
                      <div
                        className="w-full rounded-t-[3px] transition-all duration-300"
                        style={{
                          height: `${count > 0 ? Math.max(6, pct) : 0}%`,
                          backgroundColor: BAND_COLORS[band],
                        }}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] font-bold text-[#14221B] mt-1.5">
                      {band}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Demographics & Form Split */}
        <section className="lg:col-span-5 bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4">
          <div>
            <h3 className="font-display text-sm font-bold text-[#14221B] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#134229]" />
              <span>Student Composition</span>
            </h3>
            <p className="text-[11.5px] text-[#56665D] font-mono-num">
              {enrollmentStats.male} Male · {enrollmentStats.female} Female ·{' '}
              {enrollmentStats.boarding} Boarding · {enrollmentStats.day} Day
            </p>
          </div>

          <div className="space-y-3">
            {([100, 200, 300] as const).map((lvl, idx) => {
              const row = enrollmentStats.byForm[lvl];
              const pct =
                enrollmentStats.total > 0
                  ? Math.round((row.total / enrollmentStats.total) * 100)
                  : 0;
              return (
                <div key={lvl} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#14221B]">Form {idx + 1}</span>
                    <span className="font-mono-num text-[#4B5B52]">
                      {row.total.toLocaleString()} ({pct}%) · {row.male}M / {row.female}F
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#E7EDE9] rounded-[2px] overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: primaryColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#E7EDE9] space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#56665D]">
              Top Programmes
            </p>
            <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1 text-xs">
              {enrollmentStats.programmes.map((p) => (
                <div key={p.name} className="flex items-center justify-between gap-2">
                  <span className="text-[#2D3C34] truncate">{p.name}</span>
                  <span className="font-mono-num font-semibold text-[#14221B] shrink-0">
                    {p.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Early-Warning At-Risk Radar & Fee Arrears Watchlist */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Early-Warning Students */}
        <section className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E7EDE9] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#14221B] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Early-Warning Academic &amp; Conduct Radar</span>
              </h3>
              <p className="text-[11px] text-[#56665D]">
                Flags students with average &lt; 50%, 2+ D7–F9 grades, 2+ absences, or open conduct cases.
              </p>
            </div>
            <button
              type="button"
              onClick={exportRiskReport}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#2D3C34] bg-white border border-[#CED7D1] hover:bg-[#F4F7F5] rounded-[3px] cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Export ({atRiskStudents.length})
            </button>
          </div>

          <div className="px-4 py-2.5 bg-[#FAFBF9] border-b border-[#E7EDE9]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7B72] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={riskSearch}
                onChange={(e) => setRiskSearch(e.target.value)}
                placeholder="Filter flagged students..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#CED7D1] rounded-[3px] focus:outline-none focus:border-[#134229]"
              />
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-[#F4F7F5] text-[#3C4B43] border-b border-[#E7EDE9]">
                  <th className="py-2.5 px-4 font-semibold">Student</th>
                  <th className="py-2.5 px-4 font-semibold">Risk Indicators</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF3F0]">
                {visibleRisk.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-[#56665D]">
                      No students currently flagged under early-warning thresholds.
                    </td>
                  </tr>
                ) : (
                  visibleRisk.map((row) => (
                    <tr key={row.student.studentId} className="hover:bg-[#FAFBF9]">
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#14221B]">{row.student.name}</p>
                        <p className="font-mono-num text-[10.5px] text-[#56665D]">
                          {row.student.indexNumber} · {row.student.className || `Level ${row.student.level}`}
                        </p>
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`text-[11px] font-semibold uppercase ${
                            row.severity === 'high' ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {row.severity === 'high' ? 'High' : 'Watch'}
                        </span>
                        <span className="mx-1.5 text-[#B8C4BC]">·</span>
                        <span className="text-[#3C4B43]">{row.reasons.join(', ')}</span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {onOpenReportCard && (
                          <button
                            type="button"
                            onClick={() => onOpenReportCard(row.student.studentId)}
                            className="text-[11px] font-semibold hover:underline cursor-pointer"
                            style={{ color: primaryColor }}
                          >
                            Report Card
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Fee Arrears Watchlist */}
        <section className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E7EDE9] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#14221B] flex items-center gap-1.5">
                <Banknote className="w-4 h-4 text-[#134229]" />
                <span>Outstanding Fee Arrears</span>
              </h3>
              <p className="text-[11px] text-[#56665D] font-mono-num">
                Total outstanding: GH₵ {financeStats.outstanding.toLocaleString()} across{' '}
                {financeStats.debtors.length} account(s)
              </p>
            </div>
            <button
              type="button"
              onClick={exportArrearsReport}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#2D3C34] bg-white border border-[#CED7D1] hover:bg-[#F4F7F5] rounded-[3px] cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Export CSV
            </button>
          </div>

          <div className="px-4 py-2.5 bg-[#FAFBF9] border-b border-[#E7EDE9]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7B72] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={debtorSearch}
                onChange={(e) => setDebtorSearch(e.target.value)}
                placeholder="Search student arrears by name or index number..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#CED7D1] rounded-[3px] focus:outline-none focus:border-[#134229]"
              />
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-[#F4F7F5] text-[#3C4B43] border-b border-[#E7EDE9]">
                  <th className="py-2.5 px-4 font-semibold">Student</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Billed</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Paid</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF3F0]">
                {visibleDebtors.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 px-4 text-center text-[#56665D]">
                      No outstanding fee balances for the selected cohort.
                    </td>
                  </tr>
                ) : (
                  visibleDebtors.map((d) => (
                    <tr key={d.studentId} className="hover:bg-[#FAFBF9]">
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#14221B]">{d.name}</p>
                        <p className="font-mono-num text-[10.5px] text-[#56665D]">
                          {d.indexNumber} · {d.className}
                        </p>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-[#4B5B52]">
                        {d.billed.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-[#134229]">
                        {d.paid.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num font-bold text-red-700">
                        GH₵ {d.balance.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
