import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  Library,
  Mail,
  MapPin,
  MonitorPlay,
  Newspaper,
  Phone,
  Radio,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ADMISSIONS_STEPS,
  ALL_COURSES,
  CAMPUS_GALLERY,
  CORE_VALUES,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_LIVE_SESSIONS,
  DEFAULT_NEWS_POSTS,
  DEVELOPER_CREDIT,
  FAITH_STATEMENTS,
  FAQ_ITEMS,
  GUIDING_MOTTOS,
  HERO_SLIDES,
  IBC_CONTACT,
  LIBRARY_RESOURCES,
  OFFICIAL_STEWARDSHIP_ACCOUNTS,
  PROGRAMS_OVERVIEW,
  UI_STRINGS,
  WHY_CHOOSE_IBC,
  type Lang,
  type ProgramOverview,
  type ViewId,
} from '../data/ibcData';
import type { LiveSessionRecord, NewsPostRecord } from '../lib/ibcService';
import { IbcLogo } from './IbcLogo';
import { LiveSessionsSection, SmartElearningShowcase } from './LiveSessionsSection';
import { MessageLinks } from './MessageLinks';
import { HomeNewsSection } from './NewsSection';

const SLIDE_TRANSLATE_CLASSES = [
  'translate-x-0',
  '-translate-x-full',
  '-translate-x-[200%]',
  '-translate-x-[300%]',
  '-translate-x-[400%]',
  '-translate-x-[500%]',
] as const;

interface HomeViewProps {
  lang: Lang;
  newsPosts: NewsPostRecord[];
  liveSessions?: LiveSessionRecord[];
  canManageNews?: boolean;
  currentUser?: User | null;
  currentUserName?: string;
  isAdmin?: boolean;
  canModerateComments?: boolean;
  onRequireSignIn?: () => void;
  onLangChange: (lang: Lang) => void;
  onNavigate: (view: ViewId, tab?: string) => void;
  onOpenApply: (program?: string, studyMode?: string) => void;
  onSelectProgramForMode?: (program: ProgramOverview) => void;
}

