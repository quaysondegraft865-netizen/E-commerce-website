import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BookMarked,
  Briefcase,
  Building2,
  ChevronDown,
  CreditCard,
  GraduationCap,
  LayoutGrid,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PortalMode, SchoolTenant, StudentRoute } from '../types';
import { SchoolLogo } from './SchoolLogo';

interface StudentSidebarProps {
  school?: SchoolTenant;
  activeRoute: StudentRoute;
  onNavigate: (route: StudentRoute) => void;
  onLogout: () => void;
  portalMode: PortalMode;
  canSwitchPortal: boolean;
  canSwitchAdmin?: boolean;
  onSwitchPortal: (mode: PortalMode) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onBackToLanding?: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  school,
  activeRoute,
  onNavigate,
  onLogout,
  portalMode,
  canSwitchPortal,
  canSwitchAdmin = false,
  onSwitchPortal,
  mobileOpen,
  onCloseMobile,
  onBackToLanding,
}) => {
  const [openMenus, setOpenMenus] = useState<{
    academics: boolean;
    finance: boolean;
    liaison: boolean;
  }>({
    academics: true,
    finance: true,
    liaison: false,
  });

  const toggleMenu = (key: 'academics' | 'finance' | 'liaison') => {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleNav = (route: StudentRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const isAcademicChild =
    activeRoute === 'check-results' ||
    activeRoute === 'register-courses' ||
    activeRoute === 'assignments' ||
    activeRoute === 'my-attendance' ||
    activeRoute === 'lecturing-timetable' ||
    activeRoute === 'exam-timetable' ||
    activeRoute === 'assess-lecturers' ||
    activeRoute === 'check-status';
  const isFinanceChild = activeRoute === 'view-payments';
  const isLiaisonChild =
    activeRoute === 'attachment-letter' || activeRoute === 'assumption-form';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#DFE6E1] select-none w-[236px]">
      {/* Brand Header */}
      <div
        className="flex items-center justify-between px-4 py-4 text-white"
        style={{
          backgroundColor: school?.primaryColor || '#134229',
          borderBottom: `2px solid ${school?.accentColor || '#E8CA43'}`,
        }}
      >
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer focus:outline-none min-w-0"
        >
          <SchoolLogo school={school} variant="dark" className="w-10 h-10 shrink-0" />
          <div className="flex flex-col leading-[1.15] font-display font-bold text-[11px] tracking-tight text-white min-w-0">
            <span className="line-clamp-2">
              {school?.shortName || 'NKROFUL AGRIC TECHNICAL SHS'}
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-white/80 hover:text-white rounded"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 text-[13.5px]">
        {/* Dashboard */}
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
            activeRoute === 'dashboard'
              ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
              : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
          }`}
        >
          <LayoutGrid className="w-[17px] h-[17px] text-[#134229] shrink-0" />
          <span>Dashboard</span>
        </button>

        {/* Academics Accordion */}
        <div>
          <button
            type="button"
            onClick={() => toggleMenu('academics')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              isAcademicChild
                ? 'text-[#134229] font-semibold bg-[#F4F7F5]'
                : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
            }`}
          >
            <span className="flex items-center gap-3">
              <GraduationCap className="w-[17px] h-[17px] text-[#134229] shrink-0" />
              <span>Academics</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#56665D] transition-transform duration-200 ${
                openMenus.academics ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openMenus.academics && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden pl-9 pr-2 space-y-0.5 mt-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleNav('check-results')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'check-results'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Check Results
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('register-courses')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'register-courses'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Register Courses
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('assignments')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'assignments'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Assignments
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('my-attendance')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'my-attendance'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  My Attendance
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('lecturing-timetable')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'lecturing-timetable'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Class Timetable
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('exam-timetable')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'exam-timetable'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Exam Timetable
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('assess-lecturers')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'assess-lecturers'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Assess Teachers
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('check-status')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'check-status'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Student ID Card
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Finance Accordion */}
        <div>
          <button
            type="button"
            onClick={() => toggleMenu('finance')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              isFinanceChild
                ? 'text-[#134229] font-semibold bg-[#F4F7F5]'
                : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
            }`}
          >
            <span className="flex items-center gap-3">
              <CreditCard className="w-[17px] h-[17px] text-[#134229] shrink-0" />
              <span>Finance</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#56665D] transition-transform duration-200 ${
                openMenus.finance ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openMenus.finance && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden pl-9 pr-2 space-y-0.5 mt-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleNav('view-payments')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'view-payments'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  View Payments
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Industrial Liaison Accordion */}
        <div>
          <button
            type="button"
            onClick={() => toggleMenu('liaison')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              isLiaisonChild
                ? 'text-[#134229] font-semibold bg-[#F4F7F5]'
                : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
            }`}
          >
            <span className="flex items-center gap-3">
              <Briefcase className="w-[17px] h-[17px] text-[#134229] shrink-0" />
              <span>Industrial Liaison</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#56665D] transition-transform duration-200 ${
                openMenus.liaison ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {openMenus.liaison && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden pl-9 pr-2 space-y-0.5 mt-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleNav('attachment-letter')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'attachment-letter'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Attachment Letter
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('assumption-form')}
                  className={`w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    activeRoute === 'assumption-form'
                      ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
                      : 'text-[#4B5B52] hover:text-[#134229] hover:bg-[#F4F7F5]'
                  }`}
                >
                  Assumption Form
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Library */}
        <button
          type="button"
          onClick={() => handleNav('e-library')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
            activeRoute === 'e-library'
              ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
              : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
          }`}
        >
          <BookMarked className="w-[17px] h-[17px] text-[#134229] shrink-0" />
          <span>School Library</span>
        </button>

        {/* Boarding, Exeat & Conduct */}
        <button
          type="button"
          onClick={() => handleNav('campus-life')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
            activeRoute === 'campus-life'
              ? 'bg-[#EAF2EC] text-[#134229] font-semibold'
              : 'text-[#2D3C34] hover:bg-[#F4F7F5] hover:text-[#134229] font-medium'
          }`}
        >
          <Building2 className="w-[17px] h-[17px] text-[#134229] shrink-0" />
          <span>Boarding &amp; Exeat</span>
        </button>

        {/* Logout */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-[#2D3C34] hover:bg-red-50 hover:text-red-700 font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-[17px] h-[17px] shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      {/* Portal Switcher (Admin / Teacher / Student) */}
      {canSwitchPortal && (
        <div className="p-3 border-t border-[#DFE6E1] bg-[#F8FAF8]">
          <p className="text-[11px] font-medium text-[#56665D] mb-2">Switch Portal</p>
          <div
            className={`grid ${
              canSwitchAdmin ? 'grid-cols-3' : 'grid-cols-2'
            } gap-1 bg-[#E7EDE9] p-1 rounded-[4px]`}
          >
            <button
              type="button"
              onClick={() => onSwitchPortal('student')}
              className={`px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                portalMode === 'student'
                  ? 'bg-[#134229] text-white shadow-xs'
                  : 'text-[#4B5B52] hover:text-[#134229]'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => onSwitchPortal('teacher')}
              className={`px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                portalMode === 'teacher'
                  ? 'bg-[#134229] text-white shadow-xs'
                  : 'text-[#4B5B52] hover:text-[#134229]'
              }`}
            >
              Teacher
            </button>
            {canSwitchAdmin && (
              <button
                type="button"
                onClick={() => onSwitchPortal('admin')}
                className={`px-2 py-1.5 text-[11.5px] font-medium rounded-[3px] transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  portalMode === 'admin'
                    ? 'bg-[#134229] text-white shadow-xs'
                    : 'text-[#4B5B52] hover:text-[#134229]'
                }`}
              >
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>
      )}
      {onBackToLanding && (
        <div className="p-3 border-t border-[#DFE6E1] bg-white">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onBackToLanding();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-[12px] font-medium text-[#2D3C34] bg-[#F8FAF8] border border-[#CED7D1] rounded-[4px] hover:bg-[#EEF2EF] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Back to landing page</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full"
            >
              {sidebarContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
