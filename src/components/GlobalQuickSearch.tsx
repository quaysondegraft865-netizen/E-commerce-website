import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  IdCard,
  LayoutGrid,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Course, LibraryBook, StaffMember, StudentProfile } from '../types';

export interface QuickSearchNavItem {
  id: string;
  label: string;
}

interface GlobalQuickSearchProps {
  open: boolean;
  onClose: () => void;
  navItems: QuickSearchNavItem[];
  students: StudentProfile[];
  staff: StaffMember[];
  courses: Course[];
  libraryBooks: LibraryBook[];
  onNavigateRoute: (routeId: string) => void;
  onSelectStudentReportCard: (studentId: string) => void;
}

interface SearchResultItem {
  key: string;
  group: 'Sections' | 'Students' | 'Staff & Teachers' | 'Subjects' | 'Library';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

export const GlobalQuickSearch: React.FC<GlobalQuickSearchProps> = ({
  open,
  onClose,
  navItems,
  students,
  staff,
  courses,
  libraryBooks,
  onNavigateRoute,
  onSelectStudentReportCard,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const items: SearchResultItem[] = [];

    const matchedNav = navItems
      .filter((n) => !q || n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q))
      .slice(0, q ? 5 : 8);
    for (const n of matchedNav) {
      items.push({
        key: `nav:${n.id}`,
        group: 'Sections',
        title: n.label,
        subtitle: 'Open module',
        onSelect: () => {
          onNavigateRoute(n.id);
          onClose();
        },
      });
    }

    if (q.length >= 1) {
      let stuCount = 0;
      for (const s of students) {
        if (stuCount >= 6) break;
        if (
          s.name.toLowerCase().includes(q) ||
          s.indexNumber.toLowerCase().includes(q) ||
          (s.className || '').toLowerCase().includes(q) ||
          s.programme.toLowerCase().includes(q)
        ) {
          stuCount += 1;
          items.push({
            key: `stu:${s.studentId}`,
            group: 'Students',
            title: s.name,
            subtitle: `${s.indexNumber} · ${s.className || `Form ${Math.max(1, Math.floor(s.level / 100))}`} · Open report card`,
            onSelect: () => {
              onSelectStudentReportCard(s.studentId);
              onClose();
            },
          });
        }
      }

      let stfCount = 0;
      for (const m of staff) {
        if (stfCount >= 4) break;
        if (
          m.name.toLowerCase().includes(q) ||
          m.staffId.toLowerCase().includes(q) ||
          m.department.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q)
        ) {
          stfCount += 1;
          items.push({
            key: `stf:${m.id}`,
            group: 'Staff & Teachers',
            title: m.name,
            subtitle: `${m.staffId} · ${m.roleTitle} (${m.department})`,
            onSelect: () => {
              onNavigateRoute('staff');
              onClose();
            },
          });
        }
      }

      let crsCount = 0;
      for (const c of courses) {
        if (crsCount >= 4) break;
        if (c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)) {
          crsCount += 1;
          items.push({
            key: `crs:${c.id}`,
            group: 'Subjects',
            title: `${c.code} — ${c.title}`,
            subtitle: `Level ${c.level} · Sem ${c.semester}`,
            onSelect: () => {
              onNavigateRoute('courses');
              onClose();
            },
          });
        }
      }

      let libCount = 0;
      for (const b of libraryBooks) {
        if (libCount >= 3) break;
        if (
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q)
        ) {
          libCount += 1;
          items.push({
            key: `lib:${b.id}`,
            group: 'Library',
            title: b.title,
            subtitle: `${b.author} · ${b.availableCopies}/${b.totalCopies} available`,
            onSelect: () => {
              onNavigateRoute('library');
              onClose();
            },
          });
        }
      }
    }

    return items;
  }, [
    query,
    navItems,
    students,
    staff,
    courses,
    libraryBooks,
    onNavigateRoute,
    onSelectStudentReportCard,
    onClose,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const iconFor = (group: SearchResultItem['group']) => {
    if (group === 'Students') return Users;
    if (group === 'Staff & Teachers') return IdCard;
    if (group === 'Subjects') return BookOpen;
    if (group === 'Library') return BookMarked;
    return LayoutGrid;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (results.length > 0 ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (results.length > 0 ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      results[activeIndex].onSelect();
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-start justify-center px-4 pt-[12vh]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
    >
      <div
        className="w-full max-w-xl bg-white border border-[#CED7D1] rounded-[6px] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[#E7EDE9]">
          <Search className="w-4 h-4 text-[#56665D] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, student name, index number, staff ID, subject, or book..."
            className="flex-1 text-sm text-[#14221B] placeholder:text-[#7A8A81] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#56665D] hover:text-[#14221B] cursor-pointer"
            aria-label="Close quick search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55dvh] overflow-y-auto py-1.5 divide-y divide-[#F2F5F3]">
          {results.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#56665D]">
              No matching sections, students, staff, subjects, or books.
            </p>
          ) : (
            results.map((item, idx) => {
              const Icon = iconFor(item.group);
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#EAF2EC]' : 'hover:bg-[#F7F9F8]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 text-[#134229] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#14221B] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#56665D] truncate">
                        {item.group} · {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#6B7B72] shrink-0" />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-[#FAFBF9] border-t border-[#E7EDE9] flex items-center justify-between text-[10.5px] text-[#5C6D63]">
          <span>Use ↑↓ to navigate · Enter to open · Esc to close</span>
          <span className="font-mono-num">{results.length} results</span>
        </div>
      </div>
    </div>
  );
};