export function HomeView({
  lang,
  newsPosts,
  liveSessions = [],
  canManageNews = false,
  currentUser = null,
  currentUserName = '',
  isAdmin = false,
  canModerateComments = false,
  onRequireSignIn,
  onLangChange,
  onNavigate,
  onOpenApply,
  onSelectProgramForMode,
}: HomeViewProps) {
  const t = UI_STRINGS[lang];
  const [openFaith, setOpenFaith] = useState<number>(1);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [showStewardshipAccounts, setShowStewardshipAccounts] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const activeSlide = HERO_SLIDES[slideIdx] || HERO_SLIDES[0];
  const trackTranslateClass = SLIDE_TRANSLATE_CLASSES[slideIdx] || 'translate-x-0';

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return null;

    const programs = PROGRAMS_OVERVIEW.filter(
      (p) =>
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.abbr.toLowerCase().includes(normalizedQuery) ||
        p.level.toLowerCase().includes(normalizedQuery) ||
        p.description.toLowerCase().includes(normalizedQuery)
    ).slice(0, 6);

    const courses = ALL_COURSES.filter(
      (c) =>
        c.code.toLowerCase().includes(normalizedQuery) ||
        c.title.en.toLowerCase().includes(normalizedQuery) ||
        c.title.am.toLowerCase().includes(normalizedQuery) ||
        c.title.om.toLowerCase().includes(normalizedQuery) ||
        c.program.toLowerCase().includes(normalizedQuery)
    ).slice(0, 8);

    const newsSource = newsPosts.length > 0 ? newsPosts : DEFAULT_NEWS_POSTS;
    const news = newsSource
      .filter(
        (n) =>
          n.title.toLowerCase().includes(normalizedQuery) ||
          n.body.toLowerCase().includes(normalizedQuery) ||
          n.category.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, 5);

    const library = LIBRARY_RESOURCES.filter(
      (r) =>
        r.title.toLowerCase().includes(normalizedQuery) ||
        r.description.toLowerCase().includes(normalizedQuery) ||
        r.category.toLowerCase().includes(normalizedQuery)
    ).slice(0, 5);

    const sessionsSource = liveSessions.length > 0 ? liveSessions : DEFAULT_LIVE_SESSIONS;
    const sessions = sessionsSource
      .filter(
        (s) =>
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.program.toLowerCase().includes(normalizedQuery) ||
          s.instructor.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, 4);

    const banks = OFFICIAL_STEWARDSHIP_ACCOUNTS.filter(
      (b) =>
        b.name.toLowerCase().includes(normalizedQuery) ||
        b.subtitle.toLowerCase().includes(normalizedQuery) ||
        b.holder.toLowerCase().includes(normalizedQuery) ||
        b.account.toLowerCase().includes(normalizedQuery)
    );

    const total =
      programs.length +
      courses.length +
      news.length +
      library.length +
      sessions.length +
      banks.length;

    return { programs, courses, news, library, sessions, banks, total };
  }, [normalizedQuery, newsPosts, liveSessions]);

  const mapProgramIdToTab = (progId: string) =>
    progId === 'bth'
      ? 'degree'
      : progId === 'mabs'
      ? 'biblical'
      : progId === 'macl'
      ? 'leadership'
      : progId === 'mam'
      ? 'missiology'
      : progId === 'thm'
      ? 'overview'
      : progId;

  return (
    <div className="bg-[#fcf8fa]">
      {/* Slim Utility Bar: Trilingual switcher + quick contact */}
      <div className="bg-[#521031] text-white/90 text-xs">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href={IBC_CONTACT.phone1Href} className="inline-flex items-center gap-1.5 hover:text-[#f4b41a] transition-colors">
              <Phone className="w-3.5 h-3.5" />
              <span className="tabular-nums">{IBC_CONTACT.phone1}</span>
            </a>
            <span className="opacity-40">·</span>
            <a href={IBC_CONTACT.phone2Href} className="inline-flex items-center gap-1.5 hover:text-[#f4b41a] transition-colors">
              <span className="tabular-nums">{IBC_CONTACT.phone2}</span>
            </a>
            <span className="hidden md:inline opacity-40">·</span>
            <MessageLinks size="sm" />
            <span className="hidden lg:inline opacity-40">·</span>
            <a href={`mailto:${IBC_CONTACT.email}`} className="hidden lg:inline-flex items-center gap-1.5 hover:text-[#f4b41a] transition-colors">
              <Mail className="w-3.5 h-3.5" />
              <span>{IBC_CONTACT.email}</span>
            </a>
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="Language selector">
            <Globe className="w-3.5 h-3.5 mr-1 text-[#f4b41a]" />
            {(
              [
                { code: 'en', label: 'English' },
                { code: 'am', label: 'አማርኛ' },
                { code: 'om', label: 'Afaan Oromoo' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onLangChange(opt.code)}
                className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  lang === opt.code
                    ? 'bg-[#f4b41a] text-[#2a1f24]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TOP HERO: SLIDING PICTURES AT THE TOP-LEFT HALF OF THE SCREEN + HERO CONTENT ON RIGHT HALF */}
      <section
        className="w-full bg-[#240615] text-white border-b border-white/15"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="grid lg:grid-cols-2 items-stretch">
          {/* LEFT HALF OF SCREEN: Right-to-Left Picture Slideshow */}
          <div className="relative w-full overflow-hidden bg-[#16040d] border-b lg:border-b-0 lg:border-r border-white/15 flex flex-col justify-between">
            <div className="relative w-full h-[300px] sm:h-[380px] lg:h-[440px] overflow-hidden">
              <div className={`flex flex-nowrap w-full h-full transition-transform duration-700 ease-out ${trackTranslateClass}`}>
                {HERO_SLIDES.map((slide) => (
                  <div
                    key={slide.id}
                    className="w-full h-full shrink-0 relative bg-[#16040d]"
                  >
                    <img
                      src={slide.image}
                      alt={slide.caption}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full ${
                        slide.fit === 'contain' ? 'object-contain bg-[#16040d]' : 'object-cover object-center'
                      }`}
                    />
                  </div>
                ))}
              </div>

              {/* Subtle Bottom Caption & Controls Overlay on Left Picture */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 sm:px-6 pt-8 pb-3.5 flex items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-semibold text-white truncate">
                  {activeSlide.caption}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                    }
                    className="p-1.5 rounded border border-white/30 bg-black/55 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-[11px] font-semibold text-[#f4b41a] tabular-nums bg-black/55 border border-white/20 px-2 py-1 rounded">
                    {String(slideIdx + 1).padStart(2, '0')} / {String(HERO_SLIDES.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                    className="p-1.5 rounded border border-white/30 bg-black/55 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Thumbnail Strip Under Left Slide */}
            <div className="bg-[#1b0510] border-t border-white/10 px-4 sm:px-6 py-2.5">
              <div className="grid grid-cols-6 gap-2" role="tablist" aria-label="Campus photo slides">
                {HERO_SLIDES.map((s, idx) => {
                  const selected = idx === slideIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Slide ${idx + 1}: ${s.caption}`}
                      onClick={() => setSlideIdx(idx)}
                      className={`relative aspect-[16/10] rounded overflow-hidden border transition-all cursor-pointer ${
                        selected
                          ? 'border-[#f4b41a] ring-2 ring-[#f4b41a]/70 opacity-100'
                          : 'border-white/20 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={s.image}
                        alt={s.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT HALF OF SCREEN: IBC Institutional Identity, Headline & Actions */}
          <div className="px-6 sm:px-10 lg:px-12 py-7 sm:py-9 flex flex-col justify-between bg-gradient-to-br from-[#34091f] via-[#240615] to-[#1a040f]">
            <div className="flex items-center gap-3.5">
              <IbcLogo size={52} />
              <div>
                <p className="font-display font-bold text-lg leading-tight text-white">
                  ይሳኮር ባይብል ኮሌጅ
                </p>
                <p className="text-xs text-white/85 mt-0.5">
                  ISSACHOR BIBLE COLLEGE · Digital Campus · Ethiopia &amp; Global
                </p>
              </div>
            </div>

            <div className="my-6">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#f4b41a] mb-2">
                {activeSlide.kicker[lang]}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl xl:text-[2.5rem] font-bold leading-[1.14] tracking-tight mb-3">
                {activeSlide.title[lang]}
              </h1>
              <p className="text-xs sm:text-sm xl:text-base text-white/90 leading-relaxed max-w-xl">
                {activeSlide.subtitle[lang]}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-2 border-t border-white/15">
              <button
                type="button"
                onClick={() => onOpenApply()}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-md bg-[#f4b41a] text-[#2a1f24] text-xs sm:text-sm font-bold hover:bg-[#e0a20f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.applyNow}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('classroom')}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-md bg-[#2e7d32] text-white text-xs sm:text-sm font-bold hover:bg-[#236127] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MonitorPlay className="w-4 h-4" />
                E-Learning
              </button>
              <button
                type="button"
                onClick={() => onNavigate('programs')}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-md bg-white text-[#521031] text-xs sm:text-sm font-bold hover:bg-[#fdf3f7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                {t.exploreCourses}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-white/40 bg-black/30 text-white text-xs sm:text-sm font-semibold hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4" />
                {t.openDashboard}
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Campus KPI Bar */}
        <div className="bg-[#3a0b22] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5">
            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div className="bg-black/20 border border-white/15 rounded-lg px-4 py-3">
                <dt className="text-white/75 text-xs uppercase tracking-wide">Programs</dt>
                <dd className="font-mono text-2xl font-semibold text-[#f4b41a] tabular-nums mt-0.5">9</dd>
                <dd className="text-xs text-white/80">E-Learning &amp; On-Campus</dd>
              </div>
              <div className="bg-black/20 border border-white/15 rounded-lg px-4 py-3">
                <dt className="text-white/75 text-xs uppercase tracking-wide">Catalog Courses</dt>
                <dd className="font-mono text-2xl font-semibold text-[#f4b41a] tabular-nums mt-0.5">{ALL_COURSES.length}</dd>
                <dd className="text-xs text-white/80">Searchable degree modules</dd>
              </div>
              <div className="bg-black/20 border border-white/15 rounded-lg px-4 py-3">
                <dt className="text-white/75 text-xs uppercase tracking-wide">Handbook</dt>
                <dd className="font-mono text-2xl font-semibold text-[#f4b41a] tabular-nums mt-0.5">15</dd>
                <dd className="text-xs text-white/80">Master’s study chapters</dd>
              </div>
              <div className="bg-black/20 border border-white/15 rounded-lg px-4 py-3">
                <dt className="text-white/75 text-xs uppercase tracking-wide">Languages</dt>
                <dd className="font-mono text-2xl font-semibold text-[#f4b41a] tabular-nums mt-0.5">3+</dd>
                <dd className="text-xs text-white/80">English · አማርኛ · Afaan Oromoo</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* COLLEGE-WIDE SMART SEARCH BAR */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-8">
        <div className="bg-white border border-[#e6d5de] rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                Search ISSACHOR BIBLE COLLEGE
              </p>
              <p className="text-xs text-[#5f4b54]">
                Find programs, courses, news stories, library guides, live classes, E-Learning, or tuition bank details.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {[
                { label: 'BTh', q: 'Bachelor' },
                { label: 'E-Learning', q: 'E-Learning' },
                { label: 'Counseling', q: 'Counseling' },
                { label: 'Telebirr / Bank', q: 'Telebirr' },
                { label: 'Diploma', q: 'Diploma' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setSearchQuery(chip.q)}
                  className="px-2.5 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[#521031] font-semibold hover:border-[#7a1c4b] cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#7a1c4b] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search anything on the college (e.g., BTH 101, Master of Divinity, News, Counseling, Telebirr, Library)..."
              className="w-full pl-10 pr-10 py-3 bg-[#fcf8fa] border border-[#e6d5de] rounded-lg text-sm text-[#2a1f24] focus:outline-none focus:border-[#7a1c4b]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear college search"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5f4b54] hover:text-[#521031] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchResults && (
            <div className="border-t border-[#f1e6ec] pt-4 space-y-4">
              {searchResults.total === 0 ? (
                <div className="text-center py-6 space-y-2">
                  <p className="text-sm font-semibold text-[#521031]">
                    No direct catalog match for “{searchQuery}”.
                  </p>
                  <p className="text-xs text-[#5f4b54]">
                    Try searching a course code, program degree, E-Learning, or ask our AI assistant inside the Student Portal.
                  </p>
                  <div className="flex justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('classroom')}
                      className="px-3 py-1.5 rounded bg-[#2e7d32] text-white text-xs font-bold cursor-pointer"
                    >
                      Open E-Learning Classroom
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard', 'chat')}
                      className="px-3 py-1.5 rounded bg-[#7a1c4b] text-white text-xs font-bold cursor-pointer"
                    >
                      Ask IBC AI Assistant
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {searchResults.programs.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        onSelectProgramForMode
                          ? onSelectProgramForMode(p)
                          : onOpenApply(p.name)
                      }
                      className="text-left p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] hover:border-[#7a1c4b] transition cursor-pointer"
                    >
                      <p className="font-mono text-[10px] font-bold uppercase text-[#7a1c4b] flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5" />
                        Program · {p.abbr}
                      </p>
                      <p className="font-bold text-[#2a1f24] mt-0.5">{p.name}</p>
                      <p className="text-[#5f4b54] line-clamp-2 mt-1">{p.duration} · Choose E-Learning or Class Learning →</p>
                    </button>
                  ))}

                  {searchResults.courses.map((c) => (
                    <button
                      key={`${c.program}-${c.code}`}
                      type="button"
                      onClick={() => onNavigate('programs', c.program)}
                      className="text-left p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] hover:border-[#7a1c4b] transition cursor-pointer"
                    >
                      <p className="font-mono text-[10px] font-bold uppercase text-[#2e7d32]">
                        Course · {c.code}
                      </p>
                      <p className="font-bold text-[#2a1f24] mt-0.5">{c.title[lang] || c.title.en}</p>
                      <p className="text-[#5f4b54] mt-1 capitalize">Track: {c.program} →</p>
                    </button>
                  ))}

                  {searchResults.news.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => document.getElementById('news')?.scrollIntoView({ behavior: 'smooth' })}
                      className="text-left p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] hover:border-[#7a1c4b] transition cursor-pointer"
                    >
                      <p className="font-mono text-[10px] font-bold uppercase text-[#c98f06] flex items-center gap-1">
                        <Newspaper className="w-3.5 h-3.5" />
                        College News · {n.category}
                      </p>
                      <p className="font-bold text-[#2a1f24] mt-0.5 line-clamp-1">{n.title}</p>
                      <p className="text-[#5f4b54] line-clamp-2 mt-1">{n.body}</p>
                    </button>
                  ))}

                  {searchResults.library.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onNavigate('library')}
                      className="text-left p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] hover:border-[#7a1c4b] transition cursor-pointer"
                    >
                      <p className="font-mono text-[10px] font-bold uppercase text-[#7a1c4b] flex items-center gap-1">
                        <Library className="w-3.5 h-3.5" />
                        Library · {r.category}
                      </p>
                      <p className="font-bold text-[#2a1f24] mt-0.5 line-clamp-1">{r.title}</p>
                      <p className="text-[#5f4b54] line-clamp-2 mt-1">{r.description}</p>
                    </button>
                  ))}

                  {searchResults.sessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onNavigate('home', 'live-sessions')}
                      className="text-left p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] hover:border-[#7a1c4b] transition cursor-pointer"
                    >
                      <p className="font-mono text-[10px] font-bold uppercase text-[#b91c1c] flex items-center gap-1">
                        <Radio className="w-3.5 h-3.5" />
                        Live Class · {s.program}
                      </p>
                      <p className="font-bold text-[#2a1f24] mt-0.5">{s.title}</p>
                      <p className="text-[#5f4b54] mt-1">{s.schedule} · {s.instructor}</p>
                    </button>
                  ))}

                  {searchResults.banks.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setShowStewardshipAccounts(true);
                        document.getElementById('stewardship')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-left p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] hover:border-[#7a1c4b] transition cursor-pointer"
                    >
                      <p className="font-mono text-[10px] font-bold uppercase text-[#521031] flex items-center gap-1">
                        <Landmark className="w-3.5 h-3.5" />
                        Bank / Tuition Account
                      </p>
                      <p className="font-bold text-[#2a1f24] mt-0.5">{b.name}</p>
                      <p className="font-mono text-[#7a1c4b] mt-1 tabular-nums">{b.account} · {b.holder}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* NEWS COMES FIRST ON HOME: Articles, Photo Stories, Short Videos + Like, Comment, Social Share */}
      <HomeNewsSection
        posts={newsPosts}
        currentUser={currentUser}
        currentUserName={currentUserName}
        isAdmin={isAdmin}
        canModerateComments={canModerateComments}
        onRequireSignIn={onRequireSignIn}
        onOpenCPanel={canManageNews ? () => onNavigate('cpanel') : undefined}
      />

      {/* Three Separated Global Access Pathways */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-2">
        <div className="grid md:grid-cols-3 gap-5">
          <div className="bg-white border border-[#e6d5de] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#c98f06] mb-2">
                Open Access · Free Worldwide
              </p>
              <h2 className="font-display text-xl font-bold text-[#521031] mb-2">
                Open-Source Public Library &amp; E-Learning
              </h2>
              <p className="text-sm text-[#5f4b54] leading-relaxed">
                Explore theology guides, the 15-chapter Master’s handbook, and E-Learning lessons anywhere in the world.
              </p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('classroom')}
                className="py-2.5 px-3 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] transition-colors cursor-pointer"
              >
                Open E-Learning
              </button>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="py-2.5 px-3 rounded-md bg-[#f4b41a] text-[#2a1f24] text-xs font-bold hover:bg-[#e0a20f] transition-colors cursor-pointer"
              >
                Free Library
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#e6d5de] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#2e7d32] mb-2">
                Students Only · Global Intake
              </p>
              <h2 className="font-display text-xl font-bold text-[#521031] mb-2">
                Student Online Admission &amp; Account
              </h2>
              <p className="text-sm text-[#5f4b54] leading-relaxed">
                Choose E-Learning or On-Campus Class Learning for Certificate, 4-Year Diploma, Bachelor of Theology, or Master’s programs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenApply()}
              className="mt-5 w-full py-2.5 px-4 rounded-md bg-[#2e7d32] text-white text-sm font-bold hover:bg-[#1f5a23] transition-colors cursor-pointer"
            >
              Apply Online (Students)
            </button>
          </div>

          <div className="bg-white border border-[#e6d5de] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#7a1c4b] mb-2">
                Students · Staff · Teachers · Admins
              </p>
              <h2 className="font-display text-xl font-bold text-[#521031] mb-2">
                Portal Sign In &amp; Profile Access
              </h2>
              <p className="text-sm text-[#5f4b54] leading-relaxed">
                All users (Students, Staff, Teachers &amp; Admins) sign in here to reach their Portal Profile, Scores, AI Tutor, and Faculty/Admin workspace.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="mt-5 w-full py-2.5 px-4 rounded-md bg-[#7a1c4b] text-white text-sm font-bold hover:bg-[#521031] transition-colors cursor-pointer"
            >
              Sign In to Portal
            </button>
          </div>
        </div>
      </section>

      {/* 02. Live Sessions: Live Classes & Campus Schedule */}
      <LiveSessionsSection
        sessions={liveSessions}
        onOpenPortal={() => onNavigate('dashboard')}
      />

      {/* 03. Distance Learning: Smart E-Learning Classroom Showcase */}
      <SmartElearningShowcase onOpenPortal={() => onNavigate('classroom')} />

      {/* 05. Stewardship, Finance & Protected Classroom */}
      <section id="stewardship" className="bg-[#f6eef2] border-y border-[#e6d5de] py-16 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7a1c4b] mb-2">
              05. Stewardship &amp; Finance
            </p>
            <h2 className="font-display text-3xl font-bold text-[#521031] tracking-tight mb-3">
              Official Bank Accounts &amp; Tuition Verification
            </h2>
            <p className="text-sm sm:text-base text-[#5f4b54] leading-relaxed">
              Support theological scholarships, library resources, and mission training — or submit your registration fee and tuition bank receipt for Cashier verification.
            </p>
          </div>

          {/* Primary Action Card with Single Reveal Button */}
          <div className="bg-[#521031] text-white rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#f4b41a]">
                Scholarships &amp; Free Registration
              </p>
              <h3 className="font-display text-2xl font-bold">
                Equipping Bi-Vocational Ministers
              </h3>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                We believe financial constraints should never prevent a called believer from studying God&apos;s Word. Apply for 25% to 50% tuition scholarships or view our official bank accounts and Telebirr transfer details directly below.
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
                <div>
                  <span className="text-white/75">Cashier Verification Time: </span>
                  <span className="font-bold text-[#f4b41a]">Within 24 Hours</span>
                </div>
                <div>
                  <span className="text-white/75">Curriculum Access: </span>
                  <span className="font-bold text-[#f4b41a]">Instant upon Approval</span>
                </div>
              </div>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => setShowStewardshipAccounts((prev) => !prev)}
                className="w-full lg:w-auto py-3.5 px-6 rounded-xl bg-[#f4b41a] text-[#2a1f24] text-xs sm:text-sm font-extrabold hover:bg-[#e0a20f] transition cursor-pointer text-center whitespace-nowrap"
              >
                Open Enrolled Portal &amp; Request Scholarship
              </button>
            </div>
          </div>

          {/* Bank Accounts Revealed on Click */}
          {showStewardshipAccounts && (
            <div className="bg-white border border-[#e6d5de] rounded-xl p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="font-display text-xl font-bold text-[#521031]">
                  Partner with Theological Education in Ethiopia &amp; Beyond
                </h3>
                <p className="text-xs sm:text-sm text-[#5f4b54] leading-relaxed mt-1">
                  Direct deposits are verified inside our secure cPanel by the finance cashier before unlocking tuition status and protected classroom video access.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {OFFICIAL_STEWARDSHIP_ACCOUNTS.map((acct) => (
                  <div key={acct.id} className="border border-[#e6d5de] rounded-xl p-4 bg-[#fdf8fa]">
                    <p className="text-xs font-bold text-[#7a1c4b] uppercase tracking-wide">
                      {acct.name}
                    </p>
                    <p className="text-xs text-[#5f4b54] mt-1 font-medium">{acct.subtitle}</p>
                    <p className="text-xs font-bold text-[#2a1f24] mt-2">{acct.holder}</p>
                    <p className="font-mono text-sm font-extrabold text-[#521031] mt-1 tabular-nums">
                      {acct.account}
                    </p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#f6eef2] border border-[#e6d5de] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-[220px]">
                  <ShieldCheck className="w-6 h-6 text-[#2e7d32] shrink-0" />
                  <p className="text-xs text-[#5f4b54]">
                    <strong>Protected Classroom Shield:</strong> Video lectures are level-locked with watermarking and anti-piracy protection for approved students.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard', 'payments')}
                    className="px-4 py-2 rounded-lg bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] transition whitespace-nowrap cursor-pointer"
                  >
                    Submit Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard', 'scholarships')}
                    className="px-4 py-2 rounded-lg bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] transition whitespace-nowrap cursor-pointer"
                  >
                    Go to Enrolled Portal &amp; Scholarship Form
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Campus Life & Photo Gallery */}
      <section className="bg-white border-y border-[#e6d5de]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2e7d32] mb-1.5">
                Campus Life &amp; Moments
              </p>
              <h2 className="font-display text-3xl font-bold text-[#521031]">
                Inside ISSACHOR BIBLE COLLEGE
              </h2>
            </div>
            <p className="text-xs text-[#5f4b54] max-w-md">
              Fellowship, chapel worship, theological research, and annual graduation commissioning across our online and on-campus community.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CAMPUS_GALLERY.map((item) => (
              <figure
                key={item.id}
                className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#f1e6ec] overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full hover:scale-[1.03] transition-transform duration-300 ${
                      item.fit === 'contain' ? 'object-contain bg-[#14050d]' : 'object-cover object-top'
                    }`}
                  />
                </div>
                <figcaption className="p-4">
                  <p className="font-display font-bold text-base text-[#521031]">{item.title}</p>
                  <p className="text-xs text-[#5f4b54] mt-1 leading-relaxed">{item.subtitle}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* About, Mission, Vision, Purpose */}
      <section id="about" className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="max-w-3xl mb-10">
          <h2 className="font-display text-3xl font-bold text-[#521031] tracking-tight mb-3">
            {t.aboutTitle}
          </h2>
          <p className="text-[#5f4b54] text-base leading-relaxed">{t.aboutLead}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            { num: '01', title: t.missionTitle, body: t.missionBody },
            { num: '02', title: t.visionTitle, body: t.visionBody },
            { num: '03', title: t.purposeTitle, body: t.purposeBody },
          ].map((item) => (
            <article key={item.num} className="bg-white border border-[#e6d5de] rounded-xl p-6">
              <p className="font-mono text-xs font-semibold text-[#7a1c4b] tabular-nums mb-2">
                {item.num}
              </p>
              <h3 className="font-display text-xl font-bold text-[#521031] mb-2.5">
                {item.title}
              </h3>
              <p className="text-sm text-[#5f4b54] leading-relaxed">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 5 Core Values & Why Choose IBC */}
      <section className="bg-white border-y border-[#e6d5de]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 grid lg:grid-cols-2 gap-12">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#521031] mb-6">
              {t.valuesTitle}
            </h2>
            <div className="divide-y divide-[#e6d5de]">
              {CORE_VALUES.map((val, idx) => (
                <div key={val.title.en} className="py-4 flex gap-4">
                  <span className="font-mono text-xs font-semibold text-[#2e7d32] tabular-nums pt-1 shrink-0">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="font-sans font-bold text-base text-[#2a1f24]">
                      {val.title[lang]}
                    </h3>
                    <p className="text-sm text-[#5f4b54] mt-1 leading-relaxed">{val.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#521031] mb-6">
              {t.whyChooseTitle}
            </h2>
            <div className="divide-y divide-[#e6d5de]">
              {WHY_CHOOSE_IBC.map((reason, idx) => (
                <div key={reason.title} className="py-4 flex gap-4">
                  <span className="font-mono text-xs font-semibold text-[#7a1c4b] tabular-nums pt-1 shrink-0">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="font-sans font-bold text-base text-[#2a1f24]">
                      {reason.title}
                    </h3>
                    <p className="text-sm text-[#5f4b54] mt-1 leading-relaxed">{reason.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Academic Pathways Preview (Click Program -> Choose E-Learning or Class Learning) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#521031] mb-2">
              Academic Programs (E-Learning &amp; Class Learning)
            </h2>
            <p className="text-sm text-[#5f4b54]">
              Click any program to choose E-Learning (Online) or Class Learning (On-Campus), then Apply Online or Register.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('programs')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#7a1c4b] hover:text-[#521031] cursor-pointer"
          >
            View full course catalog
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROGRAMS_OVERVIEW.map((prog) => (
            <div
              key={prog.id}
              className="bg-white border border-[#e6d5de] rounded-xl p-6 flex flex-col justify-between hover:border-[#7a1c4b]/50 transition-colors"
            >
              <div>
                <p className="font-mono text-xs text-[#7a1c4b] font-semibold tracking-wide mb-2">
                  {prog.abbr} · {prog.level}
                </p>
                <h3 className="font-display text-lg font-bold text-[#2a1f24] mb-1.5">
                  {prog.name}
                </h3>
                <p className="text-xs font-medium text-[#2e7d32] mb-3">{prog.duration}</p>
                <p className="text-sm text-[#5f4b54] leading-relaxed">{prog.description}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#f1e6ec] flex items-center justify-between gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => onNavigate('programs', mapProgramIdToTab(prog.id))}
                  className="text-[#7a1c4b] hover:underline cursor-pointer"
                >
                  Inspect courses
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
                  E-Learning / Class →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Faith Statements & 5 Guiding Mottos */}
      <section id="faith" className="bg-white border-y border-[#e6d5de]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl font-bold text-[#521031] mb-6">
              {t.faithTitle}
            </h2>
            <div className="border-t border-[#e6d5de]">
              {FAITH_STATEMENTS.map((item) => {
                const expanded = openFaith === item.num;
                return (
                  <div key={item.num} className="border-b border-[#e6d5de]">
                    <button
                      type="button"
                      onClick={() => setOpenFaith(expanded ? -1 : item.num)}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="font-mono text-xs font-semibold text-[#7a1c4b] tabular-nums">
                          {String(item.num).padStart(2, '0')}
                        </span>
                        <span className="font-semibold text-[#2a1f24] group-hover:text-[#7a1c4b] transition-colors">
                          {item.title}
                        </span>
                        <span className="hidden sm:inline text-xs text-[#5f4b54]">
                          {item.refs}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#7a1c4b] shrink-0 transition-transform ${
                          expanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {expanded && (
                      <div className="pb-4 pl-7 pr-4 text-sm text-[#5f4b54] leading-relaxed">
                        <p>{item.body}</p>
                        <p className="sm:hidden text-xs font-medium text-[#7a1c4b] mt-2">
                          {item.refs}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-bold text-[#521031] mb-6">
              {t.mottosTitle}
            </h2>
            <div className="space-y-4">
              {GUIDING_MOTTOS.map((m) => (
                <div key={m.num} className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-5">
                  <p className="font-mono text-xs font-semibold text-[#c98f06] tabular-nums mb-1">
                    MOTTO 0{m.num}
                  </p>
                  <p className="font-display text-lg font-bold text-[#521031] mb-1.5">
                    “{m.motto}”
                  </p>
                  <p className="text-sm text-[#5f4b54] leading-relaxed">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Admissions 5-Step Process & FAQ */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#521031] mb-2">
              {t.admissionsTitle}
            </h2>
            <p className="text-sm text-[#5f4b54]">
              Five simple steps from application to your digital campus accounts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenApply()}
            className="px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-sm font-bold hover:bg-[#521031] transition-colors cursor-pointer"
          >
            Start Online Application
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {ADMISSIONS_STEPS.map((s) => (
            <div key={s.step} className="bg-white border border-[#e6d5de] rounded-xl p-5">
              <p className="font-mono text-xs font-semibold text-[#7a1c4b] tabular-nums mb-2">
                STEP {s.step}
              </p>
              <h3 className="font-sans font-bold text-sm text-[#2a1f24] mb-1.5">{s.title}</h3>
              <p className="text-xs text-[#5f4b54] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Direct Connect with Admissions Strip */}
        <div className="bg-white border border-[#e6d5de] rounded-xl p-6 mb-12 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#7a1c4b] mb-1">
              {t.contactTitle}
            </p>
            <h3 className="font-display text-xl font-bold text-[#521031]">
              Direct International Admissions Lines
            </h3>
            <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
              Call {IBC_CONTACT.phone1} · {IBC_CONTACT.phone2} · {IBC_CONTACT.phone3}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <MessageLinks size="lg" />
            <a
              href={IBC_CONTACT.phone1Href}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-[#521031] text-xs font-bold hover:border-[#7a1c4b] transition tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#7a1c4b]" />
              Call {IBC_CONTACT.phone1}
            </a>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h3 className="font-display text-2xl font-bold text-[#521031] mb-4">
              Frequently Asked Questions
            </h3>
            <div className="border-t border-[#e6d5de]">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q} className="border-b border-[#e6d5de]">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="font-semibold text-sm sm:text-base text-[#2a1f24]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#7a1c4b] shrink-0 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <p className="pb-4 pr-6 text-sm text-[#5f4b54] leading-relaxed">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <h3 className="font-display text-2xl font-bold text-[#521031] mb-4">
              Campus Updates
            </h3>
            <div className="space-y-3">
              {DEFAULT_ANNOUNCEMENTS.map((ann) => (
                <div key={ann.id} className="bg-white border border-[#e6d5de] rounded-xl p-5">
                  <p className="font-mono text-xs uppercase text-[#2e7d32] font-semibold mb-1">
                    {ann.category} · {ann.dateLabel}
                  </p>
                  <h4 className="font-sans font-bold text-sm text-[#2a1f24] mb-1">
                    {ann.title}
                  </h4>
                  <p className="text-xs text-[#5f4b54] leading-relaxed">{ann.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-[#24161c] text-[#e7d8df]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid md:grid-cols-4 gap-10 text-sm">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <IbcLogo size={42} />
              <div>
                <p className="font-display font-bold text-base text-white">
                  ISSACHOR BIBLE COLLEGE
                </p>
                <p className="text-xs text-[#f4b41a]">ይሳኮር ባይብል ኮሌጅ</p>
              </div>
            </div>
            <p className="text-xs text-[#d6c2cb] leading-relaxed">
              Inspired by 1 Chronicles 12:32 — equipping spiritually mature and culturally aware leaders grounded in Scripture and committed to the Great Commission.
            </p>
          </div>

          <div>
            <h4 className="font-sans font-bold text-xs uppercase tracking-wider text-[#f4b41a] mb-4">
              Digital Campus
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#f4b41a] cursor-pointer">
                  Student Portal &amp; Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('cpanel')} className="hover:text-[#f4b41a] cursor-pointer text-[#f4b41a] font-semibold">
                  Staff &amp; Admin cPanel
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('programs')} className="hover:text-[#f4b41a] cursor-pointer">
                  Academic Programs &amp; Catalog
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('classroom')} className="hover:text-[#f4b41a] cursor-pointer">
                  E-Learning Classroom (15-Ch. Handbook)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('library')} className="hover:text-[#f4b41a] cursor-pointer">
                  Digital Theological Library
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans font-bold text-xs uppercase tracking-wider text-[#f4b41a] mb-4">
              Programs
            </h4>
            <ul className="space-y-2.5 text-xs text-[#d6c2cb]">
              <li>Certificate in Ministry (30 Credits)</li>
              <li>4-Year Diploma in Theology</li>
              <li>Bachelor of Theology (48 Courses)</li>
              <li>MDiv · MA Counseling · MABS · MACL · ThM · MAM</li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans font-bold text-xs uppercase tracking-wider text-[#f4b41a] mb-4">
              {t.contactTitle}
            </h4>
            <ul className="space-y-2.5 text-xs text-[#d6c2cb]">
              <li className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-[#f4b41a] mt-0.5 shrink-0" />
                <div className="flex flex-col gap-0.5 tabular-nums">
                  <a href={IBC_CONTACT.phone1Href} className="hover:text-white">
                    {IBC_CONTACT.phone1}
                  </a>
                  <a href={IBC_CONTACT.phone2Href} className="hover:text-white">
                    {IBC_CONTACT.phone2}
                  </a>
                  <a href={IBC_CONTACT.phone3Href} className="hover:text-white">
                    {IBC_CONTACT.phone3}
                  </a>
                </div>
              </li>
              <li className="pt-1">
                <MessageLinks size="md" />
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#f4b41a] shrink-0" />
                <a href={`mailto:${IBC_CONTACT.email}`} className="hover:text-white break-all">
                  {IBC_CONTACT.email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#f4b41a] shrink-0" />
                <span>{IBC_CONTACT.location}</span>
              </li>
              <li className="pt-1 flex items-center gap-4">
                <a href={IBC_CONTACT.tiktokUrl} target="_blank" rel="noreferrer" className="text-[#f4b41a] hover:underline">
                  TikTok ({IBC_CONTACT.tiktok})
                </a>
                <a href={IBC_CONTACT.facebookUrl} target="_blank" rel="noreferrer" className="text-[#f4b41a] hover:underline">
                  Facebook
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#bca5b0]">
            <a
              href={DEVELOPER_CREDIT.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#f4b41a] hover:underline font-medium text-left"
            >
              Developer: {DEVELOPER_CREDIT.name}
            </a>
            <p className="text-right">
              © {new Date().getFullYear()} ISSACHOR BIBLE COLLEGE (ይሳኮር ባይብል ኮሌጅ). Equipping the Called for Kingdom Impact.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
