import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Maximize2,
  Menu,
  Printer,
} from 'lucide-react';
import { LiaisonSubmission, StudentProfile, StudentRoute } from '../types';
import { STUDENT_PASSPORT_PHOTO } from '../data/seedData';
import { TtuCrest } from './TtuCrest';

interface LiaisonFormsProps {
  mode: 'attachment' | 'assumption';
  student: StudentProfile;
  userUid: string;
  submissions: LiaisonSubmission[];
  onSubmitLiaison: (
    submission: Omit<LiaisonSubmission, 'id' | 'createdAt' | 'updatedAt'>
  ) => void;
  onNavigate: (route: StudentRoute) => void;
  onToggleSidebar: () => void;
}

export const LiaisonForms: React.FC<LiaisonFormsProps> = ({
  mode,
  student,
  userUid,
  submissions,
  onSubmitLiaison,
  onNavigate,
  onToggleSidebar,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Form states (matching exact video fields and validation)
  const [companyName, setCompanyName] = useState('');
  const [townCity, setTownCity] = useState('');
  const [addressedTo, setAddressedTo] = useState('THE MANAGER');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyZone, setCompanyZone] = useState('Western Region(Takoradi Township)');
  const [exactLocation, setExactLocation] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorPhone, setSupervisorPhone] = useState('');
  const [commencementDate, setCommencementDate] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  // Validation checks matching video inline rules
  const isCompanyValid = companyName.trim().length >= 2;
  const isTownValid = townCity.trim().length >= 2;
  const isPhoneValid = /^\d{10}$/.test(companyPhone.trim());
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyEmail.trim());
  const isLocationValid = exactLocation.trim().length >= 2;
  const isAddressValid = companyAddress.trim().length >= 3;
  const isSupervisorValid = supervisorName.trim().length >= 2;
  const isSupervisorPhoneValid = /^\d{10}$/.test(supervisorPhone.trim());
  const isDateValid = commencementDate.trim().length >= 4;

  const isStep1Valid =
    mode === 'attachment'
      ? isCompanyValid && isTownValid && acceptedTerms
      : isCompanyValid &&
        isTownValid &&
        isPhoneValid &&
        isEmailValid &&
        isLocationValid &&
        isAddressValid &&
        isSupervisorValid &&
        isSupervisorPhoneValid &&
        isDateValid &&
        acceptedTerms;

  const handleNext = () => {
    const allFields = [
      'companyName',
      'townCity',
      'companyPhone',
      'companyEmail',
      'exactLocation',
      'companyAddress',
      'supervisorName',
      'supervisorPhone',
      'commencementDate',
      'acceptedTerms',
    ];
    const nextTouched: Record<string, boolean> = {};
    allFields.forEach((f) => (nextTouched[f] = true));
    setTouched(nextTouched);

    if (!isStep1Valid) return;
    setStep(2);
  };

  const handleSubmitForm = () => {
    if (!isStep1Valid) return;
    setSubmitting(true);
    onSubmitLiaison({
      studentId: student.studentId,
      studentUid: userUid,
      type: mode,
      companyName: companyName.trim(),
      townCity: townCity.trim(),
      addressedTo,
      ...(mode === 'assumption'
        ? {
            companyPhone: companyPhone.trim(),
            companyEmail: companyEmail.trim(),
            companyZone,
            exactLocation: exactLocation.trim(),
            companyAddress: companyAddress.trim(),
            supervisorName: supervisorName.trim(),
            supervisorPhone: supervisorPhone.trim(),
            commencementDate,
          }
        : {}),
      acceptedTerms: true,
      status: 'submitted',
      referenceNo: `NATS/LIA/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setSubmittedSuccess(true);
    setSubmitting(false);
  };

  const inputBorderClass = (valid: boolean, field: string) => {
    if (!touched[field] && !valid) return 'border-[#CBD5E1] focus:border-[#0EA5E9]';
    if (valid) return 'border-[#22C55E] focus:border-[#16A34A]';
    return 'border-[#EF4444] focus:border-[#DC2626]';
  };

  const latestSubmission = submissions.find((s) => s.type === mode);

  return (
    <div className="min-h-dvh w-full flex flex-col bg-[#F4F6F4] overflow-x-clip">
      {/* Top Navbar */}
      <header className="no-print bg-white border-b border-[#DFE6E1] px-4 sm:px-6 h-14 flex items-center justify-between gap-4 relative z-30">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 text-slate-600 hover:text-slate-900 rounded cursor-pointer"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="md:hidden text-xs font-semibold text-[#134229] hover:underline cursor-pointer"
          >
            &larr; Dashboard
          </button>

          <nav className="hidden md:flex items-center gap-5 text-[13px] font-medium text-[#334155]">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hover:text-[#134229] transition-colors cursor-pointer whitespace-nowrap"
            >
              Home
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'liaison' ? null : 'liaison')
                }
                className="flex items-center gap-1 text-[#134229] font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>Industrial Liaison</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openDropdown === 'liaison' && (
                <div className="absolute left-0 top-full mt-2 w-44 bg-white border border-slate-200 rounded shadow-md py-1 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      onNavigate('attachment-letter');
                    }}
                    className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-slate-50 cursor-pointer"
                  >
                    Attachment Letter
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      onNavigate('assumption-form');
                    }}
                    className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-slate-50 cursor-pointer"
                  >
                    Assumption Form
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('view-payments')}
              className="flex items-center gap-1 hover:text-[#134229] cursor-pointer whitespace-nowrap"
            >
              <span>Finance</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('check-results')}
              className="flex items-center gap-1 hover:text-[#134229] cursor-pointer whitespace-nowrap"
            >
              <span>Academics</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('check-status')}
              className="flex items-center gap-1 hover:text-[#134229] cursor-pointer whitespace-nowrap"
            >
              <span>My Account</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
          <div className="flex md:hidden items-center gap-1 bg-[#EFF3F0] p-0.5 rounded-[4px] text-[11px]">
            <button
              type="button"
              onClick={() => onNavigate('attachment-letter')}
              className={`px-2 py-1 rounded-[3px] font-medium cursor-pointer ${
                mode === 'attachment'
                  ? 'bg-[#134229] text-white'
                  : 'text-[#4B5B52]'
              }`}
            >
              Letter
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assumption-form')}
              className={`px-2 py-1 rounded-[3px] font-medium cursor-pointer ${
                mode === 'assumption'
                  ? 'bg-[#134229] text-white'
                  : 'text-[#4B5B52]'
              }`}
            >
              Assumption
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen?.().catch(() => {});
              } else {
                document.exitFullscreen?.().catch(() => {});
              }
            }}
            className="p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
            title="Fullscreen"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <div className="relative p-1 text-slate-600">
            <Bell className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 bg-[#EF4444] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              13
            </span>
          </div>
          <span className="hidden sm:inline text-[12px] font-semibold text-[#1E293B] font-mono-num">
            HI {student.indexNumber}
          </span>
          <img
            src={student.photoUrl || STUDENT_PASSPORT_PHOTO}
            alt={student.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-slate-300"
          />
        </div>
      </header>

      {/* Forest-green print action strip */}
      <div className="no-print bg-[#134229] text-white px-6 py-2 border-b-2 border-[#E8CA43] flex items-center justify-end">
        <button
          type="button"
          onClick={() => setShowPrintPreview((p) => !p)}
          className="inline-flex items-center gap-2 text-[12.5px] font-medium hover:text-[#F2DC5D] cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>
            {showPrintPreview ? 'Back to Form' : 'Are you done? Click to Print'}
          </span>
        </button>
      </div>

      {/* Main Container */}
      <div className="flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto">
        {showPrintPreview ? (
          <div className="bg-white border border-slate-200 rounded-[4px] p-8 sm:p-12 shadow-sm print-container max-w-3xl mx-auto">
            <div className="flex items-center justify-between border-b-2 border-[#134229] pb-4 mb-6">
              <div className="flex items-center gap-3">
                <TtuCrest className="w-14 h-14" />
                <div>
                  <h2 className="font-display font-bold text-lg text-[#134229]">
                    NKROFUL AGRIC TECHNICAL SHS
                  </h2>
                  <p className="text-xs text-slate-600 uppercase tracking-wider">
                    Industrial Liaison &amp; Career Placement Office
                  </p>
                </div>
              </div>
              <div className="text-right text-xs text-slate-600 font-mono-num">
                <p>Ref: {latestSubmission?.referenceNo || 'NATS/LIA/2026/DRAFT'}</p>
                <p>Date: {new Date().toLocaleDateString('en-GB')}</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-[#1E293B] leading-relaxed">
              <p className="font-semibold uppercase">
                {addressedTo},<br />
                {companyName || latestSubmission?.companyName || '[Company Name]'}
                <br />
                {townCity || latestSubmission?.townCity || '[Town / City]'}
              </p>
              <h3 className="font-bold underline uppercase pt-2">
                {mode === 'attachment'
                  ? 'REQUEST FOR INDUSTRIAL ATTACHMENT PLACEMENT'
                  : 'INDUSTRIAL ATTACHMENT ASSUMPTION OF DUTY FORM'}
              </h3>
              <p>
                We write to officially introduce <strong>{student.name}</strong> with
                Index Number <strong>{student.indexNumber}</strong>, a Level{' '}
                <strong>{student.level}</strong> student pursuing{' '}
                <strong>
                  {student.certificate} in {student.programme}
                </strong>{' '}
                at Nkroful Agric Technical SHS.
              </p>
              {mode === 'assumption' && (
                <div className="border border-slate-300 rounded p-4 bg-slate-50 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500">Company Zone:</span>{' '}
                    <strong>{companyZone}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Commencement Date:</span>{' '}
                    <strong>{commencementDate || latestSubmission?.commencementDate || '-'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Supervisor:</span>{' '}
                    <strong>{supervisorName || latestSubmission?.supervisorName || '-'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Supervisor Phone:</span>{' '}
                    <strong>{supervisorPhone || latestSubmission?.supervisorPhone || '-'}</strong>
                  </div>
                </div>
              )}
              <p>
                Any assistance extended to the student during this mandatory industrial
                training period will be deeply appreciated.
              </p>
              <div className="pt-8 flex justify-between items-end">
                <div>
                  <div className="w-40 border-b border-slate-400 mb-1" />
                  <p className="text-xs font-semibold">Industrial Liaison Officer</p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print px-4 py-2 bg-[#1890FF] text-white text-xs font-medium rounded hover:bg-[#096DD9] cursor-pointer"
                >
                  Print Official Document
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#E2E8F0] rounded-[4px] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            {/* Card Header */}
            <div className="px-6 py-4 border-b border-[#E2E8F0]">
              <h1 className="font-display font-medium text-[15px] text-[#334155]">
                {mode === 'attachment'
                  ? 'Industrial Liaison Attachment'
                  : 'Industrial Liaison Assumption of Duty form'}
              </h1>
            </div>

            {/* 2-Step Animated Stepper */}
            <div className="px-6 pt-6 pb-4">
              <div className="max-w-3xl mx-auto flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex flex-col items-center gap-2 cursor-pointer"
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white transition-colors ${
                      step === 1 ? 'bg-[#1890FF]' : 'bg-[#22C55E]'
                    }`}
                  >
                    {step > 1 ? <Check className="w-4 h-4" /> : '1'}
                  </div>
                  <span
                    className={`text-[12.5px] font-medium ${
                      step === 1 ? 'text-[#1E293B]' : 'text-[#64748B]'
                    }`}
                  >
                    Company Information
                  </span>
                </button>

                <div className="flex-1 h-[2px] bg-[#E2E8F0] mx-4 -mt-5">
                  <div
                    className={`h-full bg-[#1890FF] transition-all duration-300 ${
                      step === 2 ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (isStep1Valid) setStep(2);
                  }}
                  className="flex flex-col items-center gap-2 cursor-pointer"
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white transition-colors ${
                      step === 2 ? 'bg-[#1890FF]' : 'bg-[#64748B]'
                    }`}
                  >
                    2
                  </div>
                  <span
                    className={`text-[12.5px] font-medium ${
                      step === 2 ? 'text-[#1E293B]' : 'text-[#64748B]'
                    }`}
                  >
                    Terms of Agreement
                  </span>
                </button>
              </div>
            </div>

            {/* Form Body */}
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.16 }}
                  className="px-6 py-4 space-y-5"
                >
                  {mode === 'attachment' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[12.5px] font-medium text-[#334155] mb-1">
                            Company Name <span className="text-[#EF4444]">*</span>
                          </label>
                          <input
                            type="text"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            onBlur={() => markTouched('companyName')}
                            placeholder="e.g. Mindful Agricultural Servic"
                            className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none transition-colors ${inputBorderClass(
                              isCompanyValid,
                              'companyName'
                            )}`}
                          />
                          {touched.companyName && !isCompanyValid && (
                            <p className="mt-1 text-[11.5px] text-[#EF4444]">
                              Please provide company name
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[12.5px] font-medium text-[#334155] mb-1">
                            Town/City <span className="text-[#EF4444]">*</span>
                          </label>
                          <input
                            type="text"
                            value={townCity}
                            onChange={(e) => setTownCity(e.target.value)}
                            onBlur={() => markTouched('townCity')}
                            placeholder="e.g. Nkroful"
                            className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none transition-colors ${inputBorderClass(
                              isTownValid,
                              'townCity'
                            )}`}
                          />
                          {touched.townCity && !isTownValid && (
                            <p className="mt-1 text-[11.5px] text-[#EF4444]">
                              Town is required
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-[12.5px] font-medium text-[#334155] mb-1">
                            Letter Addressed To:
                          </label>
                          <select
                            value={addressedTo}
                            onChange={(e) => setAddressedTo(e.target.value)}
                            className="w-full px-3 py-2 text-[13px] border border-[#22C55E] rounded-[3px] bg-white focus:outline-none"
                          >
                            <option value="THE MANAGER">THE MANAGER</option>
                            <option value="THE HUMAN RESOURCE MANAGER">
                              THE HUMAN RESOURCE MANAGER
                            </option>
                            <option value="THE DIRECTOR">THE DIRECTOR</option>
                            <option value="THE CHIEF EXECUTIVE OFFICER">
                              THE CHIEF EXECUTIVE OFFICER
                            </option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Assumption Form 3-4 Column Grid matching 00:32-00:35 */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Name <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="text"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          onBlur={() => markTouched('companyName')}
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none ${inputBorderClass(
                            isCompanyValid,
                            'companyName'
                          )}`}
                        />
                        {touched.companyName && !isCompanyValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Please provide company name
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Phone No <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="tel"
                          value={companyPhone}
                          onChange={(e) => setCompanyPhone(e.target.value)}
                          onBlur={() => markTouched('companyPhone')}
                          placeholder="0242056168"
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none font-mono-num ${inputBorderClass(
                            isPhoneValid,
                            'companyPhone'
                          )}`}
                        />
                        {touched.companyPhone && !isPhoneValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Please enter a valid phone number of 10 digits
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Email Address <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="email"
                          value={companyEmail}
                          onChange={(e) => setCompanyEmail(e.target.value)}
                          onBlur={() => markTouched('companyEmail')}
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none ${inputBorderClass(
                            isEmailValid,
                            'companyEmail'
                          )}`}
                        />
                        {touched.companyEmail && !isEmailValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Please enter a valid email address
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Zone <span className="text-[#EF4444]">*</span>
                        </label>
                        <select
                          value={companyZone}
                          onChange={(e) => setCompanyZone(e.target.value)}
                          className="w-full px-3 py-2 text-[13px] border border-[#22C55E] rounded-[3px] bg-white focus:outline-none"
                        >
                          <option value="Western Region(Takoradi Township)">
                            Western Region(Takoradi Township)
                          </option>
                          <option value="Western Region(Outside Takoradi)">
                            Western Region(Outside Takoradi)
                          </option>
                          <option value="Greater Accra Region">
                            Greater Accra Region
                          </option>
                          <option value="Ashanti Region">Ashanti Region</option>
                          <option value="Central Region">Central Region</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Exact Location <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="text"
                          value={exactLocation}
                          onChange={(e) => setExactLocation(e.target.value)}
                          onBlur={() => markTouched('exactLocation')}
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none ${inputBorderClass(
                            isLocationValid,
                            'exactLocation'
                          )}`}
                        />
                        {touched.exactLocation && !isLocationValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Location is required
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Address <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="text"
                          value={companyAddress}
                          onChange={(e) => setCompanyAddress(e.target.value)}
                          onBlur={() => markTouched('companyAddress')}
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none ${inputBorderClass(
                            isAddressValid,
                            'companyAddress'
                          )}`}
                        />
                        {touched.companyAddress && !isAddressValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Home Address is required
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Supervisor <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="text"
                          value={supervisorName}
                          onChange={(e) => setSupervisorName(e.target.value)}
                          onBlur={() => markTouched('supervisorName')}
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none ${inputBorderClass(
                            isSupervisorValid,
                            'supervisorName'
                          )}`}
                        />
                        {touched.supervisorName && !isSupervisorValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Company supervisor is required
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Letter Addressed To:
                        </label>
                        <select
                          value={addressedTo}
                          onChange={(e) => setAddressedTo(e.target.value)}
                          className="w-full px-3 py-2 text-[13px] border border-[#22C55E] rounded-[3px] bg-white focus:outline-none"
                        >
                          <option value="THE MANAGER">THE MANAGER</option>
                          <option value="THE HUMAN RESOURCE MANAGER">
                            THE HUMAN RESOURCE MANAGER
                          </option>
                          <option value="THE DIRECTOR">THE DIRECTOR</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Company Town/city <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="text"
                          value={townCity}
                          onChange={(e) => setTownCity(e.target.value)}
                          onBlur={() => markTouched('townCity')}
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none ${inputBorderClass(
                            isTownValid,
                            'townCity'
                          )}`}
                        />
                        {touched.townCity && !isTownValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Company city is required
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Date of commencement <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="date"
                          value={commencementDate}
                          onChange={(e) => setCommencementDate(e.target.value)}
                          onBlur={() => markTouched('commencementDate')}
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none ${inputBorderClass(
                            isDateValid,
                            'commencementDate'
                          )}`}
                        />
                        {touched.commencementDate && !isDateValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Date of commencement is required
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#334155] mb-1">
                          Supervisor phone no <span className="text-[#EF4444]">*</span>
                        </label>
                        <input
                          type="tel"
                          value={supervisorPhone}
                          onChange={(e) => setSupervisorPhone(e.target.value)}
                          onBlur={() => markTouched('supervisorPhone')}
                          placeholder="0549865681"
                          className={`w-full px-3 py-2 text-[13px] border rounded-[3px] focus:outline-none font-mono-num ${inputBorderClass(
                            isSupervisorPhoneValid,
                            'supervisorPhone'
                          )}`}
                        />
                        {touched.supervisorPhone && !isSupervisorPhoneValid && (
                          <p className="mt-1 text-[11px] text-[#EF4444]">
                            Please enter a valid phone number of 10 digits
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Terms & Conditions */}
                  <div className="pt-2">
                    <p className="text-[12.5px] font-medium text-[#334155]">
                      Terms &amp; Conditions
                    </p>
                    <p className="text-[12.5px] text-[#475569] mt-0.5">
                      I agree that information provided on this form are genuine and valid.
                    </p>
                    <label className="inline-flex items-center gap-2 mt-2 cursor-pointer text-[12.5px] text-[#1E293B]">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => {
                          setAcceptedTerms(e.target.checked);
                          markTouched('acceptedTerms');
                        }}
                        className="w-4 h-4 accent-[#1890FF]"
                      />
                      <span>Accept Terms &amp; Conditions</span>
                    </label>
                    {touched.acceptedTerms && !acceptedTerms && (
                      <p className="mt-1 text-[11.5px] text-[#EF4444]">
                        You must accept Terms &amp; Conditions to continue.
                      </p>
                    )}
                  </div>

                  {/* Grey action bar with NEXT > button */}
                  <div className="bg-[#EEF1F5] -mx-6 px-6 py-3 flex justify-end mt-4">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1 px-4 py-1.5 text-[12.5px] font-semibold text-[#1E293B] hover:text-[#1890FF] transition-colors cursor-pointer"
                    >
                      <span>NEXT</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16 }}
                  className="px-6 py-5 space-y-5"
                >
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[4px] p-5 space-y-3 text-[13px] text-[#334155]">
                    <h3 className="font-display font-semibold text-[14.5px] text-[#1E293B]">
                      Confirm Industrial Liaison Details
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <p>
                        <span className="text-[#64748B]">Company Name:</span>{' '}
                        <strong>{companyName}</strong>
                      </p>
                      <p>
                        <span className="text-[#64748B]">Town / City:</span>{' '}
                        <strong>{townCity}</strong>
                      </p>
                      <p>
                        <span className="text-[#64748B]">Addressed To:</span>{' '}
                        <strong>{addressedTo}</strong>
                      </p>
                      {mode === 'assumption' && (
                        <>
                          <p>
                            <span className="text-[#64748B]">Supervisor:</span>{' '}
                            <strong>{supervisorName}</strong>
                          </p>
                          <p>
                            <span className="text-[#64748B]">Commencement:</span>{' '}
                            <strong>{commencementDate}</strong>
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {submittedSuccess && (
                    <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-[4px] px-4 py-3 text-[13px] flex items-center justify-between">
                      <span>
                        Submission saved to Industrial Liaison Office. You can print your
                        official document now.
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPrintPreview(true)}
                        className="px-3 py-1 bg-[#059669] text-white text-xs font-medium rounded cursor-pointer"
                      >
                        Print Letter
                      </button>
                    </div>
                  )}

                  <div className="bg-[#EEF1F5] -mx-6 -mb-5 px-6 py-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
                    >
                      BACK
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitForm}
                      className="px-5 py-2 bg-[#1890FF] hover:bg-[#096DD9] text-white text-[12.5px] font-semibold rounded-[4px] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? 'Submitting...' : 'Submit & Generate Letter'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Previous submissions table if any */}
            {submissions.filter((s) => s.type === mode).length > 0 && (
              <div className="border-t border-[#E2E8F0] px-6 py-4 bg-[#FAFBFD]">
                <h4 className="text-xs font-semibold text-[#475569] uppercase mb-2">
                  Submitted {mode === 'attachment' ? 'Attachment Letters' : 'Assumption Forms'}
                </h4>
                <div className="space-y-2">
                  {submissions
                    .filter((s) => s.type === mode)
                    .map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between text-[12.5px] bg-white border border-slate-200 px-3 py-2 rounded-[3px]"
                      >
                        <div>
                          <span className="font-semibold text-[#1E293B]">
                            {sub.companyName}
                          </span>{' '}
                          <span className="text-[#64748B]">· {sub.townCity}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[11.5px] font-mono-num text-[#475569]">
                            {sub.referenceNo}
                          </span>
                          <span
                            className={`text-[11.5px] font-semibold uppercase ${
                              sub.status === 'approved'
                                ? 'text-emerald-700'
                                : sub.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-amber-700'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="no-print py-4 text-center text-[12px] text-[#64748B]">
        All Rights Reserved Nkroful Agric Technical SHS
      </footer>
    </div>
  );
};
