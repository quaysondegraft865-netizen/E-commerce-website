import React from 'react';

interface TtuCrestProps {
  className?: string;
  variant?: 'light' | 'dark';
}

export const TtuCrest: React.FC<TtuCrestProps> = ({
  className = 'w-11 h-11',
  variant = 'light',
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-[8px] flex items-center justify-center shrink-0 ${
        variant === 'dark'
          ? 'bg-[#FEFDF2] ring-2 ring-[#E8CA43] p-0.5 shadow-sm'
          : 'bg-white'
      } ${className}`}
    >
      <img
        src="/assets/aistudio/logo_e477c03a.jpg"
        alt="Nkroful Agric Technical SHS Crest"
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover object-center scale-[1.12] ${
          variant === 'light' ? 'mix-blend-multiply' : ''
        }`}
      />
    </div>
  );
};
