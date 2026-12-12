import React, { useMemo, useState } from 'react';
import { AlertTriangle, Edit2, Printer, X } from 'lucide-react';
import { Course, StaffMember } from '../types';
import { formatShsForm, getLevelsForSchoolType } from '../data/learningAreas';

interface TimetableManagerPanelProps {
  courses: Course[];
  staff: StaffMember[];
  activeAcademicYear: string;
  activeSemester: number;
  schoolType?: string;
  onUpdateCourseSchedule: (
    courseId: string,
    updates: Partial<
      Pick<
        Course,
        | 'scheduleDay'
        | 'scheduleTime'
        | 'venue'
        | 'lecturerName'
        | 'examDate'
        | 'examTime'
        | 'examVenue'
      >
    >
  ) => void;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const TIME_SLOTS = [
  '07:30 - 09:00',
  '09:00 - 10:30',
  '11:00 - 12:30',
  '12:30 - 14:00',
  '14:15 - 15:45',
];

export const TimetableManagerPanel: React.FC<TimetableManagerPanelProps> = ({
  courses,
  staff,
  activeAcademicYear,
  activeSemester,
  schoolType,
  onUpdateCourseSchedule,
}) => {
  const schoolLevels = useMemo(() => getLevelsForSchoolType(schoolType), [schoolType]);
  const [mode, setMode] = useState<'class' | 'exam'>('class');
  const [levelFilter, setLevelFilter] = useState<number>(() => schoolLevels[0] ?? 100);
  const [editing, setEditing] = useState<Course | null>(null);
  const [draft, setDraft] = useState({
    scheduleDay: 'Monday',
    scheduleTime: '07:30 - 09:00',
    venue: '',
    lecturerName: '',
    examDate: '',
    examTime: '09:00 - 11:30',
    examVenue: 'Assembly Hall',
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const teachers = useMemo(
    () => staff.filter((s) => s.category === 'teaching' && s.status !== 'retired'),
    [staff]
  );

  const levelCourses = useMemo(
    () => courses.filter((c) => c.level === levelFilter),
    [courses, levelFilter]
  );

  // Detect venue or teacher clashes across all courses sharing exact day + time
  const clashes = useMemo(() => {
    const venueMap = new Map<string, Course[]>();
    const teacherMap = new Map<string, Course[]>();
    for (const c of courses) {
      if (!c.scheduleDay || !c.scheduleTime) continue;
      if (c.venue?.trim()) {
        const vk = `${c.scheduleDay}|${c.scheduleTime}|${c.venue.trim().toLowerCase()}`;
        venueMap.set(vk, [...(venueMap.get(vk) || []), c]);
      }
      if (c.lecturerName?.trim()) {
        const tk = `${c.scheduleDay}|${c.scheduleTime}|${c.lecturerName.trim().toLowerCase()}`;
        teacherMap.set(tk, [...(teacherMap.get(tk) || []), c]);
      }
    }
    const items: { kind: 'Venue' | 'Teacher'; label: string; slot: string; codes: string[] }[] = [];
    for (const [k, list] of venueMap.entries()) {
      if (list.length > 1) {
        const [day, time] = k.split('|');
        items.push({
          kind: 'Venue',
          label: list[0].venue || '',
          slot: `${day} · ${time}`,
          codes: list.map((c) => c.code),
        });
      }
    }
    for (const [k, list] of teacherMap.entries()) {
      if (list.length > 1) {
        const [day, time] = k.split('|');
        items.push({
          kind: 'Teacher',
          label: list[0].lecturerName || '',
          slot: `${day} · ${time}`,
          codes: list.map((c) => c.code),
        });
      }
    }
    return items.slice(0, 6);
  }, [courses]);

  const openEditor = (course: Course) => {
    setEditing(course);
    setDraft({
      scheduleDay: course.scheduleDay || 'Monday',
      scheduleTime: course.scheduleTime || TIME_SLOTS[0],
      venue: course.venue || '',
      lecturerName: course.lecturerName || '',
      examDate: course.examDate || '',
      examTime: course.examTime || '09:00 - 11:30',
      examVenue: course.examVenue || 'Assembly Hall',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    onUpdateCourseSchedule(editing.id, {
      scheduleDay: draft.scheduleDay,
      scheduleTime: draft.scheduleTime,
      venue: draft.venue.trim(),
      lecturerName: draft.lecturerName.trim(),
      examDate: draft.examDate.trim() || undefined,
      examTime: draft.examTime.trim() || undefined,
      examVenue: draft.examVenue.trim() || undefined,
    });
    setFeedback(`Updated schedule for ${editing.code} — ${editing.title}.`);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 no-print">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14221B]">
            Timetable &amp; Exam Schedule
          </h2>
          <p className="text-sm text-[#56665D] mt-0.5">
            Assign weekly lesson periods, rooms, teachers, and examination dates for {activeAcademicYear} · Semester {activeSemester}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#2D3C34] bg-white border border-[#CED7D1] rounded-[4px] hover:bg-[#F4F7F5] cursor-pointer self-start sm:self-auto"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Schedule
        </button>
      </div>

      {/* Mode & Level Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
          <button
            type="button"
            onClick={() => setMode('class')}
            className={`px-3.5 py-1.5 rounded-[3px] font-medium cursor-pointer ${
              mode === 'class' ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
            }`}
          >
            Weekly Class Timetable
          </button>
          <button
            type="button"
            onClick={() => setMode('exam')}
            className={`px-3.5 py-1.5 rounded-[3px] font-medium cursor-pointer ${
              mode === 'exam' ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
            }`}
          >
            Examination Schedule
          </button>
        </div>
        <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs overflow-x-auto max-w-full">
          {schoolLevels.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3 py-1.5 rounded-[3px] font-medium cursor-pointer whitespace-nowrap ${
                levelFilter === lvl ? 'bg-[#134229] text-white' : 'text-[#56665D]'
              }`}
            >
              {formatShsForm(lvl)}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229] no-print">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 hover:opacity-70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {clashes.length > 0 && mode === 'class' && (
        <div className="bg-amber-50 border border-amber-200 rounded-[4px] p-4 text-xs text-amber-900 space-y-1.5 no-print">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {clashes.length} scheduling overlap{clashes.length === 1 ? '' : 's'} detected across all forms
            </span>
          </div>
          <div className="space-y-0.5 text-amber-800 pl-6">
            {clashes.map((c, idx) => (
              <p key={idx}>
                {c.kind} conflict — <strong>{c.label}</strong> ({c.slot}):{' '}
                <span className="font-mono-num">{c.codes.join(', ')}</span>
              </p>
            ))}
          </div>
        </div>
      )}

      {mode === 'class' ? (
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-x-auto print-container">
          <div className="px-4 py-3 border-b border-[#E7EDE9] flex items-center justify-between">
            <p className="font-display text-sm font-bold text-[#14221B]">
              {formatShsForm(levelFilter)} — Teaching Timetable ({levelCourses.length} subjects)
            </p>
            <p className="text-xs text-[#56665D]">
              {activeAcademicYear} · Semester {activeSemester}
            </p>
          </div>
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
              <tr>
                <th className="py-2.5 px-3 font-semibold w-28">Day</th>
                <th className="py-2.5 px-3 font-semibold">Scheduled Subjects</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDE9]">
              {DAYS.map((day) => {
                const dayItems = levelCourses
                  .filter((c) => (c.scheduleDay || '').toLowerCase().startsWith(day.toLowerCase().slice(0, 3)))
                  .sort((a, b) => (a.scheduleTime || '').localeCompare(b.scheduleTime || ''));
                return (
                  <tr key={day} className="align-top">
                    <td className="py-3 px-3 font-semibold text-[#134229] bg-[#FAFBF9] border-r border-[#E7EDE9]">
                      {day}
                    </td>
                    <td className="py-2 px-3">
                      {dayItems.length === 0 ? (
                        <p className="text-[11px] text-[#7A8A81] py-1">No lessons scheduled.</p>
                      ) : (
                        <div className="divide-y divide-[#EFF3F0]">
                          {dayItems.map((c) => (
                            <div
                              key={c.id}
                              className="py-2 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#14221B] truncate">
                                  <span className="font-mono-num text-[#134229]">{c.code}</span> ·{' '}
                                  {c.title}
                                </p>
                                <p className="text-[11px] text-[#56665D] mt-0.5">
                                  <span className="font-mono-num">
                                    {c.scheduleTime || 'Time TBD'}
                                  </span>{' '}
                                  · {c.venue || 'Room TBD'} · {c.lecturerName || 'Teacher TBD'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => openEditor(c)}
                                className="no-print inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#2D3C34] border border-[#CED7D1] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer shrink-0"
                              >
                                <Edit2 className="w-3 h-3" />
                                Edit
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Unscheduled subjects */}
          {levelCourses.some(
            (c) =>
              !c.scheduleDay ||
              !DAYS.some((d) => c.scheduleDay?.toLowerCase().startsWith(d.toLowerCase().slice(0, 3)))
          ) && (
            <div className="p-4 border-t border-[#E7EDE9] bg-[#FAFBF9] no-print">
              <p className="text-xs font-semibold text-[#2D3C34] mb-2">Unassigned Subjects</p>
              <div className="flex flex-wrap gap-2">
                {levelCourses
                  .filter(
                    (c) =>
                      !c.scheduleDay ||
                      !DAYS.some((d) =>
                        c.scheduleDay?.toLowerCase().startsWith(d.toLowerCase().slice(0, 3))
                      )
                  )
                  .map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openEditor(c)}
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#CED7D1] rounded-[3px] text-[#14221B] hover:border-[#134229] cursor-pointer"
                    >
                      <span className="font-mono-num font-semibold text-[#134229]">{c.code}</span> ·{' '}
                      {c.title}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-x-auto print-container">
          <div className="px-4 py-3 border-b border-[#E7EDE9] flex items-center justify-between">
            <p className="font-display text-sm font-bold text-[#14221B]">
              {formatShsForm(levelFilter)} — End-of-Semester Exam Schedule
            </p>
            <p className="text-xs text-[#56665D]">
              {activeAcademicYear} · Semester {activeSemester}
            </p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
              <tr>
                <th className="py-3 px-4 font-semibold">Subject</th>
                <th className="py-3 px-4 font-semibold">Exam Date</th>
                <th className="py-3 px-4 font-semibold">Time</th>
                <th className="py-3 px-4 font-semibold">Hall / Venue</th>
                <th className="py-3 px-4 font-semibold">Invigilator / Teacher</th>
                <th className="py-3 px-4 font-semibold text-right no-print">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDE9]">
              {levelCourses.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAFBF9]">
                  <td className="py-3 px-4">
                    <span className="font-mono-num font-semibold text-[#134229]">{c.code}</span> ·{' '}
                    <span className="font-medium text-[#14221B]">{c.title}</span>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-[#2D3C34]">{c.examDate || 'TBD'}</td>
                  <td className="py-3 px-4 font-mono-num text-[#2D3C34]">{c.examTime || 'TBD'}</td>
                  <td className="py-3 px-4 text-[#2D3C34]">{c.examVenue || 'TBD'}</td>
                  <td className="py-3 px-4 text-[#56665D]">{c.lecturerName || '—'}</td>
                  <td className="py-3 px-4 text-right no-print">
                    <button
                      type="button"
                      onClick={() => openEditor(c)}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#2D3C34] border border-[#CED7D1] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                    >
                      Edit Slot
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Slot Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 shadow-lg text-xs"
          >
            <div className="flex items-start justify-between pb-3 border-b border-[#E7EDE9]">
              <div>
                <h3 className="font-display text-sm font-bold text-[#14221B]">
                  Edit Timetable &amp; Exam Slot
                </h3>
                <p className="text-[#56665D] mt-0.5">
                  <span className="font-mono-num font-semibold">{editing.code}</span> · {editing.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Lesson Day</span>
                <select
                  value={draft.scheduleDay}
                  onChange={(e) => setDraft({ ...draft, scheduleDay: e.target.value })}
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Lesson Period</span>
                <select
                  value={TIME_SLOTS.includes(draft.scheduleTime) ? draft.scheduleTime : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') {
                      setDraft({ ...draft, scheduleTime: e.target.value });
                    }
                  }}
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                  {!TIME_SLOTS.includes(draft.scheduleTime) && (
                    <option value="custom">{draft.scheduleTime}</option>
                  )}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Classroom / Lab</span>
                <input
                  value={draft.venue}
                  onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
                  placeholder="Block B · Room 4"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Assigned Teacher</span>
                <input
                  list="nats-teachers-list"
                  value={draft.lecturerName}
                  onChange={(e) => setDraft({ ...draft, lecturerName: e.target.value })}
                  placeholder="Mr. Kwame Mensah"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
                <datalist id="nats-teachers-list">
                  {teachers.map((t) => (
                    <option key={t.id} value={t.name} />
                  ))}
                </datalist>
              </label>
            </div>

            <div className="pt-3 border-t border-[#E7EDE9] grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Exam Date</span>
                <input
                  type="date"
                  value={draft.examDate}
                  onChange={(e) => setDraft({ ...draft, examDate: e.target.value })}
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Exam Time</span>
                <input
                  value={draft.examTime}
                  onChange={(e) => setDraft({ ...draft, examTime: e.target.value })}
                  placeholder="09:00 - 11:30"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="col-span-2 space-y-1">
                <span className="font-medium text-[#2D3C34]">Examination Hall / Venue</span>
                <input
                  value={draft.examVenue}
                  onChange={(e) => setDraft({ ...draft, examVenue: e.target.value })}
                  placeholder="Assembly Hall"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 font-medium text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
              >
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
