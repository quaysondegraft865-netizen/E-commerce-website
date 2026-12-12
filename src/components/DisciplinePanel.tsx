import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import {
  DisciplineCategory,
  DisciplineRecord,
  DisciplineSeverity,
  StudentProfile,
} from '../types';

interface DisciplinePanelProps {
  records: DisciplineRecord[];
  students: StudentProfile[];
  canResolve?: boolean;
  onAddRecord: (
    record: Omit<DisciplineRecord, 'id' | 'reportedBy' | 'createdAt' | 'status'>
  ) => void;
  onUpdateRecord?: (
    id: string,
    updates: Partial<Pick<DisciplineRecord, 'status' | 'guardianNotified' | 'actionTaken'>>
  ) => void;
}

const CATEGORIES: DisciplineCategory[] = [
  'Commendation',
  'Leadership',
  'Attendance',
  'Academic Honesty',
  'Dress Code',
  'Workshop Safety',
  'General Conduct',
];

export const DisciplinePanel: React.FC<DisciplinePanelProps> = ({
  records,
  students,
  canResolve = true,
  onAddRecord,
  onUpdateRecord,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'commendation' | 'open' | 'resolved'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => !s.isAlumni && s.inSchool),
    [students]
  );

  const [form, setForm] = useState({
    studentId: activeStudents[0]?.studentId || '',
    date: new Date().toISOString().slice(0, 10),
    category: 'General Conduct' as DisciplineCategory,
    severity: 'minor' as DisciplineSeverity,
    summary: '',
    actionTaken: '',
    guardianNotified: false,
  });

  const stats = useMemo(
    () => ({
      total: records.length,
      commendations: records.filter((r) => r.severity === 'commendation').length,
      openCases: records.filter((r) => r.severity !== 'commendation' && r.status === 'open').length,
      notified: records.filter((r) => r.guardianNotified).length,
    }),
    [records]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filter === 'commendation' && r.severity !== 'commendation') return false;
      if (filter === 'open' && (r.status !== 'open' || r.severity === 'commendation')) return false;
      if (filter === 'resolved' && r.status !== 'resolved') return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.indexNumber.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.reportedBy.toLowerCase().includes(q)
      );
    });
  }, [records, filter, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = activeStudents.find((s) => s.studentId === form.studentId);
    if (!student || !form.summary.trim()) return;
    onAddRecord({
      studentId: student.studentId,
      indexNumber: student.indexNumber,
      studentName: student.name,
      className: student.className,
      date: form.date,
      category: form.category,
      severity: form.severity,
      summary: form.summary.trim(),
      actionTaken: form.actionTaken.trim() || 'Recorded for housemaster/registrar review.',
      guardianNotified: form.guardianNotified,
    });
    setFeedback(
      form.severity === 'commendation'
        ? `Recorded commendation for ${student.name}.`
        : `Logged conduct report for ${student.name}.`
    );
    setFormOpen(false);
    setForm((prev) => ({ ...prev, summary: '', actionTaken: '', guardianNotified: false }));
  };

  const severityLabel = (s: DisciplineSeverity) => {
    if (s === 'commendation') return { text: 'Commendation', cls: 'text-[#134229]' };
    if (s === 'minor') return { text: 'Minor', cls: 'text-amber-700' };
    if (s === 'moderate') return { text: 'Moderate', cls: 'text-orange-700' };
    return { text: 'Major', cls: 'text-red-700' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14221B]">
            Conduct, Merits &amp; Discipline Register
          </h2>
          <p className="text-sm text-[#56665D] mt-0.5">
            Document student commendations, behavioral incidents, actions taken, and parent notifications.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Record
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Total Entries</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{stats.total}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Merits &amp; Commendations</p>
          <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">
            {stats.commendations}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Open Cases</p>
          <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">{stats.openCases}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Guardians Notified</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{stats.notified}</p>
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
          onSubmit={handleSubmit}
          className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E7EDE9]">
            <h3 className="font-display text-sm font-bold text-[#14221B]">
              New Conduct or Commendation Entry
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} className="cursor-pointer">
              <X className="w-4 h-4 text-[#56665D]" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <label className="md:col-span-2 space-y-1">
              <span className="font-medium text-[#2D3C34]">Student *</span>
              <select
                required
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                {activeStudents.slice(0, 80).map((s) => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.name} ({s.indexNumber})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Category</span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as DisciplineCategory })
                }
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Classification</span>
              <select
                value={form.severity}
                onChange={(e) =>
                  setForm({ ...form, severity: e.target.value as DisciplineSeverity })
                }
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                <option value="commendation">Merit / Commendation</option>
                <option value="minor">Minor Incident</option>
                <option value="moderate">Moderate Incident</option>
                <option value="major">Major Incident</option>
              </select>
            </label>
            <label className="md:col-span-3 space-y-1">
              <span className="font-medium text-[#2D3C34]">Description *</span>
              <input
                required
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Concise factual description of the behavior or achievement..."
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Date</span>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="md:col-span-3 space-y-1">
              <span className="font-medium text-[#2D3C34]">Action Taken / Recognition</span>
              <input
                value={form.actionTaken}
                onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
                placeholder="Verbal caution, guidance referral, merit certificate..."
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="flex items-center gap-2 pt-5 cursor-pointer text-[#2D3C34]">
              <input
                type="checkbox"
                checked={form.guardianNotified}
                onChange={(e) => setForm({ ...form, guardianNotified: e.target.checked })}
                className="accent-[#134229]"
              />
              <span>Parent / guardian notified</span>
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
              Save Record
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#DFE6E1] rounded-[4px]">
        <div className="p-4 border-b border-[#E7EDE9] flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, index number, category, or reporter..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#CED7D1] rounded-[4px]"
            />
          </div>
          <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'commendation', label: 'Commendations' },
                { id: 'open', label: 'Open Cases' },
                { id: 'resolved', label: 'Resolved' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1.5 rounded-[3px] font-medium cursor-pointer ${
                  filter === f.id ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#E7EDE9]">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#56665D]">
              No conduct records match this filter.
            </p>
          ) : (
            filtered.map((rec) => {
              const sev = severityLabel(rec.severity);
              return (
                <div
                  key={rec.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-[#14221B]">{rec.studentName}</span>
                      <span className="font-mono-num text-[11px] text-[#56665D]">
                        {rec.indexNumber}
                      </span>
                      <span className="text-[#B8C4BC]" aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-semibold ${sev.cls}`}>{sev.text}</span>
                      <span className="text-[#B8C4BC]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#4B5B52]">{rec.category}</span>
                      <span className="text-[#B8C4BC]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-num text-[#56665D]">{rec.date}</span>
                    </div>
                    <p className="text-[#1F2E26]">{rec.summary}</p>
                    <p className="text-[11px] text-[#56665D]">
                      Action: {rec.actionTaken} · Reported by {rec.reportedBy} · Guardian:{' '}
                      {rec.guardianNotified ? 'Notified' : 'Not yet notified'} ·{' '}
                      <span className="capitalize">{rec.status}</span>
                    </p>
                  </div>

                  {canResolve && onUpdateRecord && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRecord(rec.id, { guardianNotified: !rec.guardianNotified })
                        }
                        className="px-2.5 py-1 text-[11px] font-medium border border-[#CED7D1] text-[#2D3C34] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                      >
                        {rec.guardianNotified ? 'Guardian Sent' : 'Notify Guardian'}
                      </button>
                      {rec.severity !== 'commendation' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateRecord(rec.id, {
                              status: rec.status === 'open' ? 'resolved' : 'open',
                            })
                          }
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-[3px] cursor-pointer ${
                            rec.status === 'open'
                              ? 'bg-[#134229] text-white hover:bg-[#0D301D]'
                              : 'border border-[#CED7D1] text-[#4B5B52] hover:bg-[#F4F7F5]'
                          }`}
                        >
                          {rec.status === 'open' ? 'Mark Resolved' : 'Reopen'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
