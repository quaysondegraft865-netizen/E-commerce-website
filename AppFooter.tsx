import React from 'react';
import { SUPERADMIN_PROFILE } from '../utils/tenantDatabase';

interface AppFooterProps {
  schoolName?: string;
  namespace?: string;
  onContactSupport?: () => void;
  onOpenSuperadmin?: () => void;
  compact?: boolean;
  className?: string;
}

export const AppFooter: React.FC<AppFooterProps> = ({
  schoolName,
  namespace,
  onContactSupport,
  onOpenSuperadmin,
  compact = false,
  className = '',
}) => {
  return (
    <footer
      className={`no-print border-t border-[#E2E8E4] text-[12px] text-[#526259] ${
        compact ? 'py-4 px-4' : 'py-6 px-5 sm:px-8'
      } ${className}`}
    >
      <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <p className="text-[#3C4C43]">
          Built by <span className="font-semibold text-[#14221B]">{SUPERADMIN_PROFILE.name}</span>
          <span className="mx-1.5 text-[#AEBBB3]" aria-hidden="true">·</span>
          Contact him if any problem:{' '}
          <a
            href={`mailto:${SUPERADMIN_PROFILE.email}?subject=School%20Portal%20Support%20Request`}
            className="font-medium text-[#134229] underline underline-offset-2 hover:text-[#0B2B1A]"
          >
            {SUPERADMIN_PROFILE.email}
          </a>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[#5E6E65]">
          {onContactSupport && (
            <button
              type="button"
              onClick={onContactSupport}
              className="hover:text-[#14221B] hover:underline cursor-pointer whitespace-nowrap"
            >
              Report a problem
            </button>
          )}
          {onOpenSuperadmin && (
            <button
              type="button"
              onClick={onOpenSuperadmin}
              className="hover:text-[#14221B] hover:underline cursor-pointer whitespace-nowrap"
            >
              Superadmin
            </button>
          )}
          <span className="whitespace-nowrap">
            © 2026 {schoolName || 'De-graft Technologies'}
          </span>
          {namespace && (
            <span className="font-mono-num text-[11px] text-[#6E7F75] whitespace-nowrap">
              {namespace}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
};
