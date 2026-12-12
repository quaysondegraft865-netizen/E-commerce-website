import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Save,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { calculateGradeInfo, LECTURER_AVATAR_PHOTO } from '../data/seedData';
import {
  Announcement,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AttendanceStatus,
  Course,
  DisciplineRecord,
  Enrollment,
  LecturerAssessment,
  PortalMode,
  SchoolTenant,
  StpScoreRecord,
  StudentProfile,
} from '../types';
import { downloadCsv } from '../utils/csvExport';
import {
  formatShsForm,
  getLevelsForSchoolType,
  LEARNING_AREAS,
} from '../data/learningAreas';
import { DisciplinePanel } from './DisciplinePanel';
import { LearningAreasMatrix } from './LearningAreasMatrix';
import { StpAssessmentSheet } from './StpAssessmentSheet';
import { TeacherAssignmentsPanel } from './TeacherAssignmentsPanel';
import { AppFooter } from './AppFooter';
import { SchoolLogo } from './SchoolLogo';

interface TeacherPortalProps {
  school?: SchoolTenant;
  userDisplayName: string;
  userEmail: string;
  courses: Course[];
  enrollments: Enrollment[];
  assessments: LecturerAssessment[];
  students?: StudentProfile[];
  stpRecords?: StpScoreRecord[];
  academicYear?: string;
  semester?: number;
  announcements?: Announcement[];
  attendanceRecords?: AttendanceRecord[];
  assignments?: Assignment[];
  assignmentSubmissions?: AssignmentSubmission[];
  disciplineRecords?: DisciplineRecord[];
  canSwitchPortal: boolean;
  canSwitchAdmin?: boolean;
  onSaveGrade: (enrollmentId: string, caScore: number, examScore: number) => void;
  onSaveOutline: (courseId: string, outlineSummary: string) => void;
  onSaveAttendance?: (
    records: Omit<AttendanceRecord, 'id' | 'updatedAt'>[]
  ) => void;
  onSaveStpSheet?: (records: Omit<StpScoreRecord, 'updatedAt'>[]) => void;
  onCreateAssignment?: (
    payload: Omit<Assignment, 'id' | 'createdBy' | 'status' | 'createdAt'>
  ) => void;
  onToggleAssignmentStatus?: (assignmentId: string) => void;
  onDeleteAssignment?: (assignmentId: string) => void;
  onGradeSubmission?: (submissionId: string, score: number, feedback: string) => void;
  onAddDisciplineRecord?: (
    record: Omit<DisciplineRecord, 'id' | 'reportedBy' | 'createdAt' | 'status'>
  ) => void;
  onSwitchPortal: (mode: PortalMode) => void;
  onLogout: () => void;
  onBackToLanding?: () => void;
}

type TeacherRoute =
  | 'overview'
  | 'stp'
  | 'gradebook'
  | 'assignments'
  | 'attendance'
  | 'discipline'
  | 'outlines'
  | 'assessments';

