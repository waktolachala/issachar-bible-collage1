import { useEffect, useRef, useState } from 'react';
import { Bot, GraduationCap, MessageSquare, Send, ShieldCheck, Sparkles } from 'lucide-react';
import type {
  AdminAssignableRole,
  AdminDirectoryRecord,
  UserProfileRecord,
} from '../lib/ibcService';
import type {
  ActiveAudioCallState,
  LiveCommPacket,
  OnlineStaffMember,
} from '../hooks/useCampusCommHub';
import { CampusCommHubPanel } from './CampusCommHubPanel';
import { FacultyChatPanel } from './FacultyChatPanel';

type ChatChannel = 'ai' | 'teachers' | 'admin';

interface AiChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const AI_QUICK_PROMPTS = [
  'Summarize the core courses in Bachelor of Theology (BTh)',
  'Explain 1 Chronicles 12:32 and ISSACHOR BIBLE COLLEGE motto',
  'Help me prepare for Chapter 1–5 Handbook Quiz',
  'What are the official bank accounts & Telebirr details?',
  'የመጽሐፍ ቅዱስ ትምህርት ፕሮግራሞችን አብራራልኝ',
  'Koorsiiwwan E-Learning fi Class Learning maal faa dha?',
];

interface CollegeChatHubProps {
  currentUserUid: string;
  currentUserName: string;
  staffRole: AdminAssignableRole | null;
  studentProfile?: UserProfileRecord | null;
  usersDirectory?: UserProfileRecord[];
  adminsDirectory?: AdminDirectoryRecord[];
  wsConnected?: boolean;
  onlineStaff?: OnlineStaffMember[];
  lastLiveComm?: LiveCommPacket | null;
  activeCall?: ActiveAudioCallState | null;
  onStartAudioCall?: (targetUserId: string, targetName: string) => Promise<void>;
  onBroadcastCommunication?: (payload: {
    commId: string;
    recipientTarget: string;
    messageType: string;
    referenceNumber?: string;
    subject: string;
    bodyContent: string;
  }) => void;
  showToast: (msg: string) => void;
  initialChannel?: ChatChannel;
}

