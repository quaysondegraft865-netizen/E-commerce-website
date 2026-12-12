import React, { useMemo, useState } from 'react';
import { Plus, Printer, Search, X } from 'lucide-react';
import {
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  BoardingHouse,
  DisciplineRecord,
  ExeatRequest,
  LibraryBook,
  LibraryLoan,
  StudentProfile,
} from '../types';

interface StudentSmsViewsProps {
  route: 'assignments' | 'my-attendance' | 'campus-life' | 'e-library';
  student: StudentProfile;
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  attendanceRecords: AttendanceRecord[];
  houses: BoardingHouse[];
  exeats: ExeatRequest[];
  disciplineRecords: DisciplineRecord[];
  libraryBooks: LibraryBook[];
  libraryLoans: LibraryLoan[];
  onSubmitAssignment: (payload: {
    assignmentId: string;
    responseText: string;
    attachmentRef?: string;
  }) => void;
  onRequestExeat: (payload: {
    reason: string;
    destination: string;
    departureDate: string;
    returnDate: string;
    guardianName: string;
    guardianPhone: string;
  }) => void;
}

export const StudentSmsViews: React.FC<StudentSmsViewsProps> = ({
  route,
  student,
  assignments,
  submissions,
  attendanceRecords,
  houses,
  exeats,
  disciplineRecords,
  libraryBooks,
  libraryLoans,
  onSubmitAssignment,
  onRequestExeat,
}) => {
  const [filter, setFilter] = useState<'all' | 'open' | 'submitted' | 'graded'>('all');
  const [activeAssignment, setActiveAssignment] = useState<Assignment | null>(null);
  const [responseText, setResponseText] = useState('');
  const [attachmentRef, setAttachmentRef] = useState('');
  const [exeatFormOpen, setExeatFormOpen] = useState(false);
  const [exeatForm, setExeatForm] = useState({
    reason: '',
    destination: '',
    departureDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    returnDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    guardianName: student.guardianName || '',
    guardianPhone: student.guardianPhone || '',
  });
  const [printSlip, setPrintSlip] = useState<ExeatRequest | null>(null);
  const [libSearch, setLibSearch] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const submissionByAssignment = useMemo(() => {
    const map = new Map<string, AssignmentSubmission>();
    submissions
      .filter((s) => s.studentId === student.studentId)
      .forEach((s) => map.set(s.assignmentId, s));
    return map;
  }, [submissions, student.studentId]);

  // 1. Assignments & Homework
  if (route === 'assignments') {
    const counts = {
      total: assignments.length,
      pending: assignments.filter((a) => a.status === 'open' && !submissionByAssignment.has(a.id))
        .length,
      submitted: assignments.filter((a) => submissionByAssignment.get(a.id)?.status === 'submitted')
        .length,
      graded: assignments.filter((a) => submissionByAssignment.get(a.id)?.status === 'graded')
        .length,
    };

    const visible = assignments.filter((a) => {
      const sub = submissionByAssignment.get(a.id);
      if (filter === 'open') return a.status === 'open' && !sub;
      if (filter === 'submitted') return sub?.status === 'submitted';
      if (filter === 'graded') return sub?.status === 'graded';
      return true;
    });

    const openSubmit = (asg: Assignment) => {
      const existing = submissionByAssignment.get(asg.id);
      setActiveAssignment(asg);
      setResponseText(existing?.responseText || '');
      setAttachmentRef(existing?.attachmentRef || '');
    };

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeAssignment || !responseText.trim()) return;
      onSubmitAssignment({
        assignmentId: activeAssignment.id,
        responseText: responseText.trim(),
        attachmentRef: attachmentRef.trim() || undefined,
      });
      setFeedback(`Submitted work for "${activeAssignment.title}".`);
      setActiveAssignment(null);
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-xl font-bold text-[#14221B]">
            Assignments &amp; Homework
          </h1>
          <p className="text-sm text-[#56665D] mt-0.5">
            Track class tasks, workshop practicals, submission deadlines, and teacher feedback.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
          <div className="p-4">
            <p className="text-xs text-[#56665D]">All Tasks</p>
            <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{counts.total}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#56665D]">Pending</p>
            <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">{counts.pending}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#56665D]">Submitted</p>
            <p className="font-mono-num text-2xl font-bold text-blue-700 mt-1">
              {counts.submitted}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#56665D]">Graded</p>
            <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">{counts.graded}</p>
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

        <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'open', label: 'Pending' },
              { id: 'submitted', label: 'Submitted' },
              { id: 'graded', label: 'Graded' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-[3px] font-medium cursor-pointer ${
                filter === tab.id ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-white border border-[#DFE6E1] rounded-[4px] divide-y divide-[#E7EDE9]">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#56665D]">
              No assignments in this category.
            </p>
          ) : (
            visible.map((asg) => {
              const sub = submissionByAssignment.get(asg.id);
              const statusText =
                sub?.status === 'graded'
                  ? `Graded · ${sub.score}/${asg.maxScore}`
                  : sub?.status === 'submitted'
                  ? 'Submitted · Awaiting grade'
                  : asg.status === 'closed'
                  ? 'Closed'
                  : 'Pending submission';
              const statusCls =
                sub?.status === 'graded'
                  ? 'text-[#134229]'
                  : sub?.status === 'submitted'
                  ? 'text-blue-700'
                  : asg.status === 'closed'
                  ? 'text-[#6B7B72]'
                  : 'text-amber-700';

              return (
                <div key={asg.id} className="p-5 space-y-2 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="space-y-1 max-w-2xl">
                      <p className="text-[11px] text-[#56665D]">
                        <span className="font-mono-num font-semibold text-[#134229]">
                          {asg.courseCode}
                        </span>{' '}
                        · {asg.courseTitle} · <span className="capitalize">{asg.type}</span> · Due{' '}
                        <span className="font-mono-num">{asg.dueDate}</span> · {asg.maxScore} marks
                      </p>
                      <h2 className="font-display text-sm font-bold text-[#14221B]">{asg.title}</h2>
                      <p className="text-[#4B5B52]">{asg.instructions}</p>
                      <p className="text-[11px] text-[#6B7B72]">Assigned by {asg.createdBy}</p>
                    </div>
                    <div className="flex sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                      <span className={`font-semibold font-mono-num ${statusCls}`}>
                        {statusText}
                      </span>
                      {asg.status === 'open' && sub?.status !== 'graded' && (
                        <button
                          type="button"
                          onClick={() => openSubmit(asg)}
                          className="px-3.5 py-1.5 font-semibold text-white bg-[#134229] rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
                        >
                          {sub ? 'Update Submission' : 'Submit Work'}
                        </button>
                      )}
                    </div>
                  </div>
                  {sub && (
                    <div className="pt-2.5 mt-2 border-t border-[#EFF3F0] text-[#2D3C34] space-y-1">
                      <p>
                        <strong className="text-[#4B5B52]">Your submission:</strong>{' '}
                        {sub.responseText}
                      </p>
                      {sub.attachmentRef && (
                        <p className="text-[11px] text-[#56665D]">
                          Reference: <span className="font-mono-num">{sub.attachmentRef}</span>
                        </p>
                      )}
                      {sub.feedback && (
                        <p className="text-[#134229]">
                          <strong>Teacher feedback:</strong> {sub.feedback}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {activeAssignment && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-lg bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 shadow-lg text-xs"
            >
              <div className="flex items-start justify-between pb-3 border-b border-[#E7EDE9]">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#14221B]">
                    Submit Assignment
                  </h3>
                  <p className="text-[#56665D] mt-0.5">
                    {activeAssignment.courseCode} · {activeAssignment.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveAssignment(null)}
                  className="cursor-pointer text-[#56665D]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Answer / Submission Notes *</span>
                <textarea
                  required
                  rows={5}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Write your response, key calculations, or summary of practical work completed..."
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">
                  Book / Plate / File Reference (optional)
                </span>
                <input
                  value={attachmentRef}
                  onChange={(e) => setAttachmentRef(e.target.value)}
                  placeholder="e.g. Drawing Plate #3 or Exercise Book p.42"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveAssignment(null)}
                  className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // 2. My Attendance
  if (route === 'my-attendance') {
    const mine = attendanceRecords
      .filter((r) => r.studentId === student.studentId)
      .sort((a, b) => b.date.localeCompare(a.date));
    const total = mine.length;
    const present = mine.filter((r) => r.status === 'present').length;
    const late = mine.filter((r) => r.status === 'late').length;
    const absent = mine.filter((r) => r.status === 'absent').length;
    const rate = total > 0 ? Math.round(((present + late * 0.5) / total) * 100) : 100;

    const bySubject = new Map<string, { present: number; late: number; absent: number }>();
    for (const r of mine) {
      const cur = bySubject.get(r.courseCode) || { present: 0, late: 0, absent: 0 };
      cur[r.status] += 1;
      bySubject.set(r.courseCode, cur);
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-xl font-bold text-[#14221B]">My Attendance Record</h1>
          <p className="text-sm text-[#56665D] mt-0.5">
            Live attendance logs recorded by your subject teachers for the active semester.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
          <div className="p-4">
            <p className="text-xs text-[#56665D]">Attendance Rate</p>
            <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">{rate}%</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#56665D]">Present</p>
            <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{present}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#56665D]">Late</p>
            <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">{late}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-[#56665D]">Absent</p>
            <p className="font-mono-num text-2xl font-bold text-red-700 mt-1">{absent}</p>
          </div>
        </div>

        {bySubject.size > 0 && (
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#E7EDE9]">
              <h2 className="font-display text-sm font-bold text-[#14221B]">
                Breakdown by Subject
              </h2>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Subject Code</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Present</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Late</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Absent</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9] font-mono-num">
                {Array.from(bySubject.entries()).map(([code, c]) => {
                  const sum = c.present + c.late + c.absent;
                  const pct = sum > 0 ? Math.round(((c.present + c.late * 0.5) / sum) * 100) : 0;
                  return (
                    <tr key={code}>
                      <td className="py-2.5 px-4 font-semibold text-[#134229]">{code}</td>
                      <td className="py-2.5 px-4 text-center">{c.present}</td>
                      <td className="py-2.5 px-4 text-center text-amber-700">{c.late}</td>
                      <td className="py-2.5 px-4 text-center text-red-700">{c.absent}</td>
                      <td className="py-2.5 px-4 text-right font-semibold text-[#14221B]">
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-x-auto">
          <div className="px-4 py-3 border-b border-[#E7EDE9]">
            <h2 className="font-display text-sm font-bold text-[#14221B]">Daily Register Log</h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Date</th>
                <th className="py-2.5 px-4 font-semibold">Subject</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDE9]">
              {mine.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-[#56665D]">
                    No attendance records have been posted yet.
                  </td>
                </tr>
              ) : (
                mine.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-mono-num text-[#2D3C34]">{r.date}</td>
                    <td className="py-2.5 px-4 font-mono-num font-semibold text-[#134229]">
                      {r.courseCode}
                    </td>
                    <td className="py-2.5 px-4 capitalize font-semibold">
                      <span
                        className={
                          r.status === 'present'
                            ? 'text-[#134229]'
                            : r.status === 'late'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#56665D]">{r.recordedBy}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. Live School Library
  if (route === 'e-library') {
    const q = libSearch.trim().toLowerCase();
    const books = libraryBooks.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.courseCode || '').toLowerCase().includes(q)
    );
    const myLoans = libraryLoans.filter((l) => l.studentId === student.studentId);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-xl font-bold text-[#14221B]">
            School Library &amp; My Borrowed Books
          </h1>
          <p className="text-sm text-[#56665D] mt-0.5">
            Search NATS textbooks, check live shelf availability, and track your return due dates.
          </p>
        </div>

        <div className="bg-white border border-[#DFE6E1] rounded-[4px]">
          <div className="px-4 py-3 border-b border-[#E7EDE9]">
            <h2 className="font-display text-sm font-bold text-[#14221B]">
              My Borrowing History ({myLoans.length})
            </h2>
          </div>
          {myLoans.length === 0 ? (
            <p className="p-4 text-xs text-[#56665D]">
              You currently have no borrowed books on record.
            </p>
          ) : (
            <div className="divide-y divide-[#E7EDE9] text-xs">
              {myLoans.map((l) => (
                <div
                  key={l.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-[#14221B]">{l.bookTitle}</p>
                    <p className="font-mono-num text-[11px] text-[#56665D]">
                      Issued {l.issuedDate} · Due {l.dueDate}
                      {l.returnedDate ? ` · Returned ${l.returnedDate}` : ''}
                    </p>
                  </div>
                  <span
                    className={`font-semibold capitalize ${
                      l.status === 'borrowed' ? 'text-[#134229]' : 'text-[#56665D]'
                    }`}
                  >
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#DFE6E1] rounded-[4px]">
          <div className="p-4 border-b border-[#E7EDE9]">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="Search textbook title, author, category, or subject code..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#CED7D1] rounded-[4px]"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Title &amp; Author</th>
                  <th className="py-3 px-4 font-semibold">Subject / Category</th>
                  <th className="py-3 px-4 font-semibold">Shelf</th>
                  <th className="py-3 px-4 font-semibold text-right">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {books.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#14221B]">{b.title}</p>
                      <p className="text-[11px] text-[#56665D]">
                        {b.author} · <span className="font-mono-num">{b.isbn}</span>
                      </p>
                    </td>
                    <td className="py-3 px-4 text-[#2D3C34]">
                      {b.category}
                      {b.courseCode && (
                        <span className="font-mono-num text-[#134229]"> · {b.courseCode}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-[#2D3C34]">{b.shelf}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold">
                      <span className={b.availableCopies > 0 ? 'text-[#134229]' : 'text-red-700'}>
                        {b.availableCopies}
                      </span>{' '}
                      <span className="font-normal text-[#56665D]">/ {b.totalCopies}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 4. Boarding, Exeat Passes & Conduct
  const house = houses.find((h) => h.id === student.houseId);
  const myExeats = exeats.filter((e) => e.studentId === student.studentId);
  const myConduct = disciplineRecords.filter((d) => d.studentId === student.studentId);

  const handleExeatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exeatForm.reason.trim() || !exeatForm.destination.trim()) return;
    onRequestExeat({
      ...exeatForm,
      reason: exeatForm.reason.trim(),
      destination: exeatForm.destination.trim(),
      guardianName: exeatForm.guardianName.trim(),
      guardianPhone: exeatForm.guardianPhone.trim(),
    });
    setFeedback('Exeat request submitted to the Housemaster for approval.');
    setExeatFormOpen(false);
    setExeatForm((prev) => ({ ...prev, reason: '', destination: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-xl font-bold text-[#14221B]">
            Boarding, Exeat Passes &amp; Conduct
          </h1>
          <p className="text-sm text-[#56665D] mt-0.5">
            View your house allocation, submit exeat requests, and review conduct &amp; commendation records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExeatFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Request Exeat Pass
        </button>
      </div>

      {/* Residency & Guardian Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 bg-white border border-[#DFE6E1] rounded-[4px] divide-y md:divide-y-0 md:divide-x divide-[#E7EDE9] text-xs no-print">
        <div className="p-4">
          <p className="text-[#56665D]">Residency &amp; House</p>
          <p className="font-display text-sm font-bold text-[#14221B] mt-1">
            {student.residency === 'day'
              ? 'Day Student'
              : house?.name || 'Nkrumah House'}
          </p>
          <p className="text-[#56665D] mt-0.5">
            {student.residency === 'day'
              ? 'Non-residential'
              : `${student.dormRoom || 'Dorm A-4'}${house ? ` · ${house.houseMaster}` : ''}`}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[#56665D]">Parent / Guardian on File</p>
          <p className="font-display text-sm font-bold text-[#14221B] mt-1">
            {student.guardianName || 'Mr. John Ackah'}
          </p>
          <p className="font-mono-num text-[#56665D] mt-0.5">
            {student.guardianPhone || '0244-782-154'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[#56665D]">Conduct Summary</p>
          <p className="font-display text-sm font-bold text-[#134229] mt-1">
            {myConduct.filter((c) => c.severity === 'commendation').length} Commendation(s)
          </p>
          <p className="text-[#56665D] mt-0.5">
            {myConduct.filter((c) => c.severity !== 'commendation' && c.status === 'open').length}{' '}
            open disciplinary notice(s)
          </p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229] no-print">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {exeatFormOpen && (
        <form
          onSubmit={handleExeatSubmit}
          className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 text-xs no-print"
        >
          <h2 className="font-display text-sm font-bold text-[#14221B]">New Exeat Request</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Destination *</span>
              <input
                required
                value={exeatForm.destination}
                onChange={(e) => setExeatForm({ ...exeatForm, destination: e.target.value })}
                placeholder="e.g. Takoradi Market Circle / Eikwe Hospital"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Departure *</span>
                <input
                  required
                  type="date"
                  value={exeatForm.departureDate}
                  onChange={(e) => setExeatForm({ ...exeatForm, departureDate: e.target.value })}
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Return Date *</span>
                <input
                  required
                  type="date"
                  value={exeatForm.returnDate}
                  onChange={(e) => setExeatForm({ ...exeatForm, returnDate: e.target.value })}
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
            </div>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Guardian Name *</span>
              <input
                required
                value={exeatForm.guardianName}
                onChange={(e) => setExeatForm({ ...exeatForm, guardianName: e.target.value })}
                placeholder="Mr. John Ackah"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Guardian Phone *</span>
              <input
                required
                value={exeatForm.guardianPhone}
                onChange={(e) => setExeatForm({ ...exeatForm, guardianPhone: e.target.value })}
                placeholder="0244-782-154"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
            <label className="md:col-span-2 space-y-1">
              <span className="font-medium text-[#2D3C34]">Reason for Request *</span>
              <textarea
                required
                rows={2}
                value={exeatForm.reason}
                onChange={(e) => setExeatForm({ ...exeatForm, reason: e.target.value })}
                placeholder="State the clear purpose for leaving campus..."
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setExeatFormOpen(false)}
              className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
            >
              Submit Request
            </button>
          </div>
        </form>
      )}

      {/* Exeat History */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] no-print">
        <div className="px-4 py-3 border-b border-[#E7EDE9]">
          <h2 className="font-display text-sm font-bold text-[#14221B]">My Exeat Passes</h2>
        </div>
        <div className="divide-y divide-[#E7EDE9] text-xs">
          {myExeats.length === 0 ? (
            <p className="p-4 text-[#56665D]">No exeat requests submitted yet.</p>
          ) : (
            myExeats.map((ex) => (
              <div
                key={ex.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-[#14221B]">
                    <span className="font-mono-num text-[#134229]">{ex.passNo}</span> ·{' '}
                    {ex.destination}
                  </p>
                  <p className="text-[#4B5B52] mt-0.5">{ex.reason}</p>
                  <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                    {ex.departureDate} → {ex.returnDate}
                    {ex.approvedBy ? ` · Approved by ${ex.approvedBy}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-semibold capitalize ${
                      ex.status === 'approved'
                        ? 'text-[#134229]'
                        : ex.status === 'pending'
                        ? 'text-amber-700'
                        : ex.status === 'declined'
                        ? 'text-red-700'
                        : 'text-[#56665D]'
                    }`}
                  >
                    {ex.status}
                  </span>
                  {(ex.status === 'approved' || ex.status === 'returned') && (
                    <button
                      type="button"
                      onClick={() => setPrintSlip(ex)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#CED7D1] rounded-[3px] text-[#2D3C34] hover:bg-[#F4F7F5] cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      Slip
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Conduct Records */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] no-print">
        <div className="px-4 py-3 border-b border-[#E7EDE9]">
          <h2 className="font-display text-sm font-bold text-[#14221B]">
            Conduct &amp; Commendation File
          </h2>
        </div>
        <div className="divide-y divide-[#E7EDE9] text-xs">
          {myConduct.length === 0 ? (
            <p className="p-4 text-[#56665D]">No conduct entries on file.</p>
          ) : (
            myConduct.map((c) => (
              <div key={c.id} className="p-4 space-y-1">
                <p className="text-[11px] text-[#56665D]">
                  <span
                    className={`font-semibold ${
                      c.severity === 'commendation' ? 'text-[#134229]' : 'text-amber-700'
                    }`}
                  >
                    {c.severity === 'commendation' ? 'Commendation' : c.severity.toUpperCase()}
                  </span>{' '}
                  · {c.category} · <span className="font-mono-num">{c.date}</span> · {c.reportedBy}
                </p>
                <p className="text-[#14221B] font-medium">{c.summary}</p>
                <p className="text-[11px] text-[#56665D]">Action: {c.actionTaken}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Print Exeat Slip Modal */}
      {printSlip && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4 shadow-lg print-container text-xs">
            <div className="flex items-start justify-between pb-3 border-b-2 border-[#134229]">
              <div>
                <p className="font-display text-sm font-bold text-[#134229]">
                  NKROFUL AGRICULTURAL TECHNICAL SHS
                </p>
                <p className="text-[#56665D]">Official Student Exeat Permit</p>
              </div>
              <p className="font-mono-num font-bold text-[#14221B]">{printSlip.passNo}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[#56665D]">Student</p>
                <p className="font-semibold text-[#14221B]">{printSlip.studentName}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Index No.</p>
                <p className="font-mono-num font-semibold">{printSlip.indexNumber}</p>
              </div>
              <div>
                <p className="text-[#56665D]">House</p>
                <p>{printSlip.houseName}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Destination</p>
                <p>{printSlip.destination}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Departure</p>
                <p className="font-mono-num">{printSlip.departureDate}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Return</p>
                <p className="font-mono-num">{printSlip.returnDate}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[#56665D]">Reason</p>
                <p>{printSlip.reason}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => setPrintSlip(null)}
                className="px-3.5 py-1.5 border border-[#CED7D1] rounded-[3px] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 font-semibold text-white bg-[#134229] rounded-[3px] cursor-pointer"
              >
                Print Slip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
