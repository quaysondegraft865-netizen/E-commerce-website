import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react';
import { Assignment, AssignmentSubmission, Course } from '../types';

interface TeacherAssignmentsPanelProps {
  courses: Course[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  academicYear: string;
  semester: number;
  onCreateAssignment: (
    payload: Omit<Assignment, 'id' | 'createdBy' | 'status' | 'createdAt'>
  ) => void;
  onToggleStatus: (assignmentId: string) => void;
  onDeleteAssignment: (assignmentId: string) => void;
  onGradeSubmission: (submissionId: string, score: number, feedback: string) => void;
}

export const TeacherAssignmentsPanel: React.FC<TeacherAssignmentsPanelProps> = ({
  courses,
  assignments,
  submissions,
  academicYear,
  semester,
  onCreateAssignment,
  onToggleStatus,
  onDeleteAssignment,
  onGradeSubmission,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [courseFilter, setCourseFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(assignments[0]?.id || null);
  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { score: string; feedback: string }>
  >({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const [form, setForm] = useState({
    courseId: courses[0]?.id || '',
    title: '',
    type: 'homework' as Assignment['type'],
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    maxScore: 20,
    instructions: '',
  });

  const submissionsByAssignment = useMemo(() => {
    const map = new Map<string, AssignmentSubmission[]>();
    for (const s of submissions) {
      map.set(s.assignmentId, [...(map.get(s.assignmentId) || []), s]);
    }
    return map;
  }, [submissions]);

  const filtered = useMemo(
    () =>
      assignments.filter(
        (a) => courseFilter === 'all' || a.courseCode === courseFilter || a.courseId === courseFilter
      ),
    [assignments, courseFilter]
  );

  const stats = useMemo(() => {
    const open = assignments.filter((a) => a.status === 'open').length;
    const ungraded = submissions.filter((s) => s.status === 'submitted').length;
    return {
      total: assignments.length,
      open,
      submissions: submissions.length,
      ungraded,
    };
  }, [assignments, submissions]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const course = courses.find((c) => c.id === form.courseId);
    if (!course || !form.title.trim() || !form.instructions.trim()) return;
    onCreateAssignment({
      courseId: course.id,
      courseCode: course.code,
      courseTitle: course.title,
      title: form.title.trim(),
      type: form.type,
      instructions: form.instructions.trim(),
      dueDate: form.dueDate,
      maxScore: Math.max(5, Math.min(100, Number(form.maxScore) || 20)),
      academicYear,
      semester,
    });
    setFeedback(`Published assignment "${form.title.trim()}" for ${course.code}.`);
    setFormOpen(false);
    setForm((prev) => ({ ...prev, title: '', instructions: '' }));
  };

  const getDraft = (sub: AssignmentSubmission) =>
    gradeDrafts[sub.id] ?? {
      score: sub.score !== undefined ? String(sub.score) : '',
      feedback: sub.feedback || '',
    };

  const courseOptions = useMemo(() => {
    const seen = new Set<string>();
    return courses.filter((c) => {
      if (seen.has(c.code)) return false;
      seen.add(c.code);
      return true;
    });
  }, [courses]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14221B]">
            Assignments &amp; Homework
          </h2>
          <p className="text-sm text-[#56665D] mt-0.5">
            Publish homework, workshop practicals, and projects, then score student submissions with feedback.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          New Assignment
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Published Tasks</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{stats.total}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Open for Submission</p>
          <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">{stats.open}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Total Submissions</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
            {stats.submissions}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Awaiting Grading</p>
          <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">{stats.ungraded}</p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229]">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E7EDE9]">
            <h3 className="font-display text-sm font-bold text-[#14221B]">
              Create Class Assignment
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} className="cursor-pointer">
              <X className="w-4 h-4 text-[#56665D]" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <label className="md:col-span-2 space-y-1">
              <span className="font-medium text-[#2D3C34]">Subject *</span>
              <select
                required
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                {courseOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Task Type</span>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as Assignment['type'] })
                }
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                <option value="homework">Homework</option>
                <option value="practical">Workshop / Lab Practical</option>
                <option value="quiz">Class Quiz</option>
                <option value="project">Group / Term Project</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Max Marks</span>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={form.maxScore}
                  onChange={(e) => setForm({ ...form, maxScore: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Due Date</span>
                <input
                  required
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="w-full px-2 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
            </div>
            <label className="md:col-span-4 space-y-1">
              <span className="font-medium text-[#2D3C34]">Title *</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Exercise 5: Soil Texture Identification Practical"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="md:col-span-4 space-y-1">
              <span className="font-medium text-[#2D3C34]">Instructions *</span>
              <textarea
                required
                rows={3}
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                placeholder="Outline required materials, questions, and submission guidelines..."
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
            >
              Publish Assignment
            </button>
          </div>
        </form>
      )}

      {/* Filter */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-[#56665D]">
          Showing {filtered.length} assignment{filtered.length === 1 ? '' : 's'}
        </p>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          aria-label="Filter by subject"
          className="px-3 py-2 text-xs border border-[#CED7D1] rounded-[4px] bg-white text-[#2D3C34]"
        >
          <option value="all">All Subjects</option>
          {courseOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} · {c.title}
            </option>
          ))}
        </select>
      </div>

      {/* Assignments List */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] divide-y divide-[#E7EDE9]">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#56665D]">
            No assignments published for this subject yet.
          </p>
        ) : (
          filtered.map((asg) => {
            const subs = submissionsByAssignment.get(asg.id) || [];
            const isOpen = expandedId === asg.id;
            const gradedCount = subs.filter((s) => s.status === 'graded').length;
            return (
              <div key={asg.id} className="p-4 text-xs">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div className="space-y-1 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#56665D]">
                      <span className="font-mono-num font-semibold text-[#134229]">
                        {asg.courseCode}
                      </span>
                      <span>·</span>
                      <span className="capitalize">{asg.type}</span>
                      <span>·</span>
                      <span className="font-mono-num">Due {asg.dueDate}</span>
                      <span>·</span>
                      <span className="font-mono-num">{asg.maxScore} marks</span>
                      <span>·</span>
                      <span
                        className={`font-semibold capitalize ${
                          asg.status === 'open' ? 'text-[#134229]' : 'text-[#6B7B72]'
                        }`}
                      >
                        {asg.status}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#14221B]">{asg.title}</h3>
                    <p className="text-[#4B5B52]">{asg.instructions}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : asg.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 font-medium border border-[#CED7D1] text-[#14221B] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                    >
                      Submissions ({subs.length}
                      {gradedCount > 0 ? ` · ${gradedCount} graded` : ''})
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(asg.id)}
                      className="px-2.5 py-1.5 font-medium border border-[#CED7D1] text-[#4B5B52] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                    >
                      {asg.status === 'open' ? 'Close' : 'Reopen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteAssignment(asg.id);
                        setFeedback(`Deleted assignment "${asg.title}".`);
                      }}
                      className="p-1.5 text-[#56665D] hover:text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer"
                      aria-label={`Delete ${asg.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 pt-4 border-t border-[#E7EDE9] space-y-3">
                    {subs.length === 0 ? (
                      <p className="text-[#56665D]">No student submissions received yet.</p>
                    ) : (
                      subs.map((sub) => {
                        const draft = getDraft(sub);
                        return (
                          <div
                            key={sub.id}
                            className="bg-[#FAFBF9] border border-[#E7EDE9] rounded-[4px] p-3.5 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="font-semibold text-[#14221B]">
                                  {sub.studentName}
                                </span>{' '}
                                <span className="font-mono-num text-[11px] text-[#56665D]">
                                  · {sub.indexNumber}
                                </span>
                                {sub.attachmentRef && (
                                  <span className="text-[11px] text-[#134229]">
                                    {' '}
                                    · Ref: {sub.attachmentRef}
                                  </span>
                                )}
                              </div>
                              <span
                                className={`text-[11px] font-semibold ${
                                  sub.status === 'graded' ? 'text-[#134229]' : 'text-amber-700'
                                }`}
                              >
                                {sub.status === 'graded'
                                  ? `Graded: ${sub.score}/${asg.maxScore}`
                                  : 'Awaiting Grade'}
                              </span>
                            </div>
                            <p className="text-[#2D3C34]">{sub.responseText}</p>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                              <input
                                type="number"
                                min={0}
                                max={asg.maxScore}
                                value={draft.score}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [sub.id]: { ...draft, score: e.target.value },
                                  }))
                                }
                                placeholder={`Score / ${asg.maxScore}`}
                                className="w-28 px-2.5 py-1.5 border border-[#CED7D1] rounded-[3px] bg-white font-mono-num"
                              />
                              <input
                                value={draft.feedback}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [sub.id]: { ...draft, feedback: e.target.value },
                                  }))
                                }
                                placeholder="Written remark or feedback for student..."
                                className="flex-1 px-2.5 py-1.5 border border-[#CED7D1] rounded-[3px] bg-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const numeric = Math.max(
                                    0,
                                    Math.min(asg.maxScore, Number(draft.score))
                                  );
                                  if (Number.isNaN(numeric) || draft.score.trim() === '') return;
                                  onGradeSubmission(sub.id, numeric, draft.feedback.trim());
                                  setFeedback(
                                    `Saved score (${numeric}/${asg.maxScore}) for ${sub.studentName}.`
                                  );
                                }}
                                className="px-3 py-1.5 font-semibold text-white bg-[#134229] rounded-[3px] hover:bg-[#0D301D] cursor-pointer whitespace-nowrap"
                              >
                                Save Grade
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
