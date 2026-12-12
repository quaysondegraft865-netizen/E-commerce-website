import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import heroCampusImg from '../assets/images/ghana_shs_campus_hero_1796976667808.jpg';
import { AppFooter } from './AppFooter';
import { PWAInstallButton } from './PWAInstallButton';
import { SystemLogo } from './SystemLogo';

interface LandingPageProps {
  onOpenPortal: () => void;
  onOpenSuperadmin?: () => void;
  onGoBack?: () => void;
  backLabel?: string;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenPortal,
  onOpenSuperadmin,
  onGoBack,
  backLabel = 'Back',
}) => {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="min-h-dvh w-full flex flex-col bg-[#0C2217] text-white overflow-x-clip">
      <section className="relative flex-1 flex flex-col justify-between overflow-hidden">
        {/* Full-bleed Campus Photograph */}
        {!heroImgError ? (
          <img
            src={heroCampusImg}
            alt="Senior High School students walking across a sunlit campus courtyard"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#164A2E] via-[#0F311F] to-[#081A10]"
            aria-hidden="true"
          />
        )}

        {/* Directional Editorial Scrim for Contrast */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#091D13]/92 via-[#0C2719]/76 to-[#091D13]/38"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#081910]/70 via-transparent to-[#081910]/45"
          aria-hidden="true"
        />

        {/* Minimal Top Wordmark Bar */}
        <header className="relative z-10 safe-top w-full">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-10 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <SystemLogo className="w-8 h-8 sm:w-10 sm:h-10 shadow-xs shrink-0" rounded="md" ring="dark" />
            <span className="font-display font-bold text-[15px] sm:text-[20px] tracking-tight text-white truncate">
              De-graft Technologies
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="hero" />
            {onOpenSuperadmin && (
              <button
                type="button"
                onClick={onOpenSuperadmin}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-white/90 hover:text-white bg-white/10 hover:bg-white/18 border border-white/20 rounded-[6px] backdrop-blur-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#E8CA43] shrink-0" />
                <span>
                  Superadmin<span className="hidden sm:inline"> Console</span>
                </span>
              </button>
            )}
            {onGoBack && (
              <button
                type="button"
                onClick={onGoBack}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-white/95 bg-white/10 hover:bg-white/18 border border-white/20 rounded-[6px] backdrop-blur-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>{backLabel}</span>
              </button>
            )}
          </div>
          </div>
        </header>

        {/* Focused Editorial Hero */}
        <main className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-10 py-8 sm:py-14 lg:py-16 my-auto">
          <div className="max-w-[600px] space-y-4 sm:space-y-6">
            <p className="text-[12px] sm:text-[13px] font-medium tracking-[0.04em] text-[#E8CA43]">
              Senior High School Platform
              <span className="mx-2 text-white/40" aria-hidden="true">·</span>
              <span className="text-white/80 font-normal">WAEC A1–F9 Aligned</span>
            </p>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.06]"
              style={{
                fontSize: 'clamp(2rem, 4.8vw, 4rem)',
                textWrap: 'balance',
              }}
            >
              Every school, its own dedicated portal.
            </h1>

            <p className="text-[14.5px] sm:text-[16.5px] leading-[1.6] text-white/80 max-w-[46ch]">
              Isolated school databases, custom branding, WAEC grading, and daily campus
              administration in one calm workspace.
            </p>

            <div className="pt-2 sm:pt-3">
              <button
                type="button"
                onClick={onOpenPortal}
                className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3 sm:py-3.5 text-[14.5px] sm:text-[15px] font-semibold text-[#0E291B] bg-white hover:bg-[#EEF3F0] rounded-[6px] transition-colors cursor-pointer whitespace-nowrap shadow-sm focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#E8CA43]"
              >
                <span>Go to Portal</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </main>

        <div className="relative z-10 h-3 sm:h-6" aria-hidden="true" />
      </section>

      <AppFooter
        schoolName="De-graft Technologies"
        className="bg-[#F6F8F7] border-t border-[#DCE3DF] safe-bottom"
      />
    </div>
  );
};
