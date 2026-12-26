import { useEffect, useRef, useState } from 'react';
import { Bot, GraduationCap, MessageSquare, Send, ShieldCheck, X } from 'lucide-react';
import { IBC_CONTACT } from '../data/ibcData';
import { MessageLinks } from './MessageLinks';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatAssistantProps {
  currentUserUid?: string | null;
  isApprovedAccount?: boolean;
  onOpenPortalChat?: (channel: 'teachers' | 'admin') => void;
}

const QUICK_PROMPTS = [
  'How do I apply?',
  'List all academic programs',
  'Contact & phone numbers',
  'የኮሌጁ ተልዕኮ ምንድን ነው?',
  'Koorsiiwwan jiran maal faa dha?',
];

export function ChatAssistant({
  currentUserUid,
  isApprovedAccount = false,
  onOpenPortalChat,
}: ChatAssistantProps) {
  const [open, setOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'ai' | 'teachers' | 'admin'>('ai');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Welcome to ISSACHOR BIBLE COLLEGE (ይሳኮር ባይብል ኮሌጅ). Ask me anything in English, አማርኛ, or Afaan Oromoo about programs, courses, admissions, faith statements, or the 15-chapter handbook.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, drawerTab]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError('');
    setInput('');
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-6),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to reach the academic assistant right now.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the academic assistant right now. Please call +251 917 089 715 or message WhatsApp/Telegram +251 956 572 400.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-5 right-5 z-40">
      {open ? (
        <div className="w-[360px] max-w-[92vw] h-[510px] max-h-[80vh] bg-white border border-[#e6d5de] rounded-xl shadow-2xl flex flex-col overflow-hidden">
          <div className="bg-[#521031] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-display font-bold text-sm leading-tight">
                IBC Chat: AI · Teachers · Admin
              </p>
              <p className="text-[11px] text-[#f4b41a]">English · አማርኛ · Afaan Oromoo</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat assistant"
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 bg-[#f6eef2] border-b border-[#e6d5de] p-1 gap-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setDrawerTab('ai')}
              className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-md transition cursor-pointer ${
                drawerTab === 'ai'
                  ? 'bg-[#7a1c4b] text-white'
                  : 'text-[#521031] hover:bg-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              AI Tutor
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('teachers')}
              className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-md transition cursor-pointer ${
                drawerTab === 'teachers'
                  ? 'bg-[#2e7d32] text-white'
                  : 'text-[#521031] hover:bg-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Teachers
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('admin')}
              className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-md transition cursor-pointer ${
                drawerTab === 'admin'
                  ? 'bg-[#521031] text-white'
                  : 'text-[#521031] hover:bg-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </button>
          </div>

          {drawerTab === 'ai' ? (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fcf8fa]">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`text-sm leading-relaxed rounded-lg px-3.5 py-2.5 max-w-[88%] whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#7a1c4b] text-white ml-auto'
                        : 'bg-white border border-[#e6d5de] text-[#2a1f24] mr-auto'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}
                {loading && (
                  <div className="text-xs text-[#5f4b54] bg-white border border-[#e6d5de] rounded-lg px-3 py-2 w-fit">
                    Thinking…
                  </div>
                )}
                {error && (
                  <div className="text-xs text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-2">
                    {error}
                  </div>
                )}
              </div>

              <div className="px-3 py-2 bg-white border-t border-[#e6d5de] flex gap-1.5 overflow-x-auto">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="px-2.5 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[11px] font-semibold text-[#521031] whitespace-nowrap hover:border-[#7a1c4b] cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="p-2.5 bg-white border-t border-[#e6d5de] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask AI about courses or admissions..."
                  className="flex-1 px-3 py-2 text-sm bg-[#fcf8fa] border border-[#e6d5de] rounded-md focus:outline-none focus:border-[#7a1c4b]"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="p-2 rounded-md bg-[#f4b41a] text-[#2a1f24] hover:bg-[#e0a20f] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-5 bg-[#fcf8fa] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#e6d5de] flex items-center justify-center text-[#7a1c4b]">
                  {drawerTab === 'teachers' ? (
                    <GraduationCap className="w-5 h-5 text-[#2e7d32]" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-[#521031]" />
                  )}
                </div>
                <h3 className="font-display text-lg font-bold text-[#521031]">
                  {drawerTab === 'teachers'
                    ? 'Direct Chat with Faculty Teachers'
                    : 'Direct Chat with IBC Admin Office'}
                </h3>
                <p className="text-xs text-[#5f4b54] leading-relaxed">
                  {drawerTab === 'teachers'
                    ? 'Ask theology instructors about course assignments, grades, E-Learning lessons, and handbook quizzes inside your enrolled Student Portal.'
                    : 'Message the Registrar, Cashier, or General Admin directly inside the campus communications workspace or reach Admissions via WhatsApp & Telegram.'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenPortalChat?.(drawerTab);
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] transition cursor-pointer"
                >
                  {currentUserUid && isApprovedAccount
                    ? `Open ${drawerTab === 'teachers' ? 'Teachers Chat' : 'Admin Office Chat'} Workspace`
                    : 'Sign In / Open Portal Chat'}
                </button>
              </div>

              <div className="bg-white border border-[#e6d5de] rounded-xl p-3.5 space-y-2 text-xs">
                <p className="font-bold text-[#521031]">Immediate Office Contacts</p>
                <p className="text-[#5f4b54] tabular-nums">
                  Admissions &amp; Telebirr Desk:{' '}
                  <a href={IBC_CONTACT.phone1Href} className="font-semibold text-[#7a1c4b] hover:underline">
                    {IBC_CONTACT.phone1}
                  </a>
                </p>
                <MessageLinks size="sm" />
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-[#7a1c4b] text-white text-xs sm:text-sm font-bold shadow-lg border-2 border-[#f4b41a] hover:bg-[#521031] transition-colors cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#f4b41a]" />
          <span>Chat · AI / Staff</span>
        </button>
      )}
    </div>
  );
}
