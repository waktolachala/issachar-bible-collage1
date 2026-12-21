import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileImage,
  Plus,
  QrCode,
  Search,
  StopCircle,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  PAYMENT_METHODS,
  adminCreatePayment,
  adminDeletePayment,
  adminUpdatePayment,
  compressImageToDataUrl,
  submitStudentPayment,
  type CurrencyCode,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentStatus,
  type UserProfileRecord,
} from '../lib/ibcService';
import {
  decodeQrFromImageFile,
  decodeQrFromVideoFrame,
  parseTransactionQrPayload,
} from '../lib/qrTransaction';

const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; color: string }> = {
  pending: { label: 'Pending Verification', color: 'text-[#c98f06]' },
  verified: { label: 'Verified Paid', color: 'text-[#2e7d32]' },
  rejected: { label: 'Rejected', color: 'text-[#b91c1c]' },
};

function formatMoney(amount: number, currency: CurrencyCode): string {
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function safeExternalHref(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  return /^https?:\/\/.+$/i.test(trimmed) ? trimmed : null;
}

interface StudentPaymentsPanelProps {
  userId: string;
  profile: UserProfileRecord;
  payments: PaymentRecord[];
  onPaymentsChanged: () => Promise<void>;
  showToast: (msg: string) => void;
}

export function StudentPaymentsPanel({
  userId,
  profile,
  payments,
  onPaymentsChanged,
  showToast,
}: StudentPaymentsPanelProps) {
  const currency: CurrencyCode = profile.tuitionCurrency === 'USD' ? 'USD' : 'ETB';
  const tuitionTotal = Number(profile.tuitionTotal ?? 0);

  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [payCurrency, setPayCurrency] = useState<CurrencyCode>(currency);
  const [purpose, setPurpose] = useState('Tuition Installment');
  const [method, setMethod] = useState<PaymentMethod>('CBE Bank Transfer');
  const [reference, setReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [studentNote, setStudentNote] = useState('');

  // QR Scanner & Receipt Attachment state
  const [qrPayload, setQrPayload] = useState('');
  const [qrVerificationUrl, setQrVerificationUrl] = useState('');
  const [receiptImageDataUrl, setReceiptImageDataUrl] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [decodingImage, setDecodingImage] = useState(false);
  const [qrInfoMessage, setQrInfoMessage] = useState('');
  const [qrError, setQrError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [inspectPayment, setInspectPayment] = useState<PaymentRecord | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const receiptFileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const applyDecodedQr = useCallback(
    (rawText: string) => {
      const parsed = parseTransactionQrPayload(rawText);
      setQrPayload(parsed.rawPayload);
      setQrVerificationUrl(parsed.verificationUrl || '');
      setQrError('');

      const filledFields: string[] = [];
      if (parsed.reference) {
        setReference(parsed.reference);
        filledFields.push('Ref #');
      }
      if (parsed.detectedMethod) {
        setMethod(parsed.detectedMethod);
        filledFields.push(parsed.detectedMethod);
      }
      if (parsed.detectedAmount) {
        setAmount(parsed.detectedAmount);
        filledFields.push('Amount');
      }
      if (parsed.detectedCurrency) {
        setPayCurrency(parsed.detectedCurrency);
      }
      if (parsed.detectedDate) {
        setPaymentDate(parsed.detectedDate);
        filledFields.push('Date');
      }

      setQrInfoMessage(
        filledFields.length > 0
          ? `QR decoded and auto-filled: ${filledFields.join(', ')}. Review details below and submit.`
          : 'QR transaction payload captured. Confirm your reference number and amount below.'
      );
      showToast('Transaction QR code scanned.');
    },
    [showToast]
  );

  const startCameraScan = useCallback(async () => {
    setQrError('');
    setQrInfoMessage('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setQrError(
        'Live camera scanning is not supported in this browser. Upload a bank receipt screenshot or photo instead.'
      );
      return;
    }

    stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access or upload a receipt photo/screenshot.'
          : 'Could not access the camera on this device. Use "Scan Receipt Image" to upload a receipt photo or screenshot.';
      setQrError(msg);
      stopCamera();
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!cameraActive) return;
    const videoEl = videoRef.current;
    const stream = streamRef.current;
    if (!videoEl || !stream) return;

    let cancelled = false;
    videoEl.srcObject = stream;
    void videoEl.play().catch(() => {
      // ignore autoplay rejections; user clicked button
    });

    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas');
    }

    let lastScanMs = 0;
    const tick = (now: number) => {
      if (cancelled) return;
      if (now - lastScanMs >= 160 && videoEl.readyState >= 2 && scratchCanvasRef.current) {
        lastScanMs = now;
        const decoded = decodeQrFromVideoFrame(videoEl, scratchCanvasRef.current);
        if (decoded) {
          stopCamera();
          applyDecodedQr(decoded);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraActive, applyDecodedQr, stopCamera]);

  const handleReceiptImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setQrError('');
    setQrInfoMessage('');
    setDecodingImage(true);

    try {
      const [decodedQr, compressedReceipt] = await Promise.all([
        decodeQrFromImageFile(file),
        compressImageToDataUrl(file, 960, 175000).catch(() => ''),
      ]);

      if (compressedReceipt) {
        setReceiptImageDataUrl(compressedReceipt);
      }

      if (decodedQr) {
        stopCamera();
        applyDecodedQr(decodedQr);
      } else {
        setQrInfoMessage(
          compressedReceipt
            ? 'Receipt image attached. No readable QR code was detected — please enter your transaction reference # manually.'
            : 'No readable QR code was found in that image. Try cropping closer to the QR code or enter your reference # manually.'
        );
      }
    } catch {
      setQrError('Unable to process that image file. Please select a clear PNG or JPEG receipt image.');
    } finally {
      setDecodingImage(false);
    }
  };

  const clearScannedQr = () => {
    setQrPayload('');
    setQrVerificationUrl('');
    setReceiptImageDataUrl('');
    setQrInfoMessage('');
    setQrError('');
  };

  const summary = useMemo(() => {
    let verifiedSameCurrency = 0;
    let pendingCount = 0;
    let verifiedCount = 0;
    for (const p of payments) {
      if (p.status === 'verified') {
        verifiedCount += 1;
        if (p.currency === currency) verifiedSameCurrency += Number(p.amount) || 0;
      } else if (p.status === 'pending') {
        pendingCount += 1;
      }
    }
    const balance = Math.max(0, tuitionTotal - verifiedSameCurrency);
    return { verifiedSameCurrency, pendingCount, verifiedCount, balance };
  }, [payments, currency, tuitionTotal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Please enter a valid payment amount greater than zero.');
      return;
    }
    if (reference.trim().length < 2) {
      setError('Please enter your transaction or receipt reference number.');
      return;
    }
    setSubmitting(true);
    try {
      await submitStudentPayment(userId, profile, {
        amount: num,
        currency: payCurrency,
        purpose,
        method,
        reference,
        paymentDate,
        studentNote,
        qrPayload,
        qrVerificationUrl,
        receiptImageDataUrl,
      });
      stopCamera();
      setAmount('');
      setReference('');
      setStudentNote('');
      clearScannedQr();
      setShowForm(false);
      await onPaymentsChanged();
      showToast('Payment receipt submitted for verification.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenScannerQuick = () => {
    setError('');
    setShowForm(true);
    void startCameraScan();
  };

  return (
    <div className="space-y-6">
      {/* Financial Summary KPIs */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Total Tuition</p>
          <p className="font-mono text-2xl font-semibold text-[#521031] tabular-nums mt-1">
            {formatMoney(tuitionTotal, currency)}
          </p>
          <p className="text-[11px] text-[#5f4b54] mt-1">
            {tuitionTotal > 0 ? 'Assigned by administration' : 'Pending fee assignment'}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Verified Paid</p>
          <p className="font-mono text-2xl font-semibold text-[#2e7d32] tabular-nums mt-1">
            {formatMoney(summary.verifiedSameCurrency, currency)}
          </p>
          <p className="text-[11px] text-[#2e7d32] mt-1 tabular-nums">
            {summary.verifiedCount} confirmed {summary.verifiedCount === 1 ? 'receipt' : 'receipts'}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Balance Due</p>
          <p className="font-mono text-2xl font-semibold text-[#7a1c4b] tabular-nums mt-1">
            {formatMoney(summary.balance, currency)}
          </p>
          <p className="text-[11px] text-[#5f4b54] mt-1">
            {summary.balance === 0 && tuitionTotal > 0 ? 'Paid in full' : 'Remaining tuition'}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Pending Review</p>
          <p className="font-mono text-2xl font-semibold text-[#c98f06] tabular-nums mt-1">
            {summary.pendingCount}
          </p>
          <p className="text-[11px] text-[#5f4b54] mt-1">Awaiting admin confirmation</p>
        </div>
      </div>

      {/* My Payments & Receipts Ledger */}
      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-sans font-bold text-sm text-[#521031]">My Payments &amp; Receipts</h2>
            <p className="text-xs text-[#5f4b54]">
              View every tuition payment and submit new transfer receipts for admin verification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenScannerQuick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#7a1c4b] bg-white text-[#7a1c4b] text-xs font-bold hover:bg-[#7a1c4b]/5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" />
              Scan Transaction QR
            </button>
            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  stopCamera();
                }
                setShowForm((prev) => !prev);
                setError('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#f4b41a] text-[#2a1f24] text-xs font-bold hover:bg-[#e0a20f] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {showForm ? 'Close Form' : 'Submit Payment Receipt'}
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 border-b border-[#e6d5de] bg-[#fcf8fa] space-y-5">
            {/* QR Transaction Scanner & Receipt Attachment Block */}
            <div className="bg-white border border-[#e6d5de] rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-[#521031] flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#7a1c4b]" />
                    Scan Bank Transaction QR Code or Upload Receipt
                  </h3>
                  <p className="text-[11px] text-[#5f4b54] mt-0.5">
                    Scan CBE, Telebirr, Berhan Bank, or Oromia Bank receipt QR codes to auto-fill reference details and attach proof.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {cameraActive ? (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#b91c1c] text-white text-xs font-bold hover:bg-[#991b1b] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <StopCircle className="w-3.5 h-3.5" />
                      Stop Camera
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startCameraScan}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Scan with Camera
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={decodingImage}
                    onClick={() => receiptFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#e6d5de] bg-white text-[#521031] text-xs font-bold hover:bg-[#f6eef2] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileImage className="w-3.5 h-3.5" />
                    {decodingImage ? 'Scanning Receipt...' : 'Scan Receipt Image'}
                  </button>
                  <input
                    ref={receiptFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptImageSelected}
                    className="hidden"
                  />
                </div>
              </div>

              {cameraActive && (
                <div className="relative mx-auto max-w-md rounded-lg overflow-hidden border border-[#7a1c4b]/40 bg-[#1a0a12]">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full aspect-video object-cover block"
                  />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-40 h-40 border-2 border-[#f4b41a] rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                  </div>
                  <p className="text-[11px] font-medium text-white bg-[#1a0a12]/90 px-3 py-1.5 text-center">
                    Align the transaction receipt QR code inside the gold square
                  </p>
                </div>
              )}

              {qrError && (
                <p className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
                  {qrError}
                </p>
              )}

              {qrInfoMessage && (
                <p className="text-xs font-medium text-[#2e7d32] bg-[#f0fdf4] border border-[#bbf7d0] rounded-md px-3 py-2">
                  {qrInfoMessage}
                </p>
              )}

              {(qrPayload || receiptImageDataUrl) && (
                <div className="flex flex-wrap items-start justify-between gap-3 pt-2 border-t border-[#f1e6ec] text-xs">
                  <div className="space-y-1 min-w-0 flex-1">
                    {qrPayload && (
                      <div>
                        <span className="font-bold text-[#521031]">Scanned QR Data: </span>
                        <span className="font-mono text-[11px] text-[#5f4b54] break-all">
                          {qrPayload}
                        </span>
                      </div>
                    )}
                    {safeExternalHref(qrVerificationUrl) && (
                      <div>
                        <a
                          href={safeExternalHref(qrVerificationUrl) || undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#7a1c4b] hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open Bank Receipt Verification Link
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {receiptImageDataUrl && (
                      <img
                        src={receiptImageDataUrl}
                        alt="Uploaded payment receipt"
                        className="w-14 h-14 object-cover rounded border border-[#e6d5de]"
                      />
                    )}
                    <button
                      type="button"
                      onClick={clearScannedQr}
                      className="text-xs font-semibold text-[#5f4b54] hover:text-[#b91c1c] whitespace-nowrap cursor-pointer"
                    >
                      Clear QR
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g., 2500"
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Currency *</label>
                <select
                  value={payCurrency}
                  onChange={(e) => setPayCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                >
                  <option value="ETB">ETB (Ethiopian Birr)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Payment Date *</label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Payment For *</label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                >
                  <option>Registration Fee</option>
                  <option>Tuition Installment</option>
                  <option>Semester 1 Tuition</option>
                  <option>Semester 2 Tuition</option>
                  <option>Full Program Tuition</option>
                  <option>Course Enrollment Fee</option>
                  <option>Study Materials &amp; Library</option>
                  <option>Graduation Fee</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Payment Method *</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                  Transaction / Receipt # *
                </label>
                <input
                  type="text"
                  required
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g., FT26109ABC12"
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm font-mono focus:outline-none focus:border-[#7a1c4b]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">Note (Optional)</label>
              <input
                type="text"
                value={studentNote}
                onChange={(e) => setStudentNote(e.target.value)}
                placeholder="Branch name, sender name, course code, or installment details..."
                className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setShowForm(false);
                }}
                className="px-4 py-2 text-xs font-bold text-[#5f4b54] hover:text-[#2a1f24] whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit for Verification'}
              </button>
            </div>
          </form>
        )}

        {payments.length === 0 ? (
          <div className="p-12 text-center">
            <Wallet className="w-8 h-8 text-[#7a1c4b]/50 mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#521031] mb-1">No payment records yet</p>
            <p className="text-xs text-[#5f4b54]">
              Scan a bank receipt QR code or submit a transfer receipt so finance can verify your payment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e6d5de] uppercase text-[#5f4b54]">
                  <th className="py-3 px-5 font-semibold">Date</th>
                  <th className="py-3 px-5 font-semibold">Purpose</th>
                  <th className="py-3 px-5 font-semibold">Method &amp; Ref</th>
                  <th className="py-3 px-5 font-semibold">Amount</th>
                  <th className="py-3 px-5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e6ec]">
                {payments.map((p) => {
                  const hasProof = Boolean(p.qrPayload || p.qrVerificationUrl || p.receiptImageDataUrl);
                  const verifyHref = safeExternalHref(p.qrVerificationUrl);
                  return (
                    <tr key={p.id}>
                      <td className="py-3 px-5 font-mono text-[#5f4b54] tabular-nums whitespace-nowrap">
                        {p.paymentDate}
                      </td>
                      <td className="py-3 px-5">
                        <p className="font-bold text-[#2a1f24]">{p.purpose}</p>
                        {p.studentNote && (
                          <p className="text-[11px] text-[#5f4b54] mt-0.5">{p.studentNote}</p>
                        )}
                        {p.adminNote && (
                          <p className="text-[11px] text-[#7a1c4b] mt-0.5">
                            <strong>Office:</strong> {p.adminNote}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-5">
                        <p className="font-medium text-[#2a1f24]">{p.method}</p>
                        <p className="font-mono text-[11px] text-[#5f4b54] tabular-nums">{p.reference}</p>
                        {hasProof && (
                          <div className="flex flex-wrap items-center gap-3 mt-1">
                            <button
                              type="button"
                              onClick={() => setInspectPayment(p)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7a1c4b] hover:underline whitespace-nowrap cursor-pointer"
                            >
                              <QrCode className="w-3 h-3" />
                              View QR &amp; Receipt
                            </button>
                            {verifyHref && (
                              <a
                                href={verifyHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5f4b54] hover:text-[#7a1c4b] whitespace-nowrap"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Bank Link
                              </a>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-5 font-mono font-semibold text-[#521031] tabular-nums whitespace-nowrap">
                        {formatMoney(p.amount, p.currency)}
                      </td>
                      <td className={`py-3 px-5 font-bold whitespace-nowrap ${PAYMENT_STATUS_META[p.status].color}`}>
                        {PAYMENT_STATUS_META[p.status].label}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {inspectPayment && (
        <ReceiptProofModal payment={inspectPayment} onClose={() => setInspectPayment(null)} />
      )}
    </div>
  );
}

interface AdminPaymentsPanelProps {
  users: UserProfileRecord[];
  payments: PaymentRecord[];
  readOnly?: boolean;
  onPaymentsChanged: () => Promise<void>;
  showToast: (msg: string) => void;
}

export function AdminPaymentsPanel({
  users,
  payments,
  readOnly = false,
  onPaymentsChanged,
  showToast,
}: AdminPaymentsPanelProps) {
  const [filter, setFilter] = useState<'all' | PaymentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [selectedUid, setSelectedUid] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('ETB');
  const [purpose, setPurpose] = useState('Tuition Installment');
  const [method, setMethod] = useState<PaymentMethod>('CBE Bank Transfer');
  const [reference, setReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [status, setStatus] = useState<PaymentStatus>('verified');
  const [adminNote, setAdminNote] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [inspectPayment, setInspectPayment] = useState<PaymentRecord | null>(null);

  const userById = useMemo(() => {
    const map = new Map<string, UserProfileRecord>();
    for (const u of users) {
      map.set(u.userId, u);
    }
    return map;
  }, [users]);

  const totals = useMemo(() => {
    let etb = 0;
    let usd = 0;
    let pending = 0;
    let rejected = 0;
    for (const p of payments) {
      if (p.status === 'verified') {
        if (p.currency === 'USD') usd += Number(p.amount) || 0;
        else etb += Number(p.amount) || 0;
      } else if (p.status === 'pending') pending += 1;
      else if (p.status === 'rejected') rejected += 1;
    }
    return { etb, usd, pending, rejected };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return payments.filter((p) => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (!q) return true;
      const linkedUser = userById.get(p.userId);
      const haystack = [
        p.studentName,
        p.studentIdCode,
        p.userId,
        p.reference,
        p.purpose,
        p.method,
        linkedUser?.email,
        linkedUser?.phone,
        linkedUser?.username,
      ];
      if (haystack.some((v) => (v || '').toLowerCase().includes(q))) return true;
      if (qDigits.length >= 3 && linkedUser?.phone) {
        const pDigits = linkedUser.phone.replace(/\D/g, '');
        if (pDigits.includes(qDigits)) return true;
      }
      return false;
    });
  }, [payments, filter, searchQuery, userById]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const targetUser = users.find((u) => u.userId === selectedUid);
    if (!targetUser) {
      setError('Select a registered student account.');
      return;
    }
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid amount greater than zero.');
      return;
    }
    if (reference.trim().length < 2) {
      setError('Enter a receipt or transaction reference.');
      return;
    }
    setCreating(true);
    try {
      await adminCreatePayment({
        userId: targetUser.userId,
        studentName: targetUser.displayName,
        studentIdCode: targetUser.studentIdCode,
        amount: num,
        currency,
        purpose,
        method,
        reference,
        paymentDate,
        status,
        adminNote,
      });
      setAmount('');
      setReference('');
      setAdminNote('');
      setShowAdd(false);
      await onPaymentsChanged();
      showToast(`Payment recorded for ${targetUser.displayName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record payment.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Verified (ETB)</p>
          <p className="font-mono text-2xl font-semibold text-[#2e7d32] tabular-nums mt-1">
            {formatMoney(totals.etb, 'ETB')}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Verified (USD)</p>
          <p className="font-mono text-2xl font-semibold text-[#2e7d32] tabular-nums mt-1">
            {formatMoney(totals.usd, 'USD')}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Pending Verification</p>
          <p className="font-mono text-2xl font-semibold text-[#c98f06] tabular-nums mt-1">
            {totals.pending}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Total Records</p>
          <p className="font-mono text-2xl font-semibold text-[#521031] tabular-nums mt-1">
            {payments.length}
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans font-bold text-sm text-[#521031]">
            {readOnly ? 'Staff · Student Payments Lookup' : 'Admin · Student Payments'} ({filtered.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[240px]">
            <div className="relative flex-1 max-w-xs min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-[#7a1c4b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, phone, email, or ref..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#e6d5de] rounded-md focus:outline-none focus:border-[#7a1c4b]"
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as 'all' | PaymentStatus)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#e6d5de] rounded-md"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending ({totals.pending})</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected ({totals.rejected})</option>
            </select>
            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  setShowAdd((p) => !p);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {showAdd ? 'Close' : 'Record Payment'}
              </button>
            )}
          </div>
        </div>

        {showAdd && !readOnly && (
          <form onSubmit={handleCreate} className="p-5 border-b border-[#e6d5de] bg-[#fcf8fa] space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Student *</label>
                <select
                  required
                  value={selectedUid}
                  onChange={(e) => setSelectedUid(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                >
                  <option value="">Select student...</option>
                  {users.map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.displayName} ({u.studentIdCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="2500"
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                >
                  <option value="ETB">ETB</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Purpose *</label>
                <input
                  type="text"
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Receipt / Ref # *</label>
                <input
                  type="text"
                  required
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="RCP-2026-001"
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                >
                  <option value="verified">Verified Paid</option>
                  <option value="pending">Pending Verification</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Admin Note</label>
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Optional receipt note..."
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {creating ? 'Saving...' : 'Save Payment Entry'}
              </button>
            </div>
          </form>
        )}

        {filtered.length === 0 ? (
          <p className="p-8 text-xs text-[#5f4b54]">No payments match this filter.</p>
        ) : (
          <div className="divide-y divide-[#f1e6ec]">
            {filtered.map((p) => (
              <AdminPaymentRow
                key={p.id}
                payment={p}
                readOnly={readOnly}
                onInspect={() => setInspectPayment(p)}
                onSave={async (nextStatus, nextNote) => {
                  await adminUpdatePayment(p.id, { status: nextStatus, adminNote: nextNote });
                  await onPaymentsChanged();
                  showToast(`Updated payment for ${p.studentName}.`);
                }}
                onDelete={async () => {
                  await adminDeletePayment(p.id);
                  await onPaymentsChanged();
                  showToast('Payment record deleted.');
                }}
              />
            ))}
          </div>
        )}
      </div>

      {inspectPayment && (
        <ReceiptProofModal payment={inspectPayment} onClose={() => setInspectPayment(null)} />
      )}
    </div>
  );
}

function AdminPaymentRow({
  payment,
  readOnly = false,
  onInspect,
  onSave,
  onDelete,
}: {
  payment: PaymentRecord;
  readOnly?: boolean;
  onInspect: () => void;
  onSave: (status: PaymentStatus, note: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [note, setNote] = useState(payment.adminNote || '');
  const [busy, setBusy] = useState(false);

  const act = async (nextStatus: PaymentStatus) => {
    setBusy(true);
    try {
      await onSave(nextStatus, note);
    } finally {
      setBusy(false);
    }
  };

  const verifyHref = safeExternalHref(payment.qrVerificationUrl);
  const hasProof = Boolean(payment.qrPayload || payment.qrVerificationUrl || payment.receiptImageDataUrl);

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-sm text-[#2a1f24]">
            {payment.studentName}{' '}
            <span className="font-mono text-xs text-[#7a1c4b] tabular-nums">
              ({payment.studentIdCode})
            </span>
          </p>
          <p className="text-xs text-[#5f4b54] mt-0.5 tabular-nums">
            <strong className="text-[#521031]">{formatMoney(payment.amount, payment.currency)}</strong>{' '}
            · {payment.purpose} · {payment.method} · Ref:{' '}
            <span className="font-mono">{payment.reference}</span> · {payment.paymentDate}
          </p>
          {payment.studentNote && (
            <p className="text-xs text-[#5f4b54] italic mt-1">“{payment.studentNote}”</p>
          )}
          {hasProof && (
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs">
              <button
                type="button"
                onClick={onInspect}
                className="inline-flex items-center gap-1 font-bold text-[#7a1c4b] hover:underline whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Inspect QR &amp; Receipt Proof
              </button>
              {verifyHref && (
                <a
                  href={verifyHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#2e7d32] hover:underline whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Verify Bank URL
                </a>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className={`font-mono text-[11px] font-bold uppercase ${PAYMENT_STATUS_META[payment.status].color}`}>
            {PAYMENT_STATUS_META[payment.status].label}
          </span>
          {!readOnly && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete payment"
              className="p-1.5 text-[#5f4b54] hover:text-[#b91c1c] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Finance / verification note..."
            className="flex-1 min-w-[180px] px-3 py-1.5 text-xs border border-[#e6d5de] rounded-md"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => act('verified')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verify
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
            Reject
          </button>
        </div>
      )}
    </div>
  );
}

export function ReceiptProofModal({
  payment,
  onClose,
}: {
  payment: PaymentRecord;
  onClose: () => void;
}) {
  const verifyHref = safeExternalHref(payment.qrVerificationUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1a0a12]/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Transaction QR and Receipt Proof"
    >
      <div className="bg-white border border-[#e6d5de] rounded-xl max-w-lg w-full overflow-hidden">
        <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-sans font-bold text-sm text-[#521031]">
              Transaction QR &amp; Receipt Proof
            </h3>
            <p className="text-[11px] text-[#5f4b54] tabular-nums">
              {payment.studentName} ({payment.studentIdCode}) · Ref: {payment.reference}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#5f4b54] hover:text-[#2a1f24] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
          <div className="grid grid-cols-2 gap-3 bg-[#fcf8fa] border border-[#e6d5de] rounded-lg p-3">
            <div>
              <p className="text-[11px] text-[#5f4b54]">Amount</p>
              <p className="font-mono font-bold text-[#521031] tabular-nums">
                {formatMoney(payment.amount, payment.currency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#5f4b54]">Bank / Method</p>
              <p className="font-semibold text-[#2a1f24]">{payment.method}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5f4b54]">Date</p>
              <p className="font-mono tabular-nums text-[#2a1f24]">{payment.paymentDate}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5f4b54]">Status</p>
              <p className={`font-bold ${PAYMENT_STATUS_META[payment.status].color}`}>
                {PAYMENT_STATUS_META[payment.status].label}
              </p>
            </div>
          </div>

          {payment.qrPayload && (
            <div className="space-y-1">
              <p className="font-bold text-[#521031]">Scanned QR Payload</p>
              <p className="font-mono text-[11px] text-[#2a1f24] bg-[#f8f4f6] border border-[#e6d5de] rounded-md p-2.5 break-all">
                {payment.qrPayload}
              </p>
            </div>
          )}

          {verifyHref && (
            <div>
              <a
                href={verifyHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Bank Receipt Verification Page
              </a>
            </div>
          )}

          {payment.receiptImageDataUrl && (
            <div className="space-y-1.5">
              <p className="font-bold text-[#521031]">Attached Receipt Image</p>
              <img
                src={payment.receiptImageDataUrl}
                alt={`Payment receipt ${payment.reference}`}
                className="w-full max-h-80 object-contain rounded-lg border border-[#e6d5de] bg-[#fcf8fa]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
