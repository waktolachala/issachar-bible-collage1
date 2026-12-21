import { useState } from 'react';
import { Award, CheckCircle2, Clock, Eye, FileText, Send, XCircle } from 'lucide-react';
import {
  adminUpdateScholarship,
  submitScholarshipRequest,
  validateAndPrepareSafeDocument,
  type PreparedSafeDocument,
  type ScholarshipRequestRecord,
  type ScholarshipStatus,
  type ScholarshipTier,
  type UserProfileRecord,
} from '../lib/ibcService';
import { RegistrationDocumentModal, type PreviewableDocument } from './RegistrationDocumentModal';

const SCHOLARSHIP_TIERS: ScholarshipTier[] = [
  '25% Tuition Scholarship',
  '50% Tuition Scholarship',
  'Tuition Credit Approval',
  'Free Registration Waiver',
];

const SCHOLARSHIP_STATUS_META: Record<ScholarshipStatus, { label: string; color: string }> = {
  pending: { label: 'Pending Review', color: 'text-[#c98f06]' },
  approved: { label: 'Approved', color: 'text-[#2e7d32]' },
  rejected: { label: 'Declined', color: 'text-[#b91c1c]' },
};

interface StudentScholarshipsPanelProps {
  userId: string;
  profile: UserProfileRecord;
  scholarships: ScholarshipRequestRecord[];
  onChanged: () => Promise<void>;
  showToast: (msg: string) => void;
}

