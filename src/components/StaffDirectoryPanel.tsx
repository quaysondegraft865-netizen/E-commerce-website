import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { Course, StaffMember } from '../types';

interface StaffDirectoryPanelProps {
  staff: StaffMember[];
  courses: Course[];
  onAddStaff: (member: Omit<StaffMember, 'id'>) => void;
  onUpdateStaff: (id: string, updates: Partial<Omit<StaffMember, 'id'>>) => void;
  onDeleteStaff: (id: string) => void;
}

const DEPARTMENTS = [
  'Administration',
  'Agriculture',
  'Applied Technology',
  'Business',
  'General Arts',
  'Home Economics',
  'ICT & Computing',
  'Languages',
  'Mathematics',
  'Science',
  'Visual & Performing Arts',
  'Accounts & Bursary',
  'Library Services',
  'Security & Estates',
];

const EMPTY_FORM: Omit<StaffMember, 'id'> = {
  staffId: '',
  name: '',
  gender: 'MALE',
  email: '',
  phone: '',
  department: 'Applied Technology',
  roleTitle: 'Subject Teacher',
  category: 'teaching',
  qualification: '',
  assignedClass: '',
  status: 'active',
  dateJoined: new Date().toISOString().slice(0, 10),
  salaryGrade: 'Principal Superintendent',
};

