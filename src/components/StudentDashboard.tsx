import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Banknote,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  FileSearch,
  FileSignature,
  FileText,
  Globe,
  GraduationCap,
  Landmark,
  ListChecks,
  Maximize2,
  Megaphone,
  Presentation,
  RotateCcw,
  Scale,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { formatShsForm, getPrevLevel } from '../data/learningAreas';
import { STUDENT_PASSPORT_PHOTO } from '../data/seedData';
import {
  Announcement,
  AttendanceRecord,
  Enrollment,
  LecturerAssessment,
  PortalConfig,
  StudentProfile,
  StudentRoute,
} from '../types';

const TEAM_BANNER_PATH = '/assets/aistudio/quizsnap-team-banner-reference.JPG_4b1de0b0.png';

interface StudentDashboardProps {
  student: StudentProfile;
  portalConfig: PortalConfig;
  enrollments: Enrollment[];
  assessments: LecturerAssessment[];
  announcements?: Announcement[];
  attendanceRecords?: AttendanceRecord[];
  onNavigate: (route: StudentRoute) => void;
}

interface ActionTile {
  route: StudentRoute;
  title: string;
  description: string;
  icon: React.ReactNode;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  student,
  portalConfig,
  enrollments,
  assessments,
  announcements = [],
  attendanceRecords = [],
  onNavigate,
}) => {
  const [bannerOpen, setBannerOpen] = useState(false);
  const currentFormRegCount = enrollments.filter(
    (e) =>
      e.level === student.level &&
      (e.status === 'registered' || e.status === 'graded')
  ).length;
  const hasCurrentFormReg = currentFormRegCount > 0;
  const hasCurrentFormAss = assessments.length > 0;
  const hasCurrentFormRes = enrollments.some(
    (e) => e.level === student.level && e.status === 'graded' && !e.underReview
  );

  // Determine term results release notice (prioritize term with subjects still under review)
  const termReleaseNotice = React.useMemo(() => {
    const map = new Map<
      string,
      {
        academicYear: string;
        semester: number;
        level: number;
        releasedCount: number;
        reviewCount: number;
      }
    >();
    enrollments.forEach((e) => {
      if (e.status !== 'graded') return;
      const key = `${e.academicYear}__${e.semester}`;
      const prev = map.get(key) || {
        academicYear: e.academicYear,
        semester: e.semester,
        level: e.level,
        releasedCount: 0,
        reviewCount: 0,
      };
      if (e.underReview) {
        prev.reviewCount += 1;
      } else {
        prev.releasedCount += 1;
      }
      map.set(key, prev);
    });
    const terms = Array.from(map.values()).filter((t) => t.releasedCount > 0);
    if (terms.length === 0) return null;
    const withReview = terms
      .filter((t) => t.reviewCount > 0)
      .sort((a, b) =>
        b.academicYear !== a.academicYear
          ? b.academicYear.localeCompare(a.academicYear)
          : b.semester - a.semester
      );
    if (withReview.length > 0) return withReview[0];
    return terms.sort((a, b) =>
      b.academicYear !== a.academicYear
        ? b.academicYear.localeCompare(a.academicYear)
        : b.semester - a.semester
    )[0];
  }, [enrollments]);

  const visibleNotices = announcements.filter(
    (a) => a.audience === 'all' || a.audience === 'student'
  );
  const studentAttendance = attendanceRecords.filter(
    (r) => r.studentId === student.studentId
  );
  const attendanceRate =
    studentAttendance.length > 0
      ? Math.round(
          (studentAttendance.filter((r) => r.status !== 'absent').length /
            studentAttendance.length) *
            100
        )
      : null;

  const row2Tiles: ActionTile[] = [
    {
      route: 'register-courses',
      title: 'Register Courses',
      description: 'Click here to enroll in your subjects for this semester.',
      icon: <UserPlus className="w-7 h-7 text-[#134229] stroke-[1.8]" />,
    },
    {
      route: 'check-status',
      title: 'Student ID Card & Status',
      description: 'Generate, download PNG, or print your official NATS ID card.',
      icon: <UserCheck className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'lecturing-timetable',
      title: 'Lesson Timetable',
      description: 'View your weekly class and teacher timetable.',
      icon: <CalendarDays className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'exam-timetable',
      title: 'Exam Timetable',
      description: 'Check your examination dates and venue locations.',
      icon: <CalendarCheck className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
  ];

  const row3Tiles: ActionTile[] = [
    {
      route: 'registration-steps',
      title: 'Registration Steps',
      description: 'Read this before registering your courses.',
      icon: <ListChecks className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'register-resit',
      title: 'Register Resit',
      description: 'Register to re-take failed courses.',
      icon: <RotateCcw className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'assess-lecturers',
      title: 'Assess Teachers',
      description: 'Provide feedback on teaching and subject delivery.',
      icon: <Presentation className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'view-payments',
      title: 'Fee Payments',
      description: 'View your financial statement and track payments.',
      icon: <Banknote className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
  ];

  const row4Tiles: ActionTile[] = [
    {
      route: 'course-outlines',
      title: 'Course Outlines',
      description: 'Download syllabus and outlines for your registered courses.',
      icon: <BookOpen className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'e-library',
      title: 'E-Library',
      description: 'Access digital books, journals, and research materials.',
      icon: <Globe className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'attachment-letter',
      title: 'Attachment Letter',
      description: 'Generate and print your industrial attachment request letters.',
      icon: <FileText className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'assumption-form',
      title: 'Assumption Form',
      description: 'Submit your assumption of duty forms for attachment.',
      icon: <FileSignature className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
  ];

  const row5Tiles: ActionTile[] = [
    {
      route: 'matriculation',
      title: 'Admission & Orientation',
      description: 'View SHS admission status and orientation details.',
      icon: <Award className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'graduation',
      title: 'Graduation',
      description: 'Apply for graduation, check clearance status, and view ceremony details.',
      icon: <GraduationCap className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
    {
      route: 'policies',
      title: 'Policies',
      description: 'Read school rules, regulations, and student handbooks.',
      icon: <Scale className="w-7 h-7 text-[#1E293B] stroke-[1.6]" />,
    },
  ];

  const renderActionCard = (tile: ActionTile, idx: number) => (
    <motion.button
      key={tile.route}
      type="button"
      onClick={() => onNavigate(tile.route)}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, delay: idx * 0.02, ease: [0.16, 1, 0.3, 1] }}
      className="group bg-white rounded-[4px] border border-[#DFE6E1] px-5 py-5 flex items-start gap-4 text-left shadow-[0_1px_2px_rgba(19,66,41,0.03)] hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(19,66,41,0.08)] hover:border-[#9EB8A7] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#134229]"
    >
      <div className="shrink-0 mt-0.5 text-[#14221B] group-hover:text-[#134229] transition-colors">
        {tile.icon}
      </div>
      <div className="min-w-0">
        <h3 className="font-display font-semibold text-[15.5px] text-[#1E293B] leading-snug">
          {tile.title}
        </h3>
        <p className="mt-1 text-[12.5px] text-[#64748B] leading-[1.45]">
          {tile.description}
        </p>
      </div>
    </motion.button>
  );

  return (
    <div className="space-y-5">
      {/* Top Registration & Session Status Banner with Direct Register Courses Action */}
      <div
        className={`w-full rounded-[4px] py-2.5 px-4 flex flex-wrap items-center justify-between gap-3 text-[13.5px] font-medium text-white transition-colors ${
          portalConfig.sessionOpen && portalConfig.registrationOpen
            ? 'bg-[#16A34A]'
            : 'bg-[#EE2B3B]'
        }`}
      >
        <span>
          {!portalConfig.sessionOpen
            ? `Academic Session ${portalConfig.activeAcademicYear} (Semester ${portalConfig.activeSemester}) closed`
            : portalConfig.registrationOpen
            ? `Registration open · ${portalConfig.activeAcademicYear} Semester ${portalConfig.activeSemester} (${currentFormRegCount} subject${currentFormRegCount === 1 ? '' : 's'} registered)`
            : 'Registration closed'}
        </span>
        <button
          type="button"
          onClick={() => onNavigate('register-courses')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-[#134229] hover:bg-[#EAF2EC] text-xs font-bold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>
            {portalConfig.sessionOpen && portalConfig.registrationOpen
              ? 'Click to Register Courses'
              : 'View Course Registration'}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Student Registration Confirmation / Lock Notification */}
      {hasCurrentFormReg ? (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 rounded-[4px] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900"
        >
          <div>
            <strong className="uppercase tracking-wide">
              Notification · Registration Status: YES
            </strong>{' '}
            — You have successfully registered {currentFormRegCount} subject(s) for{' '}
            {formatShsForm(student.level)} ({portalConfig.activeAcademicYear} · Sem{' '}
            {portalConfig.activeSemester}). Teachers and Admin can now upload your STP
            and exam results.
          </div>
          <button
            type="button"
            onClick={() => onNavigate('register-courses')}
            className="font-semibold text-[#134229] hover:underline cursor-pointer shrink-0"
          >
            Manage Subjects
          </button>
        </div>
      ) : (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-[4px] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-red-900"
        >
          <div>
            <strong className="uppercase tracking-wide">
              Alert · Registration Status: NO
            </strong>{' '}
            — You have not registered your courses for {formatShsForm(student.level)} yet.
            Result and STP score upload cannot open for Teachers or Admin until you
            register.
          </div>
          <button
            type="button"
            onClick={() => onNavigate('register-courses')}
            className="px-3 py-1 bg-[#134229] text-white font-semibold rounded-[3px] hover:bg-[#0D301D] cursor-pointer shrink-0"
          >
            Register Courses Now
          </button>
        </div>
      )}

      {/* Published Results & Under-Review Courses Notification */}
      {termReleaseNotice && (
        <div
          role="status"
          className={`rounded-[4px] border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
            termReleaseNotice.reviewCount > 0
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-[#EAF2EC] border-[#B8D1BF] text-[#14221B]'
          }`}
        >
          <div className="space-y-0.5 leading-relaxed">
            <p className="font-semibold text-[13px]">
              Your {termReleaseNotice.academicYear} semester {termReleaseNotice.semester}{' '}
              results are out.
            </p>
            {termReleaseNotice.reviewCount > 0 && (
              <p className="text-amber-900">
                {termReleaseNotice.reviewCount}{' '}
                {termReleaseNotice.reviewCount === 1 ? 'course is' : 'courses are'} still
                under review: their results show as soon as they are ready.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('check-results')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>View Results</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Row 1: Student Passport, Summary & Check Results */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Passport Photo, Name & Index Number */}
        <div className="bg-white rounded-[4px] border border-[#E6E9EF] px-4 py-4 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <button
            type="button"
            onClick={() => onNavigate('check-status')}
            className="shrink-0 rounded-[4px] overflow-hidden border border-[#CBD6CF] bg-[#F4F7F5] w-16 h-20 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#134229]"
            title="View Student ID & Passport Photo"
          >
            <img
              src={student.photoUrl || STUDENT_PASSPORT_PHOTO}
              alt={`${student.name} passport`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#56665D]">
              Passport Photo
            </p>
            <h2 className="font-display font-bold text-[14.5px] text-[#1E293B] uppercase tracking-tight leading-snug mt-0.5 truncate">
              {student.name}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#475569] font-mono-num truncate">
              {student.indexNumber}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('check-status')}
              className="mt-1 text-[11px] font-semibold text-[#134229] hover:underline cursor-pointer"
            >
              Generate / View ID Card
            </button>
          </div>
        </div>

        {/* Card 2: SHS Form & Learning Area */}
        <div className="bg-white rounded-[4px] border border-[#E6E9EF] px-5 py-5 flex items-center gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="shrink-0 text-[#1E293B]">
            <GraduationCap className="w-8 h-8 stroke-[1.6]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-[15px] text-[#1E293B]">
              {formatShsForm(student.level)}
              {student.className ? ` · ${student.className}` : ''}
            </h2>
            <p className="mt-1 text-[10.5px] text-[#475569] uppercase leading-[1.35] font-medium">
              {student.certificate} · {student.programme}
            </p>
          </div>
        </div>

        {/* Card 3: In School Status Matrix */}
        <div className="bg-white rounded-[4px] border border-[#E6E9EF] px-5 py-4 flex items-center gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="shrink-0 text-[#1E293B]">
            <Landmark className="w-8 h-8 stroke-[1.6]" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display font-bold text-[15px] text-[#1E293B] mb-1.5 flex items-center justify-between gap-2">
              <span>
                {student.inSchool
                  ? 'In school'
                  : student.isAlumni
                  ? `Alumni (${student.alumniYear || 'Grad'})`
                  : 'Completed'}
              </span>
              {attendanceRate !== null && (
                <span className="text-[11px] font-semibold text-[#134229] tabular-nums">
                  {attendanceRate}% Att.
                </span>
              )}
            </h2>
            <table className="w-full text-[11.5px] tabular-nums">
              <thead>
                <tr className="text-[#475569] border-b border-slate-200">
                  <th className="text-left font-semibold pb-1 pr-2">Form</th>
                  <th className="text-left font-semibold pb-1 px-1.5">Reg</th>
                  <th className="text-left font-semibold pb-1 px-1.5">Ass</th>
                  <th className="text-left font-semibold pb-1 pl-1.5">Res</th>
                </tr>
              </thead>
              <tbody className="text-[#334155]">
                <tr className="border-b border-slate-100">
                  <td className="py-1 pr-2 font-medium">{formatShsForm(student.level)}</td>
                  <td className="py-1 px-1.5">{hasCurrentFormReg ? 'Yes' : 'No'}</td>
                  <td className="py-1 px-1.5">{hasCurrentFormAss ? 'Yes' : 'No'}</td>
                  <td className="py-1 pl-1.5">{hasCurrentFormRes ? 'Yes' : 'No'}</td>
                </tr>
                <tr>
                  <td className="py-1 pr-2 font-medium">
                    {student.level > 1 && student.level !== 100
                      ? formatShsForm(getPrevLevel(student.level))
                      : 'Admission'}
                  </td>
                  <td className="py-1 px-1.5">Yes</td>
                  <td className="py-1 px-1.5">Yes</td>
                  <td className="py-1 pl-1.5">Yes</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Card 4: Check Results */}
        {renderActionCard(
          {
            route: 'check-results',
            title: 'Check Results',
            description: 'Access your exam scores and academic grade reports.',
            icon: <FileSearch className="w-8 h-8 text-[#1E293B] stroke-[1.6]" />,
          },
          0
        )}
      </div>

      {/* School Notices & Bulletins */}
      {visibleNotices.length > 0 && (
        <div className="bg-white rounded-[4px] border border-[#DFE6E1] p-4 sm:p-5 shadow-[0_1px_2px_rgba(19,66,41,0.03)] space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#EBF0EC] pb-2.5">
            <h2 className="font-display font-semibold text-[14.5px] text-[#14221B] flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#134229] shrink-0" />
              <span>School Notices &amp; Academic Bulletins</span>
            </h2>
            <span className="text-[11.5px] text-[#56665D] tabular-nums">
              {visibleNotices.length} active
            </span>
          </div>
          <div className="divide-y divide-[#F0F4F1]">
            {visibleNotices.slice(0, 3).map((notice) => (
              <div key={notice.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[13.5px] font-semibold text-[#134229]">
                    {notice.title}
                  </h3>
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide ${
                      notice.priority === 'urgent'
                        ? 'text-red-700'
                        : notice.priority === 'academic'
                        ? 'text-[#134229]'
                        : 'text-[#56665D]'
                    }`}
                  >
                    {notice.priority} · {notice.publishedBy}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#4B5B52] leading-relaxed">
                  {notice.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Team Banner Showcase (Displayed for Students) */}
      <div className="bg-white rounded-[4px] border border-[#DFE6E1] shadow-[0_1px_2px_rgba(19,66,41,0.03)] overflow-hidden">
        <div className="flex flex-col md:flex-row items-stretch">
          <div className="md:w-[220px] lg:w-[240px] shrink-0 bg-[#F4F7F5] border-b md:border-b-0 md:border-r border-[#DFE6E1] flex items-center justify-center p-2">
            <img
              src={TEAM_BANNER_PATH}
              alt="Nkroful Agric Technical SHS Student Portal Engineering Team Banner"
              referrerPolicy="no-referrer"
              className="h-[230px] w-auto object-contain rounded-[2px]"
            />
          </div>
          <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#56665D]">
                <Users className="w-4 h-4 text-[#134229]" />
                <span>Nkroful Agric Technical SHS</span>
                <span aria-hidden="true">·</span>
                <span>Student Tech &amp; Academic Portal Team</span>
              </div>
              <h3 className="mt-1.5 font-display font-bold text-lg text-[#14221B]">
                Student Portal &amp; Academic Innovation Team Banner
              </h3>
              <p className="mt-1.5 text-[13px] text-[#4B5B52] leading-relaxed max-w-2xl">
                Welcome back, <span className="font-semibold text-[#14221B]">{student.name}</span>.
                Explore your updated {formatShsForm(student.level)} academic records, subject
                outlines, digital E-Library, and industrial liaison services built for Nkroful Agric Technical SHS
                students.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register-courses')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register Courses</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('check-results')}
                className="px-4 py-2 bg-[#EAF2EC] hover:bg-[#DAE9DF] text-[#134229] text-xs font-semibold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Provisional Transcript
              </button>
              <button
                type="button"
                onClick={() => setBannerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#CBD6CF] bg-white hover:bg-[#F4F7F5] text-[#14221B] text-xs font-semibold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>View Team Banner</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {row2Tiles.map((tile, idx) => renderActionCard(tile, idx + 1))}
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {row3Tiles.map((tile, idx) => renderActionCard(tile, idx + 5))}
      </div>

      {/* Row 4 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {row4Tiles.map((tile, idx) => renderActionCard(tile, idx + 9))}
      </div>

      {/* Row 5 (Centered 3 cards matching video) */}
      <div className="max-w-[960px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-5">
        {row5Tiles.map((tile, idx) => renderActionCard(tile, idx + 13))}
      </div>

      {/* Full Team Banner Lightbox */}
      <AnimatePresence>
        {bannerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="relative bg-white rounded-[6px] border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="font-display font-semibold text-sm text-[#1E293B]">
                  Student Portal Team Banner
                </span>
                <button
                  type="button"
                  onClick={() => setBannerOpen(false)}
                  className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                  aria-label="Close banner"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-[#F8FAFC] p-3 flex items-center justify-center">
                <img
                  src={TEAM_BANNER_PATH}
                  alt="Nkroful Agric Technical SHS Student Portal Team Banner"
                  referrerPolicy="no-referrer"
                  className="max-h-[75vh] w-auto object-contain rounded-[4px]"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
