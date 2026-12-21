import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Clock,
  CreditCard,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  Send,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { IBC_CONTACT, OFFICIAL_STEWARDSHIP_ACCOUNTS } from '../data/ibcData';
import { sendVerificationEmailToUser } from '../lib/firebase';
import {
  buildApplicationFeeLinks,
  fetchMyStudentRegistration,
  type ApprovalStatus,
  type StudentRegistrationDossier,
  type UserProfileRecord,
} from '../lib/ibcService';
import { MessageLinks, WhatsAppIcon } from './MessageLinks';

interface PendingApprovalViewProps {
  user: User;
  profile: UserProfileRecord | null;
  status: ApprovalStatus;
  onRefreshStatus: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function PendingApprovalView({
  user,
  profile,
  status,
  onRefreshStatus,
  onSignOut,
}: PendingApprovalViewProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [notice, setNotice] = useState('');
  const [dossier, setDossier] = useState<StudentRegistrationDossier | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const askAiHelper = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiQuestion.trim();
    if (!q || aiBusy) return;
    setAiBusy(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, mode: 'admissions' }),
      });
      const data = await res.json();
      setAiReply(data?.reply || 'Please contact Admissions on +251 917 089 715 or +251 956 572 400.');
    } catch {
      setAiReply('Unable to reach AI advisor right now. Reach Admissions on +251 917 089 715.');
    } finally {
      setAiBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchMyStudentRegistration(user.uid)
      .then((d) => {
        if (active) setDossier(d);
      })
      .catch(() => {
        if (active) setDossier(null);
      });
    return () => {
      active = false;
    };
  }, [user.uid]);

  const isRejected = status === 'rejected';
  const feeVerified = Boolean(dossier?.isRegistrationFeePaidAndVerified);
  const adminApproved = Boolean(dossier?.isAdminApproved) || status === 'approved';

  const handleRefresh = async () => {
    setRefreshing(true);
    setNotice('');
    try {
      await user.reload();
      await onRefreshStatus();
      const d = await fetchMyStudentRegistration(user.uid);
      setDossier(d);
      setNotice('Account and fee verification status checked.');
    } catch {
      setNotice('Could not refresh right now. Please try again.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleResendVerify = async () => {
    setSendingVerify(true);
    setNotice('');
    try {
      await sendVerificationEmailToUser(user);
      setNotice('Verification email sent. Check your inbox and spam folder.');
    } catch {
      setNotice('Please wait a moment before requesting another verification email.');
    } finally {
      setSendingVerify(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-5 sm:px-8 py-12">
      <div className="bg-white border border-[#e6d5de] rounded-2xl p-7 sm:p-10">
        <div className="text-center pb-6 border-b border-[#f1e6ec]">
          {dossier?.idPhotoDataUrl ? (
            <img
              src={dossier.idPhotoDataUrl}
              alt={dossier.fullName}
              className="w-[74px] h-[94px] object-cover rounded-lg border-2 border-[#7a1c4b] mx-auto mb-4"
            />
          ) : (
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                isRejected
                  ? 'bg-[#fef2f2] text-[#b91c1c]'
                  : 'bg-[#fdf6e2] text-[#c98f06]'
              }`}
            >
              {isRejected ? <AlertCircle className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
            </div>
          )}
          <p
            className={`font-mono text-xs font-semibold uppercase tracking-wider mb-1 ${
              isRejected ? 'text-[#b91c1c]' : 'text-[#c98f06]'
            }`}
          >
            {isRejected
              ? 'Registration Requires Attention'
              : 'Waiting for Fee Verification & Admin Approval'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#521031]">
            {isRejected
              ? 'Your Application Was Not Approved Yet'
              : 'Dashboard Locked Until Registration Fee Is Verified'}
          </h1>
          <p className="text-sm text-[#5f4b54] mt-2 max-w-lg mx-auto leading-relaxed">
            {isRejected
              ? 'Please contact the IBC Admissions & Finance Office to review your registration details and activate your dashboard.'
              : 'Your registration dossier has been received. Once our Cashier & Registrar verify your registration fee receipt and approve your account, your full Active Dashboard Profile and course workspace will unlock automatically.'}
          </p>
        </div>

        {/* 2-Stage Unlock Gate Summary */}
        <div className="mt-5 grid sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-xl border border-[#e6d5de] bg-[#fcf8fa] flex items-start gap-3">
            {feeVerified ? (
              <CheckCircle2 className="w-5 h-5 text-[#2e7d32] shrink-0 mt-0.5" />
            ) : (
              <CreditCard className="w-5 h-5 text-[#c98f06] shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-[#2a1f24]">1. Registration Fee Check</p>
              <p className={`font-semibold mt-0.5 ${feeVerified ? 'text-[#2e7d32]' : 'text-[#c98f06]'}`}>
                {feeVerified ? 'Verified by Cashier' : 'Pending Cashier Verification'}
              </p>
              {dossier?.bankNameUsed && (
                <p className="text-[#5f4b54] mt-1 tabular-nums">
                  {dossier.bankNameUsed}
                  {dossier.paymentTransactionReference ? ` · Ref: ${dossier.paymentTransactionReference}` : ''}
                </p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-[#e6d5de] bg-[#fcf8fa] flex items-start gap-3">
            {adminApproved ? (
              <CheckCircle2 className="w-5 h-5 text-[#2e7d32] shrink-0 mt-0.5" />
            ) : (
              <Clock className="w-5 h-5 text-[#c98f06] shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-[#2a1f24]">2. Admin Dashboard Unlock</p>
              <p className={`font-semibold mt-0.5 ${adminApproved ? 'text-[#2e7d32]' : 'text-[#c98f06]'}`}>
                {adminApproved ? 'Approved & Active' : 'Pending Registrar Approval'}
              </p>
              <p className="text-[#5f4b54] mt-1">
                Role: {dossier?.applicantRole || 'Student'}
              </p>
            </div>
          </div>
        </div>

        {(profile?.approvalNote || dossier?.adminNote) && (
          <div className="mt-5 p-4 rounded-lg bg-[#fcf8fa] border border-[#e6d5de] text-xs text-[#2a1f24]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7a1c4b] mb-1">
              Administrator / Cashier Note
            </p>
            <p>{dossier?.adminNote || profile?.approvalNote}</p>
          </div>
        )}

        <dl className="mt-6 grid sm:grid-cols-2 gap-4 text-xs bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-5">
          <div>
            <dt className="text-[#5f4b54] uppercase tracking-wider text-[10px]">Full Name</dt>
            <dd className="font-bold text-sm text-[#2a1f24] mt-0.5">
              {dossier?.fullName || profile?.displayName || user.displayName || 'IBC Applicant'}
            </dd>
          </div>
          <div>
            <dt className="text-[#5f4b54] uppercase tracking-wider text-[10px]">Portal ID (Assigned)</dt>
            <dd className="font-mono font-semibold text-sm text-[#7a1c4b] tabular-nums mt-0.5">
              {profile?.studentIdCode || 'Pending'}
            </dd>
          </div>
          {profile?.username && (
            <div>
              <dt className="text-[#5f4b54] uppercase tracking-wider text-[10px]">Username</dt>
              <dd className="font-mono font-semibold text-[#2a1f24] mt-0.5">@{profile.username}</dd>
            </div>
          )}
          <div>
            <dt className="text-[#5f4b54] uppercase tracking-wider text-[10px]">Email</dt>
            <dd className="font-semibold text-[#2a1f24] mt-0.5 break-all">
              {profile?.email || user.email}
            </dd>
          </div>
          <div>
            <dt className="text-[#5f4b54] uppercase tracking-wider text-[10px]">Program / Track</dt>
            <dd className="font-semibold text-[#2a1f24] mt-0.5">
              {dossier?.programTrack || profile?.programTrack || 'Certificate in Biblical & Ministry Training'}
            </dd>
          </div>
          <div>
            <dt className="text-[#5f4b54] uppercase tracking-wider text-[10px]">WhatsApp &amp; Phone</dt>
            <dd className="font-semibold text-[#2a1f24] tabular-nums mt-0.5">
              {dossier?.whatsapp || profile?.phone || 'Not provided'}
            </dd>
          </div>
          {dossier?.emergencyContactFullName && (
            <div className="sm:col-span-2">
              <dt className="text-[#5f4b54] uppercase tracking-wider text-[10px]">Emergency Contact</dt>
              <dd className="font-semibold text-[#2a1f24] tabular-nums mt-0.5">
                {dossier.emergencyContactFullName} · {dossier.emergencyContactPhone}
              </dd>
            </div>
          )}
        </dl>

        {!feeVerified && !isRejected && (
          <div className="mt-5 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#521031]">
                Official Registration Fee Accounts (Berhan, CBE, Oromia &amp; Telebirr)
              </p>
              <span className="text-[11px] font-semibold text-[#78350f]">
                Send your Fee Link or confirm deposit
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {OFFICIAL_STEWARDSHIP_ACCOUNTS.map((acct) => (
                <div key={acct.id} className="bg-white border border-[#fde68a] rounded-lg p-2.5">
                  <p className="font-bold text-[#521031]">{acct.name}</p>
                  <p className="text-[#5f4b54]">{acct.holder}</p>
                  <p className="font-mono font-bold text-[#7a1c4b] tabular-nums mt-0.5">{acct.account}</p>
                </div>
              ))}
            </div>
            {(() => {
              const feeLinks = buildApplicationFeeLinks({
                applicationId: user.uid,
                fullName: dossier?.fullName || profile?.displayName || user.displayName || 'IBC Applicant',
                applicationCategory: dossier?.applicantRole || 'Student Registration',
                program: dossier?.programTrack || profile?.programTrack || 'Issachar Bible College',
                whatsapp: dossier?.whatsapp || profile?.phone,
                email: dossier?.email || profile?.email || user.email || '',
              });
              return (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {feeLinks.whatsappNotifyUrl && (
                    <a
                      href={feeLinks.whatsappNotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#25D366] text-white text-xs font-bold hover:brightness-95"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      Get Fee Link on WhatsApp
                    </a>
                  )}
                  {feeLinks.mailtoNotifyUrl && (
                    <a
                      href={feeLinks.mailtoNotifyUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#521031] text-white text-xs font-bold hover:bg-[#7a1c4b]"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Get Fee Link on Email
                    </a>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {!user.emailVerified && (
          <div className="mt-5 p-4 rounded-xl bg-[#f0f9f1] border border-[#c6e6c9] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#1f5a23]">
              <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Please verify your email address (<strong>{user.email}</strong>) using the link sent to your inbox.
              </span>
            </div>
            <button
              type="button"
              disabled={sendingVerify}
              onClick={handleResendVerify}
              className="px-3 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {sendingVerify ? 'Sending...' : 'Resend Link'}
            </button>
          </div>
        )}

        {notice && (
          <p className="mt-4 text-center text-xs font-semibold text-[#2e7d32]">{notice}</p>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Checking...' : 'Check Fee & Approval Status'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-[#e6d5de] bg-white text-xs font-semibold text-[#5f4b54] hover:text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <div className="mt-6 rounded-xl border border-[#e6d5de] bg-[#fcf8fa] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#521031] flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-[#7a1c4b]" />
              Need Help? Ask IBC AI Advisor or Admissions Admin
            </p>
            <button
              type="button"
              onClick={() => setAiOpen((prev) => !prev)}
              className="px-3 py-1 rounded border border-[#e6d5de] bg-white text-[11px] font-bold text-[#7a1c4b] hover:border-[#7a1c4b] cursor-pointer"
            >
              {aiOpen ? 'Hide AI Help' : 'Ask AI Question'}
            </button>
          </div>
          {aiOpen && (
            <div className="space-y-2.5">
              <form onSubmit={askAiHelper} className="flex items-center gap-2">
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask AI about registration fee verification, scholarships, or courses..."
                  className="flex-1 px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs focus:outline-none focus:border-[#7a1c4b]"
                />
                <button
                  type="submit"
                  disabled={aiBusy || !aiQuestion.trim()}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {aiBusy ? '...' : 'Ask'}
                </button>
              </form>
              {aiReply && (
                <div className="p-3 rounded-lg bg-white border border-[#e6d5de] text-xs text-[#2a1f24] leading-relaxed whitespace-pre-wrap">
                  {aiReply}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 pt-5 border-t border-[#f1e6ec] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5f4b54]">
          <span>
            Contact Admissions:{' '}
            <a href={IBC_CONTACT.phone1Href} className="font-semibold text-[#521031] tabular-nums hover:underline">
              {IBC_CONTACT.phone1}
            </a>
          </span>
          <MessageLinks size="sm" />
        </div>
      </div>
    </div>
  );
}