export const TeacherPortal: React.FC<TeacherPortalProps> = ({
  school,
  userDisplayName,
  userEmail,
  courses,
  enrollments,
  assessments,
  students = [],
  stpRecords = [],
  academicYear = '2026/2027',
  semester = 1,
  announcements = [],
  attendanceRecords = [],
  assignments = [],
  assignmentSubmissions = [],
  disciplineRecords = [],
  canSwitchPortal,
  canSwitchAdmin = false,
  onSaveGrade,
  onSaveOutline,
  onSaveAttendance,
  onSaveStpSheet,
  onCreateAssignment,
  onToggleAssignmentStatus,
  onDeleteAssignment,
  onGradeSubmission,
  onAddDisciplineRecord,
  onSwitchPortal,
  onLogout,
  onBackToLanding,
}) => {
  const [route, setRoute] = useState<TeacherRoute>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [outlinesTab, setOutlinesTab] = useState<'learning-areas' | 'syllabi'>(
    'learning-areas'
  );
  const [stpTargetClass, setStpTargetClass] = useState<string>('');
  const [stpTargetSubject, setStpTargetSubject] = useState<string>('');
  const [syllabusFormFilter, setSyllabusFormFilter] = useState<number>(200);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id || 'SHS2-MATH'
  );
  const [attendanceDate, setAttendanceDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [attendanceDrafts, setAttendanceDrafts] = useState<
    Record<string, AttendanceStatus>
  >({});
  const [scoreDrafts, setScoreDrafts] = useState<
    Record<string, { ca: number; exam: number }>
  >({});
  const [outlineDrafts, setOutlineDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const mountedCourses = courses.filter((c) => c.isMounted !== false);
  const sortedCourses = [...courses].sort(
    (a, b) => Number(b.isMounted !== false) - Number(a.isMounted !== false)
  );
  const selectedCourse =
    courses.find((c) => c.id === selectedCourseId) ||
    mountedCourses[0] ||
    courses[0];
  const courseEnrollments = enrollments.filter(
    (e) =>
      e.courseId === selectedCourse?.id &&
      (e.status === 'registered' || e.status === 'graded')
  );
  const facultyNotices = announcements.filter(
    (a) => a.audience === 'all' || a.audience === 'teacher'
  );

  const handleSaveGrade = (enr: Enrollment) => {
    const draft = scoreDrafts[enr.id] || {
      ca: enr.caScore ?? 0,
      exam: enr.examScore ?? 0,
    };
    const caScore = Math.max(0, Math.min(40, Number(draft.ca) || 0));
    const examScore = Math.max(0, Math.min(60, Number(draft.exam) || 0));
    const totalScore = caScore + examScore;
    const { grade } = calculateGradeInfo(totalScore, enr.credits);

    setSavingId(enr.id);
    onSaveGrade(enr.id, caScore, examScore);
    setStatusMessage(
      `Saved ${enr.courseCode} grade (${totalScore} / ${grade}) for ${
        enr.studentName || enr.indexNumber || enr.studentId
      }.`
    );
    setSavingId(null);
  };

  const handleSaveOutline = (course: Course) => {
    const summary = outlineDrafts[course.id] ?? course.outlineSummary ?? '';
    setSavingId(course.id);
    onSaveOutline(course.id, summary.trim());
    setStatusMessage(`Updated syllabus outline for ${course.code}.`);
    setSavingId(null);
  };

  const handleSaveAttendanceSheet = () => {
    if (!selectedCourse || !onSaveAttendance || courseEnrollments.length === 0)
      return;
    setSavingId('attendance-save');
    const payload: Omit<AttendanceRecord, 'id' | 'updatedAt'>[] =
      courseEnrollments.map((enr) => {
        const existingForDate = attendanceRecords.find(
          (r) =>
            r.courseId === selectedCourse.id &&
            r.studentId === enr.studentId &&
            r.date === attendanceDate
        );
        const status: AttendanceStatus =
          attendanceDrafts[`${selectedCourse.id}_${attendanceDate}_${enr.studentId}`] ||
          existingForDate?.status ||
          'present';
        return {
          courseId: selectedCourse.id,
          courseCode: selectedCourse.code,
          studentId: enr.studentId,
          indexNumber: enr.indexNumber || enr.studentId,
          studentName: enr.studentName || 'Student',
          date: attendanceDate,
          status,
          recordedBy: userDisplayName,
        };
      });
    onSaveAttendance(payload);
    setStatusMessage(
      `Saved ${selectedCourse.code} attendance register for ${attendanceDate} (${payload.length} student(s)).`
    );
    setSavingId(null);
  };

  const handleExportGradebookCsv = () => {
    if (!selectedCourse) return;
    const rows = courseEnrollments.map((enr) => [
      enr.indexNumber || enr.studentId,
      enr.studentName || 'Student',
      enr.courseCode,
      enr.caScore ?? 0,
      enr.examScore ?? 0,
      enr.totalScore ?? 0,
      enr.grade || '-',
      enr.status,
    ]);
    downloadCsv(
      `${selectedCourse.code}_gradebook.csv`,
      ['Index Number', 'Student Name', 'Course', 'CA (/40)', 'Exam (/60)', 'Total', 'Grade', 'Status'],
      rows
    );
    setStatusMessage(`Exported ${selectedCourse.code} gradebook to CSV.`);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#DFE6E1] w-[236px]">
      <div
        className="flex items-center justify-between px-4 py-4 text-white"
        style={{
          backgroundColor: school?.primaryColor || '#134229',
          borderBottom: `2px solid ${school?.accentColor || '#E8CA43'}`,
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <SchoolLogo school={school} variant="dark" className="w-10 h-10 shrink-0" />
          <div className="flex flex-col leading-[1.15] font-display font-bold text-[11px] tracking-tight text-white min-w-0">
            <span className="line-clamp-2">
              {school?.shortName || 'NKROFUL AGRIC TECHNICAL SHS'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-white/80 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-[#EBF0EC] flex items-center gap-3">
        <img
          src={LECTURER_AVATAR_PHOTO}
          alt={userDisplayName}
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-full object-cover border border-[#CBD6CF]"
        />
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-[#14221B] truncate">
            {userDisplayName}
          </p>
          <p className="text-[11px] text-[#56665D]">Teacher Portal</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-3 space-y-1 text-[13.5px]">
        {[
          { id: 'overview', label: 'Teacher Overview', icon: LayoutGrid },
          { id: 'stp', label: 'STP Assessment Sheet', icon: FileSpreadsheet },
          { id: 'gradebook', label: 'Gradebook & Scores', icon: ClipboardCheck },
          { id: 'assignments', label: 'Assignments & Tasks', icon: FileText },
          { id: 'attendance', label: 'Attendance Register', icon: CalendarCheck },
          { id: 'discipline', label: 'Conduct & Merits', icon: ShieldAlert },
          { id: 'outlines', label: 'Learning Areas & Syllabi', icon: BookOpen },
          { id: 'assessments', label: 'Student Assessments', icon: MessageSquare },
        ].map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setRoute(item.id as TeacherRoute);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                  : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
              }`}
            >
              <Icon className="w-[17px] h-[17px] text-[#134229] shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-[#2D3C34] hover:bg-red-50 hover:text-red-700 font-medium transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-[17px] h-[17px] shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      {canSwitchPortal && (
        <div className="p-3 border-t border-[#DFE6E1] bg-[#F8FAF8]">
          <p className="text-[11px] font-medium text-[#56665D] mb-2">Switch Portal</p>
          <div
            className={`grid ${
              canSwitchAdmin ? 'grid-cols-3' : 'grid-cols-2'
            } gap-1 bg-[#E7EDE9] p-1 rounded-[4px]`}
          >
            <button
              type="button"
              onClick={() => onSwitchPortal('student')}
              className="px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] text-[#4B5B52] hover:text-[#134229] cursor-pointer whitespace-nowrap"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => onSwitchPortal('teacher')}
              className="px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] bg-[#134229] text-white shadow-xs cursor-pointer whitespace-nowrap"
            >
              Teacher
            </button>
            {canSwitchAdmin && (
              <button
                type="button"
                onClick={() => onSwitchPortal('admin')}
                className="px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] text-[#4B5B52] hover:text-[#134229] cursor-pointer whitespace-nowrap flex items-center justify-center gap-1"
              >
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>
      )}
      {onBackToLanding && (
        <div className="p-3 border-t border-[#DFE6E1] bg-white">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onBackToLanding();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[12px] font-medium text-[#2D3C34] bg-[#F8FAF8] border border-[#CED7D1] rounded-[4px] hover:bg-[#EEF2EF] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Back to landing page</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-dvh w-full flex bg-[#F4F6F4] overflow-x-clip">
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex h-dvh">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-900/40"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="safe-top bg-white border-b border-[#DFE6E1] sticky top-0 z-30">
          <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 text-[#134229] rounded"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="font-display font-semibold text-[14px] sm:text-[15px] text-[#134229] truncate">
                {school?.name || 'Nkroful Agric Technical SHS'} · Faculty Portal
              </span>
            </div>
            <span className="text-xs text-[#56665D] hidden sm:inline shrink-0">
              {userEmail}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 pb-24 lg:pb-7 max-w-[1320px] w-full mx-auto space-y-5">
          {statusMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-[4px] text-[13px] flex items-center justify-between gap-2">
              <span>{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {route === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 tabular-nums">
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 sm:p-5">
                  <p className="text-xs text-[#64748B]">Active Mounted Subjects</p>
                  <p className="mt-1 text-2xl font-display font-bold text-[#1E293B]">
                    {mountedCourses.length}
                  </p>
                  <p className="text-[11px] text-[#56665D] mt-0.5">
                    {courses.length} total in catalog
                  </p>
                </div>
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 sm:p-5">
                  <p className="text-xs text-[#64748B]">Student Enrollments</p>
                  <p className="mt-1 text-2xl font-display font-bold text-[#1E293B]">
                    {enrollments.length}
                  </p>
                </div>
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 sm:p-5">
                  <p className="text-xs text-[#64748B]">Graded Records</p>
                  <p className="mt-1 text-2xl font-display font-bold text-[#1E293B]">
                    {enrollments.filter((e) => e.status === 'graded').length}
                  </p>
                </div>
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 sm:p-5">
                  <p className="text-xs text-[#64748B]">Course Evaluations</p>
                  <p className="mt-1 text-2xl font-display font-bold text-[#1E293B]">
                    {assessments.length}
                  </p>
                </div>
              </div>

              {/* Class Performance Analytics */}
              {(() => {
                const graded = enrollments.filter(
                  (e) => e.status === 'graded' && typeof e.totalScore === 'number'
                );
                const avgScore =
                  graded.length > 0
                    ? graded.reduce((s, e) => s + (e.totalScore || 0), 0) / graded.length
                    : 0;
                const passCount = graded.filter(
                  (e) => e.grade !== 'F9' && e.grade !== 'F'
                ).length;
                const passRate =
                  graded.length > 0 ? Math.round((passCount / graded.length) * 100) : 0;
                const distinctionCount = graded.filter(
                  (e) => e.grade === 'A1' || e.grade === 'B2'
                ).length;

                return (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-3 tabular-nums">
                      <div className="flex items-center justify-between border-b border-[#F1F3F6] pb-2.5">
                        <h2 className="font-display font-semibold text-[15px] text-[#14221B] flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-[#134229]" />
                          <span>Departmental Grade Analytics</span>
                        </h2>
                        <span className="text-xs text-[#56665D]">
                          {graded.length} graded
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="bg-[#F4F7F5] rounded-[4px] p-3">
                          <p className="text-[11px] text-[#56665D]">Mean Score</p>
                          <p className="text-lg font-display font-bold text-[#134229]">
                            {avgScore.toFixed(1)}%
                          </p>
                        </div>
                        <div className="bg-[#F4F7F5] rounded-[4px] p-3">
                          <p className="text-[11px] text-[#56665D]">Pass Rate</p>
                          <p className="text-lg font-display font-bold text-[#134229]">
                            {passRate}%
                          </p>
                        </div>
                        <div className="bg-[#F4F7F5] rounded-[4px] p-3">
                          <p className="text-[11px] text-[#56665D]">WAEC A1 / B2</p>
                          <p className="text-lg font-display font-bold text-[#134229]">
                            {distinctionCount}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-3">
                      <div className="flex items-center justify-between border-b border-[#F1F3F6] pb-2.5">
                        <h2 className="font-display font-semibold text-[15px] text-[#14221B] flex items-center gap-2">
                          <Megaphone className="w-4 h-4 text-[#134229]" />
                          <span>Faculty Notices &amp; Circulars</span>
                        </h2>
                        <span className="text-xs text-[#56665D]">
                          {facultyNotices.length} active
                        </span>
                      </div>
                      {facultyNotices.length === 0 ? (
                        <p className="text-xs text-[#64748B] py-4 text-center">
                          No active faculty notices posted.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#F0F4F1]">
                          {facultyNotices.slice(0, 2).map((n) => (
                            <div key={n.id} className="py-2 first:pt-0 last:pb-0">
                              <p className="text-[13px] font-semibold text-[#134229]">
                                {n.title}
                              </p>
                              <p className="text-xs text-[#4B5B52] mt-0.5 line-clamp-2">
                                {n.body}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#F1F3F6] flex items-center justify-between">
                  <h2 className="font-display font-semibold text-[15px] text-[#1E293B]">
                    Departmental Course Schedule &amp; Grade Entry
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOutlinesTab('learning-areas');
                        setRoute('outlines');
                      }}
                      className="px-3 py-1.5 bg-[#F4F7F5] border border-[#CBD6CF] text-[#134229] text-xs font-semibold rounded-[4px] hover:bg-[#EAF2EC] cursor-pointer"
                    >
                      Learning Areas ({LEARNING_AREAS.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('stp')}
                      className="px-3 py-1.5 bg-[#EAF2EC] text-[#134229] text-xs font-semibold rounded-[4px] hover:bg-[#DCE9E0] cursor-pointer"
                    >
                      STP Assessment Sheets
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('gradebook')}
                      className="px-3 py-1.5 bg-[#134229] text-white text-xs font-medium rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
                    >
                      Open Gradebook
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Code</th>
                        <th className="py-2.5 px-4">Subject Title</th>
                        <th className="py-2.5 px-4 text-center">Form</th>
                        <th className="py-2.5 px-4 text-center">Mounting</th>
                        <th className="py-2.5 px-4">Teacher</th>
                        <th className="py-2.5 px-4">Schedule</th>
                        <th className="py-2.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedCourses.slice(0, 12).map((course) => {
                        const isMounted = course.isMounted !== false;
                        return (
                          <tr key={course.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-semibold">{course.code}</td>
                            <td className="py-2.5 px-4 uppercase">{course.title}</td>
                            <td className="py-2.5 px-4 text-center">
                              {formatShsForm(course.level)}
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-[3px] ${
                                  isMounted
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {isMounted ? `Mounted · Sem ${course.semester}` : 'Unmounted'}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-[#475569]">
                              {course.lecturerName}
                            </td>
                            <td className="py-2.5 px-4 text-xs text-[#64748B]">
                              {course.scheduleDay} · {course.scheduleTime} ({course.venue})
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCourseId(course.id);
                                  setRoute('gradebook');
                                }}
                                className="text-xs font-semibold text-[#134229] hover:underline cursor-pointer"
                              >
                                Enter Grades
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {route === 'stp' && (
            <StpAssessmentSheet
              students={students}
              enrollments={enrollments}
              stpRecords={stpRecords}
              academicYear={academicYear}
              semester={semester}
              defaultFormTeacher={userDisplayName}
              initialClass={stpTargetClass || undefined}
              initialSubject={stpTargetSubject || undefined}
              onSaveStpSheet={(records) => {
                onSaveStpSheet?.(records);
                if (records.length > 0) {
                  setStatusMessage(
                    `Saved STP Assessment Sheet for ${records[0].className} · ${records[0].subject}.`
                  );
                }
              }}
            />
          )}

          {route === 'gradebook' && (
            <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 sm:p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display font-semibold text-base text-[#1E293B]">
                    Course Gradebook &amp; Assessment Entry
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Updates save directly to student Provisional Transcripts.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={selectedCourse?.id || ''}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-[4px] bg-white max-w-xs sm:max-w-md w-full sm:w-auto"
                  >
                    {sortedCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.title} ({formatShsForm(c.level)})
                        {c.isMounted === false ? ' [Unmounted]' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleExportGradebookCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] rounded-[4px] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {selectedCourse?.isMounted === false && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2.5 rounded-[4px] text-xs">
                  This subject is currently unmounted in Course Mounting &amp; Areas and hidden from student course registration, though existing grade records remain editable.
                </div>
              )}

              {courseEnrollments.length === 0 ? (
                <div className="py-10 px-4 text-center text-sm text-amber-900 border border-dashed border-amber-300 bg-amber-50 rounded-[4px]">
                  Result upload cannot open: no students have registered for{' '}
                  <strong>{selectedCourse?.code}</strong> yet. Students must complete course
                  registration in their Student Portal first.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Index Number</th>
                        <th className="py-2.5 px-4">Student Name</th>
                        <th className="py-2.5 px-3 text-center">CA (/40)</th>
                        <th className="py-2.5 px-3 text-center">Exam (/60)</th>
                        <th className="py-2.5 px-3 text-center">Total</th>
                        <th className="py-2.5 px-3 text-center">WAEC Grade</th>
                        <th className="py-2.5 px-4 text-right">Save</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {courseEnrollments.map((enr) => {
                        const draft = scoreDrafts[enr.id] || {
                          ca: enr.caScore ?? 0,
                          exam: enr.examScore ?? 0,
                        };
                        const previewTotal =
                          (Number(draft.ca) || 0) + (Number(draft.exam) || 0);
                        const previewInfo = calculateGradeInfo(
                          previewTotal,
                          enr.credits
                        );
                        const previewGrade = previewInfo.grade;

                        return (
                          <tr key={enr.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-mono-num font-medium">
                              {enr.indexNumber || enr.studentId}
                            </td>
                            <td className="py-2.5 px-4 uppercase font-medium">
                              {enr.studentName || 'Student'}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="number"
                                min={0}
                                max={40}
                                value={draft.ca}
                                onChange={(e) =>
                                  setScoreDrafts((prev) => ({
                                    ...prev,
                                    [enr.id]: {
                                      ca: Number(e.target.value),
                                      exam: draft.exam,
                                    },
                                  }))
                                }
                                className="w-16 px-2 py-1 text-center border border-slate-300 rounded-[3px]"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="number"
                                min={0}
                                max={60}
                                value={draft.exam}
                                onChange={(e) =>
                                  setScoreDrafts((prev) => ({
                                    ...prev,
                                    [enr.id]: {
                                      ca: draft.ca,
                                      exam: Number(e.target.value),
                                    },
                                  }))
                                }
                                className="w-16 px-2 py-1 text-center border border-slate-300 rounded-[3px]"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold">
                              {previewTotal}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-center font-bold ${
                                previewGrade === 'F9' || previewGrade === 'F'
                                  ? 'text-red-600'
                                  : 'text-[#134229]'
                              }`}
                            >
                              {previewGrade} · {previewInfo.interpretation}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                disabled={savingId === enr.id}
                                onClick={() => handleSaveGrade(enr)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#134229] text-white text-xs font-medium rounded-[3px] hover:bg-[#0D301D] cursor-pointer disabled:opacity-50"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{savingId === enr.id ? 'Saving...' : 'Publish'}</span>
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
          )}

          {route === 'attendance' && (
            <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 sm:p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display font-semibold text-base text-[#1E293B]">
                    Class Attendance Register
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Mark Present, Late, or Absent per session date and compute student attendance rates.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={selectedCourse?.id || ''}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-[4px] bg-white max-w-xs w-full sm:w-auto"
                  >
                    {sortedCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.title} ({formatShsForm(c.level)})
                        {c.isMounted === false ? ' [Unmounted]' : ''}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-[4px] bg-white font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAttendanceSheet}
                    disabled={savingId === 'attendance-save' || courseEnrollments.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[4px] cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Register</span>
                  </button>
                </div>
              </div>

              {courseEnrollments.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-[4px]">
                  No students enrolled in {selectedCourse?.code} yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="bg-[#16442B] text-white text-left">
                        <th className="py-2.5 px-4">Index Number</th>
                        <th className="py-2.5 px-4">Student Name</th>
                        <th className="py-2.5 px-4 text-center">History Rate</th>
                        <th className="py-2.5 px-4 text-right">Session Status ({attendanceDate})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {courseEnrollments.map((enr) => {
                        const draftKey = `${selectedCourse?.id}_${attendanceDate}_${enr.studentId}`;
                        const existingForDate = attendanceRecords.find(
                          (r) =>
                            r.courseId === selectedCourse?.id &&
                            r.studentId === enr.studentId &&
                            r.date === attendanceDate
                        );
                        const currentStatus: AttendanceStatus =
                          attendanceDrafts[draftKey] || existingForDate?.status || 'present';
                        const history = attendanceRecords.filter(
                          (r) =>
                            r.courseId === selectedCourse?.id &&
                            r.studentId === enr.studentId
                        );
                        const rate =
                          history.length > 0
                            ? `${Math.round(
                                (history.filter((h) => h.status !== 'absent').length /
                                  history.length) *
                                  100
                              )}% (${history.length})`
                            : 'New';

                        return (
                          <tr key={enr.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-mono-num font-medium whitespace-nowrap">
                              {enr.indexNumber || enr.studentId}
                            </td>
                            <td className="py-2.5 px-4 uppercase">
                              {enr.studentName || 'Student'}
                            </td>
                            <td className="py-2.5 px-4 text-center text-xs text-[#56665D]">
                              {rate}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <div className="inline-flex items-center gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
                                {(['present', 'late', 'absent'] as const).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() =>
                                      setAttendanceDrafts((prev) => ({
                                        ...prev,
                                        [draftKey]: st,
                                      }))
                                    }
                                    className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-[3px] capitalize cursor-pointer ${
                                      currentStatus === st
                                        ? st === 'absent'
                                          ? 'bg-red-600 text-white'
                                          : st === 'late'
                                          ? 'bg-[#E8CA43] text-[#134229]'
                                          : 'bg-[#134229] text-white'
                                        : 'text-[#4B5B52] hover:text-[#134229]'
                                    }`}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {route === 'outlines' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
                  <button
                    type="button"
                    onClick={() => setOutlinesTab('learning-areas')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                      outlinesTab === 'learning-areas'
                        ? 'bg-[#134229] text-white'
                        : 'text-[#4B5B52] hover:text-[#134229]'
                    }`}
                  >
                    Learning Areas &amp; Subject Combinations ({LEARNING_AREAS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutlinesTab('syllabi')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                      outlinesTab === 'syllabi'
                        ? 'bg-[#134229] text-white'
                        : 'text-[#4B5B52] hover:text-[#134229]'
                    }`}
                  >
                    Manage Course Outlines &amp; Syllabi
                  </button>
                </div>
                <span className="text-xs text-[#56665D]">
                  Tap STP on any subject to enter assessment scores
                </span>
              </div>

              {outlinesTab === 'learning-areas' ? (
                <LearningAreasMatrix
                  onOpenInStp={(className, subject) => {
                    setStpTargetClass(className);
                    setStpTargetSubject(subject);
                    setRoute('stp');
                  }}
                />
              ) : (
                <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <h2 className="font-display font-semibold text-base text-[#1E293B]">
                      Manage Subject Outlines &amp; Syllabi ({formatShsForm(syllabusFormFilter)})
                    </h2>
                    <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px] overflow-x-auto max-w-full">
                      {getLevelsForSchoolType(school?.schoolType).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setSyllabusFormFilter(lvl)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-[3px] cursor-pointer ${
                            syllabusFormFilter === lvl
                              ? 'bg-white text-[#134229] shadow-xs'
                              : 'text-[#64748B]'
                          }`}
                        >
                          {formatShsForm(lvl)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-4">
                    {sortedCourses
                      .filter((c) => c.level === syllabusFormFilter)
                      .map((course) => (
                      <div
                        key={course.id}
                        className="border border-slate-200 rounded-[4px] p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold text-[14px] text-[#1E293B]">
                            {course.code} — {course.title}
                          </h3>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 text-[10.5px] font-semibold rounded-[3px] ${
                                course.isMounted !== false
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {course.isMounted !== false ? 'Mounted' : 'Unmounted'}
                            </span>
                            <span className="text-xs text-[#64748B]">
                              {formatShsForm(course.level)} · {course.credits} Credits
                            </span>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          value={outlineDrafts[course.id] ?? course.outlineSummary ?? ''}
                          onChange={(e) =>
                            setOutlineDrafts((prev) => ({
                              ...prev,
                              [course.id]: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-[3px]"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={savingId === course.id}
                            onClick={() => handleSaveOutline(course)}
                            className="px-3 py-1.5 bg-[#134229] text-white text-xs font-medium rounded-[3px] cursor-pointer"
                          >
                            {savingId === course.id ? 'Saving...' : 'Save Outline'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {route === 'assessments' && (
            <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4">
              <h2 className="font-display font-semibold text-base text-[#1E293B] border-b border-slate-100 pb-3">
                Student Course Feedback &amp; Evaluations
              </h2>
              {assessments.length === 0 ? (
                <p className="text-sm text-[#64748B] py-6 text-center">
                  No student teacher assessments submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {assessments.map((item) => (
                    <div key={item.id} className="py-3 space-y-1 text-[13px]">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#1E293B]">
                          {item.courseCode} · {item.lecturerName}
                        </span>
                        <span className="text-xs font-mono-num text-[#475569]">
                          Delivery {item.deliveryRating}/5 · Punctuality{' '}
                          {item.punctualityRating}/5 · Clarity {item.clarityRating}/5
                        </span>
                      </div>
                      {item.comments && (
                        <p className="text-xs text-[#475569]">{item.comments}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {route === 'assignments' &&
            onCreateAssignment &&
            onToggleAssignmentStatus &&
            onDeleteAssignment &&
            onGradeSubmission && (
              <TeacherAssignmentsPanel
                courses={courses}
                assignments={assignments}
                submissions={assignmentSubmissions}
                academicYear={academicYear}
                semester={semester}
                onCreateAssignment={onCreateAssignment}
                onToggleStatus={onToggleAssignmentStatus}
                onDeleteAssignment={onDeleteAssignment}
                onGradeSubmission={onGradeSubmission}
              />
            )}

          {route === 'discipline' && onAddDisciplineRecord && (
            <DisciplinePanel
              records={disciplineRecords}
              students={students}
              canResolve={false}
              onAddRecord={onAddDisciplineRecord}
            />
          )}
        </main>

        <AppFooter
          schoolName={school?.name}
          namespace={school?.databaseNamespace}
          compact
          className="pb-24 lg:pb-4 bg-[#F4F6F4]"
        />

        {/* Mobile Bottom Thumb-Zone Navigation */}
        <nav
          aria-label="Mobile Teacher Navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 min-h-16 safe-bottom bg-white/95 backdrop-blur-md border-t border-[#DFE6E1] grid grid-cols-5 items-center"
        >
          {[
            { id: 'overview' as TeacherRoute, label: 'Home', icon: LayoutGrid },
            { id: 'stp' as TeacherRoute, label: 'STP Sheet', icon: FileSpreadsheet },
            { id: 'gradebook' as TeacherRoute, label: 'Grades', icon: ClipboardCheck },
            { id: 'attendance' as TeacherRoute, label: 'Attend', icon: CalendarCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = route === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoute(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium cursor-pointer ${
                  active ? 'text-[#134229] font-semibold' : 'text-[#56665D]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium text-[#56665D] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </nav>
      </div>
    </div>
  );
};
