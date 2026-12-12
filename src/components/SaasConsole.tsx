import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  Download,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  PortalStoreState,
  SchoolPlan,
  SchoolStatus,
  SchoolTenant,
  SchoolType,
  SupportMessage,
} from '../types';
import { downloadCsv } from '../utils/csvExport';
import { processSchoolLogoUpload } from '../utils/imageUpload';
import {
  buildSchoolPortalShareUrl,
  buildTenantCredentialDirectory,
  formatAccessCodePrefix,
  generateSchoolAccessCode,
  PLAN_QUOTAS,
  readTenantMetrics,
  SCHOOL_THEME_PRESETS,
  slugifySchoolId,
  SUPERADMIN_PROFILE,
} from '../utils/tenantDatabase';
import { AppFooter } from './AppFooter';
import { PWAInstallButton } from './PWAInstallButton';
import { SchoolLogo } from './SchoolLogo';
import {
  SetSchoolCredentialPayload,
  SuperadminCredentialsPanel,
} from './SuperadminCredentialsPanel';
import { SystemLogo } from './SystemLogo';

interface SaasConsoleProps {
  tenants: SchoolTenant[];
  activeSchoolId: string;
  cloudUserEmail: string | null;
  cloudBusy: string | null;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onSyncAllToCloud: () => Promise<void>;
  onPullRegistryFromCloud: () => Promise<void>;
  onSyncSchoolToCloud: (schoolId: string) => Promise<void>;
  onPullSchoolFromCloud: (schoolId: string) => Promise<void>;
  onOpenSchoolPortal: (schoolId: string) => void;
  onEnterSchoolAdmin: (schoolId: string) => void;
  onCreateSchool: (payload: {
    name: string;
    shortName: string;
    code: string;
    accessCode?: string;
    slug: string;
    region: string;
    town: string;
    schoolType: SchoolType;
    motto: string;
    primaryColor: string;
    accentColor: string;
    logoUrl?: string;
    adminEmail: string;
    phone: string;
    plan: SchoolPlan;
    seedMode: 'starter' | 'empty';
  }) => SchoolTenant;
  onUpdateSchool: (schoolId: string, updates: Partial<SchoolTenant>) => void;
  onDeleteSchool: (schoolId: string) => void;
  onResetSchoolDb: (schoolId: string) => void;
  onBackupSchoolDb: (schoolId: string) => void;
  onRestoreSchoolDb: (schoolId: string, file: File) => Promise<string>;
  onLoadSchoolDatabase: (schoolId: string) => PortalStoreState | null;
  onSetSchoolCredential: (
    payload: SetSchoolCredentialPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onBackToLanding?: () => void;
  onSuperadminLogout?: () => void;
  supportMessages?: SupportMessage[];
  onToggleSupportStatus?: (messageId: string) => void;
  onDeleteSupportMessage?: (messageId: string) => void;
}

const REGIONS = [
  'Western Region',
  'Western North Region',
  'Central Region',
  'Greater Accra Region',
  'Ashanti Region',
  'Eastern Region',
  'Volta Region',
  'Northern Region',
  'Bono Region',
  'Upper East Region',
  'Upper West Region',
];

export const SaasConsole: React.FC<SaasConsoleProps> = ({
  tenants,
  activeSchoolId,
  cloudUserEmail,
  cloudBusy,
  onGoogleSignIn,
  onGoogleSignOut,
  onSyncAllToCloud,
  onPullRegistryFromCloud,
  onSyncSchoolToCloud,
  onPullSchoolFromCloud,
  onOpenSchoolPortal,
  onEnterSchoolAdmin,
  onCreateSchool,
  onUpdateSchool,
  onDeleteSchool,
  onResetSchoolDb,
  onBackupSchoolDb,
  onRestoreSchoolDb,
  onLoadSchoolDatabase,
  onSetSchoolCredential,
  onBackToLanding,
  onSuperadminLogout,
  supportMessages = [],
  onToggleSupportStatus,
  onDeleteSupportMessage,
}) => {
  const [activeTab, setActiveTab] = useState<'schools' | 'credentials' | 'analytics'>('schools');
  const [credentialsSchoolId, setCredentialsSchoolId] = useState(activeSchoolId);
  const [sessionPasswords, setSessionPasswords] = useState<Record<string, string>>({});
  const [lastUpdatedSchoolId, setLastUpdatedSchoolId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SchoolStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [managing, setManaging] = useState<SchoolTenant | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [metricsTick, setMetricsTick] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [form, setForm] = useState(() => ({
    name: '',
    shortName: '',
    code: '',
    accessCode: generateSchoolAccessCode(
      'SCH',
      tenants.map((t) => t.accessCode)
    ),
    region: 'Western Region',
    town: '',
    schoolType: 'Mixed SHS' as SchoolType,
    motto: '',
    primaryColor: SCHOOL_THEME_PRESETS[3].primary,
    accentColor: SCHOOL_THEME_PRESETS[3].accent,
    logoUrl: '',
    adminEmail: '',
    phone: '',
    plan: 'standard' as SchoolPlan,
    seedMode: 'starter' as 'starter' | 'empty',
  }));

  const [editDraft, setEditDraft] = useState<Partial<SchoolTenant>>({});

  const copyToClipboard = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleCreateLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    setUploadingLogo(true);
    try {
      const result = await processSchoolLogoUpload(file);
      if (!result.ok) {
        setLogoError(result.error);
        return;
      }
      setForm((prev) => ({ ...prev, logoUrl: result.dataUrl }));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleEditLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    setUploadingLogo(true);
    try {
      const result = await processSchoolLogoUpload(file);
      if (!result.ok) {
        setLogoError(result.error);
        return;
      }
      setEditDraft((prev) => ({ ...prev, logoUrl: result.dataUrl }));
    } finally {
      setUploadingLogo(false);
    }
  };

  const metricsMap = useMemo(() => {
    void metricsTick;
    const map = new Map<string, ReturnType<typeof readTenantMetrics>>();
    for (const t of tenants) {
      map.set(t.id, readTenantMetrics(t.id, t));
    }
    return map;
  }, [tenants, metricsTick]);

  const networkAnalyticsRows = useMemo(() => {
    if (activeTab !== 'analytics') return [];
    void metricsTick;
    return tenants.map((tenant) => {
      const m = metricsMap.get(tenant.id) ?? readTenantMetrics(tenant.id, tenant);
      const db = onLoadSchoolDatabase(tenant.id);
      const creds = db ? buildTenantCredentialDirectory(tenant, db) : [];
      const adminLogins = creds.filter((c) => c.role === 'admin' && c.hasLogin).length;
      const teacherLogins = creds.filter((c) => c.role === 'teacher' && c.hasLogin).length;
      const studentLogins = creds.filter((c) => c.role === 'student' && c.hasLogin).length;
      const maxStudents = Math.max(
        1,
        tenant.maxStudents || PLAN_QUOTAS[tenant.plan]?.maxStudents || 1500
      );
      const quotaPct = Math.min(100, Math.round((m.students / maxStudents) * 100));
      return {
        tenant,
        metrics: m,
        maxStudents,
        quotaPct,
        adminLogins,
        teacherLogins,
        studentLogins,
        totalLogins: adminLogins + teacherLogins + studentLogins,
      };
    });
  }, [activeTab, tenants, metricsMap, metricsTick, onLoadSchoolDatabase]);

  const handleExportNetworkCsv = () => {
    const headers = [
      'School Name',
      'Code',
      'Region',
      'Status',
      'Plan',
      'Active Students',
      'Student Quota',
      'Quota Utilization (%)',
      'Alumni',
      'Staff & Teachers',
      'Subjects',
      'Pending Admissions',
      'Admin Logins',
      'Teacher Logins',
      'Student Logins',
      'Fees Collected (GHS)',
      'Storage (KB)',
    ];
    const rows = networkAnalyticsRows.map((r) => [
      r.tenant.name,
      r.tenant.code,
      r.tenant.region,
      r.tenant.status,
      r.tenant.plan,
      r.metrics.students,
      r.maxStudents,
      r.quotaPct,
      r.metrics.alumni,
      r.metrics.staff,
      r.metrics.courses,
      r.metrics.pendingAdmissions,
      r.adminLogins,
      r.teacherLogins,
      r.studentLogins,
      r.metrics.feesCollected.toFixed(2),
      r.metrics.storageKb,
    ]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`degraft-network-analytics-${dateStamp}.csv`, headers, rows);
    setFeedback('Exported multi-school network analytics report as CSV.');
  };

  const totals = useMemo(() => {
    let students = 0;
    let staff = 0;
    let storageKb = 0;
    let active = 0;
    for (const t of tenants) {
      if (t.status === 'active') active += 1;
      const m = metricsMap.get(t.id);
      if (m) {
        students += m.students;
        staff += m.staff;
        storageKb += m.storageKb;
      }
    }
    return { schools: tenants.length, active, students, staff, storageKb };
  }, [tenants, metricsMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.accessCode.toLowerCase().includes(q) ||
        t.town.toLowerCase().includes(q) ||
        t.region.toLowerCase().includes(q) ||
        t.databaseNamespace.toLowerCase().includes(q)
      );
    });
  }, [tenants, search, statusFilter]);

  const derivedSlug = form.code.trim()
    ? slugifySchoolId(form.code)
    : slugifySchoolId(form.name || 'new-school');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) return;
    const baseSlug = slugifySchoolId(form.code);
    const uniqueSlug = tenants.some((t) => t.id === baseSlug)
      ? `${baseSlug}-${Date.now().toString(36).slice(-3)}`
      : baseSlug;
    const code = form.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    const created = onCreateSchool({
      name: form.name.trim(),
      shortName: (form.shortName.trim() || form.name.trim()).toUpperCase().slice(0, 36),
      code: code || 'SCH',
      accessCode: form.accessCode,
      slug: uniqueSlug,
      region: form.region,
      town: form.town.trim() || form.region,
      schoolType: form.schoolType,
      motto: form.motto.trim(),
      primaryColor: form.primaryColor,
      accentColor: form.accentColor,
      logoUrl: form.logoUrl || undefined,
      adminEmail: form.adminEmail.trim().toLowerCase() || `admin@${uniqueSlug}.edu.gh`,
      phone: form.phone.trim(),
      plan: form.plan,
      seedMode: form.seedMode,
    });
    setFeedback(
      `Provisioned ${created.name} (${created.databaseNamespace}). Portal access code: ${created.accessCode}`
    );
    setCreateOpen(false);
    setLogoError(null);
    setForm({
      name: '',
      shortName: '',
      code: '',
      accessCode: generateSchoolAccessCode('SCH', [
        ...tenants.map((t) => t.accessCode),
        created.accessCode,
      ]),
      region: 'Western Region',
      town: '',
      schoolType: 'Mixed SHS',
      motto: '',
      primaryColor: SCHOOL_THEME_PRESETS[3].primary,
      accentColor: SCHOOL_THEME_PRESETS[3].accent,
      logoUrl: '',
      adminEmail: '',
      phone: '',
      plan: 'standard',
      seedMode: 'starter',
    });
    setMetricsTick((v) => v + 1);
  };

  const openManage = (tenant: SchoolTenant) => {
    setManaging(tenant);
    setConfirmDelete(false);
    setLogoError(null);
    setEditDraft({
      name: tenant.name,
      shortName: tenant.shortName,
      accessCode: tenant.accessCode,
      town: tenant.town,
      region: tenant.region,
      motto: tenant.motto,
      primaryColor: tenant.primaryColor,
      accentColor: tenant.accentColor,
      logoUrl: tenant.logoUrl || '',
      adminEmail: tenant.adminEmail,
      phone: tenant.phone,
      plan: tenant.plan,
      status: tenant.status,
      maxStudents: tenant.maxStudents,
    });
  };

  const saveManage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managing) return;
    onUpdateSchool(managing.id, editDraft);
    setFeedback(`Saved tenant settings for ${editDraft.name || managing.name}.`);
    setManaging(null);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !managing) return;
    const msg = await onRestoreSchoolDb(managing.id, file);
    setFeedback(msg);
    setMetricsTick((v) => v + 1);
  };

  return (
    <div className="min-h-dvh w-full flex flex-col bg-[#F4F6F4] text-[#14221B] overflow-x-clip">
      {/* Platform Header */}
      <header className="safe-top bg-[#0F2419] text-white border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-[4px] cursor-pointer shrink-0"
                title="Back to landing page"
                aria-label="Back to landing page"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <SystemLogo className="w-9 h-9" rounded="sm" ring="dark" />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm tracking-tight truncate">
                De-graft Technologies Superadmin
              </p>
              <p className="text-[11px] text-white/70 truncate">
                {SUPERADMIN_PROFILE.name} · {SUPERADMIN_PROFILE.staffId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs shrink-0">
            <PWAInstallButton variant="dark" className="hidden sm:inline-flex" />
            {cloudUserEmail ? (
              <>
                <span className="hidden md:inline text-white/75 truncate max-w-[200px]">
                  {cloudUserEmail}
                </span>
                <button
                  type="button"
                  disabled={Boolean(cloudBusy)}
                  onClick={onPullRegistryFromCloud}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/15 rounded-[4px] text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pull Cloud</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(cloudBusy)}
                  onClick={onSyncAllToCloud}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/15 rounded-[4px] text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {cloudBusy === 'all' ? 'Syncing...' : 'Sync All DBs'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onGoogleSignOut}
                  className="p-1.5 text-white/70 hover:text-white cursor-pointer"
                  aria-label="Sign out of cloud sync"
                  title="Sign out of cloud sync"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={Boolean(cloudBusy)}
                onClick={onGoogleSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-[4px] text-white font-medium cursor-pointer whitespace-nowrap"
              >
                <Cloud className="w-3.5 h-3.5 text-[#E8CA43] shrink-0" />
                <span>
                  <span className="sm:hidden">Cloud</span>
                  <span className="hidden sm:inline">Connect Firestore Sync</span>
                </span>
              </button>
            )}
            {onSuperadminLogout && (
              <button
                type="button"
                onClick={() => {
                  setSessionPasswords({});
                  onSuperadminLogout();
                }}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-[4px] text-white/90 font-medium cursor-pointer whitespace-nowrap"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6">
        {/* Title & Primary Action */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14221B] tracking-tight">
              Schools &amp; Isolated Databases
            </h1>
            <p className="text-sm text-[#56665D] mt-1 max-w-2xl">
              Each school runs in its own partitioned database namespace with dedicated branding, login portal, registrar dashboard, teacher gradebooks, and student records.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#134229] hover:bg-[#0D301D] rounded-[4px] cursor-pointer self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" />
            Provision New School
          </button>
        </div>

        {/* Network Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DFE6E1] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E7EDE9]">
          <div className="p-5">
            <p className="text-xs text-[#56665D]">Provisioned Schools</p>
            <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
              {totals.schools}{' '}
              <span className="text-xs font-normal text-[#134229]">· {totals.active} active</span>
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#56665D]">Total Students</p>
            <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
              {totals.students.toLocaleString()}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#56665D]">Total Personnel</p>
            <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
              {totals.staff.toLocaleString()}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#56665D]">Local Partition Size</p>
            <p className="font-mono-num text-2xl font-bold text-[#14221B] mt-1">
              {totals.storageKb.toLocaleString()} KB
            </p>
          </div>
        </div>

        {feedback && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] text-xs font-medium text-[#134229]">
            <span>{feedback}</span>
            <div className="flex items-center gap-2 shrink-0">
              {cloudUserEmail && lastUpdatedSchoolId && (
                <button
                  type="button"
                  disabled={Boolean(cloudBusy)}
                  onClick={async () => {
                    const targetId = lastUpdatedSchoolId;
                    await onSyncSchoolToCloud(targetId);
                    setLastUpdatedSchoolId(null);
                    setFeedback('Synced updated credentials to Firestore.');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#134229] text-white rounded-[3px] text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  <CloudUpload className="w-3 h-3" />
                  <span>{cloudBusy === lastUpdatedSchoolId ? 'Syncing...' : 'Sync to Firestore'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setLastUpdatedSchoolId(null);
                }}
                className="cursor-pointer"
                aria-label="Dismiss message"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Primary Section Tabs */}
        <div className="border-b border-[#DCE3DF] flex items-center gap-6 text-xs overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveTab('schools')}
            className={`inline-flex items-center gap-2 pb-3 border-b-2 font-semibold cursor-pointer transition-colors ${
              activeTab === 'schools'
                ? 'border-[#134229] text-[#134229]'
                : 'border-transparent text-[#56665D] hover:text-[#14221B]'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Schools &amp; Databases</span>
            <span className="font-mono-num text-[11px] opacity-75">({tenants.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className={`inline-flex items-center gap-2 pb-3 border-b-2 font-semibold cursor-pointer transition-colors ${
              activeTab === 'credentials'
                ? 'border-[#134229] text-[#134229]'
                : 'border-transparent text-[#56665D] hover:text-[#14221B]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Login Credentials</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`inline-flex items-center gap-2 pb-3 border-b-2 font-semibold cursor-pointer transition-colors ${
              activeTab === 'analytics'
                ? 'border-[#134229] text-[#134229]'
                : 'border-transparent text-[#56665D] hover:text-[#14221B]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Network Analytics</span>
          </button>
        </div>

        {activeTab === 'credentials' ? (
          <SuperadminCredentialsPanel
            tenants={tenants}
            selectedSchoolId={credentialsSchoolId}
            onSelectSchool={setCredentialsSchoolId}
            onLoadSchoolDatabase={onLoadSchoolDatabase}
            onSetSchoolCredential={onSetSchoolCredential}
            sessionPasswords={sessionPasswords}
            onRecordSessionPassword={(key, password) =>
              setSessionPasswords((prev) => ({ ...prev, [key]: password }))
            }
            onClearSessionPasswords={() => setSessionPasswords({})}
            onCopy={copyToClipboard}
            copiedKey={copiedKey}
            refreshTick={metricsTick}
            onCredentialUpdated={(school, message) => {
              setMetricsTick((v) => v + 1);
              setLastUpdatedSchoolId(school.id);
              setFeedback(message);
            }}
            onOpenSchoolPortal={onOpenSchoolPortal}
          />
        ) : activeTab === 'analytics' ? (
          <div className="space-y-5">
            {(() => {
              const totalFees = networkAnalyticsRows.reduce((s, r) => s + r.metrics.feesCollected, 0);
              const totalPending = networkAnalyticsRows.reduce((s, r) => s + r.metrics.pendingAdmissions, 0);
              const totalIssuedLogins = networkAnalyticsRows.reduce((s, r) => s + r.totalLogins, 0);
              const avgQuota =
                networkAnalyticsRows.length > 0
                  ? Math.round(
                      networkAnalyticsRows.reduce((s, r) => s + r.quotaPct, 0) /
                        networkAnalyticsRows.length
                    )
                  : 0;
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display font-semibold text-base text-[#14221B]">
                        Cross-School Network Analytics
                      </h2>
                      <p className="text-xs text-[#56665D]">
                        Live side-by-side comparison of enrollment quotas, active credentials, fee collections, and storage partitions across all registered schools.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportNetworkCsv}
                      disabled={networkAnalyticsRows.length === 0}
                      className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#134229] hover:bg-[#0D301D] text-white text-xs font-semibold rounded-[4px] cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Network Report CSV</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE3DF] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#E6ECE8]">
                    <div className="p-4">
                      <p className="text-xs text-[#56665D]">Network Fees Collected</p>
                      <p className="font-mono-num text-xl font-bold text-[#134229] mt-1">
                        GH₵ {totalFees.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-[#56665D]">Average Quota Usage</p>
                      <p className="font-mono-num text-xl font-bold text-[#14221B] mt-1">
                        {avgQuota}%
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-[#56665D]">Pending Admissions</p>
                      <p className="font-mono-num text-xl font-bold text-[#14221B] mt-1">
                        {totalPending.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-[#56665D]">Active Portal Logins</p>
                      <p className="font-mono-num text-xl font-bold text-[#14221B] mt-1">
                        {totalIssuedLogins.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-[#DCE3DF] rounded-[4px] overflow-x-auto">
                    <table className="w-full text-xs tabular-nums min-w-[880px]">
                      <thead>
                        <tr className="bg-[#134229] text-white text-left">
                          <th className="py-3 px-4 font-semibold">School</th>
                          <th className="py-3 px-3 font-semibold">Status / Plan</th>
                          <th className="py-3 px-4 font-semibold min-w-[180px]">Student Quota</th>
                          <th className="py-3 px-3 text-right font-semibold">Staff</th>
                          <th className="py-3 px-3 text-right font-semibold">Subjects</th>
                          <th className="py-3 px-3 text-right font-semibold">Pending Adm.</th>
                          <th className="py-3 px-3 text-center font-semibold">Logins (A / T / S)</th>
                          <th className="py-3 px-4 text-right font-semibold">Fees Collected</th>
                          <th className="py-3 px-3 text-right font-semibold">Storage</th>
                          <th className="py-3 px-3 text-right font-semibold">Portal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6ECE8]">
                        {networkAnalyticsRows.map((row) => {
                          const barColor =
                            row.quotaPct >= 90
                              ? '#B91C1C'
                              : row.quotaPct >= 75
                                ? '#B45309'
                                : row.tenant.primaryColor || '#134229';
                          return (
                            <tr key={row.tenant.id} className="hover:bg-[#F7FAF8]">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2.5">
                                  <SchoolLogo
                                    school={row.tenant}
                                    variant="light"
                                    className="w-8 h-8 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#14221B] truncate max-w-[200px]">
                                      {row.tenant.name}
                                    </p>
                                    <p className="text-[11px] text-[#56665D]">
                                      {row.tenant.code} · {row.tenant.region}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3 capitalize">
                                <span
                                  className={`font-semibold ${
                                    row.tenant.status === 'active'
                                      ? 'text-emerald-700'
                                      : row.tenant.status === 'suspended'
                                        ? 'text-red-700'
                                        : 'text-amber-700'
                                  }`}
                                >
                                  {row.tenant.status}
                                </span>
                                <span className="text-[#6B7B72]"> · {row.tenant.plan}</span>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-between text-[11px] mb-1">
                                  <span className="font-mono-num font-semibold text-[#14221B]">
                                    {row.metrics.students.toLocaleString()} / {row.maxStudents.toLocaleString()}
                                  </span>
                                  <span className="font-mono-num text-[#56665D]">{row.quotaPct}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-[#E6ECE8] rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all"
                                    style={{ width: `${row.quotaPct}%`, backgroundColor: barColor }}
                                  />
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num text-[#14221B]">
                                {row.metrics.staff}
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num text-[#14221B]">
                                {row.metrics.courses}
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num text-[#14221B]">
                                {row.metrics.pendingAdmissions}
                              </td>
                              <td className="py-3 px-3 text-center font-mono-num text-[#14221B]">
                                {row.adminLogins} / {row.teacherLogins} / {row.studentLogins}
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#134229]">
                                GH₵ {row.metrics.feesCollected.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num text-[#56665D]">
                                {row.metrics.storageKb.toLocaleString()} KB
                              </td>
                              <td className="py-3 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => onEnterSchoolAdmin(row.tenant.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#134229] bg-[#EAF2EC] hover:bg-[#DCE9E0] rounded-[3px] cursor-pointer"
                                >
                                  <span>Admin</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          <>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6B7B72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search school name, code, access code, town, region, or namespace..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#CED7D1] rounded-[4px] focus:outline-none focus:border-[#134229]"
            />
          </div>
          <div className="inline-flex bg-[#E7EDE9] p-0.5 rounded-[4px] text-xs self-start">
            {(['all', 'active', 'trial', 'suspended'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-[3px] font-medium capitalize cursor-pointer ${
                  statusFilter === st ? 'bg-white text-[#14221B] shadow-xs' : 'text-[#56665D]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* School Tenant Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((t) => {
            const m = metricsMap.get(t.id);
            const isCurrent = t.id === activeSchoolId;
            return (
              <div
                key={t.id}
                className="bg-white border border-[#DFE6E1] rounded-[4px] flex flex-col justify-between overflow-hidden"
              >
                <div>
                  {/* School Brand Strip */}
                  <div
                    className="px-5 py-4 text-white flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: t.primaryColor,
                      borderBottom: `3px solid ${t.accentColor}`,
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SchoolLogo school={t} variant="dark" className="w-10 h-10 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-mono-num text-[11px] text-white/80">
                          {t.code} · {t.schoolType}
                        </p>
                        <h2 className="font-display text-base font-bold leading-snug truncate mt-0.5">
                          {t.name}
                        </h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openManage(t)}
                      className="p-1.5 text-white/80 hover:text-white hover:bg-white/15 rounded-[4px] cursor-pointer shrink-0"
                      aria-label={`Manage ${t.name}`}
                      title="Settings & Database"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Tenant Metadata (Clean unboxed text) */}
                  <div className="p-5 space-y-4 text-xs">
                    <div className="space-y-1 text-[#4B5B52]">
                      <p>
                        {t.town}, {t.region}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#56665D]">
                        DB: <span className="text-[#14221B]">{t.databaseNamespace}</span>
                        {m?.initialized ? ` · ${m.storageKb} KB` : ' · Ready'}
                      </p>
                      <p className="text-[11px]">
                        <span
                          className={`font-semibold capitalize ${
                            t.status === 'active'
                              ? 'text-[#134229]'
                              : t.status === 'trial'
                              ? 'text-blue-700'
                              : 'text-red-700'
                          }`}
                        >
                          {t.status}
                        </span>
                        <span className="text-[#B8C4BC] mx-1.5">·</span>
                        <span className="capitalize text-[#4B5B52]">{t.plan} Plan</span>
                        {isCurrent && (
                          <>
                            <span className="text-[#B8C4BC] mx-1.5">·</span>
                            <span className="font-medium text-[#14221B]">Selected</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 pt-3 border-t border-[#E7EDE9] gap-2">
                      <div>
                        <p className="text-[11px] text-[#56665D]">Students</p>
                        <p className="font-mono-num text-base font-bold text-[#14221B]">
                          {m?.initialized ? m.students : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#56665D]">Staff</p>
                        <p className="font-mono-num text-base font-bold text-[#14221B]">
                          {m?.initialized ? m.staff : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#56665D]">Subjects</p>
                        <p className="font-mono-num text-base font-bold text-[#14221B]">
                          {m?.initialized ? m.courses : '—'}
                        </p>
                      </div>
                    </div>

                    {/* Generated Portal Access Code Strip */}
                    <div className="pt-3 border-t border-[#E7EDE9] space-y-1.5">
                      <p className="text-[11px] text-[#56665D] flex items-center gap-1">
                        <KeyRound className="w-3 h-3 text-[#134229]" />
                        <span>Portal Access Code</span>
                      </p>
                      <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#F6F8F7] border border-[#DCE3DF] rounded-[3px]">
                        <span className="font-mono-num font-bold text-[12.5px] tracking-[0.08em] text-[#102018] select-all truncate">
                          {t.accessCode}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => void copyToClipboard(t.accessCode, `code:${t.id}`)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#14221B] bg-white border border-[#CED7D1] hover:bg-[#EFF3F0] rounded-[3px] cursor-pointer"
                            title="Copy access code"
                          >
                            {copiedKey === `code:${t.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-[#134229]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void copyToClipboard(
                                buildSchoolPortalShareUrl(t.accessCode),
                                `link:${t.id}`
                              )
                            }
                            className="p-1 text-[#4B5B52] hover:text-[#14221B] bg-white border border-[#CED7D1] hover:bg-[#EFF3F0] rounded-[3px] cursor-pointer"
                            title={
                              copiedKey === `link:${t.id}`
                                ? 'Direct portal link copied'
                                : 'Copy direct portal link'
                            }
                            aria-label={`Copy direct portal link for ${t.name}`}
                          >
                            {copiedKey === `link:${t.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#134229]" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#EFF3F0] text-[11px] text-[#56665D] font-mono-num space-y-0.5">
                      <p className="truncate">Admin ID: {t.defaultAdminId}</p>
                      <p className="truncate">Teacher ID: {t.defaultTeacherId}</p>
                      <p className="truncate">Student ID: {t.defaultStudentId}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="px-5 py-3 bg-[#FAFBF9] border-t border-[#E7EDE9] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCredentialsSchoolId(t.id);
                        setActiveTab('credentials');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-[#134229] bg-[#EAF2EC] border border-[#C3D8C9] rounded-[3px] hover:bg-[#DCE9DF] cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>Credentials</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSchoolPortal(t.id)}
                      className="px-2.5 py-1.5 font-medium text-[#2D3C34] bg-white border border-[#CED7D1] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer"
                    >
                      Portal
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnterSchoolAdmin(t.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white rounded-[3px] cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: t.primaryColor }}
                  >
                    <span>Admin</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Support Inbox for De-graft Quayson */}
        <section className="pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14221B] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#134229]" />
                <span>Support Messages</span>
              </h2>
              <p className="text-xs text-[#56665D]">
                Problem reports and onboarding requests submitted to {SUPERADMIN_PROFILE.name} from the landing page.
              </p>
            </div>
            <span className="font-mono-num text-xs text-[#4B5B52] tabular-nums">
              {supportMessages.filter((m) => m.status === 'open').length} open · {supportMessages.length} total
            </span>
          </div>

          {supportMessages.length === 0 ? (
            <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 text-xs text-[#56665D]">
              No support messages yet. Inquiries sent via the landing page contact form appear here.
            </div>
          ) : (
            <div className="bg-white border border-[#DFE6E1] rounded-[4px] divide-y divide-[#E7EDE9]">
              {supportMessages.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="font-semibold text-[#14221B]">
                      {item.subject}
                      <span className="mx-1.5 text-[#B8C4BC]" aria-hidden="true">·</span>
                      <span
                        className={
                          item.status === 'open' ? 'text-[#B45309]' : 'text-[#134229]'
                        }
                      >
                        {item.status === 'open' ? 'Open' : 'Resolved'}
                      </span>
                    </p>
                    <p className="text-[#4B5B52]">
                      {item.senderName} ({item.senderEmail}) · {item.schoolName} ·{' '}
                      <span className="font-mono-num">
                        {item.createdAt.slice(0, 10)}
                      </span>
                    </p>
                    <p className="text-[#2D3C34] leading-relaxed pt-1">{item.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {onToggleSupportStatus && (
                      <button
                        type="button"
                        onClick={() => onToggleSupportStatus(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#CED7D1] rounded-[3px] text-[#2D3C34] hover:bg-[#F4F7F5] cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{item.status === 'open' ? 'Mark resolved' : 'Reopen'}</span>
                      </button>
                    )}
                    {onDeleteSupportMessage && (
                      <button
                        type="button"
                        onClick={() => onDeleteSupportMessage(item.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-[3px] cursor-pointer"
                        aria-label="Delete message"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
          </>
        )}
      </main>

      <AppFooter
        schoolName="De-graft Technologies"
        onContactSupport={onBackToLanding}
        className="bg-white mt-6 safe-bottom"
      />

      {/* Provision New School Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-xl bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-5 shadow-xl my-8 text-xs"
          >
            <div className="flex items-start justify-between pb-3 border-b border-[#E7EDE9]">
              <div>
                <h2 className="font-display text-base font-bold text-[#14221B]">
                  Provision New School Instance
                </h2>
                <p className="text-[#56665D] mt-0.5">
                  Creates an isolated database (<span className="font-mono-num">schools/{derivedSlug}</span>) and dedicated branded portals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="sm:col-span-2 space-y-1">
                <span className="font-medium text-[#2D3C34]">Official School Name *</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Keta Senior High Technical School"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">School Code (Index Prefix) *</span>
                <input
                  required
                  maxLength={10}
                  value={form.code}
                  onChange={(e) => {
                    const nextCode = e.target.value.toUpperCase();
                    const segments = form.accessCode.split('-').slice(1);
                    const prefix = formatAccessCodePrefix(nextCode);
                    const updatedAccess =
                      segments.length === 2
                        ? `${prefix}-${segments[0]}-${segments[1]}`
                        : generateSchoolAccessCode(
                            prefix,
                            tenants.map((t) => t.accessCode)
                          );
                    setForm({ ...form, code: nextCode, accessCode: updatedAccess });
                  }}
                  placeholder="e.g. KETASCO"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num uppercase"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Short Sidebar Title</span>
                <input
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                  placeholder="e.g. KETASCO KETA"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <div className="sm:col-span-2 space-y-1.5">
                <span className="font-medium text-[#2D3C34] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#134229]" />
                  <span>Generated Portal Access Code</span>
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={form.accessCode}
                    aria-label="Generated portal access code"
                    className="flex-1 px-3 py-2 bg-[#F4F7F5] border border-[#CED7D1] rounded-[4px] font-mono-num font-bold tracking-[0.1em] text-[#102018]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        accessCode: generateSchoolAccessCode(prev.code || 'SCH', [
                          ...tenants.map((t) => t.accessCode),
                          prev.accessCode,
                        ]),
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white hover:bg-[#F4F7F5] text-[#14221B] font-medium cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#56665D]">
                  Students, teachers, and admins will enter this unique code to open {form.name.trim() || 'this school'}&apos;s portal.
                </p>
              </div>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Region</span>
                <select
                  value={form.region}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Town / City *</span>
                <input
                  required
                  value={form.town}
                  onChange={(e) => setForm({ ...form, town: e.target.value })}
                  placeholder="e.g. Dzelukope-Keta"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">School Category</span>
                <select
                  value={form.schoolType}
                  onChange={(e) => setForm({ ...form, schoolType: e.target.value as SchoolType })}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="Mixed SHS">Mixed SHS</option>
                  <option value="Mixed SHS/TVET">Mixed SHS/TVET</option>
                  <option value="Boys SHS">Boys SHS</option>
                  <option value="Girls SHS">Girls SHS</option>
                  <option value="KG - JHS (Basic School)">KG - JHS (Basic School)</option>
                  <option value="KG - Primary">KG - Primary</option>
                  <option value="Primary - JHS">Primary - JHS</option>
                  <option value="Junior High School (JHS)">Junior High School (JHS)</option>
                  <option value="Kindergarten (KG)">Kindergarten (KG)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Subscription Plan</span>
                <select
                  value={form.plan}
                  onChange={(e) => setForm({ ...form, plan: e.target.value as SchoolPlan })}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="starter">Starter (up to 500 students)</option>
                  <option value="standard">Standard (up to 1,500 students)</option>
                  <option value="enterprise">Enterprise (up to 3,500 students)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">School Admin Email</span>
                <input
                  type="email"
                  value={form.adminEmail}
                  onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                  placeholder={`admin@${derivedSlug}.edu.gh`}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Contact Phone</span>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="0362-000-000"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] font-mono-num"
                />
              </label>
              <label className="sm:col-span-2 space-y-1">
                <span className="font-medium text-[#2D3C34]">School Motto</span>
                <input
                  value={form.motto}
                  onChange={(e) => setForm({ ...form, motto: e.target.value })}
                  placeholder="e.g. Dzo Lali (Now or Never)"
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>

              {/* School Logo Upload */}
              <div className="sm:col-span-2 space-y-2">
                <span className="font-medium text-[#2D3C34] block">School Logo / Crest</span>
                {logoError && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-[4px]">
                    {logoError}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <SchoolLogo
                    school={{
                      id: derivedSlug,
                      code: form.code || 'NEW',
                      name: form.name || 'New School',
                      shortName: form.shortName || form.name || 'New School',
                      primaryColor: form.primaryColor,
                      accentColor: form.accentColor,
                      logoUrl: form.logoUrl || undefined,
                    }}
                    className="w-12 h-12 shrink-0"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#CED7D1] rounded-[4px] bg-[#F8FAF8] hover:bg-[#EEF2EF] text-[#14221B] font-medium cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? 'Processing...' : 'Upload logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleCreateLogoFile}
                      disabled={uploadingLogo}
                      className="hidden"
                    />
                  </label>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                      className="text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Brand Theme Picker */}
              <div className="sm:col-span-2 space-y-2">
                <span className="font-medium text-[#2D3C34] block">School Brand Colours</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SCHOOL_THEME_PRESETS.map((preset) => {
                    const selected =
                      form.primaryColor === preset.primary && form.accentColor === preset.accent;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            primaryColor: preset.primary,
                            accentColor: preset.accent,
                          })
                        }
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-[4px] border text-left cursor-pointer ${
                          selected
                            ? 'border-[#14221B] bg-[#F4F7F5] font-semibold'
                            : 'border-[#DFE6E1] bg-white'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-[2px] shrink-0"
                          style={{
                            backgroundColor: preset.primary,
                            borderBottom: `3px solid ${preset.accent}`,
                          }}
                        />
                        <span className="truncate text-[11px]">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Database Initialization */}
              <div className="sm:col-span-2 space-y-2">
                <span className="font-medium text-[#2D3C34] block">Database Initialization</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, seedMode: 'starter' })}
                    className={`p-3 rounded-[4px] border text-left cursor-pointer ${
                      form.seedMode === 'starter'
                        ? 'border-[#134229] bg-[#EAF2EC]'
                        : 'border-[#DFE6E1] bg-white'
                    }`}
                  >
                    <p className="font-semibold text-[#14221B]">Starter SHS Template</p>
                    <p className="text-[11px] text-[#56665D] mt-0.5">
                      Pre-fills sample students, houses, subjects, library books, and WAEC scores.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, seedMode: 'empty' })}
                    className={`p-3 rounded-[4px] border text-left cursor-pointer ${
                      form.seedMode === 'empty'
                        ? 'border-[#134229] bg-[#EAF2EC]'
                        : 'border-[#DFE6E1] bg-white'
                    }`}
                  >
                    <p className="font-semibold text-[#14221B]">Clean Empty Database</p>
                    <p className="text-[11px] text-[#56665D] mt-0.5">
                      Only admin credentials, portal config, and core SHS subjects.
                    </p>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E7EDE9]">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 font-semibold text-white bg-[#134229] hover:bg-[#0D301D] rounded-[4px] cursor-pointer"
              >
                Create School &amp; Database
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manage School & Database Modal */}
      {managing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={saveManage}
            className="w-full max-w-lg bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-5 shadow-xl my-8 text-xs"
          >
            <div className="flex items-start justify-between pb-3 border-b border-[#E7EDE9]">
              <div>
                <h2 className="font-display text-base font-bold text-[#14221B]">
                  {managing.name}
                </h2>
                <p className="font-mono-num text-[11px] text-[#56665D] mt-0.5">
                  Namespace: {managing.databaseNamespace} · Key: edusaas_db_school_{managing.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManaging(null)}
                className="cursor-pointer text-[#56665D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Upload / Change School Logo */}
              <div className="sm:col-span-2 space-y-2 pb-3 border-b border-[#E7EDE9]">
                <span className="font-medium text-[#2D3C34] block">School Logo / Crest</span>
                {logoError && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-[4px]">
                    {logoError}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <SchoolLogo
                    school={{
                      ...managing,
                      primaryColor: editDraft.primaryColor || managing.primaryColor,
                      accentColor: editDraft.accentColor || managing.accentColor,
                      logoUrl: editDraft.logoUrl ?? managing.logoUrl,
                    }}
                    className="w-12 h-12 shrink-0"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#134229] hover:bg-[#0D301D] text-white rounded-[4px] font-medium cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? 'Processing...' : 'Upload School Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleEditLogoFile}
                      disabled={uploadingLogo}
                      className="hidden"
                    />
                  </label>
                  {(editDraft.logoUrl ?? managing.logoUrl) && (
                    <button
                      type="button"
                      onClick={() => setEditDraft((prev) => ({ ...prev, logoUrl: '' }))}
                      className="text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Generated Portal Access Code */}
              <div className="sm:col-span-2 space-y-1.5 pb-3 border-b border-[#E7EDE9]">
                <span className="font-medium text-[#2D3C34] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#134229]" />
                  <span>Portal Access Code</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={editDraft.accessCode || managing.accessCode}
                    aria-label="School portal access code"
                    className="flex-1 min-w-[180px] px-3 py-2 bg-[#F4F7F5] border border-[#CED7D1] rounded-[4px] font-mono-num font-bold tracking-[0.1em] text-[#102018]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void copyToClipboard(
                        editDraft.accessCode || managing.accessCode,
                        `modal:${managing.id}`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white hover:bg-[#F4F7F5] text-[#14221B] font-medium cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === `modal:${managing.id}` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#134229]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditDraft((prev) => ({
                        ...prev,
                        accessCode: generateSchoolAccessCode(managing.code, [
                          ...tenants.map((t) => t.accessCode),
                          prev.accessCode || managing.accessCode,
                        ]),
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white hover:bg-[#F4F7F5] text-[#14221B] font-medium cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate</span>
                  </button>
                </div>
                {editDraft.accessCode && editDraft.accessCode !== managing.accessCode && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-[4px]">
                    Click Save Changes to activate this new code. The previous code ({managing.accessCode}) will stop working.
                  </p>
                )}
              </div>

              <label className="sm:col-span-2 space-y-1">
                <span className="font-medium text-[#2D3C34]">School Name</span>
                <input
                  value={editDraft.name || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Subscription Status</span>
                <select
                  value={editDraft.status || 'active'}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, status: e.target.value as SchoolStatus })
                  }
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="active">Active</option>
                  <option value="trial">Trial</option>
                  <option value="suspended">Suspended (Blocks Login)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Plan</span>
                <select
                  value={editDraft.plan || 'standard'}
                  onChange={(e) => {
                    const p = e.target.value as SchoolPlan;
                    setEditDraft({
                      ...editDraft,
                      plan: p,
                      maxStudents: PLAN_QUOTAS[p].maxStudents,
                    });
                  }}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] bg-white"
                >
                  <option value="starter">Starter (500)</option>
                  <option value="standard">Standard (1,500)</option>
                  <option value="enterprise">Enterprise (3,500)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Admin Email</span>
                <input
                  type="email"
                  value={editDraft.adminEmail || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, adminEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#2D3C34]">Primary Brand Colour</span>
                <input
                  type="color"
                  value={editDraft.primaryColor || '#134229'}
                  onChange={(e) => setEditDraft({ ...editDraft, primaryColor: e.target.value })}
                  className="w-full h-9 px-1 py-0.5 border border-[#CED7D1] rounded-[4px] bg-white cursor-pointer"
                />
              </label>
            </div>

            {/* Database Administration */}
            <div className="pt-4 border-t border-[#E7EDE9] space-y-2.5">
              <p className="font-semibold text-[#14221B] flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#134229]" />
                Isolated Database Operations
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onBackupSchoolDb(managing.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#CED7D1] rounded-[3px] text-[#2D3C34] hover:bg-[#F4F7F5] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON Backup
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#CED7D1] rounded-[3px] text-[#2D3C34] hover:bg-[#F4F7F5] cursor-pointer">
                  <span>Restore JSON</span>
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleRestoreFile}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    onResetSchoolDb(managing.id);
                    setFeedback(`Reset database for ${managing.name} to default seed.`);
                    setMetricsTick((v) => v + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#CED7D1] rounded-[3px] text-[#2D3C34] hover:bg-[#F4F7F5] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset Seed DB
                </button>
                {cloudUserEmail && (
                  <>
                    <button
                      type="button"
                      disabled={Boolean(cloudBusy)}
                      onClick={() => onSyncSchoolToCloud(managing.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#134229] text-[#134229] rounded-[3px] hover:bg-[#EAF2EC] cursor-pointer disabled:opacity-50"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      {cloudBusy === managing.id ? 'Syncing...' : 'Push to Firestore'}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(cloudBusy)}
                      onClick={async () => {
                        await onPullSchoolFromCloud(managing.id);
                        setMetricsTick((v) => v + 1);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#CED7D1] text-[#2D3C34] rounded-[3px] hover:bg-[#F4F7F5] cursor-pointer disabled:opacity-50"
                    >
                      <CloudDownload className="w-3.5 h-3.5" />
                      Pull from Firestore
                    </button>
                  </>
                )}
              </div>

              {tenants.length > 1 && (
                <div className="pt-2">
                  {confirmDelete ? (
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-red-50 border border-red-200 rounded-[4px]">
                      <span className="text-red-800">
                        Permanently drop database for {managing.code}?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-2 py-1 text-[#4B5B52] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSchool(managing.id);
                            setFeedback(`Deleted ${managing.name} and dropped its database.`);
                            setManaging(null);
                          }}
                          className="px-2.5 py-1 bg-red-600 text-white font-semibold rounded-[3px] cursor-pointer"
                        >
                          Delete School
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 text-red-700 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete school &amp; drop isolated database
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E7EDE9]">
              <button
                type="button"
                onClick={() => setManaging(null)}
                className="px-4 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