export function CollegeChatHub({
  currentUserUid,
  currentUserName,
  staffRole,
  studentProfile,
  usersDirectory = [],
  adminsDirectory = [],
  wsConnected = false,
  onlineStaff = [],
  lastLiveComm = null,
  activeCall = null,
  onStartAudioCall,
  onBroadcastCommunication,
  showToast,
  initialChannel = 'ai',
}: CollegeChatHubProps) {
  const [channel, setChannel] = useState<ChatChannel>(initialChannel);
  useEffect(() => {
    if (initialChannel) {
      setChannel(initialChannel);
    }
  }, [initialChannel]);
  const [aiMode, setAiMode] = useState<'study' | 'admissions' | 'general'>('study');
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      text: `Shalom ${currentUserName || 'Student'}! I am the ISSACHOR BIBLE COLLEGE AI Tutor & Campus Advisor. Ask me anything about theological studies, E-Learning modules, Bachelor/Master courses, or admissions in English, አማርኛ, or Afaan Oromoo.`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [aiMessages, aiLoading, channel]);

  const sendAiMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || aiLoading) return;
    setAiError('');
    setAiInput('');
    const historySnapshot = aiMessages.slice(-8);
    setAiMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setAiLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          mode: aiMode,
          history: historySnapshot,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to reach AI advisor right now.');
      }
      setAiMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the AI study advisor right now.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Unified Channel Selector Header */}
      <div className="bg-white border border-[#e6d5de] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b] flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            Unified Campus Communications
          </p>
          <h2 className="font-display text-2xl font-bold text-[#521031] mt-0.5">
            Chat with AI, Teachers &amp; Admin
          </h2>
          <p className="text-xs text-[#5f4b54] mt-0.5">
            Switch between AI Study Tutor, direct Faculty Teachers, and College Administration support.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setChannel('ai')}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              channel === 'ai'
                ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                : 'bg-[#fcf8fa] text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Chat with AI</span>
          </button>
          <button
            type="button"
            onClick={() => setChannel('teachers')}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              channel === 'teachers'
                ? 'bg-[#2e7d32] text-white border-[#2e7d32]'
                : 'bg-[#fcf8fa] text-[#521031] border-[#e6d5de] hover:border-[#2e7d32]'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Teachers</span>
          </button>
          <button
            type="button"
            onClick={() => setChannel('admin')}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              channel === 'admin'
                ? 'bg-[#521031] text-white border-[#521031]'
                : 'bg-[#fcf8fa] text-[#521031] border-[#e6d5de] hover:border-[#521031]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Office</span>
          </button>
        </div>
      </div>

      {/* CHANNEL 1: CHAT WITH AI */}
      {channel === 'ai' && (
        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-[#fdf8fa] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#7a1c4b] text-[#f4b41a] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#521031]">
                  ISSACHOR AI Study Tutor &amp; Campus Advisor
                </h3>
                <p className="text-[11px] text-[#5f4b54]">
                  English · አማርኛ · Afaan Oromoo · Instant biblical &amp; academic support
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-white border border-[#e6d5de] rounded-lg p-1 text-xs">
              {(
                [
                  { id: 'study', label: 'Bible & Study' },
                  { id: 'admissions', label: 'Admissions & Fees' },
                  { id: 'general', label: 'General' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAiMode(m.id)}
                  className={`px-2.5 py-1 rounded font-semibold transition cursor-pointer ${
                    aiMode === m.id
                      ? 'bg-[#7a1c4b] text-white'
                      : 'text-[#5f4b54] hover:text-[#521031]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={scrollRef}
            className="p-5 space-y-3 min-h-[320px] max-h-[440px] overflow-y-auto bg-[#fcf8fa]"
          >
            {aiMessages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap border ${
                    m.role === 'user'
                      ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                      : 'bg-white text-[#2a1f24] border-[#e6d5de]'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-75">
                    {m.role === 'user' ? currentUserName || 'You' : 'IBC AI Tutor'}
                  </p>
                  <p>{m.text}</p>
                </div>
              </div>
            ))}
            {aiLoading && (
              <div className="bg-white border border-[#e6d5de] rounded-xl px-4 py-2.5 text-xs text-[#5f4b54] w-fit">
                Thinking and preparing response…
              </div>
            )}
            {aiError && (
              <div className="bg-[#fef2f2] border border-[#fecaca] rounded-lg px-4 py-2.5 text-xs font-semibold text-[#b91c1c]">
                {aiError}
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 bg-white border-t border-[#e6d5de] flex gap-2 overflow-x-auto">
            {AI_QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendAiMessage(q)}
                className="px-3 py-1 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-[11px] font-semibold text-[#521031] whitespace-nowrap hover:border-[#7a1c4b] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendAiMessage(aiInput);
            }}
            className="p-3.5 bg-[#fdf8fa] border-t border-[#e6d5de] flex items-center gap-2.5"
          >
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="Ask AI about courses, theology, E-Learning, or your assignments..."
              className="flex-1 px-3.5 py-2.5 bg-white border border-[#d6c2cb] rounded-lg text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#f4b41a] text-[#2a1f24] text-xs font-extrabold hover:bg-[#e0a20f] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      )}

      {/* CHANNEL 2: CHAT WITH TEACHERS */}
      {channel === 'teachers' && (
        <FacultyChatPanel
          mode={staffRole ? 'faculty' : 'student'}
          currentUserUid={currentUserUid}
          currentUserName={currentUserName}
          studentProfile={studentProfile}
        />
      )}

      {/* CHANNEL 3: CHAT WITH ADMIN */}
      {channel === 'admin' && (
        <CampusCommHubPanel
          currentUserUid={currentUserUid}
          currentUserName={currentUserName}
          staffRole={staffRole}
          usersDirectory={usersDirectory}
          adminsDirectory={adminsDirectory}
          wsConnected={wsConnected}
          onlineStaff={onlineStaff}
          lastLiveComm={lastLiveComm}
          activeCall={activeCall}
          onStartAudioCall={onStartAudioCall}
          onBroadcastCommunication={onBroadcastCommunication || (() => undefined)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
