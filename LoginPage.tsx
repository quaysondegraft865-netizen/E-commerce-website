import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import heroCampusImg from '../assets/images/ghana_shs_campus_hero_1796976667808.jpg';
import { formatShsForm } from '../data/learningAreas';
import { PortalConfig, PortalMode, SchoolTenant, SupportMessage } from '../types';
import {
  generateClassCoursePassword,
  generateStudentIndexNumber,
  PROGRAMME_CATALOG,
} from '../utils/credentials';
import { processPassportPhotoUpload } from '../utils/imageUpload';
import {
  darkenHex,
  findTenantByAccessCode,
  SUPERADMIN_PROFILE,
} from '../utils/tenantDatabase';
import { AppFooter } from './AppFooter';
import { SchoolLogo } from './SchoolLogo';
import { SystemLogo } from './SystemLogo';

interface LoginPageProps {
  portalConfig: PortalConfig;
  existingIndexNumbers: string[];
  onSignIn: (
    identifier: string,
    password: string
  ) => Promise<void>;
  onCreateDemoStudent: (payload: {
    name: string;
    indexNumber: string;
    programme: string;
    level: number;
    password: string;
    photoUrl?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  signingIn: boolean;
  authError: string | null;
  onClearError?: () => void;
  school?: SchoolTenant;
  schools?: SchoolTenant[];
  initialPortal?: PortalMode;
  startWithSchoolCode?: boolean;
  isSuperadminAuthenticated?: boolean;
  onSelectSchool?: (schoolId: string) => void;
  onBackToLanding?: () => void;
  onOpenSaasConsole?: () => void;
  onSubmitSupportMessage?: (
    payload: Omit<SupportMessage, 'id' | 'status' | 'createdAt'>
  ) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  portalConfig,
  existingIndexNumbers,
  onSignIn,
  onCreateDemoStudent,
  signingIn,
  authError,
  onClearError,
  school,
  schools = [],
  initialPortal = 'student',
  startWithSchoolCode = false,
  isSuperadminAuthenticated = false,
  onSelectSchool,
  onBackToLanding,
  onOpenSaasConsole,
  onSubmitSupportMessage,
}) => {
  const brandPrimary = school?.primaryColor || '#134229';
  const brandDark = darkenHex(brandPrimary, 0.66);
  const brandLight = darkenHex(brandPrimary, 1.12);
  const brandAccent = school?.accentColor || '#E8CA43';
  const schoolName = school?.name || 'Nkroful Agricultural Technical SHS';
  const schoolShort = school?.shortName || 'NKROFUL AGRIC TECHNICAL SHS';
  const schoolMotto = (school?.motto ?? 'Knowledge, Integrity, Service').trim();

  const credentialPresets: Record<PortalMode, { id: string; password: string }> = {
    student: {
      id: school?.defaultStudentId || 'NATS/APT1/25/001',
      password: '•••••••••',
    },
    teacher: {
      id: school?.defaultTeacherId || 'NATS/FAC/CS/014',
      password: '•••••••••',
    },
    admin: {
      id: school?.defaultAdminId || 'NATS/REG/ADM/001',
      password: '•••••••••',
    },
  };

  const [indexNumber, setIndexNumber] = useState(credentialPresets[initialPortal].id);
  const [password, setPassword] = useState(credentialPresets[initialPortal].password);

  useEffect(() => {
    setIndexNumber(credentialPresets[initialPortal].id);
    setPassword(credentialPresets[initialPortal].password);
    setCreatingDemo(false);
    setValidationError(null);
  }, [school?.id, initialPortal]);
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [enteringSchoolCode, setEnteringSchoolCode] = useState(startWithSchoolCode);
  const [hasUnlockedSchool, setHasUnlockedSchool] = useState(!startWithSchoolCode);
  const [schoolCodeInput, setSchoolCodeInput] = useState('');
  const [schoolCodeError, setSchoolCodeError] = useState<string | null>(null);
  const [campusImgError, setCampusImgError] = useState(false);

  // Compact Support Dialog state
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportName, setSupportName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportSchool, setSupportSchool] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportError, setSupportError] = useState<string | null>(null);
  const [supportSent, setSupportSent] = useState(false);

  useEffect(() => {
    setEnteringSchoolCode(startWithSchoolCode);
    setHasUnlockedSchool(!startWithSchoolCode);
  }, [startWithSchoolCode]);

  const handleSwitchByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = schoolCodeInput.trim();
    if (!trimmed) {
      setSchoolCodeError('Enter your school access code to continue to your login portal.');
      return;
    }
    if (onOpenSaasConsole && trimmed.toUpperCase() === SUPERADMIN_PROFILE.staffId) {
      setSchoolCodeError(null);
      setSchoolCodeInput('');
      onClearError?.();
      onOpenSaasConsole();
      return;
    }
    const matched = findTenantByAccessCode(schools, trimmed);
    if (!matched) {
      setSchoolCodeError(
        'No school matches that access code. Check the code with your school administrator.'
      );
      return;
    }
    setSchoolCodeError(null);
    setSchoolCodeInput('');
    setHasUnlockedSchool(true);
    setEnteringSchoolCode(false);
    onClearError?.();
    onSelectSchool?.(matched.id);
  };

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = supportEmail.trim();
    if (!supportName.trim() || !email || !supportSubject.trim() || !supportMessage.trim()) {
      setSupportError('Please complete your name, email address, subject, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSupportError('Please enter a valid email address.');
      return;
    }
    onSubmitSupportMessage?.({
      senderName: supportName.trim(),
      senderEmail: email,
      schoolName: supportSchool.trim() || (hasUnlockedSchool ? schoolName : 'General Inquiry'),
      subject: supportSubject.trim(),
      message: supportMessage.trim(),
    });
    setSupportError(null);
    setSupportName('');
    setSupportEmail('');
    setSupportSchool('');
    setSupportSubject('');
    setSupportMessage('');
    setSupportSent(true);
  };

  // Create Demo Student Account state (Auto-generates index & password from Class + Course)
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [demoName, setDemoName] = useState('');
  const [demoProgramme, setDemoProgramme] = useState(
    PROGRAMME_CATALOG[0].programme
  );
  const [demoLevel, setDemoLevel] = useState(100);
  const [demoIndex, setDemoIndex] = useState(() =>
    generateStudentIndexNumber({
      programme: PROGRAMME_CATALOG[0].programme,
      level: 100,
      activeAcademicYear: portalConfig.activeAcademicYear,
      existingIndexNumbers,
    })
  );
  const [demoPassword, setDemoPassword] = useState(() =>
    generateClassCoursePassword(
      generateStudentIndexNumber({
        programme: PROGRAMME_CATALOG[0].programme,
        level: 100,
        activeAcademicYear: portalConfig.activeAcademicYear,
        existingIndexNumbers,
      })
    )
  );
  const [showDemoPassword, setShowDemoPassword] = useState(true);
  const [demoPhotoUrl, setDemoPhotoUrl] = useState<string | null>(null);
  const [uploadingDemoPhoto, setUploadingDemoPhoto] = useState(false);

  const handleDemoPhotoChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setValidationError(null);
    setUploadingDemoPhoto(true);
    try {
      const result = await processPassportPhotoUpload(file);
      if (!result.ok) {
        setValidationError(result.error);
        return;
      }
      setDemoPhotoUrl(result.dataUrl);
    } finally {
      setUploadingDemoPhoto(false);
    }
  };

  const regenerateDemoCredentials = (prog: string, lvl: number) => {
    const generatedIdx = generateStudentIndexNumber({
      programme: prog,
      level: lvl,
      activeAcademicYear: portalConfig.activeAcademicYear,
      existingIndexNumbers,
    });
    setDemoIndex(generatedIdx);
    setDemoPassword(generateClassCoursePassword(generatedIdx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredId = indexNumber.trim().toUpperCase();

    if (!enteredId) {
      setValidationError('Please enter your index number or staff ID.');
      return;
    }
    if (!password) {
      setValidationError('Please enter your password.');
      return;
    }

    setValidationError(null);
    await onSignIn(enteredId, password);
  };

  const handleCreateDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoName.trim() || !demoIndex.trim() || !demoPassword) {
      setValidationError(
        'Please enter your full name and ensure an index number and password are generated.'
      );
      return;
    }
    const res = await onCreateDemoStudent({
      name: demoName.trim().toUpperCase(),
      indexNumber: demoIndex.trim().toUpperCase(),
      programme: demoProgramme.trim().toUpperCase(),
      level: Number(demoLevel),
      password: demoPassword,
      photoUrl: demoPhotoUrl || undefined,
    });
    if (!res.ok) {
      setValidationError(res.error || 'Could not create demo account.');
      return;
    }
    setValidationError(null);
  };

  const portalTitle = 'School Portal';
  const portalNote =
    'Sign in with your index number or staff ID to be routed directly to your assigned workspace.';

  const loginPortraitPhoto =
    '/assets/aistudio/Young_Scholars__Graduation_Portrait_7e4bc85b.png';
  const [harmonizedPortraitUrl, setHarmonizedPortraitUrl] =
    useState<string>(loginPortraitPhoto);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx || canvas.width === 0 || canvas.height === 0) return;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          if (b > r + 10 && b > g + 4) {
            const minRG = Math.min(r, g);
            const blueDiff = b - Math.max(r, g * 0.94);
            const satFactor = Math.min(1, Math.max(0, (b - minRG) / 70));
            const strength = Math.min(1, Math.max(0, (blueDiff / 58) * satFactor));

            if (strength > 0.01) {
              const lum = Math.max(
                0.2126 * r + 0.7152 * g + 0.0722 * b,
                b * 0.34
              );
              const hex = brandPrimary.replace('#', '');
              const pR = parseInt(hex.slice(0, 2) || '13', 16);
              const pG = parseInt(hex.slice(2, 4) || '42', 16);
              const pB = parseInt(hex.slice(4, 6) || '29', 16);
              const pLum = Math.max(18, 0.2126 * pR + 0.7152 * pG + 0.0722 * pB);
              const targetR = Math.min(255, Math.max(0, lum * (pR / pLum) * 0.96));
              const targetG = Math.min(255, Math.max(0, lum * (pG / pLum) * 0.98));
              const targetB = Math.min(255, Math.max(0, lum * (pB / pLum) * 0.96));

              data[i] = Math.round(r * (1 - strength) + targetR * strength);
              data[i + 1] = Math.round(g * (1 - strength) + targetG * strength);
              data[i + 2] = Math.round(b * (1 - strength) + targetB * strength);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        if (active) {
          setHarmonizedPortraitUrl(canvas.toDataURL('image/png'));
        }
      } catch {
        // Keep original asset if canvas processing is unavailable
      }
    };
    img.src = loginPortraitPhoto;
    return () => {
      active = false;
    };
  }, [loginPortraitPhoto, brandPrimary]);

  const showGatewayPanel = enteringSchoolCode;
  const activePanelPrimary = showGatewayPanel ? '#134229' : brandPrimary;
  const activePanelDark = showGatewayPanel ? '#0B2818' : brandDark;
  const activePanelLight = showGatewayPanel ? '#1A5636' : brandLight;
  const activePanelAccent = showGatewayPanel ? '#E8CA43' : brandAccent;

  return (
    <div className="min-h-dvh lg:h-dvh w-full flex flex-col lg:flex-row bg-white overflow-x-clip lg:overflow-hidden">
      {/* Left Brand Panel */}
      <div
        className="relative lg:w-[44%] text-white flex flex-col justify-between overflow-hidden lg:h-full shrink-0"
        style={{
          background: `linear-gradient(135deg, ${activePanelLight} 0%, ${activePanelPrimary} 52%, ${activePanelDark} 100%)`,
        }}
      >
        {/* Subtle Gold Heritage Adinkra & Botanical Pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="nats-adinkra-pattern"
              width="120"
              height="120"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="30"
                cy="30"
                r="14"
                fill="none"
                stroke="#F2DC5D"
                strokeWidth="2.5"
              />
              <circle
                cx="30"
                cy="30"
                r="6"
                fill="none"
                stroke="#F2DC5D"
                strokeWidth="2"
              />
              <path
                d="M78 18 C92 18 98 30 88 40 C98 48 90 60 78 58 C66 60 60 48 68 40 C60 30 66 18 78 18 Z"
                fill="none"
                stroke="#F2DC5D"
                strokeWidth="2.2"
              />
              <rect
                x="18"
                y="76"
                width="26"
                height="26"
                rx="4"
                fill="none"
                stroke="#F2DC5D"
                strokeWidth="2.2"
              />
              <line
                x1="18"
                y1="89"
                x2="44"
                y2="89"
                stroke="#F2DC5D"
                strokeWidth="2"
              />
              <line
                x1="31"
                y1="76"
                x2="31"
                y2="102"
                stroke="#F2DC5D"
                strokeWidth="2"
              />
              <path
                d="M75 82 Q90 68 102 82 Q90 96 75 82 Z"
                fill="none"
                stroke="#F2DC5D"
                strokeWidth="2.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#nats-adinkra-pattern)" />
        </svg>

        {showGatewayPanel ? (
          <>
            <div className="relative z-10 safe-top">
              <div className="px-5 sm:px-9 lg:px-10 pt-5 pb-5 sm:pt-7 sm:pb-4 lg:pt-8">
                <div className="flex items-center gap-3 mb-4 sm:mb-6 lg:mb-7">
                  <SystemLogo className="w-9 h-9 sm:w-11 sm:h-11 shadow-xs shrink-0" rounded="md" ring="dark" />
                  <div className="min-w-0">
                    <span className="font-display font-bold text-[16px] sm:text-[19px] tracking-tight text-white block leading-tight truncate">
                      De-graft Technologies
                    </span>
                    <p className="text-[11px] sm:text-[11.5px] text-white/75 mt-0.5 truncate">
                      Multi-tenant SHS platform · WAEC A1–F9
                    </p>
                  </div>
                </div>

                <p
                  className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.22em] uppercase mb-1.5 sm:mb-2"
                  style={{ color: activePanelAccent }}
                >
                  SCHOOL GATEWAY
                </p>
                <h1
                  className="font-display font-bold text-[22px] sm:text-[30px] lg:text-[34px] leading-[1.1] text-white max-w-[18ch]"
                  style={{ textWrap: 'balance' }}
                >
                  Every school, its own database and branded portal.
                </h1>
                <p className="hidden sm:block mt-2.5 text-[13.5px] text-white/82 leading-[1.55] max-w-[40ch]">
                  Each institution keeps isolated records, its own school logo, and custom colours
                  managed by its admin and Superadmin{' '}
                  <span className="font-semibold text-white">{SUPERADMIN_PROFILE.name}</span>.
                </p>
              </div>
            </div>

            <div className="hidden md:flex relative z-10 mt-4 px-9 lg:px-10 pb-6 lg:pb-8 flex-col gap-3">
              <div className="relative w-full max-w-[400px] aspect-[16/10] max-h-[210px] lg:max-h-[240px] rounded-[10px] overflow-hidden border border-white/20 shadow-md bg-[#0D2E1D]">
                {!campusImgError ? (
                  <img
                    src={heroCampusImg}
                    alt="Students walking across a sunlit Senior High School campus courtyard"
                    referrerPolicy="no-referrer"
                    onError={() => setCampusImgError(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#164A2E] to-[#0B2618]" />
                )}
                <div
                  className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#081A10]/70 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <p className="absolute bottom-2.5 left-3.5 right-3.5 text-[11px] text-white/85">
                  Isolated databases · Automatic WAEC A1–F9 · Student ID cards
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="relative z-10 safe-top">
              <div className="px-5 sm:px-9 lg:px-10 pt-5 pb-5 sm:pt-7 sm:pb-4 lg:pt-8">
                <div className="flex items-center gap-3 mb-4 sm:mb-6 lg:mb-7">
                  <SystemLogo className="w-9 h-9 sm:w-11 sm:h-11 shadow-xs shrink-0" rounded="md" ring="dark" />
                  <div className="min-w-0">
                    <span className="font-display font-bold text-[16px] sm:text-[19px] tracking-tight text-white block leading-tight truncate">
                      De-graft Technologies
                    </span>
                    <p className="text-[11px] sm:text-[11.5px] text-white/75 mt-0.5 truncate">
                      School Management Platform
                    </p>
                  </div>
                </div>

                <p
                  className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.22em] uppercase mb-1.5"
                  style={{ color: brandAccent }}
                >
                  AKWAABA
                </p>
                <h1 className="font-display font-bold text-[24px] sm:text-[32px] lg:text-[36px] leading-[1.1] text-white">
                  {portalTitle}
                </h1>
                {schoolMotto && (
                  <p className="hidden sm:block mt-2 text-[14px] text-white/85 font-normal">
                    {schoolMotto}
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Graduation Portrait & Active Portal Context */}
            <div className="hidden md:flex relative z-10 mt-4 px-9 lg:px-10 pb-6 lg:pb-8 flex-col gap-3">
              <div>
                <p className="text-[11.5px] font-semibold text-[#F2DC5D] uppercase tracking-wider">
                  Unified Portal Access
                </p>
                <p className="text-xs text-[#DCE8E0] mt-1 max-w-[340px] leading-relaxed">
                  {portalNote}
                </p>
              </div>
              <div className="relative w-full max-w-[380px] aspect-[16/10] max-h-[200px] lg:max-h-[235px] rounded-[14px] overflow-hidden border border-white/20 shadow-md" style={{ backgroundColor: brandPrimary }}>
                <img
                  src={harmonizedPortraitUrl}
                  alt={`${schoolName} ${portalTitle}`}
                  className="w-full h-full object-cover object-top"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(to top, ${brandDark}88 0%, transparent 28%)`,
                  }}
                  aria-hidden="true"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Right White Sign-in Panel */}
      <div className="flex-1 flex flex-col justify-between min-w-0 lg:h-full lg:overflow-y-auto px-4 sm:px-10 lg:px-12 py-4 sm:py-6 bg-white">

        <div className="flex-1 flex items-center justify-center py-6">
          <div className="w-full max-w-[420px]">
            {enteringSchoolCode ? (
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#134229] mb-2">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>School Portal Login</span>
                </div>
                <h2 className="font-display font-bold text-[26px] text-[#14221B] tracking-tight">
                  Enter your school access code
                </h2>
                <p className="mt-1.5 text-[13.5px] text-[#56665D] leading-relaxed">
                  Enter your school&apos;s generated access code to open its dedicated student,
                  teacher, or administration portal.
                </p>

                <form onSubmit={handleSwitchByCode} noValidate className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="login-school-access-code"
                      className="block text-[13px] font-medium text-[#2A3B32] mb-1.5"
                    >
                      School portal access code
                    </label>
                    <input
                      id="login-school-access-code"
                      type="text"
                      autoFocus
                      value={schoolCodeInput}
                      onChange={(e) => {
                        setSchoolCodeInput(e.target.value.toUpperCase());
                        if (schoolCodeError) setSchoolCodeError(null);
                      }}
                      placeholder="e.g. NATS-4K8P-9M2X"
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={24}
                      className="w-full px-4 py-3 text-[15px] font-mono-num font-semibold tracking-[0.1em] uppercase text-[#14221B] bg-[#F4F7F5] border-2 border-[#6E8076] rounded-[10px] placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-[#7A8A80] focus:outline-none focus:border-[#134229] transition-colors"
                    />
                  </div>

                  {schoolCodeError && (
                    <div
                      role="alert"
                      className="bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2.5 rounded-[8px] flex items-start gap-2 leading-relaxed"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{schoolCodeError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 bg-[#134229] hover:bg-[#0D301D] text-white text-[14.5px] font-semibold rounded-[8px] transition-colors cursor-pointer shadow-xs"
                  >
                    <span>Continue to Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {hasUnlockedSchool && school && (
                    <button
                      type="button"
                      onClick={() => {
                        setEnteringSchoolCode(false);
                        setSchoolCodeError(null);
                      }}
                      className="w-full py-2 text-xs font-medium text-[#4B5B52] hover:text-[#14221B] cursor-pointer"
                    >
                      Back to {school.code} Sign in
                    </button>
                  )}
                </form>

                <p className="mt-4 text-[12px] text-[#5C6D63] leading-relaxed">
                  Ask your school registrar or administrator if you do not have your school&apos;s
                  code. Once unlocked, sign in with your Index Number or Staff ID.
                </p>
              </div>
            ) : school?.status === 'suspended' ? (
              <div className="border border-red-200 bg-red-50 rounded-[4px] p-6 space-y-3 text-sm">
                <h2 className="font-display text-lg font-bold text-red-900">
                  School Portal Suspended
                </h2>
                <p className="text-xs text-red-800 leading-relaxed">
                  Access to <strong>{school.name}</strong> ({school.databaseNamespace}) is currently suspended by the platform administrator. Existing school records remain intact and isolated.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {onBackToLanding && (
                    <button
                      type="button"
                      onClick={onBackToLanding}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#14221B] bg-white border border-[#CED7D1] rounded-[4px] hover:bg-[#F4F7F5] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to landing page</span>
                    </button>
                  )}
                  {isSuperadminAuthenticated && onOpenSaasConsole && (
                    <button
                      type="button"
                      onClick={onOpenSaasConsole}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#14221B] rounded-[4px] cursor-pointer"
                    >
                      Return to SaaS Console
                    </button>
                  )}
                </div>
              </div>
            ) : (
            <>
            {/* Unlocked School Logo & Motto Header */}
            <div className="flex flex-col items-center text-center pb-4 mb-4 sm:mb-5 border-b border-[#E7EDE9]">
              <SchoolLogo
                school={school}
                variant="light"
                className="w-16 h-16 sm:w-[74px] sm:h-[74px] shadow-xs"
              />
              <h2 className="mt-2.5 sm:mt-3 font-display font-bold text-[18px] sm:text-[21px] leading-snug text-[#14221B] tracking-tight">
                {schoolName}
              </h2>
              {schoolMotto && (
                <p
                  className="mt-0.5 text-[12.5px] sm:text-[13px] italic font-medium"
                  style={{ color: brandPrimary }}
                >
                  &ldquo;{schoolMotto}&rdquo;
                </p>
              )}
              {(school?.town || school?.region) && (
                <p className="mt-0.5 text-[11px] text-[#5C6D63]">
                  {[school.town, school.region].filter(Boolean).join(', ')}
                </p>
              )}
            </div>
            {creatingDemo ? (
              <>
                <h2 className="font-display font-bold text-[26px] text-[#14221B] tracking-tight">
                  Create demo student
                </h2>
                <p className="mt-1.5 text-[13.5px] text-[#56665D]">
                  Select your class and course to auto-generate your index number and password.
                </p>

                <form
                  onSubmit={handleCreateDemoSubmit}
                  className="mt-5 space-y-4"
                >
                  {/* Student Passport Picture Upload */}
                  <div className="bg-[#F4F7F5] border border-[#CBD6CF] rounded-[10px] p-3 flex items-center gap-3.5">
                    <div className="w-[62px] h-[74px] rounded-[6px] border border-dashed border-[#6E8076] bg-white overflow-hidden flex items-center justify-center shrink-0">
                      {demoPhotoUrl ? (
                        <img
                          src={demoPhotoUrl}
                          alt="Uploaded passport preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-5 h-5 text-[#6E8076]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-semibold text-[#14221B]">
                        Passport Picture
                      </p>
                      <p className="text-[11px] text-[#56665D] mt-0.5 leading-snug">
                        Upload a clear JPG, PNG, or WebP passport photo (max 5 MB).
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="demo-student-passport"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#134229] hover:bg-[#0D301D] text-white text-[11.5px] font-semibold rounded-[6px] cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>
                            {uploadingDemoPhoto
                              ? 'Processing...'
                              : demoPhotoUrl
                              ? 'Change Photo'
                              : 'Upload Passport'}
                          </span>
                        </label>
                        <input
                          id="demo-student-passport"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleDemoPhotoChange}
                          className="sr-only"
                        />
                        {demoPhotoUrl && (
                          <button
                            type="button"
                            onClick={() => setDemoPhotoUrl(null)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-red-700 hover:bg-red-50 rounded-[6px] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="demo-student-name"
                      className="block text-[13px] font-medium text-[#2A3B32] mb-1"
                    >
                      Full name
                    </label>
                    <input
                      id="demo-student-name"
                      type="text"
                      required
                      value={demoName}
                      onChange={(e) => setDemoName(e.target.value)}
                      placeholder="MENSAH, KWAME"
                      className="w-full px-4 py-2.5 text-[14px] text-[#14221B] bg-[#F4F7F5] border border-[#CBD6CF] rounded-[10px] focus:outline-none focus:border-[#134229]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="demo-student-level"
                        className="block text-[13px] font-medium text-[#2A3B32] mb-1"
                      >
                        Class / Level
                      </label>
                      <select
                        id="demo-student-level"
                        value={demoLevel}
                        onChange={(e) => {
                          const nextLvl = Number(e.target.value);
                          setDemoLevel(nextLvl);
                          regenerateDemoCredentials(demoProgramme, nextLvl);
                        }}
                        className="w-full px-3.5 py-2.5 text-[14px] text-[#14221B] bg-[#F4F7F5] border border-[#CBD6CF] rounded-[10px] focus:outline-none focus:border-[#134229]"
                      >
                        {[100, 200, 300].map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {formatShsForm(lvl)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="demo-student-prog"
                        className="block text-[13px] font-medium text-[#2A3B32] mb-1"
                      >
                        Learning Area / Programme
                      </label>
                      <select
                        id="demo-student-prog"
                        value={demoProgramme}
                        onChange={(e) => {
                          const nextProg = e.target.value;
                          setDemoProgramme(nextProg);
                          regenerateDemoCredentials(nextProg, demoLevel);
                        }}
                        className="w-full px-3 py-2.5 text-[13px] text-[#14221B] bg-[#F4F7F5] border border-[#CBD6CF] rounded-[10px] focus:outline-none focus:border-[#134229]"
                      >
                        {PROGRAMME_CATALOG.map((item) => (
                          <option
                            key={`${item.courseCode}-${item.programme}`}
                            value={item.programme}
                          >
                            {item.classCode}/{item.courseCode} · {item.classLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="bg-[#F4F7F5] border border-[#CBD6CF] rounded-[10px] p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold uppercase tracking-wide text-[#134229]">
                        Auto-Generated Student Credentials (NATS)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          regenerateDemoCredentials(demoProgramme, demoLevel)
                        }
                        className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#134229] hover:underline cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Regenerate</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="demo-student-index"
                          className="block text-[12px] font-medium text-[#2A3B32] mb-1"
                        >
                          Index number
                        </label>
                        <input
                          id="demo-student-index"
                          type="text"
                          required
                          value={demoIndex}
                          onChange={(e) => setDemoIndex(e.target.value)}
                          className="w-full px-3 py-2 text-[13.5px] font-mono-num font-semibold text-[#14221B] bg-white border border-[#6E8076] rounded-[8px] focus:outline-none focus:border-[#134229]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="demo-student-pass"
                          className="block text-[12px] font-medium text-[#2A3B32] mb-1"
                        >
                          Generated password
                        </label>
                        <div className="relative">
                          <input
                            id="demo-student-pass"
                            type={showDemoPassword ? 'text' : 'password'}
                            required
                            value={demoPassword}
                            onChange={(e) => setDemoPassword(e.target.value)}
                            className="w-full px-3 py-2 pr-9 text-[13.5px] font-mono-num font-semibold text-[#14221B] bg-white border border-[#CBD6CF] rounded-[8px] focus:outline-none focus:border-[#134229]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowDemoPassword((v) => !v)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#56665D] hover:text-[#134229] cursor-pointer"
                            aria-label={
                              showDemoPassword ? 'Hide password' : 'Show password'
                            }
                          >
                            {showDemoPassword ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {(validationError || authError) && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2.5 rounded-[8px] flex items-start gap-2 leading-relaxed">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{validationError || authError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full py-3 px-4 bg-[#134229] hover:bg-[#0D301D] text-white text-[14.5px] font-semibold rounded-[10px] transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
                  >
                    {signingIn
                      ? 'Hashing Credentials...'
                      : 'Create Demo Account & Sign in'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCreatingDemo(false);
                      setValidationError(null);
                    }}
                    className="w-full py-2 text-xs font-medium text-[#4B5B52] hover:text-[#134229] cursor-pointer"
                  >
                    Back to Sign in
                  </button>
                </form>
              </>
            ) : (
              <>
                <h3 className="font-display font-bold text-[22px] text-[#14221B] tracking-tight">
                  Sign in
                </h3>
                <p className="mt-1 text-[13px] text-[#56665D]">
                  Enter your index number or staff ID and password.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                  <div>
                    <label
                      htmlFor="login-index-number"
                      className="block text-[13px] font-medium text-[#2A3B32] mb-1.5"
                    >
                      Index number or Staff ID
                    </label>
                    <input
                      id="login-index-number"
                      type="text"
                      value={indexNumber}
                      onChange={(e) => setIndexNumber(e.target.value)}
                      placeholder={credentialPresets.student.id}
                      className="w-full px-4 py-3 text-[14.5px] font-mono-num text-[#14221B] bg-[#F4F7F5] border-2 border-[#6E8076] rounded-[12px] focus:outline-none focus:border-[#134229] transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-[13px] font-medium text-[#2A3B32] mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full px-4 py-3 pr-11 text-[14.5px] text-[#14221B] bg-[#F4F7F5] border border-[#CBD6CF] rounded-[12px] focus:outline-none focus:border-[#134229] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#56665D] hover:text-[#134229] cursor-pointer"
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {(validationError || authError) && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2.5 rounded-[8px] flex items-start gap-2 leading-relaxed">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{validationError || authError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full py-3 px-4 hover:opacity-95 text-white text-[14.5px] font-semibold rounded-[10px] transition-opacity cursor-pointer disabled:opacity-60 shadow-xs"
                    style={{ backgroundColor: brandPrimary }}
                  >
                    {signingIn ? 'Verifying Credentials...' : 'Sign in'}
                  </button>

                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingDemo(true);
                        regenerateDemoCredentials(demoProgramme, demoLevel);
                        setValidationError(null);
                        onClearError?.();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
                      style={{ color: brandPrimary }}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Create new demo account</span>
                    </button>
                  </div>
                </form>
              </>
            )}
            </>
            )}
          </div>
        </div>

        <AppFooter
          schoolName={showGatewayPanel ? 'De-graft Technologies' : schoolName}
          namespace={showGatewayPanel ? undefined : school?.databaseNamespace}
          onContactSupport={
            onSubmitSupportMessage
              ? () => {
                  setSupportOpen(true);
                  setSupportSent(false);
                  setSupportError(null);
                }
              : undefined
          }
          compact
          className="mt-4 safe-bottom"
        />
      </div>

      {/* Support Message Modal (routes directly to Superadmin De-graft Quayson's inbox) */}
      {supportOpen && onSubmitSupportMessage && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSupportSubmit}
            noValidate
            className="w-full max-w-md bg-white border border-[#DFE6E1] rounded-[6px] p-6 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-start justify-between pb-3 border-b border-[#E7EDE9]">
              <div>
                <h2 className="font-display text-base font-bold text-[#14221B]">
                  Contact {SUPERADMIN_PROFILE.name}
                </h2>
                <p className="text-[#56665D] mt-0.5">
                  Send a portal, access code, or school onboarding request.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
                aria-label="Close support dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {supportSent ? (
              <div className="space-y-4 py-2">
                <div className="flex items-start gap-2.5 p-3.5 bg-[#EAF3ED] border border-[#BFD6C6] rounded-[6px] text-[#134229]">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>
                    Your message has been delivered to {SUPERADMIN_PROFILE.name}&apos;s Superadmin
                    inbox.
                  </span>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSupportOpen(false)}
                    className="px-4 py-2 font-semibold text-white bg-[#134229] rounded-[4px] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                {supportError && (
                  <p className="p-2.5 bg-red-50 border border-red-200 rounded-[4px] text-red-800">
                    {supportError}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-medium text-[#2A3A31] block">Your name</span>
                    <input
                      type="text"
                      value={supportName}
                      onChange={(e) => setSupportName(e.target.value)}
                      placeholder="Kwame Mensah"
                      className="w-full h-9 px-3 border border-[#CED7D1] rounded-[4px]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-[#2A3A31] block">Email address</span>
                    <input
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      placeholder="you@school.edu.gh"
                      className="w-full h-9 px-3 border border-[#CED7D1] rounded-[4px]"
                    />
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="font-medium text-[#2A3A31] block">School</span>
                  <input
                    type="text"
                    value={supportSchool}
                    onChange={(e) => setSupportSchool(e.target.value)}
                    placeholder="School name"
                    className="w-full h-9 px-3 border border-[#CED7D1] rounded-[4px]"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-[#2A3A31] block">Subject</span>
                  <input
                    type="text"
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="Access code or login help"
                    className="w-full h-9 px-3 border border-[#CED7D1] rounded-[4px]"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-medium text-[#2A3A31] block">Message</span>
                  <textarea
                    rows={3}
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder="Describe the issue..."
                    className="w-full px-3 py-2 border border-[#CED7D1] rounded-[4px] resize-y"
                  />
                </label>
                <div className="flex justify-end gap-2 pt-2 border-t border-[#E7EDE9]">
                  <button
                    type="button"
                    onClick={() => setSupportOpen(false)}
                    className="px-3.5 py-2 text-[#4B5B52] border border-[#CED7D1] rounded-[4px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 font-semibold text-white bg-[#134229] hover:bg-[#0D301D] rounded-[4px] cursor-pointer"
                  >
                    Send Message
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
