import React, { useState } from 'react';
import { Calculator, Printer } from 'lucide-react';
import { Enrollment, StudentProfile } from '../types';
import { formatShsForm } from '../data/learningAreas';
import {
  calculateGradeInfo,
  calculateWaecAggregate,
  getClassification,
  STUDENT_PASSPORT_PHOTO,
} from '../data/seedData';

interface StudentTranscriptProps {
  student: StudentProfile;
  enrollments: Enrollment[];
}

export const StudentTranscript: React.FC<StudentTranscriptProps> = ({
  student,
  enrollments,
}) => {
  const [showSimulator, setShowSimulator] = useState(false);
  const [simScores, setSimScores] = useState<number[]>([78, 74, 72, 68, 66, 64]);
  const gradedEnrollments = enrollments.filter((e) => e.status === 'graded');

  // Group by academicYear + level + semester
  const groupsMap = new Map<
    string,
    { academicYear: string; level: number; semester: number; items: Enrollment[] }
  >();

  gradedEnrollments.forEach((enr) => {
    const key = `${enr.academicYear}_${enr.level}_${enr.semester}`;
    const existing = groupsMap.get(key);
    if (existing) {
      existing.items.push(enr);
    } else {
      groupsMap.set(key, {
        academicYear: enr.academicYear,
        level: enr.level,
        semester: enr.semester,
        items: [enr],
      });
    }
  });

  const semesterGroups = Array.from(groupsMap.values()).sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level;
    return a.semester - b.semester;
  });

  const releasedEnrollments = gradedEnrollments.filter((e) => !e.underReview);
  const overallWaec = calculateWaecAggregate(releasedEnrollments);
  const groupsWithReview = semesterGroups.filter((g) =>
    g.items.some((i) => i.underReview)
  );

  const simGrades = simScores.map((sc) => calculateGradeInfo(sc, 1));
  const simAggregate = simGrades.reduce((sum, g) => sum + g.waecValue, 0);
  const simStanding = getClassification(simAggregate);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-[4px] p-4 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04)] print-container">
      {/* Top notice + Print & WAEC Calculator buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-[13px] font-medium text-[#EF233C]">
          Contact your Form Teacher or Academic Affairs for any assistance.
        </p>
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSimulator((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#134229] bg-[#EAF2EC] hover:bg-[#DCE9E0] rounded-[4px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>
              {showSimulator
                ? 'Hide WAEC Calculator'
                : 'WAEC Aggregate Calculator'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E293B] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-[4px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {groupsWithReview.length > 0 && (
        <div className="mb-5 space-y-2">
          {groupsWithReview.map((grp) => {
            const pendingCount = grp.items.filter((i) => i.underReview).length;
            return (
              <div
                key={`notice_${grp.academicYear}_${grp.semester}`}
                role="status"
                className="bg-amber-50 border border-amber-300 text-amber-950 rounded-[4px] px-4 py-3 text-xs leading-relaxed"
              >
                <p className="font-semibold text-[13px]">
                  Your {grp.academicYear} semester {grp.semester} results are out.
                </p>
                <p className="text-amber-900 mt-0.5">
                  {pendingCount}{' '}
                  {pendingCount === 1 ? 'course is' : 'courses are'} still under review:
                  their results show as soon as they are ready.
                </p>
              </div>
            );
          })}
        </div>
      )}

      {showSimulator && (
        <div className="no-print mb-6 bg-[#F4F7F5] border border-[#CBD6CF] rounded-[4px] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-semibold text-sm text-[#134229]">
              WAEC WASSCE Grade &amp; Best-6 Aggregate Calculator (SHS)
            </h3>
            <span className="text-xs text-[#56665D] tabular-nums">
              Current Best-{overallWaec.usedCount || 6} Aggregate:{' '}
              <strong>
                {overallWaec.subjectCount > 0 ? overallWaec.aggregate : '—'}
              </strong>{' '}
              ({overallWaec.standing})
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
            {simScores.map((val, idx) => {
              const info = simGrades[idx];
              return (
                <div
                  key={idx}
                  className="bg-white border border-[#DFE6E1] rounded-[4px] p-2.5"
                >
                  <label className="block text-[11px] font-medium text-[#2D3C34] mb-1">
                    Subject {idx + 1} (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={val}
                    onChange={(e) => {
                      const clamped = Math.max(
                        0,
                        Math.min(100, Number(e.target.value) || 0)
                      );
                      setSimScores((prev) =>
                        prev.map((item, i) => (i === idx ? clamped : item))
                      );
                    }}
                    className="w-full px-2 py-1 text-xs font-semibold border border-slate-300 rounded-[3px]"
                  />
                  <p className="mt-1 text-[11px] font-bold text-[#134229]">
                    {info.grade} ({info.waecValue}) · {info.interpretation}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-3 flex flex-wrap items-center justify-between gap-3 tabular-nums">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[#56665D]">
                Simulated WAEC Best-6 Aggregate (Lower is stronger · 6 = Best)
              </p>
              <p className="text-lg font-display font-bold text-[#134229]">
                Aggregate {String(simAggregate).padStart(2, '0')} · {simStanding}
              </p>
            </div>
            <span className="text-xs text-[#4B5B52]">
              Grades: {simGrades.map((g) => g.grade).join(' · ')}
            </span>
          </div>
        </div>
      )}

      {/* Student Metadata & Passport Photo */}
      <div className="flex flex-col-reverse md:flex-row justify-between items-start gap-5 sm:gap-6 mb-7">
        <div className="w-full md:flex-1 border border-[#E5E7EB] overflow-x-auto">
          <table className="w-full text-[12px] sm:text-[12.5px]">
            <tbody>
              {[
                ['INDEX NUMBER', student.indexNumber],
                ['NAME', student.name],
                ['GENDER', student.gender],
                ['CERTIFICATE', student.certificate],
                ['LEARNING AREA', student.programme],
                ['CLASS', student.className || formatShsForm(student.level)],
                ['SESSION', student.session],
                ['COMPLETION YEAR', student.gradYear || '2027-09-01'],
              ].map(([label, value], index) => (
                <tr
                  key={label}
                  className={index % 2 === 0 ? 'bg-[#FAFBFD]' : 'bg-white'}
                >
                  <td className="py-1.5 px-2.5 sm:px-3 font-semibold text-[#1E293B] w-[124px] sm:w-[168px] border-b border-r border-[#E5E7EB]">
                    {label}
                  </td>
                  <td className="py-1.5 px-2.5 sm:px-3 text-[#334155] uppercase border-b border-[#E5E7EB] font-medium">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="shrink-0 mx-auto md:mx-0">
          <div className="w-[118px] h-[146px] sm:w-[124px] sm:h-[152px] border border-[#CBD5E1] bg-[#CBEFD9] overflow-hidden rounded-[2px]">
            <img
              src={student.photoUrl || STUDENT_PASSPORT_PHOTO}
              alt={`${student.name} Passport`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Semester / Term Result Tables (SHS WAEC Grading — No GPA/CGPA) */}
      {semesterGroups.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-200 rounded-[4px] text-sm text-slate-500">
          No graded SHS results published yet.
        </div>
      ) : (
        <div className="space-y-8">
          {semesterGroups.map((group) => {
            const releasedItems = group.items.filter((item) => !item.underReview);
            const reviewCount = group.items.length - releasedItems.length;
            const termStats = calculateWaecAggregate(releasedItems);

            return (
              <div key={`${group.academicYear}_${group.level}_${group.semester}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-[12.5px] font-bold text-[#1E293B] uppercase tracking-wide">
                    YEAR : {group.academicYear}, {formatShsForm(group.level).toUpperCase()}, SEMESTER : {group.semester}
                  </h3>
                  {reviewCount > 0 && (
                    <span className="text-[11px] font-semibold text-amber-800">
                      {reviewCount}{' '}
                      {reviewCount === 1 ? 'course' : 'courses'} under review
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto border border-[#CBD5E1]">
                  <table className="w-full text-[12px] tabular-nums border-collapse">
                    <thead>
                      <tr className="bg-[#16442B] text-white uppercase">
                        <th className="py-2 px-3 text-left font-semibold w-[104px]">
                          CODE
                        </th>
                        <th className="py-2 px-3 text-left font-semibold">SUBJECT</th>
                        <th className="py-2 px-3 text-center font-semibold w-[72px]">
                          CA /40
                        </th>
                        <th className="py-2 px-3 text-center font-semibold w-[72px]">
                          EXAM /60
                        </th>
                        <th className="py-2 px-3 text-center font-semibold w-[78px]">
                          SCORE
                        </th>
                        <th className="py-2 px-3 text-center font-semibold w-[108px]">
                          WAEC
                        </th>
                        <th className="py-2 px-3 text-center font-semibold w-[64px]">
                          VAL
                        </th>
                        <th className="py-2 px-3 text-left font-semibold w-[124px]">
                          REMARK
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.items.map((item, idx) => {
                        if (item.underReview) {
                          return (
                            <tr
                              key={item.id}
                              className="border-b border-[#E5E7EB] bg-amber-50/50"
                            >
                              <td className="py-2 px-3 font-medium text-[#1E293B] whitespace-nowrap">
                                {item.courseCode}
                              </td>
                              <td className="py-2 px-3 text-[#334155] uppercase">
                                {item.courseTitle}
                              </td>
                              <td className="py-2 px-3 text-center text-slate-400">—</td>
                              <td className="py-2 px-3 text-center text-slate-400">—</td>
                              <td className="py-2 px-3 text-center text-slate-400">—</td>
                              <td className="py-2 px-3 text-center font-semibold text-amber-800 whitespace-nowrap text-[11px]">
                                UNDER REVIEW
                              </td>
                              <td className="py-2 px-3 text-center text-slate-400">—</td>
                              <td className="py-2 px-3 text-amber-800 text-[11.5px]">
                                Pending release
                              </td>
                            </tr>
                          );
                        }

                        const score = Number(item.totalScore) || 0;
                        const waec = calculateGradeInfo(score, 1);
                        return (
                          <tr
                            key={item.id}
                            className={`border-b border-[#E5E7EB] ${
                              idx % 2 === 0 ? 'bg-white' : 'bg-[#F9FAFB]'
                            }`}
                          >
                            <td className="py-2 px-3 font-medium text-[#1E293B] whitespace-nowrap">
                              {item.courseCode}
                            </td>
                            <td className="py-2 px-3 text-[#334155] uppercase">
                              {item.courseTitle}
                            </td>
                            <td className="py-2 px-3 text-center text-[#475569]">
                              {item.caScore ?? '-'}
                            </td>
                            <td className="py-2 px-3 text-center text-[#475569]">
                              {item.examScore ?? '-'}
                            </td>
                            <td className="py-2 px-3 text-center font-semibold text-[#1E293B]">
                              {score}
                            </td>
                            <td
                              className={`py-2 px-3 text-center font-bold ${
                                waec.grade === 'F9'
                                  ? 'text-[#DC2626]'
                                  : 'text-[#134229]'
                              }`}
                            >
                              {waec.grade}
                            </td>
                            <td className="py-2 px-3 text-center font-medium text-[#1E293B]">
                              {waec.waecValue}
                            </td>
                            <td
                              className={`py-2 px-3 font-medium ${
                                waec.grade === 'F9'
                                  ? 'text-[#DC2626]'
                                  : 'text-[#334155]'
                              }`}
                            >
                              {waec.interpretation}
                            </td>
                          </tr>
                        );
                      })}
                      {/* Term Average Row */}
                      <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] font-bold text-[#1E293B]">
                        <td className="py-2 px-3" colSpan={4}>
                          TERM AVERAGE SCORE : {termStats.averageScore.toFixed(1)}% ·
                          CREDITS (A1–C6) : {termStats.creditsCount}/{termStats.subjectCount}
                          {reviewCount > 0 ? ` (${reviewCount} pending review)` : ''}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {termStats.subjectCount > 0
                            ? `${termStats.averageScore.toFixed(1)}%`
                            : '—'}
                        </td>
                        <td colSpan={3} className="py-2 px-3 text-left">
                          PASSES (A1–E8) : {termStats.passesCount}/{termStats.subjectCount}
                        </td>
                      </tr>
                      {/* WAEC Aggregate Row */}
                      <tr className="bg-[#F1F5F9] font-bold text-[#1E293B]">
                        <td className="py-2 px-3" colSpan={5}>
                          {termStats.usedCount >= 6
                            ? 'WAEC BEST-6 AGGREGATE'
                            : `WAEC AGGREGATE (${termStats.usedCount} SUBJECTS)`}{' '}
                          :{' '}
                          {termStats.subjectCount > 0
                            ? `${String(termStats.aggregate).padStart(2, '0')} · ${termStats.standing}`
                            : 'Pending'}
                        </td>
                        <td colSpan={3} className="py-2 px-3 text-left text-[#134229]">
                          OVERALL BEST-6 :{' '}
                          {overallWaec.subjectCount > 0
                            ? `${String(overallWaec.aggregate).padStart(2, '0')} (${overallWaec.standing})`
                            : 'Pending'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
