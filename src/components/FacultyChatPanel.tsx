import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Send, MessageSquare, RefreshCw, UserCheck } from 'lucide-react';
import {
  listAllFacultyMessages,
  listStudentFacultyMessages,
  sendFacultyMessage,
  type FacultyMessageRecord,
  type UserProfileRecord,
} from '../lib/ibcService';
import { ALL_COURSES } from '../data/ibcData';

interface FacultyChatPanelProps {
  mode: 'student' | 'faculty';
  currentUserUid: string;
  currentUserName: string;
  studentProfile?: UserProfileRecord | null;
}

function formatMsgTime(msg: FacultyMessageRecord): string {
  if (!msg.createdAt) return 'Just now';
  try {
    return msg.createdAt.toDate().toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const FacultyChatPanel: React.FC<FacultyChatPanelProps> = ({
  mode,
  currentUserUid,
  currentUserName,
  studentProfile,
}) => {
  const [messages, setMessages] = useState<FacultyMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [courseCode, setCourseCode] = useState('GENERAL');
  const [selectedStudentUid, setSelectedStudentUid] = useState<string>('');

  const levelCourseOptions = useMemo(() => {
    const track = (studentProfile?.programTrack || '').toLowerCase();
    let filtered = ALL_COURSES;
    if (
      track.includes('master') ||
      track.includes('mdiv') ||
      track.includes('mabs') ||
      track.includes('macl') ||
      track.includes('thm') ||
      track.includes('mam')
    ) {
      filtered = ALL_COURSES.filter((c) =>
        ['mdiv', 'counseling', 'missiology', 'leadership', 'biblical'].includes(c.program),
      );
    } else if (track.includes('bachelor') || track.includes('bth') || track.includes('degree')) {
      filtered = ALL_COURSES.filter((c) => c.program === 'degree');
    } else if (track.includes('diploma')) {
      filtered = ALL_COURSES.filter((c) => c.program === 'diploma');
    } else if (track.includes('certificate')) {
      filtered = ALL_COURSES.filter(
        (c) => c.program === 'certificate' || c.program === 'diploma',
      );
    }
    return filtered.slice(0, 40);
  }, [studentProfile?.programTrack]);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'student') {
        const list = await listStudentFacultyMessages(currentUserUid);
        setMessages(list);
      } else {
        const list = await listAllFacultyMessages();
        // Sort ascending for natural thread display
        list.sort((a, b) => {
          const ta = a.createdAt ? a.createdAt.toMillis() : 0;
          const tb = b.createdAt ? b.createdAt.toMillis() : 0;
          return ta - tb;
        });
        setMessages(list);
        if (list.length > 0 && !selectedStudentUid) {
          setSelectedStudentUid(list[list.length - 1].studentUid);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load faculty correspondence.');
    } finally {
      setLoading(false);
    }
  }, [mode, currentUserUid, selectedStudentUid]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const threads = useMemo(() => {
    if (mode !== 'faculty') return [];
    const map = new Map<
      string,
      {
        studentUid: string;
        studentName: string;
        studentIdCode: string;
        programTrack: string;
        lastMessage: string;
        lastTime: number;
        count: number;
      }
    >();
    messages.forEach((m) => {
      const t = m.createdAt ? m.createdAt.toMillis() : 0;
      const existing = map.get(m.studentUid);
      if (!existing || t >= existing.lastTime) {
        map.set(m.studentUid, {
          studentUid: m.studentUid,
          studentName: m.studentName,
          studentIdCode: m.studentIdCode,
          programTrack: m.programTrack,
          lastMessage: m.body,
          lastTime: t,
          count: (existing?.count || 0) + 1,
        });
      } else {
        existing.count += 1;
      }
    });
    return Array.from(map.values()).sort((a, b) => b.lastTime - a.lastTime);
  }, [messages, mode]);

  const activeThread = useMemo(() => {
    if (mode === 'student') return null;
    return threads.find((t) => t.studentUid === selectedStudentUid) || threads[0] || null;
  }, [mode, threads, selectedStudentUid]);

  const visibleMessages = useMemo(() => {
    if (mode === 'student') return messages;
    if (!activeThread) return [];
    return messages.filter((m) => m.studentUid === activeThread.studentUid);
  }, [messages, mode, activeThread]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = body.trim();
    if (!clean) return;
    setSending(true);
    setError(null);
    try {
      if (mode === 'student') {
        await sendFacultyMessage({
          studentUid: currentUserUid,
          studentName: studentProfile?.displayName || currentUserName,
          studentIdCode: studentProfile?.studentIdCode || 'IBC-PENDING',
          programTrack: studentProfile?.programTrack || 'Theological Studies',
          courseCode,
          senderUid: currentUserUid,
          senderName: studentProfile?.displayName || currentUserName,
          senderRole: 'student',
          body: clean,
        });
      } else {
        if (!activeThread) return;
        const lastCourse = visibleMessages[visibleMessages.length - 1]?.courseCode || 'GENERAL';
        await sendFacultyMessage({
          studentUid: activeThread.studentUid,
          studentName: activeThread.studentName,
          studentIdCode: activeThread.studentIdCode,
          programTrack: activeThread.programTrack,
          courseCode: lastCourse,
          senderUid: currentUserUid,
          senderName: currentUserName,
          senderRole: 'faculty',
          body: clean,
        });
      }
      setBody('');
      await loadMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white border border-[#e6d3dc] rounded-xl overflow-hidden">
      <div className="px-5 py-3.5 bg-[#fdf8fa] border-b border-[#e6d3dc] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <MessageSquare className="w-4 h-4 text-[#7a1c4b] shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[#521031] truncate">
              {mode === 'student' ? 'Direct Faculty Chat & Correspondence' : 'Student–Faculty Correspondence Inbox'}
            </h3>
            <p className="text-[11px] text-[#5a4b52] truncate">
              {mode === 'student'
                ? 'Ask instructors about lectures, assignments, research papers, or final exams.'
                : 'Reply directly to enrolled students from any academic cohort.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadMessages()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e6d3dc] bg-white text-xs font-bold text-[#521031] hover:border-[#7a1c4b] shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="m-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      <div className={`grid ${mode === 'faculty' ? 'md:grid-cols-12' : 'grid-cols-1'}`}>
        {mode === 'faculty' && (
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#e6d3dc] bg-[#fdf8fa]/50 max-h-[420px] overflow-y-auto divide-y divide-[#e6d3dc]">
            {threads.length === 0 ? (
              <p className="p-5 text-xs text-[#5a4b52]">
                No student messages yet. Approved students can message faculty from their Classroom or Dashboard.
              </p>
            ) : (
              threads.map((t) => {
                const active = activeThread?.studentUid === t.studentUid;
                return (
                  <button
                    key={t.studentUid}
                    type="button"
                    onClick={() => setSelectedStudentUid(t.studentUid)}
                    className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                      active ? 'bg-[#7a1c4b]/10' : 'hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#2a1f24] truncate">
                        {t.studentName}
                      </span>
                      <span className="text-[11px] font-bold text-[#7a1c4b] tabular-nums shrink-0">
                        {t.count}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5a4b52] tabular-nums truncate mt-0.5">
                      {t.studentIdCode} · {t.programTrack}
                    </p>
                    <p className="text-xs text-[#5a4b52] truncate mt-1">{t.lastMessage}</p>
                  </button>
                );
              })
            )}
          </aside>
        )}

        <div className={`${mode === 'faculty' ? 'md:col-span-8' : ''} flex flex-col`}>
          <div className="p-4 space-y-3 min-h-[260px] max-h-[380px] overflow-y-auto bg-white">
            {loading && visibleMessages.length === 0 ? (
              <p className="text-xs text-[#5a4b52] text-center py-8">Loading correspondence...</p>
            ) : visibleMessages.length === 0 ? (
              <div className="text-center py-10 space-y-1.5">
                <UserCheck className="w-7 h-7 text-[#7a1c4b]/50 mx-auto" />
                <p className="text-sm font-bold text-[#2a1f24]">
                  {mode === 'student' ? 'Start a conversation with faculty' : 'Select a student thread'}
                </p>
                <p className="text-xs text-[#5a4b52] max-w-sm mx-auto">
                  {mode === 'student'
                    ? 'Choose a course code below and send your question to an IBC instructor.'
                    : 'Messages sent by enrolled students appear here for timely academic guidance.'}
                </p>
              </div>
            ) : (
              visibleMessages.map((m) => {
                const isMine =
                  (mode === 'student' && m.senderRole === 'student') ||
                  (mode === 'faculty' && m.senderRole === 'faculty');
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed border ${
                        isMine
                          ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                          : 'bg-[#fdf8fa] text-[#2a1f24] border-[#e6d3dc]'
                      }`}
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-80 tabular-nums">
                        {m.senderName} · {m.courseCode} · {m.senderRole === 'faculty' ? 'Faculty' : 'Student'}
                      </p>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                    </div>
                    <span className="text-[10px] text-[#7a6870] mt-1 tabular-nums">
                      {formatMsgTime(m)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {(mode === 'student' || activeThread) && (
            <form
              onSubmit={handleSend}
              className="p-3 bg-[#fdf8fa] border-t border-[#e6d3dc] space-y-2.5"
            >
              {mode === 'student' && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[11px] font-bold text-[#521031]">Course Topic:</label>
                  <select
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="rounded-lg border border-[#d6c2cb] bg-white px-2.5 py-1 text-xs font-semibold text-[#2a1f24] focus:outline-none focus:border-[#7a1c4b]"
                  >
                    <option value="GENERAL">General Academic Guidance</option>
                    {levelCourseOptions.map((c) => (
                      <option key={`${c.program}-${c.code}`} value={c.code}>
                        {c.code} — {c.title.en}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={
                    mode === 'student'
                      ? 'Write your question for the instructor...'
                      : `Reply to ${activeThread?.studentName || 'student'}...`
                  }
                  className="flex-1 rounded-lg border border-[#d6c2cb] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7a1c4b] resize-none"
                />
                <button
                  type="submit"
                  disabled={sending || !body.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#7a1c4b] text-white text-xs font-extrabold hover:bg-[#521031] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sending ? 'Sending...' : 'Send'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
