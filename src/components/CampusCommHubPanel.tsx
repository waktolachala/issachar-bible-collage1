import { useCallback, useEffect, useMemo, useState, type RefObject } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCheck,
  FileText,
  Mail,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Radio,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  deleteInternalCommunication,
  listAccessibleCommunications,
  markInternalCommunicationRead,
  sendInternalCommunication,
  validateAndPrepareSafeImage,
  type AdminAssignableRole,
  type AdminDirectoryRecord,
  type InternalCommunicationRecord,
  type InternalMessageType,
  type StaffRole,
  type UserProfileRecord,
} from '../lib/ibcService';
import type {
  ActiveAudioCallState,
  IncomingAudioCallState,
  LiveCommPacket,
  LivePaymentAlarmEvent,
  OnlineStaffMember,
} from '../hooks/useCampusCommHub';

export function CampusLiveAlertsOverlay({
  incomingCall,
  activeCall,
  callStatusNotice,
  paymentAlarmPopup,
  remoteAudioRef,
  onAcceptCall,
  onRejectCall,
  onEndCall,
  onToggleMute,
  onDismissAlarm,
  onOpenPayments,
}: {
  incomingCall: IncomingAudioCallState | null;
  activeCall: ActiveAudioCallState | null;
  callStatusNotice: string;
  paymentAlarmPopup: LivePaymentAlarmEvent | null;
  remoteAudioRef: RefObject<HTMLAudioElement | null>;
  onAcceptCall: () => Promise<void>;
  onRejectCall: () => void;
  onEndCall: () => void;
  onToggleMute: () => void;
  onDismissAlarm: () => void;
  onOpenPayments: () => void;
}) {
  return (
    <>
      <audio ref={remoteAudioRef} autoPlay className="hidden" />

      {/* Incoming Admin/Staff Audio Call Ring Modal */}
      {incomingCall && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#e6d5de] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#2e7d32] text-white flex items-center justify-center shrink-0">
                <PhoneIncoming className="w-5 h-5" />
              </div>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2e7d32]">
                  Incoming Admin Audio Call
                </p>
                <h3 className="font-display text-xl font-bold text-[#521031]">
                  {incomingCall.callerName}
                </h3>
                <p className="text-xs text-[#5f4b54] uppercase font-mono">
                  Role: {incomingCall.callerRole}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void onAcceptCall()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                Accept Call
              </button>
              <button
                type="button"
                onClick={onRejectCall}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c] text-xs font-bold hover:bg-[#fee2e2] cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Call Dock */}
      {activeCall && (
        <div className="fixed bottom-20 md:bottom-5 left-5 z-40 bg-[#521031] text-white border border-[#f4b41a]/40 rounded-xl px-4 py-3 shadow-xl flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-[#f4b41a] shrink-0" />
            <div>
              <p className="text-xs font-bold leading-tight">{activeCall.peerName}</p>
              <p className="font-mono text-[10px] text-[#f8d7e6] uppercase">
                {activeCall.status === 'calling' ? 'Ringing...' : 'Live Audio Connected'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="px-2.5 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {activeCall.muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {activeCall.muted ? 'Unmute' : 'Mute'}
            </button>
            <button
              type="button"
              onClick={onEndCall}
              className="px-2.5 py-1.5 rounded-md bg-[#b91c1c] hover:bg-[#991b1b] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              End
            </button>
          </div>
        </div>
      )}

      {/* Live Call Notice Banner */}
      {callStatusNotice && (
        <div className="fixed top-20 right-5 z-40 bg-[#2a1f24] text-white px-4 py-2.5 rounded-lg shadow-lg text-xs font-semibold">
          {callStatusNotice}
        </div>
      )}

      {/* Live Tuition Payment Alarm Modal */}
      {paymentAlarmPopup && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#fecaca] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#b91c1c] text-white flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#b91c1c]">
                  IBC Finance &amp; Registrar Office · Payment Alarm
                </p>
                <h3 className="font-display text-xl font-bold text-[#521031]">
                  Tuition Balance Reminder
                </h3>
              </div>
            </div>
            <p className="text-sm text-[#2a1f24] leading-relaxed bg-[#fef2f2] border border-[#fecaca] rounded-lg p-4">
              {paymentAlarmPopup.message}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onDismissAlarm}
                className="px-4 py-2 rounded-md border border-[#e6d5de] text-xs font-bold text-[#5f4b54] hover:text-[#2a1f24] cursor-pointer"
              >
                Acknowledge
              </button>
              <button
                type="button"
                onClick={() => {
                  onDismissAlarm();
                  onOpenPayments();
                }}
                className="px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
              >
                Go to My Payments
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface CampusCommHubPanelProps {
  currentUserUid: string;
  currentUserName: string;
  staffRole: AdminAssignableRole | null;
  usersDirectory?: UserProfileRecord[];
  adminsDirectory?: AdminDirectoryRecord[];
  wsConnected: boolean;
  onlineStaff: OnlineStaffMember[];
  lastLiveComm: LiveCommPacket | null;
  activeCall: ActiveAudioCallState | null;
  onStartAudioCall?: (targetUserId: string, targetName: string) => Promise<void>;
  onBroadcastCommunication: (payload: {
    commId: string;
    recipientTarget: string;
    messageType: string;
    referenceNumber?: string;
    subject: string;
    bodyContent: string;
  }) => void;
  showToast: (msg: string) => void;
}

export function CampusCommHubPanel({
  currentUserUid,
  currentUserName,
  staffRole,
  usersDirectory = [],
  adminsDirectory = [],
  wsConnected,
  onlineStaff,
  lastLiveComm,
  activeCall,
  onStartAudioCall,
  onBroadcastCommunication,
  showToast,
}: CampusCommHubPanelProps) {
  const isStaffOrAdmin = staffRole !== null;
  const [items, setItems] = useState<InternalCommunicationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'ALL' | InternalMessageType>('ALL');

  // Composer state
  const [messageType, setMessageType] = useState<InternalMessageType>(
    isStaffOrAdmin ? 'OFFICIAL_LETTER' : 'CHAT'
  );
  const [recipientTarget, setRecipientTarget] = useState<string>(
    isStaffOrAdmin ? 'ALL_STAFF' : 'ALL_TEACHERS'
  );
  const [referenceNumber, setReferenceNumber] = useState(
    isStaffOrAdmin ? `IBC/LTR/${new Date().getFullYear()}/014` : ''
  );
  const [subject, setSubject] = useState('');
  const [bodyContent, setBodyContent] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [sending, setSending] = useState(false);

  const loadComms = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listAccessibleCommunications(currentUserUid, staffRole);
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, [currentUserUid, staffRole]);

  useEffect(() => {
    void loadComms();
  }, [loadComms, lastLiveComm?.sentAtIso]);

  const selectableRecipients = useMemo(() => {
    const out: { value: string; label: string }[] = [];
    if (isStaffOrAdmin) {
      out.push({ value: 'ALL_ADMINS', label: 'Broadcast: All Administrators' });
      out.push({ value: 'ALL_STAFF', label: 'Broadcast: All Staff & Faculty' });
      out.push({ value: 'ALL_TEACHERS', label: 'Broadcast: All Teachers' });
      out.push({ value: 'ALL_USERS', label: 'Broadcast: All Students & Staff' });
    } else {
      out.push({ value: 'ALL_ADMINS', label: 'College Administration Office (All Admins)' });
      out.push({ value: 'ALL_TEACHERS', label: 'Faculty Teaching Desk (All Teachers)' });
    }
    const seen = new Set<string>();
    for (const adm of adminsDirectory) {
      if (adm.uid !== currentUserUid && !seen.has(adm.uid)) {
        seen.add(adm.uid);
        out.push({
          value: adm.uid,
          label: `${adm.displayName || adm.email} (${adm.role.toUpperCase()})`,
        });
      }
    }
    for (const st of onlineStaff) {
      if (st.uid !== currentUserUid && !seen.has(st.uid)) {
        seen.add(st.uid);
        out.push({
          value: st.uid,
          label: `${st.displayName} (${st.staffRole.toUpperCase()} · Online)`,
        });
      }
    }
    if (isStaffOrAdmin) {
      for (const u of usersDirectory) {
        if (u.userId !== currentUserUid && !seen.has(u.userId)) {
          seen.add(u.userId);
          out.push({
            value: u.userId,
            label: `${u.displayName} (${u.studentIdCode})`,
          });
        }
      }
    }
    return out;
  }, [isStaffOrAdmin, adminsDirectory, onlineStaff, usersDirectory, currentUserUid]);

  useEffect(() => {
    if (!isStaffOrAdmin && selectableRecipients.length > 0) {
      const hasCurrent = selectableRecipients.some((r) => r.value === recipientTarget);
      if (!hasCurrent) {
        setRecipientTarget(selectableRecipients[0].value);
      }
    }
  }, [isStaffOrAdmin, selectableRecipients, recipientTarget]);

  const filteredItems = useMemo(() => {
    if (filterType === 'ALL') return items;
    return items.filter((it) => it.messageType === filterType);
  }, [items, filterType]);

  const unreadCount = useMemo(
    () => items.filter((it) => !it.isRead && it.senderId !== currentUserUid).length,
    [items, currentUserUid]
  );

  const handleAttachment = async (file: File | null) => {
    setUploadError('');
    if (!file) {
      setAttachmentName('');
      setAttachmentDataUrl('');
      return;
    }
    try {
      const safe = await validateAndPrepareSafeImage(file, {
        maxRawBytes: 4 * 1024 * 1024,
        maxWidth: 800,
        maxDataUrlLength: 170000,
      });
      setAttachmentName(safe.safeName);
      setAttachmentDataUrl(safe.dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File blocked by security guard.');
      setAttachmentName('');
      setAttachmentDataUrl('');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientTarget || !subject.trim() || !bodyContent.trim()) return;
    setSending(true);
    try {
      const senderRole: StaffRole = staffRole ?? 'student';
      const commId = await sendInternalCommunication({
        senderId: currentUserUid,
        senderName: currentUserName,
        senderRole,
        recipientTarget,
        messageType: isStaffOrAdmin ? messageType : 'CHAT',
        referenceNumber: isStaffOrAdmin && messageType === 'OFFICIAL_LETTER' ? referenceNumber : '',
        subject,
        bodyContent,
        attachmentName,
        attachmentDataUrl,
      });
      onBroadcastCommunication({
        commId,
        recipientTarget,
        messageType: isStaffOrAdmin ? messageType : 'CHAT',
        referenceNumber: isStaffOrAdmin && messageType === 'OFFICIAL_LETTER' ? referenceNumber : '',
        subject,
        bodyContent,
      });
      setSubject('');
      setBodyContent('');
      setAttachmentName('');
      setAttachmentDataUrl('');
      await loadComms();
      showToast(
        messageType === 'OFFICIAL_LETTER'
          ? 'Official college letter dispatched in real time.'
          : 'Message delivered.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to deliver communication.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Hub Status + Online Staff Audio Call Directory (Admins & Staff) */}
      {isStaffOrAdmin && (
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2e7d32]">
                Live Campus Communications &amp; Admin Voice Channel
              </p>
              <h2 className="font-display text-xl font-bold text-[#521031]">
                Online Admins, Staff &amp; Direct Audio Call
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold">
              <Radio className={`w-3.5 h-3.5 ${wsConnected ? 'text-[#2e7d32]' : 'text-[#c98f06]'}`} />
              <span>{wsConnected ? 'Hub Connected (Live)' : 'Connecting to Hub...'}</span>
            </div>
          </div>

          {onlineStaff.length === 0 ? (
            <p className="text-xs text-[#5f4b54]">
              No other staff members are currently connected to the live audio channel. When another Admin or Teacher opens CPanel, they appear here for 1-click WebRTC audio calling.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {onlineStaff.map((member) => {
                const isSelf = member.uid === currentUserUid;
                return (
                  <div
                    key={member.uid}
                    className="p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#2a1f24] truncate">
                        {member.displayName} {isSelf ? '(You)' : ''}
                      </p>
                      <p className="font-mono text-[10px] uppercase text-[#2e7d32]">
                        {member.staffRole} · Online
                      </p>
                    </div>
                    {!isSelf && onStartAudioCall && (
                      <button
                        type="button"
                        disabled={Boolean(activeCall)}
                        onClick={() => void onStartAudioCall(member.uid, member.displayName)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Call
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Composer: Official Letter / Chat / Role Broadcast */}
      <form
        onSubmit={handleSend}
        className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#521031]">
              {isStaffOrAdmin ? 'Send Official Letter, Chat, or Role Broadcast' : 'Send Direct Message'}
            </h3>
            <p className="text-xs text-[#5f4b54]">
              {isStaffOrAdmin
                ? 'Dispatch numbered Official College Letters, department chats, or broadcast memos in real time.'
                : 'Message an administrator or staff member directly.'}
            </p>
          </div>
          {!isStaffOrAdmin && (
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#2e7d32]">
              <Radio className="w-3.5 h-3.5" />
              {wsConnected ? 'Live Inbox' : 'Syncing'}
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {isStaffOrAdmin && (
            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Communication Type
              </label>
              <select
                value={messageType}
                onChange={(e) => setMessageType(e.target.value as InternalMessageType)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs font-semibold"
              >
                <option value="OFFICIAL_LETTER">Official Letter</option>
                <option value="CHAT">Instant Chat</option>
              </select>
            </div>
          )}

          <div className={isStaffOrAdmin ? 'sm:col-span-2' : 'sm:col-span-3'}>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
              Recipient / Broadcast Channel *
            </label>
            <select
              required
              value={recipientTarget}
              onChange={(e) => setRecipientTarget(e.target.value)}
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            >
              {selectableRecipients.length === 0 ? (
                <option value="">Loading recipients...</option>
              ) : (
                selectableRecipients.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              )}
            </select>
          </div>

          {isStaffOrAdmin && messageType === 'OFFICIAL_LETTER' && (
            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Official Reference No.
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="IBC/LTR/2026/014"
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs font-mono"
              />
            </div>
          )}

          <div className={isStaffOrAdmin && messageType === 'OFFICIAL_LETTER' ? 'sm:col-span-2' : 'sm:col-span-3'}>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Official Registrar Notice — Graduation Clearance"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#2a1f24] mb-1">Message / Letter Body *</label>
          <textarea
            required
            rows={4}
            value={bodyContent}
            onChange={(e) => setBodyContent(e.target.value)}
            placeholder="Write the official correspondence or message content here..."
            className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#521031] cursor-pointer">
            <Paperclip className="w-3.5 h-3.5 text-[#7a1c4b]" />
            <span>
              {attachmentName
                ? `Attached: ${attachmentName}`
                : 'Attach Scanned Image (JPEG/PNG/WEBP, virus-checked)'}
            </span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => void handleAttachment(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <button
            type="submit"
            disabled={sending || !recipientTarget}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? 'Sending...' : 'Send Now'}
          </button>
        </div>

        {uploadError && (
          <p className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
            {uploadError}
          </p>
        )}
      </form>

      {/* Inbox & Dispatched Official Letters */}
      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#7a1c4b]" />
            <h3 className="font-sans font-bold text-sm text-[#521031]">
              Letters, Alarms &amp; Messages ({filteredItems.length})
            </h3>
            {unreadCount > 0 && (
              <span className="font-mono text-[11px] font-bold text-[#b91c1c] tabular-nums">
                · {unreadCount} unread
              </span>
            )}
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as 'ALL' | InternalMessageType)}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#e6d5de] rounded-md"
          >
            <option value="ALL">All Communications</option>
            <option value="OFFICIAL_LETTER">Official Letters</option>
            <option value="PAYMENT_ALARM">Payment Alarms</option>
            <option value="CHAT">Direct Chats</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-xs text-[#5f4b54]">Loading inbox...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#5f4b54]">
            No official letters, payment alarms, or messages in your inbox yet.
          </div>
        ) : (
          <div className="divide-y divide-[#f1e6ec]">
            {filteredItems.map((item) => {
              const isAlarm = item.messageType === 'PAYMENT_ALARM';
              const isLetter = item.messageType === 'OFFICIAL_LETTER';
              const Icon = isAlarm ? AlertTriangle : isLetter ? FileText : MessageSquare;
              return (
                <div
                  key={item.id}
                  className={`p-5 space-y-2.5 ${
                    isAlarm ? 'bg-[#fef2f2]/60' : !item.isRead ? 'bg-[#fcf8fa]' : 'bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase font-bold">
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            isAlarm
                              ? 'text-[#b91c1c]'
                              : isLetter
                              ? 'text-[#7a1c4b]'
                              : 'text-[#2e7d32]'
                          }`}
                        />
                        <span
                          className={
                            isAlarm
                              ? 'text-[#b91c1c]'
                              : isLetter
                              ? 'text-[#7a1c4b]'
                              : 'text-[#2e7d32]'
                          }
                        >
                          {item.messageType.replace('_', ' ')}
                        </span>
                        {item.referenceNumber && (
                          <span className="text-[#521031] tabular-nums">
                            · Ref: {item.referenceNumber}
                          </span>
                        )}
                        <span className="text-[#5f4b54]">
                          · Target: {item.recipientTarget.startsWith('ALL_') ? item.recipientTarget : 'Direct'}
                        </span>
                      </div>
                      <h4 className="font-sans font-bold text-sm text-[#2a1f24]">{item.subject}</h4>
                      <p className="text-xs text-[#5f4b54]">
                        From: <strong>{item.senderName}</strong> ({item.senderRole})
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#5f4b54] tabular-nums">
                      <span>
                        {item.sentAt?.toDate ? item.sentAt.toDate().toLocaleString() : 'Just now'}
                      </span>
                      {!item.isRead && item.senderId !== currentUserUid && (
                        <button
                          type="button"
                          onClick={() => {
                            void markInternalCommunicationRead(item.id, true).then(loadComms);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#e6d5de] text-[11px] font-bold text-[#2e7d32] hover:bg-white cursor-pointer"
                        >
                          <CheckCheck className="w-3 h-3" />
                          Mark Read
                        </button>
                      )}
                      {(staffRole === 'superadmin' || item.senderId === currentUserUid) && (
                        <button
                          type="button"
                          onClick={() => {
                            void deleteInternalCommunication(item.id).then(loadComms);
                          }}
                          aria-label="Delete communication"
                          className="p-1 text-[#5f4b54] hover:text-[#b91c1c] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[#2a1f24] leading-relaxed whitespace-pre-line">
                    {item.bodyContent}
                  </p>

                  {item.attachmentDataUrl && (
                    <div className="pt-1">
                      <img
                        src={item.attachmentDataUrl}
                        alt={item.attachmentName || 'Official Attachment'}
                        className="max-h-56 rounded-lg border border-[#e6d5de] object-contain"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {isStaffOrAdmin && (
        <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 flex items-center gap-2.5 text-xs text-[#5f4b54]">
          <ShieldCheck className="w-4 h-4 text-[#2e7d32] shrink-0" />
          <span>
            Role Broadcasts (`ALL_ADMINS`, `ALL_STAFF`, `ALL_TEACHERS`, `ALL_USERS`) and WebRTC voice channels are enforced server-side with Firebase ID token verification.
          </span>
        </div>
      )}
    </div>
  );
}
