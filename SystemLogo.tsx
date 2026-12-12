import React, { useState } from 'react';
import systemLogoImg from '../assets/images/degraft_system_logo_1796979079057.jpg';

interface SystemLogoProps {
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'xl';
  ring?: 'none' | 'light' | 'dark';
  alt?: string;
}

const RADIUS_CLASS: Record<NonNullable<SystemLogoProps['rounded']>, string> = {
  sm: 'rounded-[6px]',
  md: 'rounded-[8px]',
  lg: 'rounded-[12px]',
  xl: 'rounded-[16px]',
};

const RING_CLASS: Record<NonNullable<SystemLogoProps['ring']>, string> = {
  none: '',
  light: 'ring-1 ring-[#12442B]/15',
  dark: 'ring-1 ring-white/25',
};

export const SystemLogo: React.FC<SystemLogoProps> = ({
  className = 'w-9 h-9',
  rounded = 'md',
  ring = 'dark',
  alt = 'De-graft Technologies logo',
}) => {
  const [fallback, setFallback] = useState(false);

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden bg-[#12442B] shrink-0 ${RADIUS_CLASS[rounded]} ${RING_CLASS[ring]} ${className}`}
    >
      <img
        src={fallback ? '/icon.svg' : systemLogoImg}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFallback(true)}
        className={`w-full h-full object-cover ${fallback ? '' : 'scale-[1.18]'}`}
      />
    </span>
  );
};
