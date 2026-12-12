import React, { useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Download,
  ExternalLink,
  GraduationCap,
  Printer,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatShsForm, getLearningAreaForClass } from '../data/learningAreas';
import {
  Course,
  Enrollment,
  LecturerAssessment,
  PortalConfig,
  StudentProfile,
  StudentRoute,
} from '../types';
import { processPassportPhotoUpload } from '../utils/imageUpload';
import { LearningAreasMatrix } from './LearningAreasMatrix';
import {
  downloadStudentIdCardPng,
  IdCardMetadata,
  StudentIdCardBack,
  StudentIdCardFront,
} from './StudentIdCardPreview';
import { TtuCrest } from './TtuCrest';

interface StudentSecondaryViewsProps {
  route: StudentRoute;
  student: StudentProfile;
  userUid: string;
  portalConfig: PortalConfig;
  courses: Course[];
  enrollments: Enrollment[];
  assessments: LecturerAssessment[];
  canManageRegistration?: boolean;
  onRegisterCourse: (course: Course) => void;
  onDropCourse: (enrollmentId: string) => void;
  onRegisterResit: (failedEnrollment: Enrollment) => void;
  onSubmitAssessment: (payload: Omit<LecturerAssessment, 'id' | 'createdAt'>) => void;
  onOpenRegistration: () => void;
  onUpdateStudentPhoto?: (photoUrl: string) => void;
  onNavigate: (route: StudentRoute) => void;
}

