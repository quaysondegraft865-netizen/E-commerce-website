import React, { useEffect, useState } from 'react';
import {
  Download,
  Monitor,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { DevicePlatform, usePWAInstall } from '../hooks/usePWAInstall';
import { SystemLogo } from './SystemLogo';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'light' | 'dark';
  label?: string;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<PWAInstallButtonProps['variant']>, string> = {
  hero:
    'text-white/92 bg-white/10 hover:bg-white/18 border border-white/22 backdrop-blur-xs px-3.5 py-2 text-[13px] rounded-[6px]',
  light:
    'text-[#14221B] bg-[#F6F8F7] hover:bg-[#EAEFEA] border border-[#CED7D1] px-2.5 py-1.5 text-xs rounded-[6px]',
  dark:
    'text-white/95 bg-white/10 hover:bg-white/20 border border-white/18 px-3 py-1.5 text-xs rounded-[4px]',
};

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'light',
  label = 'Install App',
  className = '',
}) => {
  const { isInstallable, isInstalled, platform, isIOS, isSafari, install } =
    usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState<DevicePlatform>(platform);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    setSelectedTab(platform);
  }, [platform]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        const accepted = await install();
        if (!accepted) return;
      } finally {
        setInstalling(false);
      }
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installing}
        className={`inline-flex items-center gap-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{installing ? 'Installing...' : label}</span>
      </button>

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-end sm:items-center justify-center p-0 sm:p-4 safe-bottom"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full sm:max-w-[440px] bg-white text-[#14221B] border border-[#DCE3DF] rounded-t-[14px] sm:rounded-[8px] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with generated App Icon preview */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <SystemLogo
                  className="w-13 h-13 shadow-sm"
                  rounded="lg"
                  ring="light"
                />
                <div className="min-w-0">
                  <h2
                    id="pwa-install-title"
                    className="font-display font-bold text-[17px] text-[#102018] leading-snug"
                  >
                    Install De-graft Technologies
                  </h2>
                  <p className="text-[12.5px] text-[#526259] mt-0.5">
                    Add to your home screen for full-screen access and offline support.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close install guide"
                className="p-1.5 text-[#5D6E64] hover:text-[#14221B] hover:bg-[#F2F5F3] rounded-[6px] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Platform Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Choose your device"
              className="grid grid-cols-3 gap-1 p-1 bg-[#E9EFEA] rounded-[6px] text-[12.5px]"
            >
              {(
                [
                  { id: 'ios', label: 'iPhone / iPad', Icon: Tablet },
                  { id: 'android', label: 'Android', Icon: Smartphone },
                  { id: 'desktop', label: 'Desktop', Icon: Monitor },
                ] as const
              ).map(({ id, label: tabLabel, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selectedTab === id}
                  onClick={() => setSelectedTab(id)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-[4px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedTab === id
                      ? 'bg-white text-[#102018] shadow-2xs'
                      : 'text-[#4C5D53] hover:text-[#102018]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tabLabel}</span>
                </button>
              ))}
            </div>

            {/* Tailored Instructions */}
            {selectedTab === 'ios' && (
              <div className="space-y-3 text-[13.5px] text-[#2D3D34] leading-relaxed">
                {isIOS && !isSafari && (
                  <p className="text-[12.5px] bg-[#F4F7F5] border border-[#DCE3DF] rounded-[6px] px-3 py-2 text-[#134229]">
                    Open this page in <strong>Safari</strong> on your iPhone or iPad to add the
                    app icon to your Home Screen.
                  </p>
                )}
                <ol className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      1.
                    </span>
                    <span>
                      Tap the{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-[#102018]">
                        <Share className="w-3.5 h-3.5 text-[#134229]" />
                        Share
                      </span>{' '}
                      button in the Safari toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      2.
                    </span>
                    <span>
                      Scroll down and select{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-[#102018]">
                        <PlusSquare className="w-3.5 h-3.5 text-[#134229]" />
                        Add to Home Screen
                      </span>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      3.
                    </span>
                    <span>
                      Tap <strong>Add</strong> in the top corner to install{' '}
                      <strong>De-graft</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            {selectedTab === 'android' && (
              <div className="space-y-3 text-[13.5px] text-[#2D3D34] leading-relaxed">
                <ol className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      1.
                    </span>
                    <span>
                      Open this link in <strong>Chrome</strong>, <strong>Edge</strong>, or{' '}
                      <strong>Samsung Internet</strong> on your phone or tablet.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      2.
                    </span>
                    <span>
                      Tap the{' '}
                      <span className="inline-flex items-center gap-0.5 font-semibold text-[#102018]">
                        <MoreVertical className="w-3.5 h-3.5 text-[#134229]" />
                        Menu
                      </span>{' '}
                      button in the top-right corner of the browser.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      3.
                    </span>
                    <span>
                      Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>, then
                      confirm.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            {selectedTab === 'desktop' && (
              <div className="space-y-3 text-[13.5px] text-[#2D3D34] leading-relaxed">
                <ol className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      1.
                    </span>
                    <span>
                      In <strong>Chrome</strong> or <strong>Edge</strong>, click the{' '}
                      <strong>Install</strong> icon inside the right side of the address bar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      2.
                    </span>
                    <span>
                      In <strong>Safari on Mac</strong>, choose <strong>File → Add to Dock</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono-num text-xs font-semibold text-[#134229] mt-0.5 shrink-0">
                      3.
                    </span>
                    <span>
                      Launch <strong>De-graft Technologies</strong> directly from your Dock, Start
                      menu, or desktop in its own window.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <div className="pt-2 border-t border-[#E6ECE8] flex items-center justify-between gap-3">
              <span className="text-[11.5px] text-[#5D6E64]">
                Works on iOS, Android, iPad &amp; web
              </span>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#12442B] hover:bg-[#0C301E] rounded-[6px] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
