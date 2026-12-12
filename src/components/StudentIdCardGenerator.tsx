import React, { useMemo, useState } from 'react';
import {
  Check,
  CreditCard,
  Download,
  Printer,
  Search,
  Upload,
  Users,
} from 'lucide-react';
import {
  formatShsForm,
  getLevelsForSchoolType,
  isBasicSchoolType,
} from '../data/learningAreas';
import { STUDENT_PASSPORT_PHOTO } from '../data/seedData';
import { SHS_CLASS_NAMES } from '../data/shsClassesRoster';
import { PortalConfig, StudentProfile } from '../types';
import { processPassportPhotoUpload } from '../utils/imageUpload';
import {
  buildCardSerial,
  downloadStudentIdCardPng,
  IdCardMetadata,
  StudentIdCardBack,
  StudentIdCardFront,
} from './StudentIdCardPreview';

interface StudentIdCardGeneratorProps {
  students: StudentProfile[];
  portalConfig: PortalConfig;
  schoolType?: string;
  initialStudentId?: string | null;
  onUpdateStudentPhoto?: (studentId: string, photoUrl: string) => void;
  onNotify?: (message: string) => void;
}

export const StudentIdCardGenerator: React.FC<StudentIdCardGeneratorProps> = ({
  students,
  portalConfig,
  schoolType,
  initialStudentId,
  onUpdateStudentPhoto,
  onNotify,
}) => {
  const schoolLevels = useMemo(() => getLevelsForSchoolType(schoolType), [schoolType]);
  const classOptions = useMemo(() => {
    if (isBasicSchoolType(schoolType)) {
      return Array.from(
        new Set(students.map((s) => s.className).filter((c): c is string => Boolean(c)))
      ).sort();
    }
    const extra = students
      .map((s) => s.className)
      .filter((c): c is string => Boolean(c) && !SHS_CLASS_NAMES.includes(c!));
    return [...SHS_CLASS_NAMES, ...Array.from(new Set(extra))];
  }, [students, schoolType]);
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [formFilter, setFormFilter] = useState<number | 'all' | 'alumni'>('all');

  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => {
    if (initialStudentId && students.some((s) => s.studentId === initialStudentId)) {
      return initialStudentId;
    }
    return students[0]?.studentId || '';
  });

  // Card issuance settings
  const [issueDate, setIssueDate] = useState(() => {
    const d = new Date();
    return `${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
  });
  const [validUntil, setValidUntil] = useState('Aug 2027');
  const [boardingStatus, setBoardingStatus] = useState(
    'Nkroful Campus · Western Region'
  );
  const [registrarContact, setRegistrarContact] = useState('+233 (0) 31 209 4120');
  const [includeBackOnPng, setIncludeBackOnPng] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [issuedCount, setIssuedCount] = useState(0);

  // Batch selection
  const [batchSelectedIds, setBatchSelectedIds] = useState<string[]>([]);
  const [batchIncludeBack, setBatchIncludeBack] = useState(false);

  React.useEffect(() => {
    if (initialStudentId && students.some((s) => s.studentId === initialStudentId)) {
      setSelectedStudentId(initialStudentId);
      setMode('single');
    }
  }, [initialStudentId, students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      const matchesClass = classFilter === 'all' || s.className === classFilter;
      const matchesForm =
        formFilter === 'all'
          ? true
          : formFilter === 'alumni'
          ? Boolean(s.isAlumni || !s.inSchool)
          : s.level === formFilter && !s.isAlumni && s.inSchool;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.indexNumber.toLowerCase().includes(q) ||
        s.programme.toLowerCase().includes(q) ||
        (s.className || '').toLowerCase().includes(q);
      return matchesClass && matchesForm && matchesQuery;
    });
  }, [students, classFilter, formFilter, searchQuery]);

  const activeStudent = useMemo(
    () =>
      students.find((s) => s.studentId === selectedStudentId) ||
      filteredStudents[0] ||
      students[0],
    [students, selectedStudentId, filteredStudents]
  );

  const meta: IdCardMetadata = {
    academicYear: portalConfig.activeAcademicYear,
    issueDate,
    validUntil,
    boardingStatus,
    registrarContact,
  };

  const batchStudents = useMemo(() => {
    if (batchSelectedIds.length > 0) {
      const idSet = new Set(batchSelectedIds);
      return filteredStudents.filter((s) => idSet.has(s.studentId));
    }
    return filteredStudents.slice(0, 12);
  }, [filteredStudents, batchSelectedIds]);

  const handleDownloadSinglePng = async () => {
    if (!activeStudent) return;
    setExporting(true);
    try {
      await downloadStudentIdCardPng({
        student: activeStudent,
        meta,
        includeBack: includeBackOnPng,
      });
      setIssuedCount((c) => c + 1);
      onNotify?.(
        `Generated & downloaded ID Card PNG for ${activeStudent.name} (${activeStudent.indexNumber}).`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleBatchDownloadPngs = async () => {
    if (batchStudents.length === 0) return;
    setExporting(true);
    try {
      const toDownload = batchStudents.slice(0, 6);
      for (const s of toDownload) {
        await downloadStudentIdCardPng({
          student: s,
          meta,
          includeBack: batchIncludeBack,
        });
      }
      setIssuedCount((c) => c + toDownload.length);
      onNotify?.(
        `Exported ${toDownload.length} student ID card PNG file(s). Use Print Batch Sheet for full-class A4 printing.`
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeStudent || !onUpdateStudentPhoto) return;
    setUploadingPhoto(true);
    try {
      const result = await processPassportPhotoUpload(file);
      if (!result.ok) {
        onNotify?.(result.error);
        return;
      }
      onUpdateStudentPhoto(activeStudent.studentId, result.dataUrl);
      onNotify?.(`Updated passport photo for ${activeStudent.name}.`);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const toggleBatchStudent = (studentId: string) => {
    setBatchSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const selectAllFiltered = () => {
    setBatchSelectedIds(filteredStudents.map((s) => s.studentId));
  };

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums no-print">
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex items-center gap-3.5">
          <CreditCard className="w-7 h-7 text-[#134229] stroke-[1.6] shrink-0" />
          <div>
            <p className="text-xs text-[#64748B]">Eligible Student Profiles</p>
            <p className="text-xl font-display font-bold text-[#1E293B]">
              {students.length}
            </p>
          </div>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex items-center gap-3.5">
          <Users className="w-7 h-7 text-[#134229] stroke-[1.6] shrink-0" />
          <div>
            <p className="text-xs text-[#64748B]">Filtered Cohort Size</p>
            <p className="text-xl font-display font-bold text-[#1E293B]">
              {filteredStudents.length}
            </p>
          </div>
        </div>
        <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex items-center gap-3.5">
          <Check className="w-7 h-7 text-[#134229] stroke-[1.6] shrink-0" />
          <div>
            <p className="text-xs text-[#64748B]">Cards Exported This Session</p>
            <p className="text-xl font-display font-bold text-[#1E293B]">
              {issuedCount}
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switch & Filter Toolbar */}
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display font-semibold text-base text-[#1E293B]">
              Student ID Card Generator
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Generate official CR80 front-and-back NATS ID cards with verification QR, barcode, and print sheets.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 bg-[#EFF3F0] p-1 rounded-[4px]">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                mode === 'single'
                  ? 'bg-[#134229] text-white'
                  : 'text-[#4B5B52] hover:text-[#134229]'
              }`}
            >
              Single Card Studio
            </button>
            <button
              type="button"
              onClick={() => setMode('batch')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                mode === 'batch'
                  ? 'bg-[#134229] text-white'
                  : 'text-[#4B5B52] hover:text-[#134229]'
              }`}
            >
              Batch Class Sheet
            </button>
          </div>
        </div>

        {/* Search & Class / Form Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, index number, or class..."
              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-[4px] bg-white"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-[4px] bg-white"
          >
            <option value="all">All Classes ({students.length})</option>
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls} ({students.filter((s) => s.className === cls).length})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[4px] overflow-x-auto">
            {(['all', ...schoolLevels, 'alumni'] as const).map((lvl) => (
              <button
                key={String(lvl)}
                type="button"
                onClick={() => setFormFilter(lvl)}
                className={`px-2.5 py-1 text-xs font-medium rounded-[3px] cursor-pointer whitespace-nowrap ${
                  formFilter === lvl
                    ? 'bg-white text-[#134229] shadow-xs font-semibold'
                    : 'text-[#64748B]'
                }`}
              >
                {lvl === 'all'
                  ? 'All'
                  : lvl === 'alumni'
                  ? 'Alumni'
                  : formatShsForm(lvl)}
              </button>
            ))}
          </div>
        </div>

        {/* Card Metadata Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Issue Date
            </label>
            <input
              type="text"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-[4px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Valid Until / Expiry
            </label>
            <input
              type="text"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-[4px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Campus / House Label
            </label>
            <input
              type="text"
              value={boardingStatus}
              onChange={(e) => setBoardingStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-[4px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#56665D] mb-1">
              Registrar Contact Line
            </label>
            <input
              type="text"
              value={registrarContact}
              onChange={(e) => setRegistrarContact(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-[4px] font-mono-num"
            />
          </div>
        </div>
      </div>

      {/* SINGLE CARD STUDIO */}
      {mode === 'single' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Student Picker List */}
          <div className="xl:col-span-4 bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden no-print">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1E293B]">
                Select Student ({filteredStudents.length})
              </span>
              <span className="text-[11px] text-[#64748B]">Click to preview</span>
            </div>
            <div className="max-h-[440px] overflow-y-auto divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#64748B]">
                  No students match the current filter.
                </p>
              ) : (
                filteredStudents.slice(0, 80).map((s) => {
                  const selected = activeStudent?.studentId === s.studentId;
                  return (
                    <button
                      key={s.studentId}
                      type="button"
                      onClick={() => setSelectedStudentId(s.studentId)}
                      className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        selected ? 'bg-[#EAF2EC]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={s.photoUrl || STUDENT_PASSPORT_PHOTO}
                        alt={s.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-9 rounded-[3px] object-cover border border-[#CBD6CF] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#14221B] uppercase truncate">
                          {s.name}
                        </p>
                        <p className="text-[11px] text-[#56665D] font-mono-num truncate">
                          {s.indexNumber} · {s.className || formatShsForm(s.level)}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Live Front & Back Preview + Actions */}
          <div className="xl:col-span-8 bg-white border border-[#DFE6E1] rounded-[4px] p-5 space-y-5 print-container">
            {activeStudent ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 no-print">
                  <div>
                    <h3 className="font-display font-semibold text-sm text-[#1E293B] uppercase">
                      {activeStudent.name}
                    </h3>
                    <p className="text-xs text-[#56665D] font-mono-num">
                      {activeStudent.indexNumber} · Serial:{' '}
                      {buildCardSerial(activeStudent, portalConfig.activeAcademicYear)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {onUpdateStudentPhoto && (
                      <>
                        <label
                          htmlFor="admin-id-photo-upload"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F4F7F5] hover:bg-[#EAF2EC] text-[#134229] border border-[#CBD6CF] rounded-[4px] cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingPhoto ? 'Uploading...' : 'Change Passport'}
                          </span>
                        </label>
                        <input
                          id="admin-id-photo-upload"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoUpload}
                          className="sr-only"
                        />
                      </>
                    )}

                    <label className="inline-flex items-center gap-1.5 text-xs text-[#4B5B52] px-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeBackOnPng}
                        onChange={(e) => setIncludeBackOnPng(e.target.checked)}
                        className="accent-[#134229]"
                      />
                      <span>Include Back</span>
                    </label>

                    <button
                      type="button"
                      disabled={exporting}
                      onClick={handleDownloadSinglePng}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#EAF2EC] hover:bg-[#DAE9DF] text-[#134229] rounded-[4px] cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{exporting ? 'Rendering...' : 'Download PNG'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#134229] hover:bg-[#0D301D] text-white rounded-[4px] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print ID Card</span>
                    </button>
                  </div>
                </div>

                {/* Front & Back Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 place-items-center py-2">
                  <div className="w-full flex flex-col items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#56665D] no-print">
                      Front Side (CR80)
                    </span>
                    <StudentIdCardFront student={activeStudent} meta={meta} />
                  </div>
                  <div className="w-full flex flex-col items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#56665D] no-print">
                      Back Side (Verification &amp; Return)
                    </span>
                    <StudentIdCardBack student={activeStudent} meta={meta} />
                  </div>
                </div>
              </>
            ) : (
              <p className="py-12 text-center text-sm text-[#64748B]">
                Select a student to preview and generate their official ID card.
              </p>
            )}
          </div>
        </div>
      )}

      {/* BATCH CLASS ID SHEET */}
      {mode === 'batch' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5B52]">
              <span>
                Ready to print/export{' '}
                <strong className="text-[#134229]">{batchStudents.length}</strong>{' '}
                ID card(s){' '}
                {batchSelectedIds.length === 0 && filteredStudents.length > 12
                  ? '(showing first 12 — select specific students or Select All)'
                  : ''}
              </span>
              <button
                type="button"
                onClick={selectAllFiltered}
                className="px-2.5 py-1 bg-[#F4F7F5] hover:bg-[#EAF2EC] text-[#134229] font-semibold rounded-[3px] cursor-pointer"
              >
                Select All ({filteredStudents.length})
              </button>
              {batchSelectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBatchSelectedIds([])}
                  className="px-2.5 py-1 text-red-700 hover:bg-red-50 font-semibold rounded-[3px] cursor-pointer"
                >
                  Clear Selection ({batchSelectedIds.length})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-[#4B5B52] px-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={batchIncludeBack}
                  onChange={(e) => setBatchIncludeBack(e.target.checked)}
                  className="accent-[#134229]"
                />
                <span>Include Backs</span>
              </label>

              <button
                type="button"
                disabled={exporting || batchStudents.length === 0}
                onClick={handleBatchDownloadPngs}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#EAF2EC] hover:bg-[#DAE9DF] text-[#134229] rounded-[4px] cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {exporting
                    ? 'Exporting...'
                    : `Download PNGs (${Math.min(batchStudents.length, 6)})`}
                </span>
              </button>

              <button
                type="button"
                disabled={batchStudents.length === 0}
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#134229] hover:bg-[#0D301D] text-white rounded-[4px] cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Batch Sheet ({batchStudents.length})</span>
              </button>
            </div>
          </div>

          {/* Selection Strip */}
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-3 no-print">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#56665D] mb-2">
              Roster Selection ({filteredStudents.length} matching students)
            </p>
            <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {filteredStudents.slice(0, 60).map((s) => {
                const checked = batchSelectedIds.includes(s.studentId);
                return (
                  <label
                    key={s.studentId}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] border text-xs cursor-pointer ${
                      checked
                        ? 'bg-[#EAF2EC] border-[#9EB8A7] text-[#134229] font-semibold'
                        : 'bg-white border-slate-200 text-[#334155] hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBatchStudent(s.studentId)}
                      className="accent-[#134229]"
                    />
                    <span className="truncate uppercase">{s.name}</span>
                    <span className="ml-auto font-mono-num text-[10.5px] text-[#56665D] shrink-0">
                      {s.indexNumber.split('/').slice(-2).join('/')}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Printable Batch Cards Grid */}
          <div className="bg-white border border-[#DFE6E1] rounded-[4px] p-5 print-container">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 place-items-center">
              {batchStudents.map((s) => (
                <div
                  key={s.studentId}
                  className="w-full flex flex-col items-center gap-3 break-inside-avoid"
                >
                  <StudentIdCardFront student={s} meta={meta} />
                  {batchIncludeBack && <StudentIdCardBack student={s} meta={meta} />}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
