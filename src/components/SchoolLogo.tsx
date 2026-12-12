import React, { useEffect, useState } from 'react';
import { SchoolTenant } from '../types';

interface SchoolLogoProps {
  school?: Pick<
    SchoolTenant,
    'id' | 'code' | 'name' | 'shortName' | 'primaryColor' | 'accentColor' | 'logoUrl'
  >;
  className?: string;
  variant?: 'light' | 'dark';
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({
  school,
  className = 'w-11 h-11',
  variant = 'light',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const src =
    school?.logoUrl && school.logoUrl.trim().length > 0
      ? school.logoUrl
      : !school || school.id === 'nats'
      ? '/assets/aistudio/logo_e477c03a.jpg'
      : null;

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const primary = school?.primaryColor || '#134229';
  const accent = school?.accentColor || '#E8CA43';
  const label = school?.shortName || school?.name || 'School Crest';
  const monogram = (school?.code || 'SHS').slice(0, 4).toUpperCase();
  const isCustomUpload = Boolean(school?.logoUrl && school.logoUrl.trim().length > 0);

  if (src && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden rounded-[6px] flex items-center justify-center shrink-0 bg-white ${
          variant === 'dark' ? 'p-0.5 ring-1 ring-white/30' : 'border border-[#DCE3DF] p-0.5'
        } ${className}`}
        style={variant === 'dark' ? { boxShadow: `0 0 0 1.5px ${accent}` } : undefined}
      >
        <img
          src={src}
          alt={`${label} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full ${
            isCustomUpload ? 'object-contain' : 'object-cover scale-[1.08]'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-[6px] flex items-center justify-center shrink-0 font-display font-bold tracking-tight text-white select-none ${className}`}
      style={{
        backgroundColor: variant === 'dark' ? 'rgba(255,255,255,0.14)' : primary,
        border: `1.5px solid ${accent}`,
      }}
      aria-label={`${label} crest`}
    >
      <span className="text-[10px] sm:text-[11px] leading-none px-1 truncate">
        {monogram}
      </span>
    </div>
  );
};
