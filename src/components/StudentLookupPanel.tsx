import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Mail,
  Phone,
  QrCode,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import {
  buildApplicationFeeLinks,
  getEffectiveApprovalStatus,
  type ApplicationRecord,
  type ApprovalStatus,
  type CurrencyCode,
  type PaymentRecord,
  type StudentRegistrationDossier,
  type UserProfileRecord,
} from '../lib/ibcService';
import { WhatsAppIcon } from './MessageLinks';
import type { PreviewableDocument } from './RegistrationDocumentModal';
import { ReceiptProofModal } from './PaymentsSection';

interface StudentLookupPanelProps {
  users: UserProfileRecord[];
  registrations?: StudentRegistrationDossier[];
  payments: PaymentRecord[];
  applications?: ApplicationRecord[];
  title?: string;
  subtitle?: string;
  onPreviewDoc?: (doc: PreviewableDocument) => void;
  showToast: (msg: string) => void;
}

function normalizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function phoneMatchesQuery(rawPhone: string | undefined, queryDigits: string): boolean {
  if (!rawPhone || queryDigits.length < 3) return false;
  const digits = normalizePhoneDigits(rawPhone);
  if (!digits) return false;
  if (digits.includes(queryDigits)) return true;
  // Handle local 09... vs international +2519...
  const trimmedQ = queryDigits.startsWith('0') ? queryDigits.slice(1) : queryDigits;
  if (trimmedQ.length >= 4 && digits.includes(trimmedQ)) return true;
  return false;
}

function formatMoney(amount: number, currency: CurrencyCode): string {
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency}`;
}

function buildWhatsAppHref(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}`;
}

