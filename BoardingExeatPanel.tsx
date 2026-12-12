import React, { useMemo, useState } from 'react';
import { Plus, Printer, Search, X } from 'lucide-react';
import { BoardingHouse, ExeatRequest, StudentProfile } from '../types';
import { formatShsForm } from '../data/learningAreas';

interface BoardingExeatPanelProps {
  houses: BoardingHouse[];
  students: StudentProfile[];
  exeats: ExeatRequest[];
  onAddHouse: (house: Omit<BoardingHouse, 'id'>) => void;
  onAssignStudentHouse: (
    studentId: string,
    payload: {
      residency: 'boarding' | 'day';
      houseId?: string;
      dormRoom?: string;
      guardianName?: string;
      guardianPhone?: string;
    }
  ) => void;
  onUpdateExeatStatus: (
    id: string,
    status: ExeatRequest['status'],
    remarks?: string
  ) => void;
}

export const BoardingExeatPanel: React.FC<BoardingExeatPanelProps> = ({
  houses,
  students,
  exeats,
  onAddHouse,
  onAssignStudentHouse,
  onUpdateExeatStatus,
}) => {
  const [tab, setTab] = useState<'exeats' | 'houses' | 'assignments'>('exeats');
  const [search, setSearch] = useState('');
  const [exeatFilter, setExeatFilter] = useState<'all' | ExeatRequest['status']>('all');
  const [houseFormOpen, setHouseFormOpen] = useState(false);
  const [newHouse, setNewHouse] = useState({
    name: '',
    gender: 'MALE' as 'MALE' | 'FEMALE',
    houseMaster: '',
    phone: '',
    capacity: 150,
    roomsCount: 10,
    motto: '',
  });
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [assignDraft, setAssignDraft] = useState({
    residency: 'boarding' as 'boarding' | 'day',
    houseId: '',
    dormRoom: '',
    guardianName: '',
    guardianPhone: '',
  });
  const [printSlip, setPrintSlip] = useState<ExeatRequest | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeStudents = useMemo(
    () => students.filter((s) => !s.isAlumni && s.inSchool),
    [students]
  );

  const houseById = useMemo(() => {
    const map = new Map<string, BoardingHouse>();
    houses.forEach((h) => map.set(h.id, h));
    return map;
  }, [houses]);

  const occupancyByHouse = useMemo(() => {
    const map = new Map<string, number>();
    activeStudents.forEach((s) => {
      if (s.residency === 'boarding' && s.houseId) {
        map.set(s.houseId, (map.get(s.houseId) || 0) + 1);
      }
    });
    return map;
  }, [activeStudents]);

  const totalCapacity = useMemo(
    () => houses.reduce((sum, h) => sum + h.capacity, 0),
    [houses]
  );
  const totalBoarders = useMemo(
    () => activeStudents.filter((s) => s.residency === 'boarding').length,
    [activeStudents]
  );
  const pendingExeats = useMemo(
    () => exeats.filter((e) => e.status === 'pending').length,
    [exeats]
  );
  const outOnExeat = useMemo(
    () => exeats.filter((e) => e.status === 'approved').length,
    [exeats]
  );

  const filteredExeats = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exeats.filter((e) => {
      if (exeatFilter !== 'all' && e.status !== exeatFilter) return false;
      if (!q) return true;
      return (
        e.studentName.toLowerCase().includes(q) ||
        e.indexNumber.toLowerCase().includes(q) ||
        e.passNo.toLowerCase().includes(q) ||
        e.destination.toLowerCase().includes(q) ||
        e.houseName.toLowerCase().includes(q)
      );
    });
  }, [exeats, exeatFilter, search]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeStudents
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.indexNumber.toLowerCase().includes(q) ||
          (s.className || '').toLowerCase().includes(q) ||
          (s.guardianName || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [activeStudents, search]);

  const handleCreateHouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHouse.name.trim() || !newHouse.houseMaster.trim()) return;
    onAddHouse({
      ...newHouse,
      name: newHouse.name.trim(),
      houseMaster: newHouse.houseMaster.trim(),
      phone: newHouse.phone.trim(),
      motto: newHouse.motto.trim() || undefined,
    });
    setFeedback(`Added ${newHouse.name.trim()} to boarding houses.`);
    setHouseFormOpen(false);
    setNewHouse({
      name: '',
      gender: 'MALE',
      houseMaster: '',
      phone: '',
      capacity: 150,
      roomsCount: 10,
      motto: '',
    });
  };

  const openAssign = (s: StudentProfile) => {
    setEditingStudent(s);
    const defaultHouse = houses.find((h) => h.gender === s.gender)?.id || '';
    setAssignDraft({
      residency: s.residency || 'boarding',
      houseId: s.houseId || defaultHouse,
      dormRoom: s.dormRoom || '',
      guardianName: s.guardianName || '',
      guardianPhone: s.guardianPhone || '',
    });
  };

  const saveAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    onAssignStudentHouse(editingStudent.studentId, {
      residency: assignDraft.residency,
      houseId: assignDraft.residency === 'boarding' ? assignDraft.houseId || undefined : undefined,
      dormRoom:
        assignDraft.residency === 'boarding' ? assignDraft.dormRoom.trim() || undefined : undefined,
      guardianName: assignDraft.guardianName.trim() || undefined,
      guardianPhone: assignDraft.guardianPhone.trim() || undefined,
    });
    setFeedback(`Updated residency and guardian details for ${editingStudent.name}.`);
    setEditingStudent(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 no-print">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14221B]">
            Boarding Houses &amp; Exeat Register
          </h2>
          <p className="text-sm text-[#56665D] mt-0.5">
            Oversee dormitory capacities, student house allocations, guardian contacts, and official exeat passes.
          </p>
        </div>
        {tab === 'houses' && (
          <button
            type="button"
            onClick={() => setHouseFormOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Add House
          </button>
        )}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9] no-print">
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Boarding Houses</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{houses.length}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Assigned Boarders</p>
          <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">
            {totalBoarders} <span className="text-xs font-normal text-[#56665D]">/ {totalCapacity}</span>
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Pending Exeat Requests</p>
          <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">{pendingExeats}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Currently Out on Exeat</p>
          <p className="font-mono-num text-2xl font-bold text-blue-700 mt-1">{outOnExeat}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs no-print">
        {(
          [
            { id: 'exeats', label: `Exeat Passes (${exeats.length})` },
            { id: 'houses', label: `Houses (${houses.length})` },
            { id: 'assignments', label: 'House Allocation & Guardians' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setSearch('');
            }}
            className={`px-3.5 py-1.5 rounded-[3px] font-medium cursor-pointer ${
              tab === t.id ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229] no-print">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Printable Exeat Slip Modal */}
      {printSlip && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4 shadow-lg print-container">
            <div className="flex items-start justify-between pb-3 border-b-2 border-[#134229]">
              <div>
                <p className="font-display text-sm font-bold text-[#134229]">
                  NKROFUL AGRICULTURAL TECHNICAL SHS
                </p>
                <p className="text-xs text-[#56665D]">Official Student Exeat Permit</p>
              </div>
              <div className="text-right">
                <p className="font-mono-num text-xs font-bold text-[#14221B]">{printSlip.passNo}</p>
                <p className="text-[11px] font-semibold uppercase text-[#134229]">
                  {printSlip.status}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[#56665D]">Student Name</p>
                <p className="font-semibold text-[#14221B] mt-0.5">{printSlip.studentName}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Index Number</p>
                <p className="font-mono-num font-semibold text-[#14221B] mt-0.5">
                  {printSlip.indexNumber}
                </p>
              </div>
              <div>
                <p className="text-[#56665D]">Boarding House</p>
                <p className="font-medium text-[#14221B] mt-0.5">{printSlip.houseName}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Destination</p>
                <p className="font-medium text-[#14221B] mt-0.5">{printSlip.destination}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Departure Date</p>
                <p className="font-mono-num font-medium text-[#14221B] mt-0.5">
                  {printSlip.departureDate}
                </p>
              </div>
              <div>
                <p className="text-[#56665D]">Expected Return</p>
                <p className="font-mono-num font-medium text-[#14221B] mt-0.5">
                  {printSlip.returnDate}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[#56665D]">Reason</p>
                <p className="text-[#14221B] mt-0.5">{printSlip.reason}</p>
              </div>
              <div>
                <p className="text-[#56665D]">Guardian Contact</p>
                <p className="text-[#14221B] mt-0.5">
                  {printSlip.guardianName} ·{' '}
                  <span className="font-mono-num">{printSlip.guardianPhone}</span>
                </p>
              </div>
              <div>
                <p className="text-[#56665D]">Authorized By</p>
                <p className="text-[#14221B] mt-0.5">
                  {printSlip.approvedBy || 'Senior Housemaster'}
                </p>
              </div>
            </div>
            <div className="pt-4 border-t border-[#E7EDE9] flex items-center justify-between text-[11px] text-[#56665D]">
              <span>Housemaster Signature: ____________________</span>
              <span>Security Gate Stamp</span>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => setPrintSlip(null)}
                className="px-3.5 py-2 text-xs font-medium text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exeat Tab */}
      {tab === 'exeats' && (
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] no-print">
          <div className="p-4 border-b border-[#E7EDE9] flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, pass number, house, or destination..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#CED7D1] rounded-[4px]"
              />
            </div>
            <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
              {(['all', 'pending', 'approved', 'returned', 'declined'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setExeatFilter(st)}
                  className={`px-2.5 py-1.5 rounded-[3px] font-medium capitalize cursor-pointer ${
                    exeatFilter === st ? 'bg-white text-[#134229] shadow-xs' : 'text-[#56665D]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Pass &amp; Student</th>
                  <th className="py-3 px-4 font-semibold">Destination &amp; Reason</th>
                  <th className="py-3 px-4 font-semibold">Dates</th>
                  <th className="py-3 px-4 font-semibold">Guardian</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {filteredExeats.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#56665D]">
                      No exeat requests match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredExeats.map((ex) => (
                    <tr key={ex.id} className="hover:bg-[#FAFBF9]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#14221B]">{ex.studentName}</p>
                        <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                          {ex.passNo} · {ex.indexNumber} · {ex.houseName}
                        </p>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="font-medium text-[#2D3C34]">{ex.destination}</p>
                        <p className="text-[11px] text-[#56665D] mt-0.5">{ex.reason}</p>
                      </td>
                      <td className="py-3 px-4 font-mono-num whitespace-nowrap text-[#2D3C34]">
                        {ex.departureDate} → {ex.returnDate}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#2D3C34]">{ex.guardianName}</p>
                        <p className="font-mono-num text-[11px] text-[#56665D]">
                          {ex.guardianPhone}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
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
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {ex.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateExeatStatus(ex.id, 'approved');
                                  setFeedback(`Approved exeat pass ${ex.passNo} for ${ex.studentName}.`);
                                }}
                                className="px-2.5 py-1 text-[11px] font-semibold bg-[#134229] text-white rounded-[3px] hover:bg-[#0D301D] cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateExeatStatus(ex.id, 'declined');
                                  setFeedback(`Declined exeat pass ${ex.passNo}.`);
                                }}
                                className="px-2 py-1 text-[11px] text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {ex.status === 'approved' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setPrintSlip(ex)}
                                className="px-2.5 py-1 text-[11px] font-medium border border-[#CED7D1] text-[#2D3C34] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                              >
                                Print Pass
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateExeatStatus(ex.id, 'returned', 'Checked back into campus.');
                                  setFeedback(`Marked ${ex.studentName} as returned from exeat.`);
                                }}
                                className="px-2.5 py-1 text-[11px] font-semibold bg-[#134229] text-white rounded-[3px] cursor-pointer"
                              >
                                Mark Returned
                              </button>
                            </>
                          )}
                          {ex.status === 'returned' && (
                            <button
                              type="button"
                              onClick={() => setPrintSlip(ex)}
                              className="px-2 py-1 text-[11px] text-[#56665D] hover:text-[#14221B] cursor-pointer"
                            >
                              View Slip
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Houses Tab */}
      {tab === 'houses' && (
        <div className="space-y-4 no-print">
          {houseFormOpen && (
            <form
              onSubmit={handleCreateHouse}
              className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 text-xs"
            >
              <h3 className="font-display text-sm font-bold text-[#14221B]">
                Add Boarding House
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="space-y-1">
                  <span className="font-medium text-[#2D3C34]">House Name *</span>
                  <input
                    required
                    value={newHouse.name}
                    onChange={(e) => setNewHouse({ ...newHouse, name: e.target.value })}
                    placeholder="Fraser House"
                    className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2D3C34]">Gender</span>
                  <select
                    value={newHouse.gender}
                    onChange={(e) =>
                      setNewHouse({ ...newHouse, gender: e.target.value as 'MALE' | 'FEMALE' })
                    }
                    className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                  >
                    <option value="MALE">Boys House</option>
                    <option value="FEMALE">Girls House</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2D3C34]">Housemaster / Housemistress *</span>
                  <input
                    required
                    value={newHouse.houseMaster}
                    onChange={(e) => setNewHouse({ ...newHouse, houseMaster: e.target.value })}
                    placeholder="Mr. Daniel Essien"
                    className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-medium text-[#2D3C34]">Contact Phone</span>
                  <input
                    value={newHouse.phone}
                    onChange={(e) => setNewHouse({ ...newHouse, phone: e.target.value })}
                    placeholder="0244-000-000"
                    className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-medium text-[#2D3C34]">Bed Capacity</span>
                    <input
                      type="number"
                      min={10}
                      value={newHouse.capacity}
                      onChange={(e) => setNewHouse({ ...newHouse, capacity: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-[#2D3C34]">Dorm Rooms</span>
                    <input
                      type="number"
                      min={1}
                      value={newHouse.roomsCount}
                      onChange={(e) =>
                        setNewHouse({ ...newHouse, roomsCount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
                    />
                  </label>
                </div>
                <label className="space-y-1">
                  <span className="font-medium text-[#2D3C34]">House Motto</span>
                  <input
                    value={newHouse.motto}
                    onChange={(e) => setNewHouse({ ...newHouse, motto: e.target.value })}
                    placeholder="Discipline & Service"
                    className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setHouseFormOpen(false)}
                  className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
                >
                  Save House
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {houses.map((h) => {
              const occ = occupancyByHouse.get(h.id) || 0;
              const pct = h.capacity > 0 ? Math.min(100, Math.round((occ / h.capacity) * 100)) : 0;
              return (
                <div
                  key={h.id}
                  className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#14221B]">{h.name}</h3>
                      <p className="text-xs text-[#56665D] mt-0.5">
                        {h.gender === 'MALE' ? 'Boys House' : 'Girls House'} · {h.roomsCount} dormitories
                        {h.motto ? ` · "${h.motto}"` : ''}
                      </p>
                    </div>
                    <p className="font-mono-num text-sm font-bold text-[#134229]">
                      {occ} / {h.capacity}
                    </p>
                  </div>
                  <div className="w-full h-2 bg-[#E7EDE9] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#134229] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#4B5B52] pt-1">
                    <span>{h.houseMaster}</span>
                    <span className="font-mono-num text-[#56665D]">{h.phone}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* House Allocation & Guardians Tab */}
      {tab === 'assignments' && (
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] no-print">
          <div className="p-4 border-b border-[#E7EDE9]">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student name, index number, class, or guardian..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#CED7D1] rounded-[4px]"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">Form / Class</th>
                  <th className="py-3 px-4 font-semibold">Residency &amp; House</th>
                  <th className="py-3 px-4 font-semibold">Parent / Guardian</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {filteredStudents.map((s) => {
                  const house = s.houseId ? houseById.get(s.houseId) : undefined;
                  return (
                    <tr key={s.studentId} className="hover:bg-[#FAFBF9]">
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#14221B]">{s.name}</p>
                        <p className="font-mono-num text-[11px] text-[#56665D]">{s.indexNumber}</p>
                      </td>
                      <td className="py-2.5 px-4 text-[#2D3C34]">
                        {s.className || formatShsForm(s.level)}
                      </td>
                      <td className="py-2.5 px-4 text-[#2D3C34]">
                        {s.residency === 'day'
                          ? 'Day Student'
                          : house
                          ? `${house.name}${s.dormRoom ? ` · ${s.dormRoom}` : ''}`
                          : 'Unassigned'}
                      </td>
                      <td className="py-2.5 px-4 text-[#2D3C34]">
                        {s.guardianName ? (
                          <>
                            <span>{s.guardianName}</span>
                            {s.guardianPhone && (
                              <span className="font-mono-num text-[#56665D]">
                                {' '}
                                · {s.guardianPhone}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-[#7A8A81]">Not recorded</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openAssign(s)}
                          className="px-2.5 py-1 text-[11px] font-medium border border-[#CED7D1] text-[#2D3C34] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                        >
                          Assign
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assign Student House Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={saveAssign}
            className="w-full max-w-md bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4 shadow-lg text-xs"
          >
            <div className="flex items-start justify-between pb-3 border-b border-[#E7EDE9]">
              <div>
                <h3 className="font-display text-sm font-bold text-[#14221B]">
                  Residency &amp; Guardian Record
                </h3>
                <p className="text-[#56665D] mt-0.5">
                  {editingStudent.name} ·{' '}
                  <span className="font-mono-num">{editingStudent.indexNumber}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="cursor-pointer text-[#56665D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Residency Status</span>
                <select
                  value={assignDraft.residency}
                  onChange={(e) =>
                    setAssignDraft({
                      ...assignDraft,
                      residency: e.target.value as 'boarding' | 'day',
                    })
                  }
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="boarding">Boarding Student</option>
                  <option value="day">Day Student</option>
                </select>
              </label>
              {assignDraft.residency === 'boarding' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-medium text-[#2D3C34]">Boarding House</span>
                    <select
                      value={assignDraft.houseId}
                      onChange={(e) => setAssignDraft({ ...assignDraft, houseId: e.target.value })}
                      className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                    >
                      <option value="">Select house</option>
                      {houses.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-[#2D3C34]">Dormitory / Room</span>
                    <input
                      value={assignDraft.dormRoom}
                      onChange={(e) => setAssignDraft({ ...assignDraft, dormRoom: e.target.value })}
                      placeholder="Dorm A-4"
                      className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                    />
                  </label>
                </div>
              )}
              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Parent / Guardian Name</span>
                <input
                  value={assignDraft.guardianName}
                  onChange={(e) => setAssignDraft({ ...assignDraft, guardianName: e.target.value })}
                  placeholder="Mr. John Ackah"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Guardian Phone</span>
                <input
                  value={assignDraft.guardianPhone}
                  onChange={(e) =>
                    setAssignDraft({ ...assignDraft, guardianPhone: e.target.value })
                  }
                  placeholder="0244-782-154"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
              >
                Save Allocation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
