import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { SchoolTenant, StudentProfile } from '../types';
import {
  generateClassCoursePassword,
  generateStudentIndexNumber,
} from '../utils/credentials';
import { downloadCsv } from '../utils/csvExport';
import { STUDENT_PASSPORT_PHOTO } from '../data/seedData';

interface BulkStudentImportModalProps {
  school?: SchoolTenant;
  academicYear: string;
  existingIndexNumbers: string[];
  onAddStudent: (
    student: Omit<StudentProfile, 'updatedAt'>,
    password: string
  ) => Promise<void>;
  onClose: () => void;
}

interface ParsedImportRow {
  lineNumber: number;
  name: string;
  gender: 'MALE' | 'FEMALE';
  programme: string;
  level: 100 | 200 | 300;
  className: string;
  residency: 'boarding' | 'day';
  guardianName: string;
  guardianPhone: string;
  dob: string;
  indexNumber: string;
  error?: string;
}

interface ImportedCredentialReceipt {
  indexNumber: string;
  name: string;
  className: string;
  programme: string;
  temporaryPassword: string;
}

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_ROWS_PER_IMPORT = 300;

function parseCsvText(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"' && cleaned[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && cleaned[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function normalizeLevel(raw: string): 100 | 200 | 300 {
  const clean = raw.trim().toLowerCase();
  if (clean.includes('3') || clean === '300' || clean === 'shs3') return 300;
  if (clean.includes('2') || clean === '200' || clean === 'shs2') return 200;
  return 100;
}

