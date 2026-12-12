import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Plus,
  Search,
} from 'lucide-react';
import {
  expandSlashSubjects,
  getLearningAreaForClass,
  LEARNING_AREAS,
  LearningAreaDefinition,
  PROGRAMME_GROUPS,
  ProgrammeGroup,
} from '../data/learningAreas';
import { downloadCsv } from '../utils/csvExport';

interface LearningAreasMatrixProps {
  highlightClassName?: string;
  highlightProgramme?: string;
  onOpenInStp?: (className: string, subject: string) => void;
  onAddSubjectToCatalog?: (subject: string, learningAreaName: string) => void;
}

export const LearningAreasMatrix: React.FC<LearningAreasMatrixProps> = ({
  highlightClassName,
  highlightProgramme,
  onOpenInStp,
  onAddSubjectToCatalog,
}) => {
  const [groupFilter, setGroupFilter] = useState<ProgrammeGroup | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const matchedStudentArea = useMemo(
    () => getLearningAreaForClass(highlightClassName, highlightProgramme),
    [highlightClassName, highlightProgramme]
  );

  const filteredAreas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEARNING_AREAS.filter((area) => {
      if (groupFilter !== 'ALL' && area.programmeGroup !== groupFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        area.name,
        area.programmeGroup,
        area.courseCode,
        ...area.mappedClasses,
        ...area.coreSubjects,
        ...area.compulsoryElectives,
        ...area.electiveOptions,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [groupFilter, query]);

  const handleExportMatrixCsv = () => {
    const rows = LEARNING_AREAS.map((area, index) => [
      index + 1,
      area.name,
      area.courseCode,
      area.mappedClasses.join('; ') || 'Enrollment Open',
      area.coreSubjects.join('; '),
      area.compulsoryElectives.join('; '),
      area.electiveOptions.join('; '),
    ]);

    downloadCsv(
      'Nkroful_Agric_SHS_Learning_Areas_Subject_Combinations.csv',
      [
        'S/N',
        'LEARNING AREA',
        'CODE',
        'MAPPED CLASSES',
        'CORE SUBJECTS',
        'COMPULSORY ELECTIVES',
        'ELECTIVES OPTION',
      ],
      rows
    );
  };

  const renderSubjectRow = (
    area: LearningAreaDefinition,
    subjectLabel: string,
    accentClass: string
  ) => {
    const primaryClass = area.mappedClasses[0] || area.name;
    const expandedSubjects = expandSlashSubjects([subjectLabel]);
    const stpSubject = expandedSubjects[0].toUpperCase();

    return (
      <div
        key={subjectLabel}
        className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 last:border-b-0 text-[12px]"
      >
        <span className={`font-medium ${accentClass}`}>{subjectLabel}</span>
        {(onOpenInStp || onAddSubjectToCatalog) && (
          <div className="flex items-center gap-1 shrink-0">
            {onOpenInStp && area.mappedClasses.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenInStp(primaryClass, stpSubject)}
                title={`Open ${primaryClass} · ${stpSubject} in STP Assessment Sheet`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#134229] bg-[#EAF2EC] hover:bg-[#DCE9E0] rounded-[2px] cursor-pointer"
              >
                <FileSpreadsheet className="w-3 h-3" />
                <span>STP</span>
              </button>
            )}
            {onAddSubjectToCatalog && (
              <button
                type="button"
                onClick={() => onAddSubjectToCatalog(stpSubject, area.name)}
                title={`Use ${stpSubject} in Course Catalog`}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#475569] bg-slate-100 hover:bg-slate-200 rounded-[2px] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#DFE6E1] rounded-[4px] overflow-hidden">
        {/* School Curriculum Header */}
        <div className="bg-[#134229] text-white px-4 sm:px-6 py-4 border-b-2 border-[#E8CA43] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg tracking-wide uppercase">
              Nkroful Agricultural Senior High Technical School
            </h2>
            <p className="text-xs text-[#E8CA43] font-semibold uppercase tracking-wider mt-0.5">
              Learning Areas &amp; Subject Combinations · {LEARNING_AREAS.length} Official Programmes
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportMatrixCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-[3px] cursor-pointer self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Matrix CSV</span>
          </button>
        </div>

        {/* Highlighted Learning Area for logged-in Student */}
        {matchedStudentArea && (
          <div className="bg-[#EAF2EC] border-b border-[#B8D1BF] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#14221B]">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#134229] shrink-0" />
              <span>
                Your Learning Area:{' '}
                <strong className="text-[#134229]">
                  {matchedStudentArea.name}
                </strong>{' '}
                ({matchedStudentArea.coreSubjects.length} Core ·{' '}
                {matchedStudentArea.compulsoryElectives.length} Compulsory Electives ·{' '}
                {matchedStudentArea.electiveOptions.length} Elective Options)
              </span>
            </div>
            {highlightClassName && (
              <span className="font-mono-num font-semibold text-[#134229]">
                Class: {highlightClassName}
              </span>
            )}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="p-4 bg-[#F8FAF8] border-b border-[#DFE6E1] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGroupFilter('ALL')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                  groupFilter === 'ALL'
                    ? 'bg-[#134229] text-white'
                    : 'bg-white border border-slate-300 text-[#4B5B52] hover:text-[#134229]'
                }`}
              >
                All ({LEARNING_AREAS.length})
              </button>
              {PROGRAMME_GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setGroupFilter(group)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                    groupFilter === group
                      ? 'bg-[#134229] text-white'
                      : 'bg-white border border-slate-300 text-[#4B5B52] hover:text-[#134229]'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search learning area, class, or subject..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-[4px]"
              />
            </div>
          </div>
        </div>

        {/* Learning Areas Grid */}
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredAreas.length === 0 ? (
            <div className="lg:col-span-2 py-8 text-center text-xs text-slate-500">
              No learning areas or subjects match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredAreas.map((area) => {
              const isMatched = matchedStudentArea?.id === area.id;
              return (
                <div
                  key={area.id}
                  className={`border rounded-[4px] overflow-hidden bg-white ${
                    isMatched
                      ? 'border-[#134229] ring-1 ring-[#134229]/25'
                      : 'border-[#DFE6E1]'
                  }`}
                >
                  <div className="px-4 py-3 bg-[#F4F7F5] border-b border-[#DFE6E1] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-sm text-[#134229] flex items-center gap-2">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>{area.name}</span>
                      </h3>
                      <p className="text-[11px] text-[#56665D] mt-0.5">
                        Index Code:{' '}
                        <strong className="font-mono-num text-[#14221B]">
                          NATS/{area.courseCode}
                        </strong>
                        {area.mappedClasses.length > 0 && (
                          <span>
                            {' '}
                            · Classes:{' '}
                            <strong className="text-[#14221B]">
                              {area.mappedClasses.join(', ')}
                            </strong>
                          </span>
                        )}
                      </p>
                    </div>
                    {isMatched && (
                      <span className="px-2 py-0.5 bg-[#134229] text-white text-[10.5px] font-bold uppercase rounded-[2px]">
                        Your Class Area
                      </span>
                    )}
                  </div>

                  <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#134229] border-b border-[#E8CA43] pb-1 mb-1.5">
                        Core Subjects ({area.coreSubjects.length})
                      </p>
                      <div>
                        {area.coreSubjects.map((subj) =>
                          renderSubjectRow(area, subj, 'text-[#1E293B]')
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#134229] border-b border-[#E8CA43] pb-1 mb-1.5">
                        Compulsory Electives ({area.compulsoryElectives.length})
                      </p>
                      <div>
                        {area.compulsoryElectives.map((subj) =>
                          renderSubjectRow(area, subj, 'text-[#134229]')
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#56665D] border-b border-slate-300 pb-1 mb-1.5">
                        Electives Option ({area.electiveOptions.length})
                      </p>
                      <div>
                        {area.electiveOptions.map((subj) =>
                          renderSubjectRow(area, subj, 'text-[#334155]')
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