export const StudentSecondaryViews: React.FC<StudentSecondaryViewsProps> = ({
  route,
  student,
  userUid,
  portalConfig,
  courses,
  enrollments,
  assessments,
  canManageRegistration = false,
  onRegisterCourse,
  onDropCourse,
  onRegisterResit,
  onSubmitAssessment,
  onOpenRegistration,
  onUpdateStudentPhoto,
  onNavigate,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [librarySearch, setLibrarySearch] = useState('');
  const [assessmentCourseId, setAssessmentCourseId] = useState('');
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [punctualityRating, setPunctualityRating] = useState(5);
  const [clarityRating, setClarityRating] = useState(5);
  const [assessmentComment, setAssessmentComment] = useState('');
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);
  const [outlinesTab, setOutlinesTab] = useState<'learning-areas' | 'syllabi'>(
    'learning-areas'
  );
  const [showAllMountedForForm, setShowAllMountedForForm] = useState(false);

  const studentLearningArea = getLearningAreaForClass(
    student.className,
    student.programme
  );

  const handlePassportChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUpdateStudentPhoto) return;
    setPhotoFeedback(null);
    setBusyId('photo-upload');
    try {
      const result = await processPassportPhotoUpload(file);
      if (!result.ok) {
        setPhotoFeedback(result.error);
        return;
      }
      onUpdateStudentPhoto(result.dataUrl);
      setPhotoFeedback('Updated your passport picture on profile & ID card.');
    } finally {
      setBusyId(null);
    }
  };

  const [registrationNotice, setRegistrationNotice] = useState<string | null>(
    null
  );

  const handleRegisterCourse = (course: Course) => {
    if (!portalConfig.sessionOpen || !portalConfig.registrationOpen) return;
    setBusyId(course.id);
    onRegisterCourse(course);
    setRegistrationNotice(
      `Registration Confirmed (YES): ${course.code} · ${course.title} is registered. Your Form status is YES and Teachers/Admin can now enter your STP & exam results.`
    );
    setBusyId(null);
  };

  const handleDropCourse = (enrollmentId: string) => {
    setBusyId(enrollmentId);
    onDropCourse(enrollmentId);
    setRegistrationNotice(
      'Dropped subject from your active registration list.'
    );
    setBusyId(null);
  };

  const handleOpenRegistration = () => {
    setBusyId('open-reg');
    onOpenRegistration();
    setBusyId(null);
  };

  const handleRegisterResit = (failedEnrollment: Enrollment) => {
    setBusyId(failedEnrollment.id);
    onRegisterResit(failedEnrollment);
    setBusyId(null);
  };

  const handleSubmitAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    const course = courses.find((c) => c.id === assessmentCourseId);
    if (!course) return;
    setBusyId('assess');
    onSubmitAssessment({
      studentUid: userUid,
      courseId: course.id,
      courseCode: course.code,
      lecturerUid: course.lecturerUid,
      lecturerName: course.lecturerName,
      deliveryRating,
      punctualityRating,
      clarityRating,
      comments: assessmentComment.trim(),
    });
    setAssessmentCourseId('');
    setAssessmentComment('');
    setBusyId(null);
  };

  // 1. Assess Lecturers (Matches 00:42-00:44 "There are no lecturers to assess" when inactive)
  if (route === 'assess-lecturers') {
    const assessedCourseIds = new Set(assessments.map((a) => a.courseId));
    const currentCourses = courses.filter(
      (c) =>
        c.level === student.level &&
        c.isMounted !== false &&
        !assessedCourseIds.has(c.id)
    );

    if (
      !portalConfig.sessionOpen ||
      !portalConfig.assessmentOpen ||
      currentCourses.length === 0
    ) {
      return (
        <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[13.5px] text-[#334155]">
            {!portalConfig.sessionOpen
              ? `Academic Session ${portalConfig.activeAcademicYear} (Semester ${portalConfig.activeSemester}) is currently closed.`
              : 'There are no teachers to assess'}
          </p>
        </div>
      );
    }

    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="font-display font-semibold text-base text-[#1E293B]">
            Teacher Assessment — {portalConfig.activeAcademicYear}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Provide confidential feedback on teaching quality and subject delivery.
          </p>
        </div>

        <form onSubmit={handleSubmitAssessment} className="space-y-4 max-w-2xl">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              Select Subject &amp; Teacher
            </label>
            <select
              required
              value={assessmentCourseId}
              onChange={(e) => setAssessmentCourseId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-[4px] bg-white"
            >
              <option value="">-- Choose a course --</option>
              {currentCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.title} ({c.lecturerName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['Course Delivery', deliveryRating, setDeliveryRating],
              ['Punctuality', punctualityRating, setPunctualityRating],
              ['Clarity & Support', clarityRating, setClarityRating],
            ].map(([label, val, setter]) => (
              <div key={label as string}>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  {label as string} (1-5)
                </label>
                <select
                  value={val as number}
                  onChange={(e) =>
                    (setter as React.Dispatch<React.SetStateAction<number>>)(
                      Number(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-[4px] bg-white tabular-nums"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Additional Comments
            </label>
            <textarea
              rows={3}
              value={assessmentComment}
              onChange={(e) => setAssessmentComment(e.target.value)}
              placeholder="Share constructive observations on lessons and practicals..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-[4px]"
            />
          </div>

          <button
            type="submit"
            disabled={busyId === 'assess'}
            className="px-4 py-2 bg-[#134229] text-white text-xs font-semibold rounded-[4px] hover:bg-[#0D301D] transition-colors cursor-pointer disabled:opacity-60"
          >
            {busyId === 'assess' ? 'Submitting...' : 'Submit Evaluation'}
          </button>
        </form>
      </div>
    );
  }

  // 2. Register Courses
  if (route === 'register-courses') {
    const areaSubjectRank = (course: Course): number => {
      if (!studentLearningArea) return 3;
      const t = course.title.trim().toLowerCase();
      if (studentLearningArea.coreSubjects.some((s) => s.toLowerCase() === t)) return 0;
      if (studentLearningArea.compulsoryElectives.some((s) => s.toLowerCase() === t))
        return 1;
      if (studentLearningArea.electiveOptions.some((s) => s.toLowerCase() === t))
        return 2;
      if (course.learningAreas?.includes(studentLearningArea.name)) return 2;
      return 3;
    };

    const activeEnrollments = enrollments.filter(
      (e) =>
        e.level === student.level &&
        (e.status === 'registered' || e.status === 'graded')
    );
    const registeredIds = new Set(activeEnrollments.map((e) => e.courseId));
    const registeredCodes = new Set(
      activeEnrollments.map((e) => e.courseCode.toUpperCase())
    );
    const totalCredits = activeEnrollments.reduce((s, e) => s + e.credits, 0);

    const mountedLevelCourses = courses
      .filter((c) => c.level === student.level && c.isMounted !== false)
      .sort((a, b) => areaSubjectRank(a) - areaSubjectRank(b));

    const learningAreaMountedCourses = studentLearningArea
      ? mountedLevelCourses.filter(
          (c) =>
            areaSubjectRank(c) < 3 ||
            registeredIds.has(c.id) ||
            registeredCodes.has(c.code.toUpperCase())
        )
      : mountedLevelCourses;

    const levelCourses =
      studentLearningArea &&
      !showAllMountedForForm &&
      learningAreaMountedCourses.length > 0
        ? learningAreaMountedCourses
        : mountedLevelCourses;

    const canRegisterNow =
      portalConfig.sessionOpen && portalConfig.registrationOpen;

    return (
      <div className="space-y-5">
        <div
          className={`w-full rounded-[4px] py-2 px-4 text-center text-[13.5px] font-medium text-white flex flex-wrap items-center justify-center gap-3 ${
            canRegisterNow ? 'bg-[#16A34A]' : 'bg-[#EE2B3B]'
          }`}
        >
          <span>
            {!portalConfig.sessionOpen
              ? `Academic Session ${portalConfig.activeAcademicYear} (Semester ${portalConfig.activeSemester}) closed — Contact Admin Portal to open session`
              : portalConfig.registrationOpen
              ? `Subject Registration Open — ${portalConfig.activeAcademicYear} Semester ${portalConfig.activeSemester}`
              : 'Registration closed — Contact Academic Affairs or Admin Portal to open registration'}
          </span>
          {!portalConfig.registrationOpen &&
            portalConfig.sessionOpen &&
            canManageRegistration && (
              <button
                type="button"
                disabled={busyId === 'open-reg'}
                onClick={handleOpenRegistration}
                className="px-3 py-1 bg-white text-[#EE2B3B] text-xs font-semibold rounded-[3px] hover:bg-slate-100 cursor-pointer disabled:opacity-60"
              >
                {busyId === 'open-reg' ? 'Opening...' : 'Open Registration Now'}
              </button>
            )}
        </div>

        {registrationNotice && (
          <div
            role="status"
            className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-[4px] px-4 py-3 text-xs font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{registrationNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setRegistrationNotice(null)}
              className="text-emerald-800 hover:underline font-semibold cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display font-semibold text-base text-[#1E293B]">
                {formatShsForm(student.level)} Subject Registration
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {student.className ? `${student.className} · ` : ''}
                {student.programme}
              </p>
            </div>
            <div className="text-xs font-semibold text-[#1E293B] tabular-nums">
              Registered Credits: {totalCredits} / 24
            </div>
          </div>

          {studentLearningArea && (
            <div className="bg-[#F4F7F5] border border-[#DFE6E1] rounded-[4px] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#134229]">
                  {studentLearningArea.name} — Required Subject Combination
                </p>
                <span className="text-[11px] text-[#56665D]">
                  Core ({studentLearningArea.coreSubjects.length}) · Compulsory (
                  {studentLearningArea.compulsoryElectives.length}) · Options (
                  {studentLearningArea.electiveOptions.length})
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[#14221B] mb-1">Core Subjects</p>
                  <p className="text-[#4B5B52] leading-relaxed">
                    {studentLearningArea.coreSubjects.join(', ')}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#134229] mb-1">
                    Compulsory Electives
                  </p>
                  <p className="text-[#14221B] font-medium leading-relaxed">
                    {studentLearningArea.compulsoryElectives.join(', ')}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#56665D] mb-1">Electives Option</p>
                  <p className="text-[#4B5B52] leading-relaxed">
                    {studentLearningArea.electiveOptions.join(', ')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {studentLearningArea && mountedLevelCourses.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAF8] border border-[#DFE6E1] rounded-[4px] px-3 py-2">
              <span className="text-xs text-[#4B5B52]">
                Showing{' '}
                <strong className="text-[#134229]">
                  {levelCourses.length} mounted subject(s)
                </strong>{' '}
                for {formatShsForm(student.level)} · Sem {portalConfig.activeSemester}
              </span>
              <div className="inline-flex items-center gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
                <button
                  type="button"
                  onClick={() => setShowAllMountedForForm(false)}
                  className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-[3px] cursor-pointer ${
                    !showAllMountedForForm
                      ? 'bg-[#134229] text-white'
                      : 'text-[#4B5B52] hover:text-[#134229]'
                  }`}
                >
                  My Learning Area ({learningAreaMountedCourses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllMountedForForm(true)}
                  className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-[3px] cursor-pointer ${
                    showAllMountedForForm
                      ? 'bg-[#134229] text-white'
                      : 'text-[#4B5B52] hover:text-[#134229]'
                  }`}
                >
                  All Mounted ({mountedLevelCourses.length})
                </button>
              </div>
            </div>
          )}

          {levelCourses.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-[#4B5B52] border border-dashed border-[#CBD6CF] rounded-[4px] bg-[#F8FAF8]">
              No subjects are currently mounted for {formatShsForm(student.level)} in{' '}
              {portalConfig.activeAcademicYear} (Semester {portalConfig.activeSemester}).
              Contact Academic Affairs or the Admin Portal to mount courses.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200">
              <table className="w-full text-[13px] tabular-nums">
                <thead>
                  <tr className="bg-[#16442B] text-white text-left">
                    <th className="py-2.5 px-4">Code</th>
                    <th className="py-2.5 px-4">Subject Title &amp; Schedule</th>
                    <th className="py-2.5 px-4 text-center">Credits</th>
                    <th className="py-2.5 px-4">Teacher</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {levelCourses.map((course) => {
                    const existing = activeEnrollments.find(
                      (e) =>
                        e.courseId === course.id ||
                        e.courseCode.toUpperCase() === course.code.toUpperCase()
                    );
                    const rank = areaSubjectRank(course);
                    return (
                      <tr key={course.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-[#1E293B] whitespace-nowrap">
                          <div>{course.code}</div>
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-[2px]">
                            Mounted · Sem {course.semester}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-[#334155]">
                          <div className="flex flex-wrap items-center gap-2 uppercase">
                            <span>{course.title}</span>
                            {rank === 0 && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#EAF2EC] text-[#134229] rounded-[2px]">
                                CORE
                              </span>
                            )}
                            {rank === 1 && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#E8CA43]/25 text-[#134229] rounded-[2px]">
                                COMPULSORY ELECTIVE
                              </span>
                            )}
                            {rank === 2 && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-[#4B5B52] rounded-[2px]">
                                ELECTIVE OPTION
                              </span>
                            )}
                          </div>
                          {(course.scheduleDay || course.venue) && (
                            <p className="text-[11px] text-[#64748B] mt-0.5">
                              {course.scheduleDay || 'TBA'} · {course.scheduleTime || 'TBA'}
                              {course.venue ? ` · ${course.venue}` : ''}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-center">{course.credits}</td>
                        <td className="py-2.5 px-4 text-[#475569]">
                          {course.lecturerName}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {existing ? (
                            existing.status === 'graded' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Registered · {existing.grade || 'Graded'}</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!portalConfig.registrationOpen || busyId === existing.id}
                                onClick={() => handleDropCourse(existing.id)}
                                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-[3px] disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Drop</span>
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              disabled={!canRegisterNow || busyId === course.id}
                              onClick={() => handleRegisterCourse(course)}
                              className="px-3 py-1 text-xs font-medium text-white bg-[#134229] hover:bg-[#0D301D] rounded-[3px] disabled:opacity-40 cursor-pointer"
                            >
                              {busyId === course.id ? 'Adding...' : 'Register'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeEnrollments.length > 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-[4px] px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                <strong>Registration Status: YES</strong> — You are registered for{' '}
                {activeEnrollments.length} subject(s) in {formatShsForm(student.level)}.
                Teachers and Admin can now upload your STP and WAEC exam results.
              </span>
            </div>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-[4px] px-4 py-3 text-xs text-red-800">
              <strong>Registration Status: NO</strong> — You have not registered any
              subjects for {formatShsForm(student.level)} yet. Result and STP upload will
              remain locked for both Teachers and Admin until you register.
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. Register Resit
  if (route === 'register-resit') {
    const failedCourses = enrollments.filter(
      (e) => e.grade === 'F9' || e.grade === 'F'
    );
    const registeredResits = new Set(
      enrollments.filter((e) => e.status === 'resit' || e.isResit).map((e) => e.courseId)
    );

    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="font-display font-semibold text-base text-[#1E293B]">
            Resit / Supplementary Registration
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Register failed courses for upcoming supplementary examinations.
          </p>
        </div>

        {failedCourses.length === 0 ? (
          <p className="text-sm text-[#475569] py-6 text-center">
            You have no failed courses eligible for resit.
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200">
            <table className="w-full text-[13px] tabular-nums">
              <thead>
                <tr className="bg-[#16442B] text-white text-left">
                  <th className="py-2.5 px-4">Code</th>
                  <th className="py-2.5 px-4">Subject</th>
                  <th className="py-2.5 px-4 text-center">Form</th>
                  <th className="py-2.5 px-4 text-center">Score / Grade</th>
                  <th className="py-2.5 px-4 text-right">Fee</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {failedCourses.map((enr) => {
                  const isRegistered = registeredResits.has(enr.courseId);
                  const fee = 50;
                  return (
                    <tr key={enr.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-semibold">{enr.courseCode}</td>
                      <td className="py-2.5 px-4 uppercase">{enr.courseTitle}</td>
                      <td className="py-2.5 px-4 text-center">{formatShsForm(enr.level)}</td>
                      <td className="py-2.5 px-4 text-center text-red-600 font-semibold">
                        {enr.totalScore} ({enr.grade})
                      </td>
                      <td className="py-2.5 px-4 text-right">GH₵{fee}</td>
                      <td className="py-2.5 px-4 text-right">
                        {isRegistered ? (
                          <span className="text-xs font-semibold text-emerald-700">
                            Registered
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === enr.id}
                            onClick={() => handleRegisterResit(enr)}
                            className="px-3 py-1 bg-[#134229] text-white text-xs font-medium rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
                          >
                            {busyId === enr.id ? 'Saving...' : 'Register Resit'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // 4. Check Status & Digital Student ID Card
  if (route === 'check-status') {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-4 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display font-semibold text-base text-[#1E293B]">
                Student Academic &amp; Registration Status
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Official profile, passport picture, and printable student ID card.
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              {onUpdateStudentPhoto && (
                <>
                  <label
                    htmlFor="profile-passport-upload"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#EAF2EC] hover:bg-[#DCE9E0] text-[#134229] rounded-[4px] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {busyId === 'photo-upload'
                        ? 'Processing...'
                        : 'Update Passport Photo'}
                    </span>
                  </label>
                  <input
                    id="profile-passport-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePassportChange}
                    className="sr-only"
                  />
                </>
              )}
              <button
                type="button"
                disabled={busyId === 'download-id'}
                onClick={async () => {
                  setBusyId('download-id');
                  try {
                    const meta: IdCardMetadata = {
                      academicYear: portalConfig.activeAcademicYear,
                      issueDate: 'Nov 2026',
                      validUntil: 'Aug 2027',
                      boardingStatus: 'Nkroful Campus · Western Region',
                    };
                    await downloadStudentIdCardPng({
                      student,
                      meta,
                      includeBack: true,
                    });
                    setPhotoFeedback(
                      `Downloaded official Front & Back Student ID Card PNG for ${student.indexNumber}.`
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#EAF2EC] hover:bg-[#DAE9DF] text-[#134229] rounded-[4px] cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {busyId === 'download-id' ? 'Generating...' : 'Download ID Card PNG'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#134229] hover:bg-[#0D301D] text-white rounded-[4px] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print ID Card</span>
              </button>
            </div>
          </div>

          {photoFeedback && (
            <p className="text-xs text-[#134229] bg-[#EAF2EC] border border-[#B8D1BF] px-3 py-2 rounded-[4px] no-print">
              {photoFeedback}
            </p>
          )}

          <div className="space-y-5">
            {/* Official Front & Back Student ID Card */}
            <div className="print-container grid grid-cols-1 md:grid-cols-2 gap-5 place-items-center bg-[#F8FAF8] border border-[#DFE6E1] rounded-[6px] p-4 sm:p-5">
              <div className="w-full flex flex-col items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#56665D] no-print">
                  Front Side (Official CR80)
                </span>
                <StudentIdCardFront
                  student={student}
                  meta={{
                    academicYear: portalConfig.activeAcademicYear,
                    issueDate: 'Nov 2026',
                    validUntil: 'Aug 2027',
                    boardingStatus: 'Nkroful Campus · Western Region',
                  }}
                />
              </div>
              <div className="w-full flex flex-col items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#56665D] no-print">
                  Back Side (Barcode &amp; Return Policy)
                </span>
                <StudentIdCardBack
                  student={student}
                  meta={{
                    academicYear: portalConfig.activeAcademicYear,
                    issueDate: 'Nov 2026',
                    validUntil: 'Aug 2027',
                    boardingStatus: 'Nkroful Campus · Western Region',
                  }}
                />
              </div>
            </div>

            <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
              <div className="border border-slate-200 rounded-[4px] p-4 space-y-2">
                <p><span className="text-slate-500">Full Name:</span> <strong>{student.name}</strong></p>
                <p><span className="text-slate-500">Index Number:</span> <strong className="font-mono-num">{student.indexNumber}</strong></p>
                <p><span className="text-slate-500">Learning Area:</span> <strong>{student.programme}</strong></p>
                <p><span className="text-slate-500">Session:</span> <strong>{student.session}</strong></p>
              </div>
              <div className="border border-slate-200 rounded-[4px] p-4 space-y-2">
                <p><span className="text-slate-500">Current Form:</span> <strong>{formatShsForm(student.level)}{student.className ? ` (${student.className})` : ''}</strong></p>
                <p>
                  <span className="text-slate-500">Enrollment Standing:</span>{' '}
                  <strong className={student.inSchool ? 'text-emerald-700' : 'text-[#134229]'}>
                    {student.inSchool
                      ? 'In School (Active)'
                      : `Alumni · Class of ${student.alumniYear || '2026'}`}
                  </strong>
                </p>
                <p><span className="text-slate-500">Course Registration Window:</span> <strong>{portalConfig.registrationOpen ? 'Open' : 'Closed'}</strong></p>
                <p><span className="text-slate-500">Expected Graduation:</span> <strong className="font-mono-num">{student.gradYear || '2027-09-01'}</strong></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5. Lecturing Timetable
  if (route === 'lecturing-timetable') {
    const levelCourses = courses.filter(
      (c) => c.level === student.level && c.isMounted !== false
    );
    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#134229]" />
            <h2 className="font-display font-semibold text-base text-[#1E293B]">
              Lesson Timetable — {formatShsForm(student.level)}
            </h2>
          </div>
          <span className="text-xs text-[#56665D]">
            {levelCourses.length} mounted subject(s) · {portalConfig.activeAcademicYear}
          </span>
        </div>
        {levelCourses.length === 0 ? (
          <p className="text-sm text-[#64748B] py-8 text-center">
            No mounted subjects are scheduled for {formatShsForm(student.level)} yet.
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200">
            <table className="w-full text-[13px] tabular-nums">
              <thead>
                <tr className="bg-[#16442B] text-white text-left">
                  <th className="py-2.5 px-4">Day</th>
                  <th className="py-2.5 px-4">Time</th>
                  <th className="py-2.5 px-4">Subject</th>
                  <th className="py-2.5 px-4">Venue</th>
                  <th className="py-2.5 px-4">Teacher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {levelCourses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-semibold text-[#1E293B]">
                      {c.scheduleDay || 'TBA'}
                    </td>
                    <td className="py-2.5 px-4 font-mono-num">
                      {c.scheduleTime || 'TBA'}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-semibold">{c.code}</span> · {c.title}
                    </td>
                    <td className="py-2.5 px-4">{c.venue || 'TBA'}</td>
                    <td className="py-2.5 px-4 text-[#475569]">{c.lecturerName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // 6. Exam Timetable
  if (route === 'exam-timetable') {
    const levelCourses = courses.filter(
      (c) => c.level === student.level && c.isMounted !== false
    );
    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[#134229]" />
            <h2 className="font-display font-semibold text-base text-[#1E293B]">
              Examination Timetable — {formatShsForm(student.level)}
            </h2>
          </div>
          <span className="text-xs text-[#56665D]">
            {levelCourses.length} mounted subject(s) · {portalConfig.activeAcademicYear}
          </span>
        </div>
        {levelCourses.length === 0 ? (
          <p className="text-sm text-[#64748B] py-8 text-center">
            No mounted subjects are scheduled for {formatShsForm(student.level)} examinations yet.
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200">
            <table className="w-full text-[13px] tabular-nums">
              <thead>
                <tr className="bg-[#16442B] text-white text-left">
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Time</th>
                  <th className="py-2.5 px-4">Code</th>
                  <th className="py-2.5 px-4">Subject Title</th>
                  <th className="py-2.5 px-4">Venue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {levelCourses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono-num font-semibold">
                      {c.examDate || 'TBA'}
                    </td>
                    <td className="py-2.5 px-4 font-mono-num">{c.examTime || 'TBA'}</td>
                    <td className="py-2.5 px-4 font-semibold">{c.code}</td>
                    <td className="py-2.5 px-4 uppercase">{c.title}</td>
                    <td className="py-2.5 px-4">{c.examVenue || 'TBA'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // 7. Registration Steps
  if (route === 'registration-steps') {
    const steps = [
      'Pay at least 60% of academic year tuition fees via partner banks or the School Finance Office and verify your Statement of Account.',
      'Check your previous semester results under Check Results to identify any resit or supplementary courses.',
      'Open Register Courses during the active registration window and select all core and elective semester courses (15–24 credits).',
      'Complete Teacher Assessments at the end of lessons before exam clearance.',
      'Print your verified course registration slip and submit a copy to your Department HOD.',
    ];
    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <h2 className="font-display font-semibold text-base text-[#1E293B] border-b border-slate-100 pb-3">
          Course Registration Steps
        </h2>
        <ol className="space-y-3">
          {steps.map((text, idx) => (
            <li key={idx} className="flex items-start gap-3 text-[13.5px] text-[#334155]">
              <span className="w-6 h-6 rounded-full bg-[#134229] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="pt-0.5">{text}</span>
            </li>
          ))}
        </ol>
        <div className="pt-2 flex gap-3">
          <button
            type="button"
            onClick={() => onNavigate('view-payments')}
            className="px-4 py-2 text-xs font-semibold bg-[#F1F5F9] text-[#1E293B] rounded-[4px] hover:bg-slate-200 cursor-pointer"
          >
            Check Fee Statement
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register-courses')}
            className="px-4 py-2 text-xs font-semibold bg-[#134229] text-white rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
          >
            Proceed to Register Courses
          </button>
        </div>
      </div>
    );
  }

  // 8. Course Outlines & School Learning Areas
  if (route === 'course-outlines') {
    const levelCourses = courses.filter(
      (c) => c.level === student.level && c.isMounted !== false
    );
    return (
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
              Learning Areas &amp; Subject Combinations (20)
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
              {formatShsForm(student.level)} Subject Outlines ({levelCourses.length})
            </button>
          </div>
          {studentLearningArea && (
            <span className="text-xs font-semibold text-[#134229]">
              Assigned: {studentLearningArea.name}
            </span>
          )}
        </div>

        {outlinesTab === 'learning-areas' ? (
          <LearningAreasMatrix
            highlightClassName={student.className}
            highlightProgramme={student.programme}
          />
        ) : (
          <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <BookOpen className="w-5 h-5 text-[#134229]" />
              <h2 className="font-display font-semibold text-base text-[#1E293B]">
                Subject Outlines &amp; Syllabi — {formatShsForm(student.level)}
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {levelCourses.map((c) => (
                <div key={c.id} className="py-4 space-y-1">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-semibold text-[14px] text-[#1E293B]">
                      {c.code} — {c.title}
                    </h3>
                    <span className="text-xs text-[#64748B] tabular-nums shrink-0">
                      {c.credits} Credits · {c.lecturerName}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#475569]">
                    {c.outlineSummary || 'Syllabus topics published by department faculty.'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 9. E-Library
  if (route === 'e-library') {
    const resources = [
      { title: 'NaCCA Core Mathematics for Senior High Schools', author: 'Ministry of Education / NaCCA', subject: 'Core Mathematics (SHS1-3)', type: 'SHS Textbook' },
      { title: 'Engineering Drawing & Design Communication Technology', author: 'K. Morling & Technical Press', subject: 'Design & Communication Tech (Applied Tech)', type: 'Technical Text' },
      { title: 'West African Senior Secondary Agricultural Science', author: 'A. A. Ofori & NaCCA', subject: 'Agriculture & Agricultural Science', type: 'SHS Textbook' },
      { title: 'Senior High School Computing & Digital Literacy', author: 'GES Computing Curriculum Panel', subject: 'Core ICT & Elective Computing', type: 'E-Book' },
      { title: 'Principles of Financial Accounting & Business Management', author: 'F. Wood & A. Sangster', subject: 'Business & Economics', type: 'Textbook' },
      { title: 'Integrated General Science & Laboratory Practicals', author: 'GAST / NaCCA', subject: 'General Science, Chemistry & Physics', type: 'Lab Manual' },
      { title: 'Food & Nutrition and Clothing & Textiles for SHS', author: 'NaCCA Home Economics Panel', subject: 'Home Economics & Catering', type: 'SHS Textbook' },
      { title: 'Art & Design Studio and Performing Arts Guide', author: 'GES Creative Arts Unit', subject: 'Visual & Performing Arts', type: 'Studio Guide' },
    ].filter(
      (r) =>
        r.title.toLowerCase().includes(librarySearch.toLowerCase()) ||
        r.subject.toLowerCase().includes(librarySearch.toLowerCase())
    );

    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="font-display font-semibold text-base text-[#1E293B]">
            Nkroful Agric Technical SHS Digital E-Library &amp; Research Repository
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={librarySearch}
              onChange={(e) => setLibrarySearch(e.target.value)}
              placeholder="Search books or course code..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-[4px]"
            />
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {resources.map((item) => (
            <div key={item.title} className="py-3 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#1E293B]">{item.title}</h3>
                <p className="text-xs text-[#64748B]">
                  {item.author} · {item.subject} · {item.type}
                </p>
              </div>
              <a
                href={`https://scholar.google.com/scholar?q=${encodeURIComponent(item.title)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#134229] bg-[#F1F5F9] hover:bg-slate-200 rounded-[3px] shrink-0"
              >
                <span>Open</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 10. SHS Admission & Orientation Record
  if (route === 'matriculation') {
    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <h2 className="font-display font-semibold text-base text-[#1E293B] border-b border-slate-100 pb-3">
          SHS Admission &amp; Orientation Record
        </h2>
        <div className="text-[13.5px] text-[#334155] space-y-2">
          <p><strong>Admission Status:</strong> Formally Admitted (2025/2026 SHS Cohort)</p>
          <p><strong>Index Number:</strong> <span className="font-mono-num">{student.indexNumber}</span></p>
          <p><strong>Form &amp; Class:</strong> {formatShsForm(student.level)}{student.className ? ` · ${student.className}` : ''}</p>
          <p><strong>Learning Area:</strong> {student.certificate} — {student.programme}</p>
          <p className="text-xs text-[#64748B] pt-2">
            Your SHS admission dossier and orientation sign-off are archived with the Office of the Headmaster &amp; Registrar.
          </p>
        </div>
      </div>
    );
  }

  // 11. Graduation
  if (route === 'graduation') {
    const failedCount = enrollments.filter(
      (e) => e.grade === 'F9' || e.grade === 'F'
    ).length;
    return (
      <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <GraduationCap className="w-5 h-5 text-[#134229]" />
          <h2 className="font-display font-semibold text-base text-[#1E293B]">
            Graduation Clearance &amp; Eligibility
          </h2>
        </div>
        <div className="divide-y divide-slate-100 text-[13px]">
          <div className="py-2.5 flex justify-between">
            <span>Alumni &amp; Graduation Standing</span>
            <strong className="text-[#134229]">
              {student.isAlumni || !student.inSchool
                ? `Graduated Alumni (Class of ${student.alumniYear || '2026'})`
                : `Active · ${formatShsForm(student.level)}`}
            </strong>
          </div>
          <div className="py-2.5 flex justify-between">
            <span>Expected Graduation Date</span>
            <strong className="font-mono-num">{student.gradYear || '2027-09-01'}</strong>
          </div>
          <div className="py-2.5 flex justify-between">
            <span>Finance Office Clearance</span>
            <strong className="text-emerald-700">Cleared (GH₵0 Outstanding)</strong>
          </div>
          <div className="py-2.5 flex justify-between">
            <span>Academic Credit Audit</span>
            <strong className={failedCount > 0 ? 'text-amber-700' : 'text-emerald-700'}>
              {failedCount > 0
                ? `${failedCount} Resit Course(s) Pending`
                : 'All Completed Courses Passed'}
            </strong>
          </div>
          <div className="py-2.5 flex justify-between">
            <span>Industrial Liaison Clearance</span>
            <strong className="text-emerald-700">Verified</strong>
          </div>
        </div>
      </div>
    );
  }

  // 12. Policies
  return (
    <div className="bg-white border border-[#E6E9EF] rounded-[4px] p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
      <div className="border-b border-slate-100 pb-3">
        <h2 className="font-display font-semibold text-base text-[#1E293B]">
          SHS Academic Policies &amp; Official WAEC WASSCE Grading Regulations
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Senior High School evaluation uses the WAEC 9-point grading scale (A1–F9) and Best-6 Aggregate rather than tertiary GPA/CGPA.
        </p>
      </div>
      <div className="overflow-x-auto border border-slate-200 max-w-xl">
        <table className="w-full text-[12.5px] tabular-nums">
          <thead>
            <tr className="bg-[#16442B] text-white text-left">
              <th className="py-2 px-3">Score (%)</th>
              <th className="py-2 px-3">WAEC Grade</th>
              <th className="py-2 px-3">Grade Value</th>
              <th className="py-2 px-3">Interpretation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {[
              ['75 - 100', 'A1', '1', 'Excellent'],
              ['70 - 74', 'B2', '2', 'Very Good'],
              ['65 - 69', 'B3', '3', 'Good'],
              ['60 - 64', 'C4', '4', 'Credit'],
              ['55 - 59', 'C5', '5', 'Credit'],
              ['50 - 54', 'C6', '6', 'Credit'],
              ['45 - 49', 'D7', '7', 'Pass'],
              ['40 - 44', 'E8', '8', 'Pass'],
              ['0 - 39', 'F9', '9', 'Fail (Resit Required)'],
            ].map(([range, gd, gp, interp]) => (
              <tr key={gd}>
                <td className="py-1.5 px-3">{range}</td>
                <td className="py-1.5 px-3 font-semibold">{gd}</td>
                <td className="py-1.5 px-3">{gp}</td>
                <td className="py-1.5 px-3 text-[#475569]">{interp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
