import { useMemo, useState } from 'react';
import { BookmarkCheck, BookmarkPlus, Search, Globe, CheckCircle2 } from 'lucide-react';
import {
  ALL_COURSES,
  PROGRAM_TAB_META,
  PROGRAMS_OVERVIEW,
  UI_STRINGS,
  type CourseItem,
  type Lang,
} from '../data/ibcData';
import type { CourseProgressRecord } from '../lib/ibcService';
import type { ProgramOverview } from '../data/ibcData';

interface ProgramsViewProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  initialTab?: string;
  progressMap: Record<string, CourseProgressRecord>;
  onSaveCourse: (course: CourseItem) => void;
  onOpenApply: (program?: string, studyMode?: string) => void;
  onSelectProgramForMode?: (program: ProgramOverview) => void;
}

export function ProgramsView({
  lang,
  onLangChange,
  initialTab = 'overview',
  progressMap,
  onSaveCourse,
  onOpenApply,
  onSelectProgramForMode,
}: ProgramsViewProps) {
  const t = UI_STRINGS[lang];
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [queryText, setQueryText] = useState('');

  const filteredCourses = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const base =
      activeTab === 'overview'
        ? ALL_COURSES
        : ALL_COURSES.filter((c) => c.program === activeTab);

    if (!q) return base;
    return base.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.title.en.toLowerCase().includes(q) ||
        c.title.am.toLowerCase().includes(q) ||
        c.title.om.toLowerCase().includes(q) ||
        c.groupLabel.en.toLowerCase().includes(q)
    );
  }, [activeTab, queryText]);

  const groupedCourses = useMemo(() => {
    const map = new Map<string, CourseItem[]>();
    for (const c of filteredCourses) {
      const key = c.groupLabel[lang] || c.groupLabel.en;
      const list = map.get(key) || [];
      list.push(c);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filteredCourses, lang]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-8 border-b border-[#e6d5de]">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7a1c4b] mb-2">
            Academic Catalog · {ALL_COURSES.length} Courses · E-Learning &amp; Class Learning
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#521031] tracking-tight mb-2">
            {t.catalogTitle}
          </h1>
          <p className="text-sm text-[#5f4b54] leading-relaxed">{t.catalogSubtitle}</p>
        </div>

        <div className="flex items-center gap-1 bg-white border border-[#e6d5de] rounded-lg p-1">
          <Globe className="w-3.5 h-3.5 text-[#7a1c4b] ml-2 mr-1" />
          {(
            [
              { code: 'en', label: 'EN' },
              { code: 'am', label: 'አማርኛ' },
              { code: 'om', label: 'OM' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => onLangChange(opt.code)}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                lang === opt.code
                  ? 'bg-[#7a1c4b] text-white'
                  : 'text-[#5f4b54] hover:text-[#521031]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {PROGRAM_TAB_META.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                    : 'bg-white text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]/60'
                }`}
              >
                {tab.label} <span className="opacity-75 font-mono tabular-nums">({tab.count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-[#5f4b54] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#e6d5de] rounded-lg text-sm focus:outline-none focus:border-[#7a1c4b]"
          />
        </div>
      </div>

      {/* Programs Overview Grid */}
      {activeTab === 'overview' && !queryText.trim() && (
        <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROGRAMS_OVERVIEW.map((prog) => (
            <div key={prog.id} className="bg-white border border-[#e6d5de] rounded-xl p-6 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-[#7a1c4b] mb-1.5">
                  {prog.abbr} · {prog.level}
                </p>
                <h2 className="font-display text-lg font-bold text-[#2a1f24] mb-1">
                  {prog.name}
                </h2>
                <p className="text-xs font-medium text-[#2e7d32] mb-3">{prog.duration}</p>
                <p className="text-sm text-[#5f4b54] mb-4">{prog.description}</p>
                <ul className="space-y-1.5 text-xs text-[#2a1f24]">
                  {prog.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2e7d32] mt-0.5 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-5 pt-4 border-t border-[#f1e6ec] flex items-center justify-between text-xs font-bold">
                <button
                  type="button"
                  onClick={() =>
                    setActiveTab(
                      prog.id === 'bth'
                        ? 'degree'
                        : prog.id === 'mabs'
                        ? 'biblical'
                        : prog.id === 'macl'
                        ? 'leadership'
                        : prog.id === 'mam'
                        ? 'missiology'
                        : prog.id === 'thm'
                        ? 'overview'
                        : prog.id
                    )
                  }
                  className="text-[#7a1c4b] hover:underline cursor-pointer"
                >
                  Open courses
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSelectProgramForMode
                      ? onSelectProgramForMode(prog)
                      : onOpenApply(prog.name)
                  }
                  className="px-3 py-1.5 rounded bg-[#f4b41a] text-[#2a1f24] hover:bg-[#e0a20f] cursor-pointer"
                >
                  E-Learning / Apply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Course Groups Table */}
      {(activeTab !== 'overview' || queryText.trim().length > 0) && (
        <div className="mt-8 space-y-6">
          {groupedCourses.length === 0 ? (
            <div className="bg-white border border-[#e6d5de] rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-[#521031]">No courses matched “{queryText}”.</p>
              <button
                type="button"
                onClick={() => setQueryText('')}
                className="mt-3 text-xs font-bold text-[#7a1c4b] hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            groupedCourses.map(([groupName, courses]) => (
              <div key={groupName} className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
                  <h2 className="font-sans font-bold text-sm text-[#521031]">{groupName}</h2>
                  <span className="font-mono text-xs text-[#5f4b54] tabular-nums">
                    {courses.length} {courses.length === 1 ? 'course' : 'courses'}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#e6d5de] text-xs uppercase tracking-wide text-[#5f4b54]">
                        <th className="py-2.5 px-5 font-semibold w-32">Code</th>
                        <th className="py-2.5 px-5 font-semibold">Course Title</th>
                        <th className="py-2.5 px-5 font-semibold hidden md:table-cell w-36">Track</th>
                        <th className="py-2.5 px-5 font-semibold text-right w-40">Dashboard</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1e6ec]">
                      {courses.map((course) => {
                        const saved = progressMap[course.code];
                        return (
                          <tr key={`${course.program}-${course.code}`} className="hover:bg-[#fcf8fa] transition-colors">
                            <td className="py-3 px-5 font-mono text-xs font-semibold text-[#7a1c4b] tabular-nums whitespace-nowrap">
                              {course.code}
                            </td>
                            <td className="py-3 px-5">
                              <p className="font-medium text-[#2a1f24]">{course.title[lang]}</p>
                              {lang !== 'en' && course.title[lang] !== course.title.en && (
                                <p className="text-xs text-[#5f4b54] mt-0.5">{course.title.en}</p>
                              )}
                            </td>
                            <td className="py-3 px-5 hidden md:table-cell text-xs text-[#5f4b54] capitalize">
                              {course.program}
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onSaveCourse(course)}
                                className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors ${
                                  saved
                                    ? 'text-[#2e7d32] hover:text-[#1f5a23]'
                                    : 'text-[#7a1c4b] hover:text-[#521031]'
                                }`}
                              >
                                {saved ? (
                                  <>
                                    <BookmarkCheck className="w-4 h-4" />
                                    {saved.status === 'completed'
                                      ? 'Completed'
                                      : saved.status === 'in_progress'
                                      ? `${saved.percentComplete}% Done`
                                      : 'Saved'}
                                  </>
                                ) : (
                                  <>
                                    <BookmarkPlus className="w-4 h-4" />
                                    Save Course
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
