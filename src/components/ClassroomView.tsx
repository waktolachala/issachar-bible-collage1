import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileText,
  Layers,
  Lock,
  MessageSquare,
  Search,
  Video,
} from 'lucide-react';
import {
  HANDBOOK_APPENDICES,
  HANDBOOK_CHAPTERS,
  HANDBOOK_QUIZ,
} from '../data/handbookData';
import { ALL_COURSES, ELEARNING_SAMPLE_LECTURES } from '../data/ibcData';
import { getEffectiveApprovalStatus, type UserProfileRecord } from '../lib/ibcService';
import { FacultyChatPanel } from './FacultyChatPanel';
import { HybridLearningPanel } from './HybridLearningPanel';

interface ClassroomViewProps {
  completedChapters: Record<string, boolean>;
  onToggleChapter: (chapterId: string, title: string, nextCompleted: boolean) => void;
  onSaveQuizScore: (quizId: string, score: number, total: number) => void;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  currentUserUid?: string;
  currentUserName?: string;
  profile?: UserProfileRecord | null;
}

type ReaderTarget = string; // 'ch1'..'ch15' | 'appendices' | 'quiz'
type ClassroomMode = 'handbook' | 'elearning' | 'hybrid' | 'chat';

export function ClassroomView({
  completedChapters,
  onToggleChapter,
  onSaveQuizScore,
  isSignedIn,
  onRequireSignIn,
  currentUserUid,
  currentUserName,
  profile,
}: ClassroomViewProps) {
  const [classroomMode, setClassroomMode] = useState<ClassroomMode>('handbook');
  const [activeId, setActiveId] = useState<ReaderTarget>('ch1');
  const [searchTerm, setSearchTerm] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<{ score: number; total: number } | null>(null);
  const [selectedLectureId, setSelectedLectureId] = useState<string>(ELEARNING_SAMPLE_LECTURES[0].id);

  const isApproved = profile
    ? getEffectiveApprovalStatus(profile, profile.role === 'admin') === 'approved'
    : false;
  const studentLevel = useMemo(() => {
    const track = (profile?.programTrack || '').toLowerCase();
    if (track.includes('master') || track.includes('mdiv') || track.includes('mabs') || track.includes('macl') || track.includes('thm') || track.includes('mam')) {
      return 'Masters';
    }
    if (track.includes('bachelor') || track.includes('bth') || track.includes('degree')) {
      return 'Degree';
    }
    if (track.includes('diploma')) {
      return 'Diploma';
    }
    return 'Certificate';
  }, [profile?.programTrack]);

  const levelCourses = useMemo(() => {
    if (!isApproved) return ALL_COURSES.slice(0, 6);
    if (studentLevel === 'Masters') {
      return ALL_COURSES.filter((c) =>
        ['mdiv', 'counseling', 'missiology', 'leadership', 'biblical'].includes(c.program),
      );
    }
    if (studentLevel === 'Degree') {
      return ALL_COURSES.filter((c) => c.program === 'degree');
    }
    if (studentLevel === 'Diploma') {
      return ALL_COURSES.filter((c) => c.program === 'diploma');
    }
    return ALL_COURSES.filter((c) => c.program === 'certificate' || c.program === 'diploma');
  }, [isApproved, studentLevel]);

  const visibleLectures = useMemo(() => {
    if (!isApproved) return ELEARNING_SAMPLE_LECTURES;
    const match = ELEARNING_SAMPLE_LECTURES.filter((l) => l.level === studentLevel);
    return match.length > 0 ? match : ELEARNING_SAMPLE_LECTURES;
  }, [isApproved, studentLevel]);

  const activeLecture = useMemo(
    () => visibleLectures.find((l) => l.id === selectedLectureId) || visibleLectures[0],
    [visibleLectures, selectedLectureId]
  );

  // Sample continuous score breakdown derived from completed chapters & quiz
  const continuousPct = Math.round((Object.values(completedChapters).filter(Boolean).length / HANDBOOK_CHAPTERS.length) * 40);
  const researchPct = isApproved ? 16 : 0;
  const finalExamPct = quizSubmitted ? Math.round((quizSubmitted.score / Math.max(1, quizSubmitted.total)) * 40) : 0;
  const totalGradePct = Math.min(100, continuousPct + researchPct + finalExamPct);

  const completedCount = useMemo(
    () => HANDBOOK_CHAPTERS.filter((c) => completedChapters[c.id]).length,
    [completedChapters]
  );

  const progressPct = Math.round((completedCount / HANDBOOK_CHAPTERS.length) * 100);

  const filteredChapters = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return HANDBOOK_CHAPTERS;
    return HANDBOOK_CHAPTERS.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            s.items.some(
              (it) =>
                (it.label || '').toLowerCase().includes(q) ||
                it.text.toLowerCase().includes(q)
            )
        )
    );
  }, [searchTerm]);

  const activeChapterIndex = HANDBOOK_CHAPTERS.findIndex((c) => c.id === activeId);
  const activeChapter = activeChapterIndex >= 0 ? HANDBOOK_CHAPTERS[activeChapterIndex] : null;

  const handleGradeQuiz = () => {
    let score = 0;
    for (const q of HANDBOOK_QUIZ) {
      if (answers[q.id] === q.answer) score++;
    }
    const result = { score, total: HANDBOOK_QUIZ.length };
    setQuizSubmitted(result);
    if (isSignedIn) {
      onSaveQuizScore('curriculum-handbook-ch1-15', score, HANDBOOK_QUIZ.length);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
      {/* Header Banner */}
      <div className="pb-6 mb-8 border-b border-[#e6d5de] flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7a1c4b] mb-2">
            Online Classroom LMS · Master’s Module
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#521031] tracking-tight mb-2">
            Curriculum Development Handbook
          </h1>
          <p className="text-sm text-[#5f4b54]">
            All 15 chapters, Appendices A–E, and the comprehensive self-check quiz.
          </p>
        </div>

        <div className="min-w-[220px] bg-white border border-[#e6d5de] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[#5f4b54]">Handbook Progress</span>
            <span className="font-mono font-bold text-[#7a1c4b] tabular-nums">
              {completedCount}/{HANDBOOK_CHAPTERS.length} · {progressPct}%
            </span>
          </div>
          <div className="h-2 w-full bg-[#f1e6ec] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2e7d32] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Classroom Workspace Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#e6d5de] mb-8 pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={classroomMode === 'handbook'}
          onClick={() => setClassroomMode('handbook')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
            classroomMode === 'handbook'
              ? 'bg-[#7a1c4b] text-white'
              : 'bg-white border border-[#e6d5de] text-[#521031] hover:border-[#7a1c4b]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Handbook &amp; Modules
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={classroomMode === 'elearning'}
          onClick={() => setClassroomMode('elearning')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
            classroomMode === 'elearning'
              ? 'bg-[#7a1c4b] text-white'
              : 'bg-white border border-[#e6d5de] text-[#521031] hover:border-[#7a1c4b]'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          Video Lectures &amp; Grades (100%)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={classroomMode === 'hybrid'}
          onClick={() => setClassroomMode('hybrid')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
            classroomMode === 'hybrid'
              ? 'bg-[#7a1c4b] text-white'
              : 'bg-white border border-[#e6d5de] text-[#521031] hover:border-[#7a1c4b]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Hybrid &amp; Live Classes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={classroomMode === 'chat'}
          onClick={() => setClassroomMode('chat')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
            classroomMode === 'chat'
              ? 'bg-[#7a1c4b] text-white'
              : 'bg-white border border-[#e6d5de] text-[#521031] hover:border-[#7a1c4b]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Direct Faculty Chat
        </button>
      </div>

      {/* Mode 2: Smart E-Learning Video Lectures & Grades */}
      {classroomMode === 'elearning' && (
        <div className="space-y-8">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="rounded-xl border border-[#e6d5de] bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">Continuous (40%)</p>
              <p className="text-2xl font-extrabold text-[#2a1f24] tabular-nums mt-1">{continuousPct}%</p>
              <p className="text-[11px] text-[#5f4b54] mt-0.5">Modules &amp; reading checks</p>
            </div>
            <div className="rounded-xl border border-[#e6d5de] bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2e7d32]">Research &amp; Assignments (20%)</p>
              <p className="text-2xl font-extrabold text-[#2a1f24] tabular-nums mt-1">{researchPct}%</p>
              <p className="text-[11px] text-[#5f4b54] mt-0.5">Homework &amp; reflection papers</p>
            </div>
            <div className="rounded-xl border border-[#e6d5de] bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">Final Exam (40%)</p>
              <p className="text-2xl font-extrabold text-[#2a1f24] tabular-nums mt-1">{finalExamPct}%</p>
              <p className="text-[11px] text-[#5f4b54] mt-0.5">Auto-graded assessment</p>
            </div>
            <div className="rounded-xl border border-[#521031] bg-[#521031] text-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#f4b41a] flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> Total Score (100%)
              </p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">{totalGradePct}%</p>
              <p className="text-[11px] text-white/75 mt-0.5">
                {isApproved ? `${studentLevel} Cohort` : 'Sign in & approve to unlock'}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-2 bg-white border border-[#e6d5de] rounded-xl p-4">
              <h3 className="text-sm font-extrabold text-[#521031] mb-2">
                Recorded Lectures &amp; Live Replays
              </h3>
              {visibleLectures.map((lec) => {
                const active = activeLecture?.id === lec.id;
                return (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => setSelectedLectureId(lec.id)}
                    className={`w-full text-left p-3 rounded-lg border transition cursor-pointer ${
                      active
                        ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                        : 'bg-[#fdf8fa] text-[#2a1f24] border-[#e6d5de] hover:border-[#7a1c4b]'
                    }`}
                  >
                    <p className={`text-[11px] font-bold tabular-nums ${active ? 'text-[#f4b41a]' : 'text-[#7a1c4b]'}`}>
                      {lec.courseCode} · {lec.level} · {lec.duration}
                    </p>
                    <p className="text-xs font-bold mt-0.5 leading-snug">{lec.title}</p>
                    <p className={`text-[11px] mt-0.5 ${active ? 'text-white/80' : 'text-[#5f4b54]'}`}>
                      {lec.instructor}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeLecture && (
              <div className="lg:col-span-8 bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${encodeURIComponent(activeLecture.youtubeId)}`}
                    title={activeLecture.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <p className="text-xs font-bold text-[#7a1c4b] tabular-nums">
                      {activeLecture.courseCode} · {activeLecture.instructor} · {activeLecture.duration}
                    </p>
                    <h3 className="text-xl font-extrabold text-[#2a1f24] mt-1">
                      {activeLecture.title}
                    </h3>
                  </div>
                  <div className="bg-[#fdf8fa] border border-[#e6d5de] rounded-lg p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#521031] mb-1">
                      Lecture Notes &amp; Study Summary
                    </p>
                    <p className="text-sm text-[#4a3b42] leading-relaxed">
                      {activeLecture.moduleSummary}
                    </p>
                  </div>
                  <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#2e7d32] mb-1">
                      Homework &amp; Research Assignment
                    </p>
                    <p className="text-sm text-[#2a1f24] leading-relaxed">
                      {activeLecture.assignmentPrompt}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#e6d5de] rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#521031] flex items-center gap-2">
                  {!isApproved && <Lock className="w-4 h-4 text-[#7a1c4b]" />}
                  {isApproved
                    ? `Level-Locked Course Codes — ${profile?.programTrack}`
                    : 'Preview Course Codes (Sign In & Get Approved for Full Level Access)'}
                </h3>
                <p className="text-xs text-[#5f4b54] mt-0.5">
                  Showing official curriculum codes aligned to your enrollment track.
                </p>
              </div>
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onRequireSignIn}
                  className="px-3.5 py-2 rounded-lg bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                >
                  Open Student Portal
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {levelCourses.slice(0, 12).map((c) => (
                <div
                  key={`${c.program}-${c.code}`}
                  className="rounded-lg border border-[#e6d5de] bg-[#fdf8fa] p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono font-bold text-[#7a1c4b] tabular-nums">
                        {c.code}
                      </p>
                      <p className="text-xs font-bold text-[#2a1f24]">{c.title.en}</p>
                    </div>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#f4b41a]/20 text-[#b45309] shrink-0 tabular-nums">
                      2,500 ETB
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#e6d5de]/60 text-[#5f4b54]">
                    <span>Tuition Fee / Course</span>
                    <span className="font-bold text-[#2e7d32]">
                      {isApproved ? 'Unlocked (Paid)' : 'Locked (Pay & Verify)'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mode 2B: Hybrid & In-Class + Online Live Attendance Portal */}
      {classroomMode === 'hybrid' && (
        <HybridLearningPanel
          mode="student"
          currentUserUid={currentUserUid || ''}
          currentUserName={currentUserName || profile?.displayName || 'Student'}
          studentIdCode={profile?.studentIdCode || 'IBC'}
          isApprovedStudent={isSignedIn && isApproved}
          onRequireSignIn={onRequireSignIn}
        />
      )}

      {/* Mode 3: Direct Faculty Chat */}
      {classroomMode === 'chat' && (
        <div>
          {isSignedIn && isApproved && currentUserUid ? (
            <FacultyChatPanel
              mode="student"
              currentUserUid={currentUserUid}
              currentUserName={currentUserName || profile?.displayName || 'Student'}
              studentProfile={profile}
            />
          ) : (
            <div className="bg-white border border-[#e6d5de] rounded-xl p-10 text-center max-w-xl mx-auto space-y-3">
              <MessageSquare className="w-8 h-8 text-[#7a1c4b] mx-auto" />
              <h3 className="text-lg font-extrabold text-[#521031]">
                Direct Faculty Chat Requires an Approved Student Account
              </h3>
              <p className="text-sm text-[#5f4b54]">
                {isSignedIn
                  ? 'Your registration is currently awaiting Registrar approval in cPanel. Once approved, you can message instructors directly here.'
                  : 'Sign in through the Student & Faculty Portal to correspond directly with your course instructors.'}
              </p>
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onRequireSignIn}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#7a1c4b] text-white text-xs font-extrabold hover:bg-[#521031] cursor-pointer"
                >
                  Open Student Portal <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mode 1: Two-Column LMS Reader */}
      {classroomMode === 'handbook' && (
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Syllabus Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 bg-white border border-[#e6d5de] rounded-xl p-4">
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-[#5f4b54] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search topic (e.g. Rubric, Bloom)..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-[#fcf8fa] border border-[#e6d5de] rounded-md focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div className="max-h-[60vh] overflow-y-auto space-y-1 pr-1">
            {filteredChapters.map((ch) => {
              const active = activeId === ch.id;
              const done = Boolean(completedChapters[ch.id]);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveId(ch.id)}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7a1c4b] text-white font-semibold'
                      : 'text-[#2a1f24] hover:bg-[#f6eef2]'
                  }`}
                >
                  <span className="mt-0.5 shrink-0">
                    {done ? (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${active ? 'text-[#f4b41a]' : 'text-[#2e7d32]'}`}
                      />
                    ) : (
                      <Circle className={`w-3.5 h-3.5 ${active ? 'text-white/60' : 'text-[#bca5b0]'}`} />
                    )}
                  </span>
                  <span className="leading-snug">
                    <span className="font-mono tabular-nums opacity-80 mr-1.5">{ch.num}</span>
                    {ch.title}
                  </span>
                </button>
              );
            })}

            <div className="pt-2 mt-2 border-t border-[#e6d5de] space-y-1">
              <button
                type="button"
                onClick={() => setActiveId('appendices')}
                className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center gap-2.5 cursor-pointer transition-colors ${
                  activeId === 'appendices'
                    ? 'bg-[#7a1c4b] text-white font-semibold'
                    : 'text-[#2a1f24] hover:bg-[#f6eef2]'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Appendices A–E (Tools)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveId('quiz')}
                className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center gap-2.5 cursor-pointer transition-colors ${
                  activeId === 'quiz'
                    ? 'bg-[#7a1c4b] text-white font-semibold'
                    : 'text-[#2a1f24] hover:bg-[#f6eef2]'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Self-Check Quiz (Ch. 1–15)</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Reader Pane */}
        <article className="lg:col-span-8 xl:col-span-9 bg-white border border-[#e6d5de] rounded-xl p-6 sm:p-8">
          {activeChapter && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 mb-6 border-b border-[#e6d5de]">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#7a1c4b] tabular-nums mb-1">
                    CHAPTER {activeChapter.num} OF 15
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#521031]">
                    {activeChapter.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!isSignedIn) {
                      onRequireSignIn();
                      return;
                    }
                    onToggleChapter(
                      activeChapter.id,
                      `Ch. ${activeChapter.num}: ${activeChapter.title}`,
                      !completedChapters[activeChapter.id]
                    );
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                    completedChapters[activeChapter.id]
                      ? 'bg-[#2e7d32] text-white border-[#2e7d32]'
                      : 'bg-white text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {completedChapters[activeChapter.id] ? 'Completed' : 'Mark Complete'}
                </button>
              </div>

              <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-lg p-5 mb-7">
                <p className="font-mono text-xs uppercase font-semibold text-[#7a1c4b] mb-1">
                  {activeChapter.summaryTitle}
                </p>
                <p className="text-sm text-[#2a1f24] leading-relaxed">{activeChapter.summary}</p>
              </div>

              <div className="space-y-6">
                {activeChapter.sections.map((section) => (
                  <section key={section.heading} className="border-b border-[#f1e6ec] pb-5 last:border-b-0">
                    <h3 className="font-sans text-base font-bold text-[#521031] mb-3 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#7a1c4b] shrink-0" />
                      {section.heading}
                    </h3>
                    <ul className="space-y-2.5 text-sm text-[#5f4b54] leading-relaxed">
                      {section.items.map((item, idx) => (
                        <li key={idx}>
                          {item.label ? (
                            <>
                              <strong className="text-[#2a1f24] font-semibold">{item.label}: </strong>
                              {item.text}
                            </>
                          ) : (
                            item.text
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              <div className="mt-8 pt-5 border-t border-[#e6d5de] flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={activeChapterIndex === 0}
                  onClick={() => {
                    if (activeChapterIndex > 0) {
                      setActiveId(HANDBOOK_CHAPTERS[activeChapterIndex - 1].id);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#e6d5de] text-xs font-bold text-[#521031] hover:bg-[#f6eef2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Previous Chapter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeChapterIndex < HANDBOOK_CHAPTERS.length - 1) {
                      setActiveId(HANDBOOK_CHAPTERS[activeChapterIndex + 1].id);
                    } else {
                      setActiveId('appendices');
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                >
                  {activeChapterIndex < HANDBOOK_CHAPTERS.length - 1
                    ? `Next: Ch. ${HANDBOOK_CHAPTERS[activeChapterIndex + 1].num}`
                    : 'Next: Appendices A–E'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {activeId === 'appendices' && (
            <>
              <div className="pb-5 mb-6 border-b border-[#e6d5de]">
                <p className="font-mono text-xs font-semibold text-[#7a1c4b] mb-1">
                  PRACTICAL CURRICULUM TOOLS
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#521031]">
                  Appendices A–E
                </h2>
              </div>

              <div className="space-y-6">
                {HANDBOOK_APPENDICES.map((app) => (
                  <section key={app.heading} className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-5">
                    <h3 className="font-sans text-base font-bold text-[#521031] mb-3">
                      {app.heading}
                    </h3>
                    <ul className="space-y-2 text-sm text-[#5f4b54] leading-relaxed">
                      {app.items.map((item, idx) => (
                        <li key={idx}>
                          {item.label ? (
                            <>
                              <strong className="text-[#2a1f24]">{item.label}: </strong>
                              {item.text}
                            </>
                          ) : (
                            item.text
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              <div className="mt-8 pt-5 border-t border-[#e6d5de] flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setActiveId('ch15')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#e6d5de] text-xs font-bold text-[#521031] hover:bg-[#f6eef2] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Chapter 15
                </button>
                <button
                  type="button"
                  onClick={() => setActiveId('quiz')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                >
                  Take Self-Check Quiz
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {activeId === 'quiz' && (
            <>
              <div className="pb-5 mb-6 border-b border-[#e6d5de]">
                <p className="font-mono text-xs font-semibold text-[#7a1c4b] mb-1">
                  COMPREHENSIVE KNOWLEDGE CHECK
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#521031]">
                  Self-Assessment Quiz (Chapters 1–15)
                </h2>
                {!isSignedIn && (
                  <p className="text-xs text-[#5f4b54] mt-2">
                    Sign in via the Dashboard to save quiz scores to your student profile.
                  </p>
                )}
              </div>

              <div className="space-y-6">
                {HANDBOOK_QUIZ.map((q, idx) => (
                  <div key={q.id} className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-5">
                    <p className="font-semibold text-sm text-[#2a1f24] mb-3">
                      <span className="font-mono text-[#7a1c4b] mr-2">0{idx + 1}.</span>
                      {q.question}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt) => (
                        <label
                          key={opt.key}
                          className={`flex items-start gap-2.5 text-sm p-2.5 rounded-md border cursor-pointer transition-colors ${
                            answers[q.id] === opt.key
                              ? 'bg-white border-[#7a1c4b] text-[#521031] font-medium'
                              : 'bg-white/60 border-[#e6d5de] text-[#5f4b54] hover:bg-white'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            value={opt.key}
                            checked={answers[q.id] === opt.key}
                            onChange={() => {
                              setAnswers((prev) => ({ ...prev, [q.id]: opt.key }));
                              setQuizSubmitted(null);
                            }}
                            className="mt-1 accent-[#7a1c4b]"
                          />
                          <span>{opt.text}</span>
                        </label>
                      ))}
                    </div>
                    {quizSubmitted && (
                      <p
                        className={`mt-3 text-xs font-medium ${
                          answers[q.id] === q.answer ? 'text-[#2e7d32]' : 'text-[#7a1c4b]'
                        }`}
                      >
                        {answers[q.id] === q.answer ? 'Correct — ' : 'Review — '}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleGradeQuiz}
                  className="px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-sm font-bold hover:bg-[#521031] transition-colors cursor-pointer"
                >
                  Submit Answers
                </button>
                {quizSubmitted && (
                  <p className="text-sm font-bold text-[#521031] tabular-nums">
                    Score: {quizSubmitted.score} / {quizSubmitted.total} (
                    {Math.round((quizSubmitted.score / quizSubmitted.total) * 100)}%)
                    {isSignedIn ? ' · Saved to Dashboard' : ''}
                  </p>
                )}
              </div>
            </>
          )}
        </article>
      </div>
      )}
    </div>
  );
}
