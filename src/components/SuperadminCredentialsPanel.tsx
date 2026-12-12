import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { PortalStoreState, SchoolTenant } from '../types';
import {
  formatHashPreview,
  generateClassCoursePassword,
  generateStaffTemporaryPassword,
} from '../utils/credentials';
import {
  buildSchoolPortalShareUrl,
  buildTenantCredentialDirectory,
  TenantCredentialEntry,
} from '../utils/tenantDatabase';
import { SchoolLogo } from './SchoolLogo';

export interface SetSchoolCredentialPayload {
  schoolId: string;
  role: 'admin' | 'teacher' | 'student';
  loginId: string;
  displayName: string;
  email?: string;
  studentId?: string;
  programme?: string;
  level?: number;
  newPassword: string;
  isNewLogin: boolean;
}

interface SuperadminCredentialsPanelProps {
  tenants: SchoolTenant[];
  selectedSchoolId: string;
  onSelectSchool: (schoolId: string) => void;
  onLoadSchoolDatabase: (schoolId: string) => PortalStoreState | null;
  onSetSchoolCredential: (
    payload: SetSchoolCredentialPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  sessionPasswords: Record<string, string>;
  onRecordSessionPassword: (key: string, password: string) => void;
  onClearSessionPasswords: () => void;
  onCopy: (value: string, key: string) => Promise<void>;
  copiedKey: string | null;
  refreshTick: number;
  onCredentialUpdated: (school: SchoolTenant, message: string) => void;
  onOpenSchoolPortal: (schoolId: string) => void;
}

const PAGE_SIZE = 25;

function sessionKeyFor(schoolId: string, loginId: string): string {
  return `${schoolId}:${loginId.trim().toUpperCase()}`;
}

export const SuperadminCredentialsPanel: React.FC<SuperadminCredentialsPanelProps> = ({
  tenants,
  selectedSchoolId,
  onSelectSchool,
  onLoadSchoolDatabase,
  onSetSchoolCredential,
  sessionPasswords,
  onRecordSessionPassword,
  onClearSessionPasswords,
  onCopy,
  copiedKey,
  refreshTick,
  onCredentialUpdated,
  onOpenSchoolPortal,
}) => {
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'teacher' | 'student'>('all');
  const [accessFilter, setAccessFilter] = useState<'all' | 'active' | 'unissued'>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});

  // Reset / Issue existing account modal state
  const [editing, setEditing] = useState<TenantCredentialEntry | null>(null);
  const [editingRole, setEditingRole] = useState<'admin' | 'teacher' | 'student'>('teacher');
  const [tempPassword, setTempPassword] = useState('');
  const [showModalPassword, setShowModalPassword] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Add new staff login modal state
  const [creatingStaff, setCreatingStaff] = useState(false);
  const [newStaffRole, setNewStaffRole] = useState<'admin' | 'teacher'>('teacher');
  const [newStaffId, setNewStaffId] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');

  const selectedSchool = useMemo(
    () => tenants.find((t) => t.id === selectedSchoolId) || tenants[0],
    [tenants, selectedSchoolId]
  );

  const directory = useMemo(() => {
    void refreshTick;
    if (!selectedSchool) return [];
    const dbState = onLoadSchoolDatabase(selectedSchool.id);
    if (!dbState) return [];
    return buildTenantCredentialDirectory(selectedSchool, dbState);
  }, [selectedSchool, onLoadSchoolDatabase, refreshTick]);

  const counts = useMemo(() => {
    let adminsActive = 0;
    let teachersActive = 0;
    let studentsActive = 0;
    let unissued = 0;
    for (const item of directory) {
      if (!item.hasLogin) {
        unissued += 1;
        continue;
      }
      if (item.role === 'admin') adminsActive += 1;
      else if (item.role === 'teacher') teachersActive += 1;
      else studentsActive += 1;
    }
    return {
      all: directory.length,
      adminsActive,
      teachersActive,
      studentsActive,
      activeTotal: adminsActive + teachersActive + studentsActive,
      unissued,
    };
  }, [directory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return directory.filter((entry) => {
      if (roleFilter !== 'all' && entry.role !== roleFilter) return false;
      if (accessFilter === 'active' && !entry.hasLogin) return false;
      if (accessFilter === 'unissued' && entry.hasLogin) return false;
      if (!q) return true;
      return (
        entry.displayName.toLowerCase().includes(q) ||
        entry.loginId.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        (entry.email && entry.email.toLowerCase().includes(q))
      );
    });
  }, [directory, roleFilter, accessFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const sessionCountForSchool = useMemo(() => {
    if (!selectedSchool) return 0;
    const prefix = `${selectedSchool.id}:`;
    return Object.keys(sessionPasswords).filter((k) => k.startsWith(prefix)).length;
  }, [selectedSchool, sessionPasswords]);

  if (!selectedSchool) return null;

  const openResetModal = (entry: TenantCredentialEntry) => {
    const generated =
      entry.role === 'student'
        ? generateClassCoursePassword(entry.loginId)
        : generateStaffTemporaryPassword(entry.loginId, entry.role);
    setEditing(entry);
    setEditingRole(entry.role);
    setTempPassword(generated);
    setShowModalPassword(true);
    setModalError(null);
  };

  const openNewStaffModal = (role: 'admin' | 'teacher' = 'teacher') => {
    const existingCount = directory.filter((d) => d.role === role).length + 1;
    const seq = String(existingCount).padStart(3, '0');
    const suggestedId =
      role === 'admin'
        ? `${selectedSchool.code}/REG/ADM/${seq}`
        : `${selectedSchool.code}/FAC/GEN/${seq}`;
    setNewStaffRole(role);
    setNewStaffId(suggestedId);
    setNewStaffName('');
    setNewStaffEmail('');
    setNewStaffPassword(generateStaffTemporaryPassword(suggestedId, role));
    setShowModalPassword(true);
    setModalError(null);
    setCreatingStaff(true);
  };

  const handleSaveReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const trimmed = tempPassword.trim();
    if (trimmed.length < 6) {
      setModalError('Temporary password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    setModalError(null);
    try {
      const result = await onSetSchoolCredential({
        schoolId: selectedSchool.id,
        role: editing.role === 'student' ? 'student' : editingRole,
        loginId: editing.loginId,
        displayName: editing.displayName,
        email: editing.email,
        studentId: editing.studentId,
        programme: editing.programme,
        level: editing.level,
        newPassword: trimmed,
        isNewLogin: !editing.hasLogin,
      });
      if (!result.ok) {
        setModalError(result.error || 'Could not update credentials.');
        return;
      }
      const sKey = sessionKeyFor(selectedSchool.id, editing.loginId);
      onRecordSessionPassword(sKey, trimmed);
      setVisibleKeys((prev) => ({ ...prev, [sKey]: false }));
      onCredentialUpdated(
        selectedSchool,
        `${editing.hasLogin ? 'Reset password' : 'Issued login'} for ${editing.displayName} (${editing.loginId}). Temporary password is available to copy during this session.`
      );
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = newStaffId.trim().toUpperCase();
    const cleanName = newStaffName.trim();
    const cleanEmail =
      newStaffEmail.trim().toLowerCase() ||
      `${cleanId.toLowerCase().replace(/[^a-z0-9]/g, '.')}@${selectedSchool.slug}.edu.gh`;
    const trimmedPwd = newStaffPassword.trim();

    if (!cleanId || !cleanName) {
      setModalError('Enter both a Staff ID and full name.');
      return;
    }
    if (trimmedPwd.length < 6) {
      setModalError('Temporary password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    setModalError(null);
    try {
      const result = await onSetSchoolCredential({
        schoolId: selectedSchool.id,
        role: newStaffRole,
        loginId: cleanId,
        displayName: cleanName,
        email: cleanEmail,
        newPassword: trimmedPwd,
        isNewLogin: true,
      });
      if (!result.ok) {
        setModalError(result.error || 'Could not create staff login.');
        return;
      }
      const sKey = sessionKeyFor(selectedSchool.id, cleanId);
      onRecordSessionPassword(sKey, trimmedPwd);
      setVisibleKeys((prev) => ({ ...prev, [sKey]: false }));
      onCredentialUpdated(
        selectedSchool,
        `Created ${newStaffRole} login for ${cleanName} (${cleanId}).`
      );
      setCreatingStaff(false);
    } finally {
      setSaving(false);
    }
  };

  const buildLoginSlip = (entry: TenantCredentialEntry, password: string): string => {
    const roleLabel =
      entry.role === 'admin' ? 'Admin' : entry.role === 'teacher' ? 'Teacher' : 'Student';
    return [
      `${selectedSchool.name} — ${roleLabel} Portal Login`,
      `Name: ${entry.displayName}`,
      `Portal Access Code: ${selectedSchool.accessCode}`,
      `Login ID: ${entry.loginId}`,
      `Temporary Password: ${password}`,
    ].join('\n');
  };

  const roleTextStyle = (role: TenantCredentialEntry['role']) => {
    if (role === 'admin') return 'text-[#134229] font-semibold';
    if (role === 'teacher') return 'text-[#1B365D] font-semibold';
    return 'text-[#4B5B52] font-medium';
  };

  return (
    <div className="space-y-5">
      {/* Selected School Selector & Portal Access Code Header */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
        <div
          className="px-5 py-4 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
          style={{
            backgroundColor: selectedSchool.primaryColor,
            borderBottom: `3px solid ${selectedSchool.accentColor}`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <SchoolLogo school={selectedSchool} variant="dark" className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono-num text-white/80">
                {selectedSchool.code} · {selectedSchool.databaseNamespace}
              </p>
              <h2 className="font-display text-lg font-bold leading-snug truncate">
                {selectedSchool.name}
              </h2>
              <p className="text-[11px] text-white/75 truncate">
                {selectedSchool.town}, {selectedSchool.region}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
            <label className="flex items-center gap-2 text-xs">
              <span className="text-white/80 whitespace-nowrap">School:</span>
              <select
                value={selectedSchool.id}
                onChange={(e) => {
                  onSelectSchool(e.target.value);
                  setPage(1);
                }}
                aria-label="Select school database"
                className="px-3 py-1.5 bg-white text-[#14221B] font-medium rounded-[4px] border border-white/30 text-xs max-w-[260px] cursor-pointer"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} — {t.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => onOpenSchoolPortal(selectedSchool.id)}
              className="px-3 py-1.5 bg-white/15 hover:bg-white/25 border border-white/25 rounded-[4px] text-xs font-medium text-white cursor-pointer whitespace-nowrap"
            >
              Open Login Portal
            </button>
          </div>
        </div>

        {/* Access Code Bar + Key Counts */}
        <div className="px-5 py-3.5 bg-[#FAFBF9] border-b border-[#E7EDE9] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[#4B5B52] font-medium">
              <KeyRound className="w-3.5 h-3.5 text-[#134229]" />
              Portal Access Code:
            </span>
            <span className="font-mono-num font-bold tracking-[0.08em] text-[#102018] bg-white border border-[#DCE3DF] px-2.5 py-1 rounded-[3px] select-all">
              {selectedSchool.accessCode}
            </span>
            <button
              type="button"
              onClick={() => void onCopy(selectedSchool.accessCode, `cred-code:${selectedSchool.id}`)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#CED7D1] hover:bg-[#EFF3F0] rounded-[3px] text-[11px] font-medium text-[#14221B] cursor-pointer"
            >
              {copiedKey === `cred-code:${selectedSchool.id}` ? (
                <>
                  <Check className="w-3 h-3 text-[#134229]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                void onCopy(
                  buildSchoolPortalShareUrl(selectedSchool.accessCode),
                  `cred-link:${selectedSchool.id}`
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#CED7D1] hover:bg-[#EFF3F0] rounded-[3px] text-[11px] font-medium text-[#4B5B52] hover:text-[#14221B] cursor-pointer"
            >
              {copiedKey === `cred-link:${selectedSchool.id}` ? (
                <>
                  <Check className="w-3 h-3 text-[#134229]" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3 h-3" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => openNewStaffModal('teacher')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#134229] hover:bg-[#0D301D] text-white font-semibold rounded-[4px] text-xs cursor-pointer self-start md:self-auto whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Staff Login</span>
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#56665D]">Active Admin Logins</p>
            <p className="font-mono-num text-xl font-bold text-[#14221B] mt-0.5">
              {counts.adminsActive}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#56665D]">Active Teacher Logins</p>
            <p className="font-mono-num text-xl font-bold text-[#14221B] mt-0.5">
              {counts.teachersActive}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#56665D]">Active Student Logins</p>
            <p className="font-mono-num text-xl font-bold text-[#14221B] mt-0.5">
              {counts.studentsActive.toLocaleString()}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-[#56665D]">Roster Without Login</p>
            <p className="font-mono-num text-xl font-bold text-[#56665D] mt-0.5">
              {counts.unissued.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Password Protection Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-[#F6F8F7] border border-[#DCE3DF] rounded-[4px] text-xs text-[#3C4B43]">
        <p className="flex items-start sm:items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-[#134229] shrink-0 mt-0.5 sm:mt-0" />
          <span>
            Passwords are stored as one-way salted hashes (PBKDF2-SHA256), so existing passwords cannot be read back. Use <strong className="font-semibold text-[#14221B]">Reset Password</strong> or <strong className="font-semibold text-[#14221B]">Issue Login</strong> to generate a temporary password you can copy during this session.
          </span>
        </p>
        {sessionCountForSchool > 0 && (
          <button
            type="button"
            onClick={() => {
              onClearSessionPasswords();
              setVisibleKeys({});
            }}
            className="text-[11px] font-medium text-[#134229] hover:underline cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            Hide all issued ({sessionCountForSchool})
          </button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, Staff ID, index number, email, or class..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex bg-[#E7EDE9] p-0.5 rounded-[4px]">
            {(
              [
                ['all', 'All'],
                ['admin', 'Admins'],
                ['teacher', 'Teachers'],
                ['student', 'Students'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRoleFilter(key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-[3px] font-medium cursor-pointer ${
                  roleFilter === key ? 'bg-white text-[#14221B] shadow-xs' : 'text-[#56665D]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={accessFilter}
            onChange={(e) => {
              setAccessFilter(e.target.value as 'all' | 'active' | 'unissued');
              setPage(1);
            }}
            aria-label="Filter by login status"
            className="px-2.5 py-1.5 bg-white border border-[#CED7D1] rounded-[4px] text-xs text-[#2D3C34] cursor-pointer"
          >
            <option value="all">All accounts ({counts.all.toLocaleString()})</option>
            <option value="active">Active logins ({counts.activeTotal.toLocaleString()})</option>
            <option value="unissued">No login yet ({counts.unissued.toLocaleString()})</option>
          </select>
        </div>
      </div>

      {/* Credentials Table */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-[#0F2419] text-white">
                <th className="py-3 px-4 font-semibold whitespace-nowrap">Role</th>
                <th className="py-3 px-4 font-semibold min-w-[210px]">Account Holder</th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">Login ID / Index No.</th>
                <th className="py-3 px-4 font-semibold min-w-[240px]">Password / Credential</th>
                <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EDE9]">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center text-[#56665D]">
                    No accounts match your current search or filters for {selectedSchool.shortName}.
                  </td>
                </tr>
              ) : (
                pageRows.map((entry) => {
                  const sKey = sessionKeyFor(selectedSchool.id, entry.loginId);
                  const issuedPwd = sessionPasswords[sKey];
                  const isVisible = Boolean(visibleKeys[sKey]);

                  return (
                    <tr key={entry.key} className="hover:bg-[#F9FBF9] align-middle">
                      <td className="py-3 px-4 whitespace-nowrap capitalize">
                        <span className={roleTextStyle(entry.role)}>{entry.role}</span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#14221B] leading-snug">
                          {entry.displayName}
                          {entry.isDefaultAccount && (
                            <span className="ml-1.5 text-[10px] font-medium text-[#56665D]">
                              · Primary
                            </span>
                          )}
                        </p>
                        {entry.subtitle && (
                          <p className="text-[11px] text-[#56665D] truncate max-w-[320px]">
                            {entry.subtitle}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono-num font-semibold text-[#102018] select-all">
                            {entry.loginId}
                          </span>
                          <button
                            type="button"
                            onClick={() => void onCopy(entry.loginId, `id:${sKey}`)}
                            className="p-1 text-[#56665D] hover:text-[#14221B] hover:bg-[#EFF3F0] rounded-[3px] cursor-pointer"
                            title="Copy Login ID"
                            aria-label={`Copy Login ID for ${entry.displayName}`}
                          >
                            {copiedKey === `id:${sKey}` ? (
                              <Check className="w-3.5 h-3.5 text-[#134229]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {issuedPwd ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-num font-semibold text-[#134229] bg-[#EAF2EC] border border-[#C3D8C9] px-2 py-0.5 rounded-[3px] select-all">
                              {isVisible ? issuedPwd : '••••••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setVisibleKeys((prev) => ({ ...prev, [sKey]: !prev[sKey] }))
                              }
                              className="p-1 text-[#4B5B52] hover:text-[#14221B] hover:bg-[#EFF3F0] rounded-[3px] cursor-pointer"
                              title={isVisible ? 'Hide password' : 'Show password'}
                              aria-label={isVisible ? 'Hide temporary password' : 'Show temporary password'}
                            >
                              {isVisible ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void onCopy(issuedPwd, `pwd:${sKey}`)}
                              className="p-1 text-[#4B5B52] hover:text-[#14221B] hover:bg-[#EFF3F0] rounded-[3px] cursor-pointer"
                              title="Copy password"
                              aria-label={`Copy password for ${entry.displayName}`}
                            >
                              {copiedKey === `pwd:${sKey}` ? (
                                <Check className="w-3.5 h-3.5 text-[#134229]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onCopy(buildLoginSlip(entry, issuedPwd), `slip:${sKey}`)
                              }
                              className="px-2 py-0.5 text-[11px] font-medium text-[#134229] bg-white border border-[#C3D8C9] hover:bg-[#EAF2EC] rounded-[3px] cursor-pointer whitespace-nowrap"
                            >
                              {copiedKey === `slip:${sKey}` ? 'Slip copied' : 'Copy slip'}
                            </button>
                          </div>
                        ) : entry.hasLogin && entry.salt && entry.passwordHash ? (
                          <div className="space-y-0.5">
                            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#134229]">
                              <UserCheck className="w-3 h-3" />
                              <span>Active</span>
                              <span className="text-[#9AA8A0]">·</span>
                              <span className="font-mono-num text-[#56665D] font-normal">
                                {entry.algorithm || 'PBKDF2-SHA256'}
                              </span>
                            </p>
                            <p className="font-mono-num text-[10.5px] text-[#6B7B72] truncate max-w-[260px]">
                              {formatHashPreview(entry.salt, entry.passwordHash)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#7A8A81]">No password issued yet</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openResetModal(entry)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] text-[11px] font-medium cursor-pointer ${
                            entry.hasLogin
                              ? 'text-[#2D3C34] bg-white border border-[#CED7D1] hover:bg-[#F4F7F5]'
                              : 'text-white bg-[#134229] hover:bg-[#0D301D]'
                          }`}
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>{entry.hasLogin ? 'Reset Password' : 'Issue Login'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="px-4 py-3 bg-[#FAFBF9] border-t border-[#E7EDE9] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#56665D]">
            <span className="font-mono-num">
              Showing {((currentPage - 1) * PAGE_SIZE + 1).toLocaleString()}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length).toLocaleString()} of{' '}
              {filtered.length.toLocaleString()} accounts
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#CED7D1] rounded-[3px] text-[#2D3C34] hover:bg-[#EFF3F0] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <span className="font-mono-num px-2">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#CED7D1] rounded-[3px] text-[#2D3C34] hover:bg-[#EFF3F0] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reset / Issue Password Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveReset}
            className="w-full max-w-md bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E7EDE9]">
              <div>
                <h3 className="font-display text-base font-bold text-[#14221B]">
                  {editing.hasLogin ? 'Reset Login Password' : 'Issue Portal Login'}
                </h3>
                <p className="text-[#56665D] mt-0.5">{selectedSchool.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#F6F8F7] border border-[#DCE3DF] rounded-[4px] space-y-1">
              <p className="font-semibold text-[#14221B]">{editing.displayName}</p>
              <p className="font-mono-num text-[#3C4B43]">
                ID: <span className="font-semibold text-[#102018]">{editing.loginId}</span>
              </p>
              <p className="font-mono-num text-[11px] text-[#56665D]">
                Portal Code: {selectedSchool.accessCode}
              </p>
            </div>

            {editing.role !== 'student' && (
              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Portal Role</span>
                <select
                  value={editingRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as 'admin' | 'teacher';
                    setEditingRole(nextRole);
                    setTempPassword(generateStaffTemporaryPassword(editing.loginId, nextRole));
                  }}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin / Registrar</option>
                </select>
              </label>
            )}

            <div className="space-y-1.5">
              <span className="font-medium text-[#2D3C34] block">Temporary Password</span>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num font-semibold text-[#102018]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#56665D] hover:text-[#14221B] cursor-pointer"
                    aria-label={showModalPassword ? 'Hide password' : 'Show password'}
                  >
                    {showModalPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTempPassword(
                      editing.role === 'student'
                        ? generateClassCoursePassword(editing.loginId)
                        : generateStaffTemporaryPassword(
                            editing.loginId,
                            editingRole === 'admin' ? 'admin' : 'teacher'
                          )
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white hover:bg-[#F4F7F5] font-medium text-[#14221B] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Generate</span>
                </button>
              </div>
              <p className="text-[11px] text-[#56665D]">
                Saved immediately as a fresh PBKDF2-SHA256 hash inside {selectedSchool.databaseNamespace}. Copy the login slip after saving.
              </p>
            </div>

            {modalError && (
              <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-[4px]">
                {modalError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E7EDE9]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 font-semibold text-white bg-[#134229] hover:bg-[#0D301D] rounded-[4px] cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Hashing & Saving...' : 'Save Credential'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create New Staff Login Modal */}
      {creatingStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateStaffSubmit}
            className="w-full max-w-md bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E7EDE9]">
              <div>
                <h3 className="font-display text-base font-bold text-[#14221B]">
                  Add Staff Login Account
                </h3>
                <p className="text-[#56665D] mt-0.5">{selectedSchool.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setCreatingStaff(false)}
                className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Role</span>
                <select
                  value={newStaffRole}
                  onChange={(e) => {
                    const role = e.target.value as 'admin' | 'teacher';
                    const existingCount = directory.filter((d) => d.role === role).length + 1;
                    const seq = String(existingCount).padStart(3, '0');
                    const nextId =
                      role === 'admin'
                        ? `${selectedSchool.code}/REG/ADM/${seq}`
                        : `${selectedSchool.code}/FAC/GEN/${seq}`;
                    setNewStaffRole(role);
                    setNewStaffId(nextId);
                    setNewStaffPassword(generateStaffTemporaryPassword(nextId, role));
                  }}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin / Registrar</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Staff Login ID *</span>
                <input
                  required
                  value={newStaffId}
                  onChange={(e) => setNewStaffId(e.target.value.toUpperCase())}
                  placeholder={`${selectedSchool.code}/FAC/GEN/002`}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num uppercase"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Full Name *</span>
                <input
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g. Mrs. Grace Boateng"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-medium text-[#2D3C34]">Email Address</span>
                <input
                  type="email"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder={`staff@${selectedSchool.slug}.edu.gh`}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>

              <div className="space-y-1.5">
                <span className="font-medium text-[#2D3C34] block">Temporary Password *</span>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showModalPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newStaffPassword}
                      onChange={(e) => setNewStaffPassword(e.target.value)}
                      className="w-full pl-3 pr-9 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num font-semibold text-[#102018]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowModalPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#56665D] hover:text-[#14221B] cursor-pointer"
                      aria-label={showModalPassword ? 'Hide password' : 'Show password'}
                    >
                      {showModalPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setNewStaffPassword(
                        generateStaffTemporaryPassword(newStaffId || selectedSchool.code, newStaffRole)
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white hover:bg-[#F4F7F5] font-medium text-[#14221B] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Generate</span>
                  </button>
                </div>
              </div>
            </div>

            {modalError && (
              <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-[4px]">
                {modalError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E7EDE9]">
              <button
                type="button"
                onClick={() => setCreatingStaff(false)}
                className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 font-semibold text-white bg-[#134229] hover:bg-[#0D301D] rounded-[4px] cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Creating...' : 'Create Staff Login'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
