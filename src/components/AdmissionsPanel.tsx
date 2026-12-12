import React, { useMemo, useState } from 'react';
import { Plus, Search, UserCheck, X } from 'lucide-react';
import { AdmissionApplication, BoardingHouse } from '../types';
import { LEARNING_AREAS, formatShsForm } from '../data/learningAreas';

interface AdmissionsPanelProps {
  admissions: AdmissionApplication[];
  houses: BoardingHouse[];
  activeAcademicYear: string;
  onAddAdmission: (app: Omit<AdmissionApplication, 'id' | 'applicationNo' | 'status' | 'appliedAt'>) => void;
  onUpdateStatus: (
    id: string,
    status: AdmissionApplication['status'],
    remarks?: string
  ) => void;
  onEnrollApplicant: (payload: {
    applicationId: string;
    houseId?: string;
    dormRoom?: string;
    initialFeeBill?: number;
  }) => string | null;
}

export const AdmissionsPanel: React.FC<AdmissionsPanelProps> = ({
  admissions,
  houses,
  activeAcademicYear,
  onAddAdmission,
  onUpdateStatus,
  onEnrollApplicant,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdmissionApplication['status']>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [enrollTarget, setEnrollTarget] = useState<AdmissionApplication | null>(null);
  const [enrollHouseId, setEnrollHouseId] = useState('');
  const [enrollRoom, setEnrollRoom] = useState('Dorm B-4');
  const [enrollBill, setEnrollBill] = useState(650);
  const [feedback, setFeedback] = useState<string | null>(null);

  const defaultArea = LEARNING_AREAS[0];
  const [form, setForm] = useState({
    applicantName: '',
    gender: 'MALE' as 'MALE' | 'FEMALE',
    dob: '2010-05-15',
    jhsAttended: '',
    beceIndex: '',
    beceAggregate: 15,
    programme: defaultArea?.name || 'APPLIED TECHNOLOGY 1',
    learningAreaCode: defaultArea?.courseCode || 'APT1',
    residency: 'boarding' as 'boarding' | 'day',
    track: 'Single' as 'Single' | 'Gold' | 'Green',
    guardianName: '',
    guardianPhone: '',
    targetLevel: 100,
    remarks: '',
  });

  const stats = useMemo(
    () => ({
      total: admissions.length,
      pending: admissions.filter((a) => a.status === 'pending').length,
      shortlisted: admissions.filter((a) => a.status === 'shortlisted').length,
      admitted: admissions.filter((a) => a.status === 'admitted').length,
      enrolled: admissions.filter((a) => a.status === 'enrolled').length,
    }),
    [admissions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admissions.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.applicantName.toLowerCase().includes(q) ||
        a.applicationNo.toLowerCase().includes(q) ||
        a.beceIndex.toLowerCase().includes(q) ||
        a.programme.toLowerCase().includes(q) ||
        a.jhsAttended.toLowerCase().includes(q) ||
        a.guardianName.toLowerCase().includes(q)
      );
    });
  }, [admissions, search, statusFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.applicantName.trim() || !form.beceIndex.trim()) return;
    onAddAdmission({
      ...form,
      applicantName: form.applicantName.trim().toUpperCase(),
      jhsAttended: form.jhsAttended.trim(),
      beceIndex: form.beceIndex.trim(),
      beceAggregate: Math.max(6, Math.min(54, Number(form.beceAggregate) || 15)),
      guardianName: form.guardianName.trim(),
      guardianPhone: form.guardianPhone.trim(),
      remarks: form.remarks.trim() || undefined,
    });
    setFeedback(`Recorded admission application for ${form.applicantName.trim().toUpperCase()}.`);
    setFormOpen(false);
    setForm((prev) => ({
      ...prev,
      applicantName: '',
      jhsAttended: '',
      beceIndex: '',
      guardianName: '',
      guardianPhone: '',
      remarks: '',
    }));
  };

  const openEnroll = (app: AdmissionApplication) => {
    setEnrollTarget(app);
    const matchingHouse = houses.find((h) => h.gender === app.gender);
    setEnrollHouseId(app.residency === 'boarding' ? matchingHouse?.id || '' : '');
    setEnrollRoom('Dorm A-2');
    setEnrollBill(app.residency === 'boarding' ? 650 : 280);
  };

  const confirmEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollTarget) return;
    const indexNo = onEnrollApplicant({
      applicationId: enrollTarget.id,
      houseId: enrollTarget.residency === 'boarding' ? enrollHouseId || undefined : undefined,
      dormRoom: enrollTarget.residency === 'boarding' ? enrollRoom.trim() || undefined : undefined,
      initialFeeBill: enrollBill > 0 ? enrollBill : 0,
    });
    if (indexNo) {
      setFeedback(
        `Enrolled ${enrollTarget.applicantName} into the Students Directory with index number ${indexNo}.`
      );
    }
    setEnrollTarget(null);
  };

  const statusColor = (status: AdmissionApplication['status']) => {
    switch (status) {
      case 'enrolled':
        return 'text-[#134229]';
      case 'admitted':
        return 'text-emerald-700';
      case 'shortlisted':
        return 'text-blue-700';
      case 'rejected':
        return 'text-red-700';
      default:
        return 'text-amber-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14221B]">
            Admissions &amp; CSSPS Placement
          </h2>
          <p className="text-sm text-[#56665D] mt-0.5">
            Review BECE placements and transfer applications for {activeAcademicYear}, then enroll admitted students with one click.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          New Application
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 bg-white border border-[#DFE6E1] rounded-[4px] divide-y sm:divide-y-0 sm:divide-x divide-[#E7EDE9]">
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Applications</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{stats.total}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Pending Review</p>
          <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">{stats.pending}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Shortlisted</p>
          <p className="font-mono-num text-2xl font-bold text-blue-700 mt-1">{stats.shortlisted}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Admitted</p>
          <p className="font-mono-num text-2xl font-bold text-emerald-700 mt-1">{stats.admitted}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Enrolled</p>
          <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">{stats.enrolled}</p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229]">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 hover:opacity-70 cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleAdd}
          className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E7EDE9]">
            <h3 className="font-display text-sm font-bold text-[#14221B]">
              Record Prospective Student Application
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Applicant Full Name *</span>
              <input
                required
                value={form.applicantName}
                onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                placeholder="MENSAH, KWESI"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">BECE Index Number *</span>
              <input
                required
                value={form.beceIndex}
                onChange={(e) => setForm({ ...form, beceIndex: e.target.value })}
                placeholder="0408112026044"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Aggregate *</span>
                <input
                  required
                  type="number"
                  min={6}
                  max={54}
                  value={form.beceAggregate}
                  onChange={(e) => setForm({ ...form, beceAggregate: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Gender</span>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm({ ...form, gender: e.target.value as 'MALE' | 'FEMALE' })
                  }
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </label>
            </div>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Former JHS *</span>
              <input
                required
                value={form.jhsAttended}
                onChange={(e) => setForm({ ...form, jhsAttended: e.target.value })}
                placeholder="Nkroful D/A Model JHS"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Learning Area / Programme</span>
              <select
                value={form.programme}
                onChange={(e) => {
                  const area = LEARNING_AREAS.find((a) => a.name === e.target.value);
                  setForm({
                    ...form,
                    programme: e.target.value,
                    learningAreaCode: area?.courseCode || 'GEN1',
                  });
                }}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
              >
                {LEARNING_AREAS.map((area) => (
                  <option key={area.id} value={area.name}>
                    {area.name} ({area.courseCode})
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Entry Form</span>
                <select
                  value={form.targetLevel}
                  onChange={(e) => setForm({ ...form, targetLevel: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value={100}>Form 1</option>
                  <option value={200}>Form 2 (Transfer)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Residency</span>
                <select
                  value={form.residency}
                  onChange={(e) =>
                    setForm({ ...form, residency: e.target.value as 'boarding' | 'day' })
                  }
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="boarding">Boarding</option>
                  <option value="day">Day</option>
                </select>
              </label>
            </div>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Date of Birth</span>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Parent / Guardian Name *</span>
              <input
                required
                value={form.guardianName}
                onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                placeholder="Mr. Francis Mensah"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Guardian Phone *</span>
              <input
                required
                value={form.guardianPhone}
                onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                placeholder="0244-123-456"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#2D3C34]">Placement Notes / Remarks</span>
            <input
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Optional CSSPS placement notes or document verification status"
              className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
            >
              Submit Application
            </button>
          </div>
        </form>
      )}

      {/* Enroll Confirmation Modal */}
      {enrollTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={confirmEnroll}
            className="w-full max-w-md bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 shadow-lg"
          >
            <div className="flex items-start justify-between pb-3 border-b border-[#E7EDE9]">
              <div>
                <h3 className="font-display text-sm font-bold text-[#14221B]">
                  Complete Student Enrollment
                </h3>
                <p className="text-xs text-[#56665D] mt-0.5">
                  {enrollTarget.applicantName} · {enrollTarget.programme}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnrollTarget(null)}
                className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs space-y-3">
              <p className="text-[#4B5B52]">
                An official NATS index number will be generated automatically for{' '}
                <strong>{formatShsForm(enrollTarget.targetLevel)}</strong> ({enrollTarget.residency}).
              </p>

              {enrollTarget.residency === 'boarding' && (
                <>
                  <label className="block space-y-1">
                    <span className="font-medium text-[#2D3C34]">Assign Boarding House</span>
                    <select
                      value={enrollHouseId}
                      onChange={(e) => setEnrollHouseId(e.target.value)}
                      className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                    >
                      <option value="">Assign later</option>
                      {houses
                        .filter((h) => h.gender === enrollTarget.gender)
                        .map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name} ({h.houseMaster})
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium text-[#2D3C34]">Dormitory / Room</span>
                    <input
                      value={enrollRoom}
                      onChange={(e) => setEnrollRoom(e.target.value)}
                      placeholder="Dorm A-2"
                      className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                    />
                  </label>
                </>
              )}

              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">
                  Initial Prospectus / PTA Levy Bill (GHS)
                </span>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={enrollBill}
                  onChange={(e) => setEnrollBill(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEnrollTarget(null)}
                className="px-4 py-2 text-xs font-medium text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Enroll Student
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px]">
        <div className="p-4 border-b border-[#E7EDE9] flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applicant name, BECE index, former JHS, or guardian..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
            />
          </div>
          <div className="inline-flex flex-wrap bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
            {(['all', 'pending', 'shortlisted', 'admitted', 'enrolled', 'rejected'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 rounded-[3px] font-medium capitalize cursor-pointer transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-[#134229] shadow-xs'
                      : 'text-[#56665D] hover:text-[#14221B]'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
              <tr>
                <th className="py-3 px-4 font-semibold">Applicant</th>
                <th className="py-3 px-4 font-semibold">BECE / Former JHS</th>
                <th className="py-3 px-4 font-semibold">Programme &amp; Residency</th>
                <th className="py-3 px-4 font-semibold">Guardian</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDE9]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#56665D]">
                    No admission applications match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#14221B]">{app.applicantName}</p>
                      <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                        {app.applicationNo} · {app.gender === 'MALE' ? 'Male' : 'Female'} ·{' '}
                        {formatShsForm(app.targetLevel)}
                      </p>
                      {app.remarks && (
                        <p className="text-[11px] text-[#6B7B72] mt-0.5">{app.remarks}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-mono-num font-semibold text-[#14221B]">
                        Agg. {String(app.beceAggregate).padStart(2, '0')}
                      </p>
                      <p className="text-[11px] text-[#56665D] mt-0.5">
                        {app.jhsAttended} · <span className="font-mono-num">{app.beceIndex}</span>
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#2D3C34]">{app.programme}</p>
                      <p className="text-[11px] text-[#56665D] mt-0.5 capitalize">
                        {app.residency} · {app.track} Track
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[#2D3C34]">{app.guardianName}</p>
                      <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                        {app.guardianPhone}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className={`font-semibold capitalize ${statusColor(app.status)}`}>
                        {app.status}
                      </p>
                      {app.enrolledIndexNumber && (
                        <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                          {app.enrolledIndexNumber}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {app.status === 'enrolled' ? (
                        <span className="text-[11px] text-[#56665D]">Active student</span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          {app.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateStatus(app.id, 'shortlisted');
                                setFeedback(`Shortlisted ${app.applicantName}.`);
                              }}
                              className="px-2.5 py-1 text-[11px] font-medium border border-[#CED7D1] text-[#2D3C34] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                            >
                              Shortlist
                            </button>
                          )}
                          {(app.status === 'pending' || app.status === 'shortlisted') && (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateStatus(app.id, 'admitted');
                                setFeedback(`Offered admission to ${app.applicantName}.`);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#134229] text-white rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
                            >
                              Admit
                            </button>
                          )}
                          {app.status === 'admitted' && (
                            <button
                              type="button"
                              onClick={() => openEnroll(app)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#134229] text-white rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
                            >
                              Enroll Student
                            </button>
                          )}
                          {app.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateStatus(app.id, 'rejected');
                                setFeedback(`Marked ${app.applicantName} as declined.`);
                              }}
                              className="px-2 py-1 text-[11px] text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer"
                            >
                              Decline
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