export function StudentScholarshipsPanel({
  userId,
  profile,
  scholarships,
  onChanged,
  showToast,
}: StudentScholarshipsPanelProps) {
  const [tier, setTier] = useState<ScholarshipTier>('25% Tuition Scholarship');
  const [ministryRole, setMinistryRole] = useState('');
  const [reason, setReason] = useState('');
  const [supportiveLetterMeta, setSupportiveLetterMeta] = useState<PreparedSafeDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewableDocument | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleLetterUpload = async (file?: File) => {
    if (!file) return;
    setError('');
    try {
      const prepared = await validateAndPrepareSafeDocument(file, {
        allowPdf: true,
        maxWidth: 900,
        maxDataUrlLength: 148000,
        label: 'Supportive / Recommendation Letter',
      });
      setSupportiveLetterMeta(prepared);
    } catch (err) {
      setSupportiveLetterMeta(null);
      setError(err instanceof Error ? err.message : 'Unable to verify supportive letter file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (ministryRole.trim().length < 2) {
      setError('Please state your church ministry or bi-vocational service role.');
      return;
    }
    if (reason.trim().length < 10) {
      setError('Please describe your financial need and calling statement (at least 10 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await submitScholarshipRequest(userId, profile, {
        requestedTier: tier,
        ministryRole,
        financialReason: reason,
        supportiveLetterName: supportiveLetterMeta?.name || '',
        supportiveLetterType: supportiveLetterMeta?.type || '',
        supportiveLetterSizeBytes: supportiveLetterMeta?.sizeBytes || 0,
        supportiveLetterDataUrl: supportiveLetterMeta?.dataUrl || '',
      });
      setMinistryRole('');
      setReason('');
      setSupportiveLetterMeta(null);
      await onChanged();
      showToast('Scholarship application submitted for Cashier & Admin review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit scholarship request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-sans font-bold text-sm text-[#521031] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#7a1c4b]" />
              Scholarships &amp; Free Registration Request
            </h2>
            <p className="text-xs text-[#5f4b54]">
              Apply for 25% to 50% tuition scholarships, tuition credit approval, or a free registration waiver.
            </p>
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#2e7d32]">
            Verification: Within 24 Hours
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Scholarship / Aid Option *
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as ScholarshipTier)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
              >
                {SCHOLARSHIP_TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Church Ministry / Bi-Vocational Role *
              </label>
              <input
                type="text"
                required
                value={ministryRole}
                onChange={(e) => setMinistryRole(e.target.value)}
                placeholder="e.g., Evangelist, Youth Pastor, Church Planter"
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
              Statement of Need &amp; Ministry Service *
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain your ministry context and why you are requesting a scholarship or tuition credit..."
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
              Supportive / Recommendation Letter (PDF or JPG/PNG, Optional)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
              onChange={(e) => void handleLetterUpload(e.target.files?.[0])}
              className="w-full text-xs text-[#5f4b54] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-[#fcf8fa] file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
            />
            {supportiveLetterMeta && (
              <p className="text-[11px] font-semibold text-[#2e7d32] mt-1 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                Verified: {supportiveLetterMeta.name} ({Math.max(1, Math.round(supportiveLetterMeta.sizeBytes / 1024))} KB)
              </p>
            )}
          </div>

          {error && (
            <p className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Submitting...' : 'Submit Scholarship Request'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de]">
          <h3 className="font-sans font-bold text-sm text-[#521031]">
            My Scholarship Applications ({scholarships.length})
          </h3>
        </div>
        {scholarships.length === 0 ? (
          <p className="p-8 text-xs text-[#5f4b54]">
            No scholarship requests submitted yet. Use the form above to apply for tuition support.
          </p>
        ) : (
          <div className="divide-y divide-[#f1e6ec]">
            {scholarships.map((s) => (
              <div key={s.id} className="p-5 flex flex-wrap items-start justify-between gap-4 text-xs">
                <div className="space-y-1 max-w-2xl">
                  <p className="font-bold text-sm text-[#2a1f24]">{s.requestedTier}</p>
                  <p className="text-[#5f4b54]">
                    <strong>Role:</strong> {s.ministryRole} · <strong>Program:</strong> {s.programTrack}
                  </p>
                  <p className="text-[#5f4b54] leading-relaxed">{s.financialReason}</p>
                  {s.supportiveLetterDataUrl && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewDoc({
                            title: `${s.requestedTier} — Supportive Letter`,
                            fileName: s.supportiveLetterName || 'supportive-letter',
                            dataUrl: s.supportiveLetterDataUrl || '',
                            mimeType: s.supportiveLetterType,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#7a1c4b]" />
                        View Supportive Letter
                      </button>
                    </div>
                  )}
                  {s.adminNote && (
                    <p className="text-[#7a1c4b] pt-1">
                      <strong>Finance Note:</strong> {s.adminNote}
                    </p>
                  )}
                </div>
                <span className={`font-mono font-bold uppercase whitespace-nowrap ${SCHOLARSHIP_STATUS_META[s.status].color}`}>
                  {SCHOLARSHIP_STATUS_META[s.status].label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <RegistrationDocumentModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}

export function AdminScholarshipsPanel({
  scholarships,
  onChanged,
  showToast,
}: {
  scholarships: ScholarshipRequestRecord[];
  onChanged: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [previewDoc, setPreviewDoc] = useState<PreviewableDocument | null>(null);

  return (
    <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
      <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
        <div>
          <h2 className="font-sans font-bold text-sm text-[#521031]">
            Scholarship &amp; Tuition Credit Requests ({scholarships.length})
          </h2>
          <p className="text-xs text-[#5f4b54]">
            Approve or decline 25%–50% tuition scholarships and tuition credit requests.
          </p>
        </div>
      </div>
      {scholarships.length === 0 ? (
        <p className="p-8 text-xs text-[#5f4b54]">No scholarship applications yet.</p>
      ) : (
        <div className="divide-y divide-[#f1e6ec]">
          {scholarships.map((item) => (
            <AdminScholarshipRow
              key={item.id}
              item={item}
              onPreviewDoc={setPreviewDoc}
              onSave={async (status, adminNote) => {
                await adminUpdateScholarship(item.id, { status, adminNote });
                await onChanged();
                showToast(`Updated scholarship status for ${item.studentName}.`);
              }}
            />
          ))}
        </div>
      )}
      <RegistrationDocumentModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}

function AdminScholarshipRow({
  item,
  onPreviewDoc,
  onSave,
}: {
  item: ScholarshipRequestRecord;
  onPreviewDoc: (doc: PreviewableDocument) => void;
  onSave: (status: ScholarshipStatus, note: string) => Promise<void>;
}) {
  const [note, setNote] = useState(item.adminNote || '');
  const [busy, setBusy] = useState(false);

  const act = async (status: ScholarshipStatus) => {
    setBusy(true);
    try {
      await onSave(status, note);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-5 space-y-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-sm text-[#2a1f24]">
            {item.studentName}{' '}
            <span className="font-mono text-xs text-[#7a1c4b] tabular-nums">
              ({item.studentIdCode})
            </span>
          </p>
          <p className="text-[#5f4b54] mt-0.5">
            <strong className="text-[#521031]">{item.requestedTier}</strong> · {item.ministryRole} · {item.programTrack}
          </p>
          <p className="text-[#2a1f24] mt-1 leading-relaxed">{item.financialReason}</p>
          {item.supportiveLetterDataUrl && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() =>
                  onPreviewDoc({
                    title: `${item.studentName} — Supportive Letter`,
                    fileName: item.supportiveLetterName || 'supportive-letter',
                    dataUrl: item.supportiveLetterDataUrl || '',
                    mimeType: item.supportiveLetterType,
                  })
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#7a1c4b]" />
                View Supportive Letter
              </button>
            </div>
          )}
        </div>
        <span className={`font-mono font-bold uppercase ${SCHOLARSHIP_STATUS_META[item.status].color}`}>
          {SCHOLARSHIP_STATUS_META[item.status].label}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Finance approval / credit note..."
          className="flex-1 min-w-[180px] px-3 py-1.5 text-xs border border-[#e6d5de] rounded-md"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => act('approved')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Approve
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => act('pending')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#e6d5de] bg-white text-[#c98f06] text-xs font-bold hover:bg-[#fdf6e2] disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <Clock className="w-3.5 h-3.5" />
          Pending
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => act('rejected')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#fecaca] bg-white text-[#b91c1c] text-xs font-bold hover:bg-[#fef2f2] disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <XCircle className="w-3.5 h-3.5" />
          Decline
        </button>
      </div>
    </div>
  );
}