export const StaffDirectoryPanel: React.FC<StaffDirectoryPanelProps> = ({
  staff,
  courses,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'teaching' | 'non-teaching'>('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'on-leave' | 'retired'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<StaffMember, 'id'>>(EMPTY_FORM);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const subjectCountByTeacher = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of courses) {
      const key = (c.lecturerName || '').trim().toLowerCase();
      if (!key) continue;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [courses]);

  const counts = useMemo(() => {
    return {
      total: staff.length,
      teaching: staff.filter((s) => s.category === 'teaching').length,
      nonTeaching: staff.filter((s) => s.category === 'non-teaching').length,
      onLeave: staff.filter((s) => s.status === 'on-leave').length,
    };
  }, [staff]);

  const departmentsInUse = useMemo(() => {
    const set = new Set([...DEPARTMENTS, ...staff.map((s) => s.department)]);
    return Array.from(set).sort();
  }, [staff]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((m) => {
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (deptFilter !== 'all' && m.department !== deptFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.staffId.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.roleTitle.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.assignedClass || '').toLowerCase().includes(q)
      );
    });
  }, [staff, search, categoryFilter, deptFilter, statusFilter]);

  const openCreate = () => {
    const nextNum = String(staff.length + 12).padStart(3, '0');
    setEditingId(null);
    setForm({ ...EMPTY_FORM, staffId: `NATS/FAC/${nextNum}` });
    setFormOpen(true);
  };

  const openEdit = (member: StaffMember) => {
    setEditingId(member.id);
    const { id: _id, ...rest } = member;
    setForm({
      ...EMPTY_FORM,
      ...rest,
      assignedClass: member.assignedClass || '',
      salaryGrade: member.salaryGrade || '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.staffId.trim() || !form.email.trim()) return;
    const payload: Omit<StaffMember, 'id'> = {
      ...form,
      staffId: form.staffId.trim().toUpperCase(),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      roleTitle: form.roleTitle.trim(),
      qualification: form.qualification.trim(),
      assignedClass: form.assignedClass?.trim() || undefined,
      salaryGrade: form.salaryGrade?.trim() || undefined,
    };
    if (editingId) {
      onUpdateStaff(editingId, payload);
      setFeedback(`Updated staff record for ${payload.name}.`);
    } else {
      onAddStaff(payload);
      setFeedback(`Added ${payload.name} (${payload.staffId}) to the staff directory.`);
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const exportCsv = () => {
    const header = [
      'Staff ID',
      'Full Name',
      'Category',
      'Department',
      'Role Title',
      'Form Class',
      'Email',
      'Phone',
      'Qualification',
      'Salary Grade',
      'Status',
      'Date Joined',
    ];
    const rows = filtered.map((s) =>
      [
        s.staffId,
        s.name,
        s.category,
        s.department,
        s.roleTitle,
        s.assignedClass || '',
        s.email,
        s.phone,
        s.qualification,
        s.salaryGrade || '',
        s.status,
        s.dateJoined,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nats-staff-directory.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14221B]">
            Staff &amp; Teachers Directory
          </h2>
          <p className="text-sm text-[#56665D] mt-0.5">
            Manage teaching faculty, administrative officers, form class assignments, and leave status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="px-3.5 py-2 text-xs font-medium text-[#2D3C34] bg-white border border-[#CED7D1] rounded-[4px] hover:bg-[#F4F7F5] cursor-pointer"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Staff Member
          </button>
        </div>
      </div>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Total Personnel</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{counts.total}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Teaching Faculty</p>
          <p className="font-mono-num text-2xl font-bold text-[#134229] mt-1">{counts.teaching}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Non-Teaching &amp; Admin</p>
          <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">{counts.nonTeaching}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#56665D]">Currently on Leave</p>
          <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">{counts.onLeave}</p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229]">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 text-[#134229] hover:opacity-70 cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Add / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E7EDE9]">
            <h3 className="font-display text-sm font-bold text-[#14221B]">
              {editingId ? 'Edit Staff Record' : 'Register New Staff Member'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Staff ID *</span>
              <input
                required
                value={form.staffId}
                onChange={(e) => setForm({ ...form, staffId: e.target.value })}
                placeholder="NATS/FAC/SC/018"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Full Name *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Mr. Kojo Nyarko"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Gender</span>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as 'MALE' | 'FEMALE' })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white focus:outline-none focus:border-[#134229]"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Email Address *</span>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="knyarko@nats.edu.gh"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Phone Number</span>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0244-000-000"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Category</span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as 'teaching' | 'non-teaching' })
                }
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white focus:outline-none focus:border-[#134229]"
              >
                <option value="teaching">Teaching Staff</option>
                <option value="non-teaching">Non-Teaching / Admin</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Department</span>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white focus:outline-none focus:border-[#134229]"
              >
                {departmentsInUse.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Role / Designation *</span>
              <input
                required
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                placeholder="Subject Teacher / HOD"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Assigned Form Class</span>
              <input
                value={form.assignedClass || ''}
                onChange={(e) => setForm({ ...form, assignedClass: e.target.value })}
                placeholder="e.g. 1 APPLIED TECH 1"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">Qualification</span>
              <input
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                placeholder="B.Ed Science Education"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#2D3C34]">GES Rank / Salary Grade</span>
              <input
                value={form.salaryGrade || ''}
                onChange={(e) => setForm({ ...form, salaryGrade: e.target.value })}
                placeholder="Principal Superintendent"
                className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Status</span>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as 'active' | 'on-leave' | 'retired',
                    })
                  }
                  className="w-full px-2.5 py-2 border border-[#CED7D1] rounded-[4px] bg-white focus:outline-none focus:border-[#134229]"
                >
                  <option value="active">Active</option>
                  <option value="on-leave">On Leave</option>
                  <option value="retired">Retired</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Date Joined</span>
                <input
                  type="date"
                  value={form.dateJoined}
                  onChange={(e) => setForm({ ...form, dateJoined: e.target.value })}
                  className="w-full px-2 py-2 border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
                />
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-[#4B5B52] bg-white border border-[#CED7D1] rounded-[4px] hover:bg-[#F4F7F5] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#134229] rounded-[4px] hover:bg-[#0D301D] cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Staff Member'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar + Directory Table */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px]">
        <div className="p-4 border-b border-[#E7EDE9] flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, staff ID, role, email, or form class..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-[#EEF2EF] p-0.5 rounded-[4px] text-xs">
              {(['all', 'teaching', 'non-teaching'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-[3px] font-medium cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? 'bg-white text-[#134229] shadow-xs'
                      : 'text-[#56665D] hover:text-[#14221B]'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat === 'teaching' ? 'Teaching' : 'Non-Teaching'}
                </button>
              ))}
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter by department"
              className="px-3 py-2 text-xs border border-[#CED7D1] rounded-[4px] bg-white text-[#2D3C34]"
            >
              <option value="all">All Departments</option>
              {departmentsInUse.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'active' | 'on-leave' | 'retired')
              }
              aria-label="Filter by status"
              className="px-3 py-2 text-xs border border-[#CED7D1] rounded-[4px] bg-white text-[#2D3C34]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="on-leave">On Leave</option>
              <option value="retired">Retired</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F8F6] text-[#4B5B52] border-b border-[#E7EDE9]">
              <tr>
                <th className="py-3 px-4 font-semibold">Staff Member</th>
                <th className="py-3 px-4 font-semibold">Department &amp; Role</th>
                <th className="py-3 px-4 font-semibold">Contact</th>
                <th className="py-3 px-4 font-semibold">Class / Load</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDE9]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#56665D]">
                    No staff records match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const load = subjectCountByTeacher.get(m.name.toLowerCase()) || 0;
                  return (
                    <tr key={m.id} className="hover:bg-[#FAFBF9]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#14221B]">{m.name}</p>
                        <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                          {m.staffId} · {m.qualification || m.category}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#2D3C34]">{m.roleTitle}</p>
                        <p className="text-[11px] text-[#56665D] mt-0.5">
                          {m.department}
                          {m.salaryGrade ? ` · ${m.salaryGrade}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#2D3C34]">{m.email}</p>
                        <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                          {m.phone || '—'}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#2D3C34]">{m.assignedClass || '—'}</p>
                        {m.category === 'teaching' && (
                          <p className="text-[11px] text-[#56665D] mt-0.5 font-mono-num">
                            {load} {load === 1 ? 'subject' : 'subjects'}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            m.status === 'active'
                              ? 'text-[#134229]'
                              : m.status === 'on-leave'
                              ? 'text-amber-700'
                              : 'text-[#6B7B72]'
                          }`}
                        >
                          {m.status === 'active'
                            ? 'Active'
                            : m.status === 'on-leave'
                            ? 'On Leave'
                            : 'Retired'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteId === m.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteStaff(m.id);
                                setConfirmDeleteId(null);
                                setFeedback(`Removed ${m.name} from staff directory.`);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-red-600 text-white rounded-[3px] hover:bg-red-700 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-[11px] text-[#4B5B52] hover:text-[#14221B] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(m)}
                              className="p-1.5 text-[#4B5B52] hover:text-[#134229] hover:bg-[#EAF2EC] rounded-[3px] cursor-pointer"
                              aria-label={`Edit ${m.name}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(m.id)}
                              className="p-1.5 text-[#4B5B52] hover:text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer"
                              aria-label={`Delete ${m.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
