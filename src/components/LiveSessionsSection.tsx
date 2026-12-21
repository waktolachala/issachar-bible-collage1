import React, { useMemo, useState } from 'react';
import {
  Video,
  Calendar,
  Clock,
  Users,
  Bell,
  BellOff,
  X,
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  FileText,
  MessageSquare,
  Plus,
  Trash2,
  Edit3,
  Radio,
  ExternalLink,
  Check,
} from 'lucide-react';
import {
  DEFAULT_LIVE_SESSIONS,
  LIVE_SESSION_PROGRAMS,
  type LiveSessionProgram,
  type LiveSessionStatus,
} from '../data/ibcData';
import {
  createLiveSession,
  deleteLiveSession,
  updateLiveSession,
  type LiveSessionRecord,
} from '../lib/ibcService';

export interface DisplayLiveSession {
  id: string;
  title: string;
  program: string;
  schedule: string;
  instructor: string;
  cohort: string;
  status: LiveSessionStatus;
  description: string;
  streamUrl?: string;
}

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' && parts[1]) {
        return `https://www.youtube.com/embed/${encodeURIComponent(parts[1])}`;
      }
      if (parts[0] === 'live' && parts[1]) {
        return `https://www.youtube.com/embed/${encodeURIComponent(parts[1])}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

interface LiveSessionsSectionProps {
  sessions: LiveSessionRecord[];
  onOpenPortal: () => void;
}

export const LiveSessionsSection: React.FC<LiveSessionsSectionProps> = ({
  sessions,
  onOpenPortal,
}) => {
  const [selectedProgram, setSelectedProgram] = useState<LiveSessionProgram>('All Programs');
  const [activeSession, setActiveSession] = useState<DisplayLiveSession | null>(null);
  const [remindedIds, setRemindedIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('ibc_live_reminders');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const displayList: DisplayLiveSession[] = useMemo(() => {
    if (sessions.length > 0) {
      return sessions.map((s) => ({
        id: s.id,
        title: s.title,
        program: s.program,
        schedule: s.schedule,
        instructor: s.instructor,
        cohort: s.cohort,
        status: s.status,
        description:
          s.description ||
          'Join the scheduled live lecture, ask questions in real time, and review accompanying module notes in the Student Portal.',
        streamUrl: s.streamUrl,
      }));
    }
    return DEFAULT_LIVE_SESSIONS;
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    if (selectedProgram === 'All Programs') return displayList;
    return displayList.filter(
      (item) => item.program === selectedProgram || item.program === 'All Programs'
    );
  }, [displayList, selectedProgram]);

  const toggleReminder = (id: string) => {
    setRemindedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem('ibc_live_reminders', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const activeEmbedUrl = activeSession ? getYouTubeEmbedUrl(activeSession.streamUrl) : null;

  return (
    <section
      id="live-sessions"
      className="bg-white border-y border-[#e6d3dc] py-14 px-[5%]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#7a1c4b] tabular-nums mb-2">
              02. Live Sessions
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2a1f24] tracking-tight">
              Live Classes &amp; Campus Schedule
            </h2>
            <p className="text-sm sm:text-base text-[#5a4b52] mt-2 leading-relaxed">
              Join scheduled theology lectures, weekend cohorts, and chapel gatherings via live stream with real-time campus notifications.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 border border-[#e6d3dc] bg-[#fdf8fa] p-1 rounded-lg"
            role="tablist"
            aria-label="Filter live sessions by program"
          >
            {LIVE_SESSION_PROGRAMS.map((prog) => {
              const active = selectedProgram === prog;
              return (
                <button
                  key={prog}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedProgram(prog)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-[#7a1c4b] text-white'
                      : 'text-[#5a4b52] hover:text-[#7a1c4b] hover:bg-white'
                  }`}
                >
                  {prog}
                </button>
              );
            })}
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="rounded-xl border border-[#e6d3dc] bg-[#fdf8fa] p-8 text-center text-sm text-[#5a4b52]">
            No scheduled sessions for {selectedProgram} right now. Select All Programs to view campus chapel and cross-level gatherings.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSessions.map((session) => {
              const isLive = session.status === 'live';
              const isRecorded = session.status === 'recorded';
              const isReminded = Boolean(remindedIds[session.id]);

              return (
                <article
                  key={session.id}
                  className="flex flex-col justify-between rounded-xl border border-[#e6d3dc] bg-[#fdf8fa] hover:border-[#7a1c4b]/50 transition p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-3 text-xs font-bold">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 uppercase tracking-wider whitespace-nowrap shrink-0 ${
                            isLive
                              ? 'text-[#7a1c4b]'
                              : isRecorded
                                ? 'text-[#2e7d32]'
                                : 'text-[#5a4b52]'
                          }`}
                        >
                          {isLive ? <Radio className="w-3.5 h-3.5" /> : <Calendar className="w-3.5 h-3.5" />}
                          {isLive ? 'Live Now' : isRecorded ? 'Recorded' : 'Scheduled'}
                        </span>
                        <span className="text-[#c5b0b9]" aria-hidden="true">·</span>
                        <span className="text-[#2e7d32] truncate">{session.program}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleReminder(session.id)}
                        title={isReminded ? 'Remove reminder' : 'Set reminder notification'}
                        aria-label={isReminded ? 'Remove reminder' : 'Set reminder'}
                        className={`p-1.5 rounded-md border shrink-0 transition cursor-pointer ${
                          isReminded
                            ? 'bg-[#f4b41a]/20 border-[#f4b41a] text-[#521031]'
                            : 'bg-white border-[#e6d3dc] text-[#5a4b52] hover:border-[#7a1c4b] hover:text-[#7a1c4b]'
                        }`}
                      >
                        {isReminded ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <h3 className="text-lg font-extrabold text-[#2a1f24] leading-snug mb-3">
                      {session.title}
                    </h3>

                    <div className="space-y-1.5 text-xs sm:text-sm text-[#5a4b52] mb-5">
                      <p className="flex items-center gap-2 tabular-nums">
                        <Clock className="w-4 h-4 text-[#7a1c4b] shrink-0" />
                        <span>{session.schedule}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#2e7d32] shrink-0" />
                        <span>
                          {session.instructor} <span className="text-[#b89fa9]">·</span> {session.cohort}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#e6d3dc] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveSession(session)}
                      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
                        isLive
                          ? 'bg-[#7a1c4b] text-white hover:bg-[#521031]'
                          : 'bg-white text-[#7a1c4b] border border-[#7a1c4b]/40 hover:bg-[#7a1c4b] hover:text-white'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      {isLive ? 'Join Live Session' : 'View Stream Details'}
                    </button>
                    {isReminded && (
                      <span className="text-[11px] font-bold text-[#2e7d32] whitespace-nowrap shrink-0">
                        Reminder Set
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Stream Details / Live Viewer Modal */}
      {activeSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-session-modal-title"
          onClick={() => setActiveSession(null)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl border border-[#e6d3dc] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#521031] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#f4b41a] mb-1">
                  {activeSession.status === 'live'
                    ? 'Live Now'
                    : activeSession.status === 'recorded'
                      ? 'Recorded Replay'
                      : 'Scheduled Broadcast'}{' '}
                  · {activeSession.program}
                </p>
                <h3
                  id="live-session-modal-title"
                  className="text-lg sm:text-xl font-extrabold leading-tight"
                >
                  {activeSession.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSession(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
                aria-label="Close session details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {activeEmbedUrl ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-[#e6d3dc]">
                  <iframe
                    src={activeEmbedUrl}
                    title={activeSession.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-[#e6d3dc] bg-[#fdf8fa] p-6 text-center space-y-2">
                  <Video className="w-8 h-8 text-[#7a1c4b] mx-auto" />
                  <p className="text-sm font-bold text-[#2a1f24]">
                    {activeSession.status === 'live'
                      ? 'Live Broadcast Ready in Student Portal'
                      : 'Stream Link Opens 15 Minutes Before Class'}
                  </p>
                  <p className="text-xs text-[#5a4b52] max-w-md mx-auto">
                    Enrolled cohort members receive the direct broadcast link inside their portal dashboard and campus notification feed.
                  </p>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3 text-sm bg-[#fdf8fa] border border-[#e6d3dc] rounded-xl p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#7a1c4b]">
                    Schedule
                  </p>
                  <p className="font-semibold text-[#2a1f24] tabular-nums mt-0.5">
                    {activeSession.schedule}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#7a1c4b]">
                    Instructor &amp; Cohort
                  </p>
                  <p className="font-semibold text-[#2a1f24] mt-0.5">
                    {activeSession.instructor} · {activeSession.cohort}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#4a3b42] leading-relaxed">
                {activeSession.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#e6d3dc]">
                <button
                  type="button"
                  onClick={() => toggleReminder(activeSession.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer ${
                    remindedIds[activeSession.id]
                      ? 'bg-[#f4b41a]/20 border-[#f4b41a] text-[#521031]'
                      : 'bg-white border-[#e6d3dc] text-[#2a1f24] hover:border-[#7a1c4b]'
                  }`}
                >
                  {remindedIds[activeSession.id] ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Reminder Enabled
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5" /> Notify Me Before Class
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  {activeSession.streamUrl && /^https?:\/\//.test(activeSession.streamUrl) && (
                    <a
                      href={activeSession.streamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border border-[#e6d3dc] text-[#2a1f24] hover:border-[#7a1c4b] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> External Stream
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSession(null);
                      onOpenPortal();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold bg-[#7a1c4b] text-white hover:bg-[#521031] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Student Portal <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

interface SmartElearningShowcaseProps {
  onOpenPortal: () => void;
}

const ELEARNING_HIGHLIGHTS = [
  {
    icon: Video,
    title: 'Recorded YouTube Video Lectures & Live Replays',
    detail: 'Rewatch theology lectures, homiletics demonstrations, and chapel sermons anytime on phone or computer.',
  },
  {
    icon: BookOpenCheck,
    title: 'Level-Locked Course Codes, Modules & Lecture Notes',
    detail: 'Approved students automatically unlock their exact Certificate, Diploma, Bachelor’s, or Master’s course sequence.',
  },
  {
    icon: FileText,
    title: 'Assignments, Homework, Research & Final Exam Checks',
    detail: 'Structured weekly coursework, exegetical papers, self-check quizzes, and auto-graded module exams.',
  },
  {
    icon: MessageSquare,
    title: 'Continuous Scores, Grades (100%) & Direct Faculty Chat',
    detail: 'Track Continuous (40%), Research/Assignments (20%), and Final Exam (40%) scores alongside direct instructor correspondence.',
  },
];

export const SmartElearningShowcase: React.FC<SmartElearningShowcaseProps> = ({
  onOpenPortal,
}) => {
  return (
    <section
      id="elearning"
      className="bg-[#521031] text-white py-14 px-[5%]"
    >
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#f4b41a] tabular-nums">
            03. Distance Learning
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
            Smart E-Learning Classroom
          </h2>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed">
            Enrolled students access video lectures, study modules, assignments, research papers, auto-graded final exams, and direct teacher correspondence.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenPortal}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#f4b41a] text-[#2a1f24] text-sm font-extrabold hover:bg-[#e5a60e] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              Open Student Portal
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-white/65 tabular-nums pt-2">
            Grading Structure: Continuous 40% · Research &amp; Assignments 20% · Final Exam 40%
          </p>
        </div>

        <div className="lg:col-span-7 divide-y divide-white/15 border-y border-white/15">
          {ELEARNING_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="py-5 flex items-start gap-4"
              >
                <div className="w-9 h-9 rounded-lg bg-white/10 text-[#f4b41a] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/75 mt-1 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface LiveSessionsManagerPanelProps {
  currentUserUid: string;
  sessions: LiveSessionRecord[];
  onRefresh: () => Promise<void>;
}

export const LiveSessionsManagerPanel: React.FC<LiveSessionsManagerPanelProps> = ({
  currentUserUid,
  sessions,
  onRefresh,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [program, setProgram] = useState<LiveSessionProgram>("Bachelor's Degree");
  const [schedule, setSchedule] = useState('');
  const [instructor, setInstructor] = useState('');
  const [cohort, setCohort] = useState('');
  const [status, setStatus] = useState<LiveSessionStatus>('scheduled');
  const [description, setDescription] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setProgram("Bachelor's Degree");
    setSchedule('');
    setInstructor('');
    setCohort('');
    setStatus('scheduled');
    setDescription('');
    setStreamUrl('');
  };

  const handleEdit = (s: LiveSessionRecord) => {
    setEditingId(s.id);
    setTitle(s.title);
    setProgram((LIVE_SESSION_PROGRAMS.includes(s.program as LiveSessionProgram)
      ? s.program
      : 'All Programs') as LiveSessionProgram);
    setSchedule(s.schedule);
    setInstructor(s.instructor);
    setCohort(s.cohort);
    setStatus(s.status);
    setDescription(s.description || '');
    setStreamUrl(s.streamUrl || '');
    setFeedback(null);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (!title.trim() || !schedule.trim() || !instructor.trim() || !cohort.trim()) {
      setErrorMsg('Please fill in session title, schedule, instructor, and cohort.');
      return;
    }
    if (streamUrl.trim() && !/^https?:\/\/.+/.test(streamUrl.trim())) {
      setErrorMsg('Stream URL must start with https:// or http:// (or leave blank).');
      return;
    }
    setBusy(true);
    try {
      if (editingId) {
        await updateLiveSession(editingId, {
          title,
          program,
          schedule,
          instructor,
          cohort,
          status,
          description,
          streamUrl,
        });
        setFeedback('Live session updated on the Home Page schedule.');
      } else {
        await createLiveSession(currentUserUid, {
          title,
          program,
          schedule,
          instructor,
          cohort,
          status,
          description,
          streamUrl,
        });
        setFeedback('Live session published to the Home Page schedule.');
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save live session.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    setFeedback(null);
    setBusy(true);
    try {
      await deleteLiveSession(id);
      if (editingId === id) resetForm();
      setFeedback('Live session removed.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete session.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#e6d3dc] rounded-xl p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-extrabold text-[#521031]">
              {editingId ? 'Edit Live Class Session' : 'Schedule New Live Class / Chapel'}
            </h3>
            <p className="text-xs text-[#5a4b52]">
              Published sessions immediately appear in the 02. Live Sessions section on the Home Page.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-[#7a1c4b] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {errorMsg && (
          <p className="mb-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3 py-2">
            {errorMsg}
          </p>
        )}
        {feedback && (
          <p className="mb-3 rounded-lg bg-green-50 border border-green-200 text-[#2e7d32] text-xs font-semibold px-3 py-2">
            {feedback}
          </p>
        )}

        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Session Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Biblical Foundations of Strategic Leadership"
              className="w-full rounded-lg border border-[#d6c2cb] px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Academic Program *</label>
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value as LiveSessionProgram)}
              className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            >
              {LIVE_SESSION_PROGRAMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Broadcast Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LiveSessionStatus)}
              className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            >
              <option value="live">Live Now</option>
              <option value="scheduled">Scheduled</option>
              <option value="recorded">Recorded Replay</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Day &amp; Time Schedule *</label>
            <input
              type="text"
              required
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Saturday · 09:00 – 11:00 EAT"
              className="w-full rounded-lg border border-[#d6c2cb] px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Instructor *</label>
            <input
              type="text"
              required
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="Dr. Samuel Bekele"
              className="w-full rounded-lg border border-[#d6c2cb] px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Cohort / Audience *</label>
            <input
              type="text"
              required
              value={cohort}
              onChange={(e) => setCohort(e.target.value)}
              placeholder="BTh Distance Batch A"
              className="w-full rounded-lg border border-[#d6c2cb] px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
              YouTube Live / Meeting URL (optional)
            </label>
            <input
              type="url"
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-lg border border-[#d6c2cb] px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of the lecture topic or chapel gathering."
              className="w-full rounded-lg border border-[#d6c2cb] px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#7a1c4b] text-white text-xs font-extrabold hover:bg-[#521031] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Live Session'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#e6d3dc] rounded-xl p-5">
        <h4 className="text-sm font-extrabold text-[#521031] mb-3">
          Scheduled Sessions ({sessions.length})
        </h4>
        {sessions.length === 0 ? (
          <p className="text-xs text-[#5a4b52]">
            No custom sessions saved yet. The Home Page currently displays the 3 starter IBC live class entries until you publish your first custom session above.
          </p>
        ) : (
          <div className="divide-y divide-[#e6d3dc]">
            {sessions.map((s) => (
              <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#7a1c4b] tabular-nums">
                    {s.status.toUpperCase()} · {s.program} · {s.schedule}
                  </p>
                  <p className="text-sm font-bold text-[#2a1f24] truncate">{s.title}</p>
                  <p className="text-xs text-[#5a4b52]">{s.instructor} · {s.cohort}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(s)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e6d3dc] text-xs font-bold text-[#2a1f24] hover:border-[#7a1c4b] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(s.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