export function StudentLookupPanel({
  users,
  registrations = [],
  payments,
  applications = [],
  title = 'Student Profile, Payments & Payment Link Search',
  subtitle = 'Available to all Admins & Staff: search any student by ID Number (IBC ID / Passport / National ID), Phone / WhatsApp, Email, or Name.',
  onPreviewDoc,
  showToast,
}: StudentLookupPanelProps) {
  const [query, setQuery] = useState('');
  const [filterScope, setFilterScope] = useState<'all' | 'with_payments' | 'pending' | 'scholarship'>('all');
  const [inspectPayment, setInspectPayment] = useState<PaymentRecord | null>(null);

  const registrationByUid = useMemo(() => {
    const map = new Map<string, StudentRegistrationDossier>();
    for (const r of registrations) {
      map.set(r.userId, r);
    }
    return map;
  }, [registrations]);

  const applicationByEmail = useMemo(() => {
    const map = new Map<string, ApplicationRecord>();
    for (const app of applications) {
      if (app.email) {
        map.set(app.email.trim().toLowerCase(), app);
      }
    }
    return map;
  }, [applications]);

  const paymentsByStudent = useMemo(() => {
    const map = new Map<string, PaymentRecord[]>();
    for (const p of payments) {
      const uidKey = p.userId ? `uid:${p.userId}` : '';
      if (uidKey) {
        const list = map.get(uidKey) || [];
        list.push(p);
        map.set(uidKey, list);
      }
      if (p.studentIdCode) {
        const idKey = `code:${p.studentIdCode.trim().toUpperCase()}`;
        const list = map.get(idKey) || [];
        if (!list.some((x) => x.id === p.id)) {
          list.push(p);
          map.set(idKey, list);
        }
      }
    }
    return map;
  }, [payments]);

  const enrichedEntries = useMemo(() => {
    return users.map((u) => {
      const dossier = registrationByUid.get(u.userId);
      const appMatch = u.email ? applicationByEmail.get(u.email.trim().toLowerCase()) : undefined;
      const byUid = paymentsByStudent.get(`uid:${u.userId}`) || [];
      const byCode = u.studentIdCode
        ? paymentsByStudent.get(`code:${u.studentIdCode.trim().toUpperCase()}`) || []
        : [];
      const mergedMap = new Map<string, PaymentRecord>();
      for (const p of [...byUid, ...byCode]) {
        mergedMap.set(p.id, p);
      }
      const studentPayments = Array.from(mergedMap.values());
      const approval = getEffectiveApprovalStatus(u, u.role === 'admin');
      return {
        user: u,
        dossier,
        appMatch,
        payments: studentPayments,
        approval,
      };
    });
  }, [users, registrationByUid, applicationByEmail, paymentsByStudent]);

  const filteredEntries = useMemo(() => {
    const rawQ = query.trim().toLowerCase();
    const qDigits = normalizePhoneDigits(query);

    return enrichedEntries.filter(({ user, dossier, appMatch, payments: sPays, approval }) => {
      if (filterScope === 'with_payments' && sPays.length === 0) return false;
      if (filterScope === 'pending' && approval !== 'pending') return false;
      if (filterScope === 'scholarship' && !dossier?.seekingScholarship) return false;

      if (!rawQ) return true;

      const textFields = [
        user.studentIdCode,
        user.userId,
        user.email,
        user.phone,
        user.displayName,
        user.username,
        dossier?.idNumber,
        dossier?.email,
        dossier?.phone,
        dossier?.whatsapp,
        dossier?.fullName,
        appMatch?.idNumber,
        appMatch?.email,
        appMatch?.phone,
        appMatch?.whatsapp,
      ];

      if (textFields.some((val) => (val || '').toLowerCase().includes(rawQ))) {
        return true;
      }

      if (qDigits.length >= 3) {
        if (
          phoneMatchesQuery(user.phone, qDigits) ||
          phoneMatchesQuery(dossier?.phone, qDigits) ||
          phoneMatchesQuery(dossier?.whatsapp, qDigits) ||
          phoneMatchesQuery(appMatch?.phone, qDigits) ||
          phoneMatchesQuery(appMatch?.whatsapp, qDigits)
        ) {
          return true;
        }
      }

      return false;
    });
  }, [enrichedEntries, query, filterScope]);

  const copyLink = async (url: string, label: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied payment link for ${label}.`);
    } catch {
      showToast(url);
    }
  };

  return (
    <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
      <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-sans font-bold text-sm text-[#521031] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#7a1c4b]" />
              {title}
            </h2>
            <p className="text-xs text-[#5f4b54] mt-0.5">{subtitle}</p>
          </div>
          <span className="font-mono text-xs font-bold text-[#7a1c4b] tabular-nums">
            {filteredEntries.length} / {users.length} profiles
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#7a1c4b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ID Number (IBC-..., Passport / National ID), Phone / WhatsApp, Email, or Name..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-[#d6c2cb] rounded-lg text-xs text-[#2a1f24] focus:outline-none focus:border-[#7a1c4b]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5f4b54] hover:text-[#521031] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'with_payments', label: 'Has Payments' },
                { id: 'pending', label: 'Pending Approval' },
                { id: 'scholarship', label: 'Scholarship Seekers' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterScope(f.id)}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                  filterScope === f.id
                    ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                    : 'bg-white text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <p className="p-8 text-xs text-[#5f4b54]">
          No student profiles matched "{query || 'this filter'}". Try searching with a partial ID number, phone digits, or email address.
        </p>
      ) : (
        <div className="divide-y divide-[#f1e6ec]">
          {filteredEntries.map(({ user, dossier, appMatch, payments: sPays, approval }) => {
            const fullName = dossier?.fullName || user.displayName || 'Registered Student';
            const phoneDisplay = dossier?.phone || user.phone || appMatch?.phone || '';
            const whatsappDisplay = dossier?.whatsapp || appMatch?.whatsapp || user.phone || '';
            const emailDisplay = dossier?.email || user.email || appMatch?.email || '';
            const idNumberDisplay = dossier?.idNumber || appMatch?.idNumber || '';
            const idDocLabel = dossier?.idDocumentType || appMatch?.idDocumentType || 'ID / Passport';
            const currency: CurrencyCode = user.tuitionCurrency === 'USD' ? 'USD' : 'ETB';
            const tuitionTotal = Number(user.tuitionTotal ?? 0);
            const verifiedPaid = sPays
              .filter((p) => p.status === 'verified')
              .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
            const remaining = Math.max(0, tuitionTotal - verifiedPaid);

            const feeLinks = buildApplicationFeeLinks({
              applicationId: user.userId,
              fullName,
              applicationCategory: dossier?.applicantRole || 'Student Registration',
              program: dossier?.programTrack || user.programTrack || 'Issachar Bible College',
              whatsapp: whatsappDisplay,
              email: emailDisplay,
            });
            const waChatHref = buildWhatsAppHref(whatsappDisplay);

            const approvalMeta: Record<ApprovalStatus, { label: string; cls: string }> = {
              approved: { label: 'Approved', cls: 'border-[#bbf7d0] bg-[#f0fdf4] text-[#2e7d32]' },
              pending: { label: 'Pending', cls: 'border-[#fde68a] bg-[#fffbeb] text-[#c98f06]' },
              rejected: { label: 'Declined', cls: 'border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]' },
            };

            return (
              <div key={user.userId} className="p-5 space-y-4">
                {/* Student Identity & Contact Header */}
                <div className="flex flex-wrap items-start gap-4">
                  <div className="w-12 h-14 rounded-md border border-[#e6d5de] bg-[#fcf8fa] overflow-hidden shrink-0 flex items-center justify-center">
                    {dossier?.idPhotoDataUrl ? (
                      <img
                        src={dossier.idPhotoDataUrl}
                        alt={fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display font-bold text-base text-[#7a1c4b]">
                        {fullName.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-[220px] space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm text-[#2a1f24]">{fullName}</h3>
                        {user.username && (
                          <span className="font-mono text-xs text-[#7a1c4b]">@{user.username}</span>
                        )}
                        <span className="font-mono text-xs font-bold text-[#521031] tabular-nums">
                          {user.studentIdCode || 'IBC-PENDING'}
                        </span>
                        {dossier?.seekingScholarship && (
                          <span className="px-2 py-0.5 rounded border border-[#fde68a] bg-[#fffbeb] font-mono text-[10px] font-bold uppercase text-[#92400e]">
                            Scholarship Applicant
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold uppercase ${approvalMeta[approval].cls}`}
                        >
                          {approvalMeta[approval].label}
                        </span>
                        {dossier?.isRegistrationFeePaidAndVerified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#bbf7d0] bg-[#f0fdf4] font-mono text-[10px] font-bold uppercase text-[#2e7d32]">
                            <CheckCircle2 className="w-3 h-3" />
                            Fee Verified
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-[#5f4b54]">
                      <strong className="text-[#2a1f24]">
                        {dossier?.programTrack || user.programTrack || 'Issachar Bible College'}
                      </strong>
                      {dossier?.studyMode ? ` · ${dossier.studyMode}` : ''}
                      {idNumberDisplay ? (
                        <>
                          {' '}
                          · {idDocLabel}:{' '}
                          <span className="font-mono font-bold text-[#521031] tabular-nums">
                            {idNumberDisplay}
                          </span>
                        </>
                      ) : null}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5f4b54] tabular-nums pt-0.5">
                      {emailDisplay && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-[#7a1c4b]" />
                          {emailDisplay}
                        </span>
                      )}
                      {phoneDisplay && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-[#7a1c4b]" />
                          Tel: {phoneDisplay}
                        </span>
                      )}
                      {whatsappDisplay && (
                        <span className="inline-flex items-center gap-1.5">
                          <span>WA: {whatsappDisplay}</span>
                          {waChatHref && (
                            <a
                              href={waChatHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Message ${fullName} on WhatsApp`}
                              className="w-5 h-5 rounded bg-[#25D366] text-white inline-flex items-center justify-center hover:brightness-95"
                            >
                              <WhatsAppIcon className="w-3 h-3" />
                            </a>
                          )}
                        </span>
                      )}
                    </div>

                    {onPreviewDoc &&
                      dossier &&
                      (dossier.supportiveLetterDataUrl ||
                        dossier.idScanDataUrl ||
                        dossier.transcriptDataUrl ||
                        dossier.feeReceiptDataUrl) && (
                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                          {dossier.idScanDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                onPreviewDoc({
                                  title: `${fullName} — ${idDocLabel}`,
                                  fileName: dossier.idScanName || 'id-scan',
                                  dataUrl: dossier.idScanDataUrl || '',
                                  mimeType: dossier.idScanType,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[11px] font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                            >
                              <Eye className="w-3 h-3 text-[#7a1c4b]" />
                              ID Scan
                            </button>
                          )}
                          {dossier.supportiveLetterDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                onPreviewDoc({
                                  title: `${fullName} — Supportive Letter`,
                                  fileName: dossier.supportiveLetterName || 'supportive-letter',
                                  dataUrl: dossier.supportiveLetterDataUrl || '',
                                  mimeType: dossier.supportiveLetterType,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[11px] font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                            >
                              <FileText className="w-3 h-3 text-[#7a1c4b]" />
                              Supportive Letter
                            </button>
                          )}
                          {dossier.feeReceiptDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                onPreviewDoc({
                                  title: `${fullName} — Registration Fee Receipt`,
                                  fileName: dossier.feeReceiptName || 'fee-receipt',
                                  dataUrl: dossier.feeReceiptDataUrl || '',
                                  mimeType: dossier.feeReceiptType,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#fde68a] bg-[#fffbeb] text-[11px] font-bold text-[#78350f] hover:border-[#c98f06] cursor-pointer"
                            >
                              <Eye className="w-3 h-3 text-[#c98f06]" />
                              Fee Receipt
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                </div>

                {/* Payment Summary + Individual Student Payment Link */}
                <div className="grid lg:grid-cols-12 gap-3">
                  {/* Linked Payments Block */}
                  <div className="lg:col-span-7 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#521031] flex items-center gap-1.5">
                        <Wallet className="w-3.5 h-3.5 text-[#7a1c4b]" />
                        Linked Payments ({sPays.length})
                      </span>
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
                        <span>
                          Tuition: <strong className="text-[#521031]">{formatMoney(tuitionTotal, currency)}</strong>
                        </span>
                        <span>
                          Paid: <strong className="text-[#2e7d32]">{formatMoney(verifiedPaid, currency)}</strong>
                        </span>
                        <span>
                          Due:{' '}
                          <strong className={remaining > 0 ? 'text-[#c98f06]' : 'text-[#2e7d32]'}>
                            {formatMoney(remaining, currency)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {sPays.length === 0 ? (
                      <p className="text-[11px] text-[#5f4b54]">
                        No submitted payment receipts linked to this student yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#f1e6ec] bg-white border border-[#e6d5de] rounded-md">
                        {sPays.map((p) => (
                          <div
                            key={p.id}
                            className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-[160px]">
                              <p className="font-bold text-[#2a1f24]">{p.purpose}</p>
                              <p className="font-mono text-[#5f4b54] tabular-nums">
                                {p.paymentDate} · {p.method} · Ref: {p.reference}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="font-mono font-bold text-[#521031] tabular-nums">
                                {formatMoney(p.amount, p.currency)}
                              </span>
                              <span
                                className={`font-bold uppercase ${
                                  p.status === 'verified'
                                    ? 'text-[#2e7d32]'
                                    : p.status === 'rejected'
                                    ? 'text-[#b91c1c]'
                                    : 'text-[#c98f06]'
                                }`}
                              >
                                {p.status}
                              </span>
                              {(p.qrPayload || p.qrVerificationUrl || p.receiptImageDataUrl) && (
                                <button
                                  type="button"
                                  onClick={() => setInspectPayment(p)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#e6d5de] text-[#7a1c4b] font-bold hover:border-[#7a1c4b] cursor-pointer"
                                >
                                  <QrCode className="w-3 h-3" />
                                  Proof
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Direct Student Payment Link Box */}
                  <div className="lg:col-span-5 rounded-lg border border-[#e6d5de] bg-white p-3.5 space-y-2.5">
                    <p className="font-bold text-xs text-[#521031] flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#7a1c4b]" />
                      Student Payment Link
                    </p>
                    <input
                      type="text"
                      readOnly
                      value={feeLinks.feePaymentLink}
                      onFocus={(e) => e.currentTarget.select()}
                      aria-label={`Payment link for ${fullName}`}
                      className="w-full px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded font-mono text-[11px] text-[#521031] tabular-nums"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void copyLink(feeLinks.feePaymentLink, fullName)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#7a1c4b] text-white text-[11px] font-bold hover:bg-[#521031] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        Copy Link
                      </button>
                      <a
                        href={feeLinks.feePaymentLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#e6d5de] text-[11px] font-bold text-[#521031] hover:border-[#7a1c4b]"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Open
                      </a>
                      {feeLinks.whatsappNotifyUrl && (
                        <a
                          href={feeLinks.whatsappNotifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#25D366] text-white text-[11px] font-bold hover:brightness-95"
                        >
                          <WhatsAppIcon className="w-3 h-3" />
                          WhatsApp
                        </a>
                      )}
                      {feeLinks.mailtoNotifyUrl && (
                        <a
                          href={feeLinks.mailtoNotifyUrl}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#521031] text-white text-[11px] font-bold hover:bg-[#7a1c4b]"
                        >
                          <Mail className="w-3 h-3" />
                          Email
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {inspectPayment && (
        <ReceiptProofModal payment={inspectPayment} onClose={() => setInspectPayment(null)} />
      )}
    </div>
  );
}
