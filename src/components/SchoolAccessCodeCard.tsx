import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { SchoolTenant } from '../types';
import {
  buildSchoolPortalShareUrl,
  generateSchoolAccessCode,
} from '../utils/tenantDatabase';

interface SchoolAccessCodeCardProps {
  school: SchoolTenant;
  existingCodes?: string[];
  onRotateCode: (newCode: string) => void;
}

function maskAccessCode(code: string): string {
  const parts = code.split('-');
  if (parts.length <= 1) return '••••-••••';
  return `${parts[0]}-${parts
    .slice(1)
    .map((segment) => '•'.repeat(segment.length))
    .join('-')}`;
}

export const SchoolAccessCodeCard: React.FC<SchoolAccessCodeCardProps> = ({
  school,
  existingCodes = [],
  onRotateCode,
}) => {
  const [revealed, setRevealed] = useState(true);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [copiedState, setCopiedState] = useState<'code' | 'link' | 'notice' | null>(null);
  const [rotatedNotice, setRotatedNotice] = useState(false);

  useEffect(() => {
    setConfirmRotate(false);
    setCopiedState(null);
    setRotatedNotice(false);
  }, [school.id]);

  const copyText = async (value: string, kind: 'code' | 'link' | 'notice') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedState(kind);
      window.setTimeout(() => {
        setCopiedState((current) => (current === kind ? null : current));
      }, 2200);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedState(kind);
        window.setTimeout(() => {
          setCopiedState((current) => (current === kind ? null : current));
        }, 2200);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleConfirmRotate = () => {
    const nextCode = generateSchoolAccessCode(school.code, [
      ...existingCodes,
      school.accessCode,
    ]);
    onRotateCode(nextCode);
    setRevealed(true);
    setConfirmRotate(false);
    setRotatedNotice(true);
  };

  const shareUrl = buildSchoolPortalShareUrl(school.accessCode);
  const noticeMessage = `${school.name} Portal Access\nPortal link: ${shareUrl}\nSchool Access Code: ${school.accessCode}\nOpen De-graft Technologies, select Go to Portal, enter this code, then sign in with your Index Number or Staff ID.`;
  const updatedLabel = school.accessCodeUpdatedAt
    ? school.accessCodeUpdatedAt.slice(0, 10)
    : school.updatedAt.slice(0, 10);

  return (
    <section className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-5">
      <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div>
          <h2 className="font-display font-semibold text-base text-[#1E293B] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#134229] shrink-0" />
            <span>School Portal Access Code</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Share this generated code with your students, teachers, and administrators so they can
            unlock and sign into <strong>{school.name}</strong>&apos;s dedicated portal.
          </p>
        </div>
        <span className="text-[11px] font-mono-num text-[#64748B] whitespace-nowrap shrink-0">
          Updated {updatedLabel}
        </span>
      </div>

      {rotatedNotice && (
        <p className="p-3 text-xs text-[#134229] bg-[#EAF2EC] border border-[#C6DBC9] rounded-[4px] flex items-center gap-2">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>
            New school access code generated. The previous code can no longer open this portal.
          </span>
        </p>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#F6F8F7] border border-[#DCE3DF] rounded-[4px] px-4 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <p
            className="font-mono-num font-bold text-xl sm:text-2xl tracking-[0.14em] text-[#102018] select-all truncate"
            aria-label="Active school portal access code"
          >
            {revealed ? school.accessCode : maskAccessCode(school.accessCode)}
          </p>
          <button
            type="button"
            onClick={() => setRevealed((prev) => !prev)}
            className="p-1.5 text-[#526259] hover:text-[#14221B] hover:bg-white rounded-[4px] border border-transparent hover:border-[#CED7D1] cursor-pointer shrink-0"
            aria-label={revealed ? 'Hide access code' : 'Show access code'}
            title={revealed ? 'Hide access code' : 'Show access code'}
          >
            {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
          <button
            type="button"
            onClick={() => void copyText(school.accessCode, 'code')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-white rounded-[4px] hover:opacity-92 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: school.primaryColor || '#134229' }}
          >
            {copiedState === 'code' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Code Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Code</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void copyText(shareUrl, 'link')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-medium text-[#14221B] bg-white border border-[#CED7D1] hover:bg-[#EFF3F0] rounded-[4px] cursor-pointer whitespace-nowrap"
          >
            {copiedState === 'link' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#134229]" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" />
                <span>Copy Direct Link</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void copyText(noticeMessage, 'notice')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-medium text-[#14221B] bg-white border border-[#CED7D1] hover:bg-[#EFF3F0] rounded-[4px] cursor-pointer whitespace-nowrap"
          >
            {copiedState === 'notice' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#134229]" />
                <span>Notice Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Copy Share Notice</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
        <p className="text-[#56665D]">
          Direct link opens your branded login screen automatically. Rotate this code anytime if it
          is shared outside your school.
        </p>

        {confirmRotate ? (
          <div className="flex items-center gap-2 shrink-0 bg-amber-50 border border-amber-200 px-3 py-2 rounded-[4px]">
            <span className="text-amber-900 font-medium">Invalidate current code?</span>
            <button
              type="button"
              onClick={() => setConfirmRotate(false)}
              className="px-2 py-1 text-[#4B5B52] hover:text-[#14221B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmRotate}
              className="px-2.5 py-1 bg-[#14221B] text-white font-semibold rounded-[3px] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              Confirm New Code
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setConfirmRotate(true);
              setRotatedNotice(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-medium text-[#2D3C34] border border-[#CED7D1] hover:bg-[#F4F7F5] rounded-[4px] cursor-pointer whitespace-nowrap self-start sm:self-auto shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Generate New Code</span>
          </button>
        )}
      </div>
    </section>
  );
};