export const BulkStudentImportModal: React.FC<BulkStudentImportModalProps> = ({
  school,
  academicYear,
  existingIndexNumbers,
  onAddStudent,
  onClose,
}) => {
  const [rows, setRows] = useState<ParsedImportRow[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [receipts, setReceipts] = useState<ImportedCredentialReceipt[] | null>(null);

  const schoolCode = (school?.code || 'NATS').toUpperCase();
  const primaryColor = school?.primaryColor || '#134229';

  const handleDownloadTemplate = () => {
    downloadCsv(
      `${schoolCode.toLowerCase()}-student-import-template.csv`,
      [
        'name',
        'gender',
        'programme',
        'level',
        'className',
        'residency',
        'guardianName',
        'guardianPhone',
        'dob',
      ],
      [
        [
          'MENSAH, KOFI AMANKWAH',
          'MALE',
          'GENERAL SCIENCE',
          'Form 1',
          '1 GENERAL SCIENCE',
          'boarding',
          'Mr. Samuel Mensah',
          '0244-110-220',
          '2010-04-12',
        ],
        [
          'BOATENG, AMA SERWAA',
          'FEMALE',
          'BUSINESS',
          'Form 1',
          '1 BUSINESS',
          'day',
          'Mrs. Grace Boateng',
          '0542-330-440',
          '2010-08-23',
        ],
      ]
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParseError(null);
    setReceipts(null);

    if (file.size > MAX_FILE_BYTES) {
      setParseError('CSV file must be 2 MB or smaller.');
      return;
    }

    try {
      const text = await file.text();
      const matrix = parseCsvText(text);
      if (matrix.length < 2) {
        setParseError('The CSV must include a header row and at least one student row.');
        return;
      }
      if (matrix.length - 1 > MAX_ROWS_PER_IMPORT) {
        setParseError(`Please import up to ${MAX_ROWS_PER_IMPORT} students per CSV batch.`);
        return;
      }

      const headers = matrix[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const col = (...candidates: string[]) =>
        headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

      const nameIdx = col('name', 'fullname', 'studentname');
      if (nameIdx === -1) {
        setParseError('Missing required "name" column in CSV header.');
        return;
      }
      const genderIdx = col('gender', 'sex');
      const progIdx = col('programme', 'program', 'course', 'learningarea');
      const levelIdx = col('level', 'form', 'year');
      const classIdx = col('classname', 'class');
      const resIdx = col('residency', 'status', 'boarding');
      const guardNameIdx = col('guardianname', 'guardian', 'parent');
      const guardPhoneIdx = col('guardianphone', 'phone', 'contact');
      const dobIdx = col('dob', 'dateofbirth', 'birthdate');

      const allocated = [...existingIndexNumbers];
      const parsed: ParsedImportRow[] = [];

      for (let i = 1; i < matrix.length; i += 1) {
        const line = matrix[i];
        const rawName = (line[nameIdx] || '').trim();
        const genderRaw = (genderIdx >= 0 ? line[genderIdx] : '').trim().toUpperCase();
        const gender: 'MALE' | 'FEMALE' = genderRaw.startsWith('F') ? 'FEMALE' : 'MALE';
        const programme = (
          (progIdx >= 0 ? line[progIdx] : '') || 'GENERAL SCIENCE'
        )
          .trim()
          .toUpperCase();
        const level = normalizeLevel(levelIdx >= 0 ? line[levelIdx] : '100');
        const formNum = Math.floor(level / 100);
        const className = (
          (classIdx >= 0 ? line[classIdx] : '') || `${formNum} ${programme}`
        ).trim();
        const resRaw = (resIdx >= 0 ? line[resIdx] : '').trim().toLowerCase();
        const residency: 'boarding' | 'day' = resRaw === 'day' ? 'day' : 'boarding';
        const guardianName = (guardNameIdx >= 0 ? line[guardNameIdx] : '').trim();
        const guardianPhone = (guardPhoneIdx >= 0 ? line[guardPhoneIdx] : '').trim();
        const dob = (dobIdx >= 0 ? line[dobIdx] : '').trim();

        let generated = generateStudentIndexNumber({
          programme,
          level,
          activeAcademicYear: academicYear,
          existingIndexNumbers: allocated,
        });
        if (schoolCode !== 'NATS' && generated.startsWith('NATS/')) {
          const suffixPrefix = `${schoolCode}/${generated.slice(5).replace(/\d+$/, '')}`;
          let seq = 1;
          for (const ex of allocated) {
            const up = ex.trim().toUpperCase();
            if (up.startsWith(suffixPrefix)) {
              const n = Number(up.slice(suffixPrefix.length));
              if (!Number.isNaN(n) && n >= seq) seq = n + 1;
            }
          }
          generated = `${suffixPrefix}${String(seq).padStart(3, '0')}`;
        }

        const error =
          rawName.length < 2
            ? 'Student name is required'
            : rawName.length > 100
            ? 'Name exceeds 100 characters'
            : undefined;

        if (!error) allocated.push(generated);

        parsed.push({
          lineNumber: i + 1,
          name: rawName.toUpperCase(),
          gender,
          programme,
          level,
          className,
          residency,
          guardianName,
          guardianPhone,
          dob,
          indexNumber: error ? '—' : generated,
          error,
        });
      }

      setFileName(file.name);
      setRows(parsed);
    } catch {
      setParseError('Could not read the selected CSV file.');
    }
  };

  const validRows = rows.filter((r) => !r.error);
  const invalidCount = rows.length - validRows.length;

  const handleImport = async () => {
    if (validRows.length === 0 || importing) return;
    setImporting(true);
    setProgress({ done: 0, total: validRows.length });
    const issued: ImportedCredentialReceipt[] = [];

    try {
      for (let i = 0; i < validRows.length; i += 1) {
        const row = validRows[i];
        const studentId = row.indexNumber.replace(/\//g, '-');
        const password = generateClassCoursePassword(row.indexNumber);
        const profile: Omit<StudentProfile, 'updatedAt'> = {
          studentId,
          ownerUid: `${(school?.id || 'nats').toLowerCase()}-stu-${studentId.toLowerCase()}`,
          indexNumber: row.indexNumber,
          name: row.name,
          gender: row.gender,
          certificate: 'WASSCE (SHS)',
          programme: row.programme,
          session: 'REGULAR',
          level: row.level,
          className: row.className,
          inSchool: true,
          residency: row.residency,
          guardianName: row.guardianName || undefined,
          guardianPhone: row.guardianPhone || undefined,
          dob: row.dob || undefined,
          track: 'Single',
          photoUrl: STUDENT_PASSPORT_PHOTO,
        };
        await onAddStudent(profile, password);
        issued.push({
          indexNumber: row.indexNumber,
          name: row.name,
          className: row.className,
          programme: row.programme,
          temporaryPassword: password,
        });
        setProgress({ done: i + 1, total: validRows.length });
      }
      setReceipts(issued);
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSlips = () => {
    if (!receipts) return;
    downloadCsv(
      `${schoolCode.toLowerCase()}-imported-student-logins.csv`,
      ['School Access Code', 'Index Number', 'Student Name', 'Class', 'Programme', 'Temporary Password'],
      receipts.map((r) => [
        school?.accessCode || '',
        r.indexNumber,
        r.name,
        r.className,
        r.programme,
        r.temporaryPassword,
      ])
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white border border-[#DFE6E1] rounded-[4px] shadow-xl my-6 overflow-hidden text-xs">
        <div className="px-6 py-4 border-b border-[#E7EDE9] flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#14221B] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" style={{ color: primaryColor }} />
              <span>Bulk Import Students (CSV)</span>
            </h2>
            <p className="text-[#56665D] mt-0.5">
              Upload a CSV roster to enroll up to {MAX_ROWS_PER_IMPORT} students into{' '}
              <strong>{school?.shortName || 'this school'}</strong> with auto-generated index numbers and hashed portal logins.
            </p>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={() => {
              setReceipts(null);
              onClose();
            }}
            className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer disabled:opacity-40"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {receipts ? (
            <div className="space-y-4">
              <div className="p-4 bg-[#EAF2EC] border border-[#C3D8C9] rounded-[4px] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#134229] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#134229] text-[13px]">
                    Imported {receipts.length} student{receipts.length === 1 ? '' : 's'} successfully
                  </p>
                  <p className="text-[#2D3C34] leading-relaxed">
                    Every account has been secured with a salted PBKDF2-SHA256 password hash. Download the one-time login slips CSV now before closing this window—passwords are not saved in plaintext.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSlips}
                  className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white rounded-[4px] cursor-pointer hover:opacity-95"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Download className="w-4 h-4" />
                  <span>Download One-Time Login Slips CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReceipts(null);
                    onClose();
                  }}
                  className="px-4 py-2 border border-[#CED7D1] rounded-[4px] text-[#2D3C34] hover:bg-[#F4F7F5] font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F6F8F7] border border-dashed border-[#B9C7BF] rounded-[4px]">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#14221B]">
                    {fileName ? `Loaded: ${fileName}` : 'Choose a CSV file to preview'}
                  </p>
                  <p className="text-[11px] text-[#56665D]">
                    Columns: name (required), gender, programme, level, className, residency, guardianName, guardianPhone, dob.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#CED7D1] hover:bg-[#EFF3F0] rounded-[4px] font-medium text-[#14221B] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Template CSV</span>
                  </button>
                  <label
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-white font-semibold rounded-[4px] cursor-pointer whitespace-nowrap hover:opacity-95"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select CSV</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleFileChange}
                      disabled={importing}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {parseError && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-[4px]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{parseError}</span>
                </div>
              )}

              {rows.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11.5px] text-[#4B5B52] font-mono-num">
                    <span className="font-semibold text-[#134229]">{validRows.length} valid</span>
                    {invalidCount > 0 && (
                      <>
                        {' '}·{' '}
                        <span className="font-semibold text-red-700">{invalidCount} skipped</span>
                      </>
                    )}{' '}
                    (showing first {Math.min(20, rows.length)} rows)
                  </p>
                  <div className="overflow-x-auto max-h-[260px] border border-[#DFE6E1] rounded-[4px]">
                    <table className="w-full text-[11.5px] text-left">
                      <thead className="bg-[#0F2419] text-white sticky top-0">
                        <tr>
                          <th className="py-2 px-3">Row</th>
                          <th className="py-2 px-3">Assigned Index</th>
                          <th className="py-2 px-3">Student Name</th>
                          <th className="py-2 px-3">Programme / Class</th>
                          <th className="py-2 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7EDE9]">
                        {rows.slice(0, 20).map((r) => (
                          <tr key={r.lineNumber} className={r.error ? 'bg-red-50/60' : ''}>
                            <td className="py-2 px-3 font-mono-num text-[#56665D]">
                              {r.lineNumber}
                            </td>
                            <td className="py-2 px-3 font-mono-num font-semibold text-[#14221B]">
                              {r.indexNumber}
                            </td>
                            <td className="py-2 px-3 font-medium">
                              {r.name || '—'} ({r.gender[0]})
                            </td>
                            <td className="py-2 px-3 text-[#4B5B52]">
                              {r.className} · {r.residency}
                            </td>
                            <td className="py-2 px-3">
                              {r.error ? (
                                <span className="text-red-700 font-medium">{r.error}</span>
                              ) : (
                                <span className="text-[#134229] font-medium">Ready</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {importing && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono-num text-[#3C4B43]">
                    <span>Enrolling students &amp; hashing credentials...</span>
                    <span>
                      {progress.done} / {progress.total}
                    </span>
                  </div>
                  <div className="h-2 bg-[#E7EDE9] rounded-[2px] overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                        backgroundColor: primaryColor,
                      }}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {!receipts && (
          <div className="px-6 py-3.5 bg-[#FAFBF9] border-t border-[#E7EDE9] flex justify-end gap-2">
            <button
              type="button"
              disabled={importing}
              onClick={onClose}
              className="px-4 py-2 border border-[#CED7D1] rounded-[4px] text-[#4B5B52] hover:bg-white cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={validRows.length === 0 || importing}
              onClick={() => void handleImport()}
              className="px-4 py-2 font-semibold text-white rounded-[4px] cursor-pointer hover:opacity-95 disabled:opacity-40"
              style={{ backgroundColor: primaryColor }}
            >
              {importing
                ? `Importing ${progress.done}/${progress.total}...`
                : `Import ${validRows.length} Student${validRows.length === 1 ? '' : 's'}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
