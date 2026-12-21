import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Award,
  BellRing,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Printer,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  PROGRAM_CERT_LEVELS,
  fetchMyGraduationRecord,
  getCertificateTemplate,
  getDefaultCertificateTemplate,
  inferProgramCertLevel,
  listAllGraduationRecordsAdmin,
  listCertificateTemplates,
  mintCertificateSerialForStudent,
  saveCertificateTemplate,
  triggerPaymentReminderSweepAdmin,
  upsertGraduationRecordAdmin,
  validateAndPrepareSafeImage,
  type CertificateTemplateRecord,
  type CurrencyCode,
  type GraduationRecord,
  type PaymentRecord,
  type ProgramCertLevel,
  type UserProfileRecord,
} from '../lib/ibcService';

const IBC_OFFICIAL_CREST = '/assets/aistudio/418805980_363490206437715_832056052365563850_n_84705a6e.jpg';

function renderCertificateBody(
  templateText: string,
  studentName: string,
  title: string,
  dateLabel: string,
  serialNo: string
): string {
  return templateText
    .replace(/\{StudentName\}/g, studentName)
    .replace(/\{Title\}/g, title)
    .replace(/\{Date\}/g, dateLabel)
    .replace(/\{SerialNo\}/g, serialNo);
}

// --- Student Certificate View (Dashboard -> My Certificate) ---
export function StudentCertificateView({
  user,
  profile,
  payments,
  onOpenPayments,
}: {
  user: User;
  profile: UserProfileRecord | null;
  payments: PaymentRecord[];
  onOpenPayments: () => void;
}) {
  const [gradRecord, setGradRecord] = useState<GraduationRecord | null>(null);
  const [template, setTemplate] = useState<CertificateTemplateRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [mintingSerial, setMintingSerial] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const rec = await fetchMyGraduationRecord(user.uid);
      setGradRecord(rec);
      const level = rec?.programLevel || inferProgramCertLevel(profile?.programTrack || '');
      const tmpl = await getCertificateTemplate(level);
      setTemplate(tmpl);
    } finally {
      setLoading(false);
    }
  }, [user.uid, profile?.programTrack]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Auto-mint unique serial number once academically graduated & zero tuition balance
  useEffect(() => {
    if (!gradRecord || mintingSerial) return;
    const balance = Math.max(0, gradRecord.totalTuitionRequired - gradRecord.totalAmountPaid);
    if (gradRecord.isAcademicallyGraduated && balance <= 0 && !gradRecord.certificateSerialNumber) {
      setMintingSerial(true);
      void mintCertificateSerialForStudent(user.uid, gradRecord.programLevel)
        .then((serial) => {
          setGradRecord((prev) => (prev ? { ...prev, certificateSerialNumber: serial } : prev));
        })
        .catch(() => undefined)
        .finally(() => setMintingSerial(false));
    }
  }, [gradRecord, mintingSerial, user.uid]);

  if (loading) {
    return (
      <div className="bg-white border border-[#e6d5de] rounded-xl p-8 animate-pulse h-56" />
    );
  }

  // Fallback financial summary from user profile & verified payments if Admin hasn't created a graduation record yet
  const verifiedPaidFromLedger = payments
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const effectiveTuitionReq = gradRecord
    ? gradRecord.totalTuitionRequired
    : Number(profile?.tuitionTotal ?? 0);
  const effectivePaid = gradRecord ? gradRecord.totalAmountPaid : verifiedPaidFromLedger;
  const effectiveCurrency: CurrencyCode = gradRecord
    ? gradRecord.tuitionCurrency
    : profile?.tuitionCurrency === 'USD'
    ? 'USD'
    : 'ETB';
  const remainingBalance = Math.max(0, effectiveTuitionReq - effectivePaid);
  const isGraduated = Boolean(gradRecord?.isAcademicallyGraduated);

  // Gate 1: Unpaid tuition balance -> Payment Alarm Notice
  if (remainingBalance > 0) {
    return (
      <div className="bg-white border border-[#fecaca] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#b91c1c]">
              Payment Alarm Notice · Certificate Locked
            </p>
            <h2 className="font-display text-2xl font-bold text-[#521031]">
              Graduation Certificate Clearance Required
            </h2>
            <p className="text-sm text-[#5f4b54] leading-relaxed">
              Your official graduation certificate is currently locked because your tuition account has an outstanding balance. Once verified by the Cashier Office (`Remaining Balance: 0.00`), your official sealed certificate and unique serial number unlock automatically.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#fcf8fa] border border-[#e6d5de]">
            <p className="text-[11px] font-mono uppercase text-[#5f4b54]">Total Tuition Required</p>
            <p className="font-mono text-lg font-bold text-[#521031] tabular-nums mt-1">
              {effectiveTuitionReq.toLocaleString()} {effectiveCurrency}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#fcf8fa] border border-[#e6d5de]">
            <p className="text-[11px] font-mono uppercase text-[#5f4b54]">Total Paid (Verified)</p>
            <p className="font-mono text-lg font-bold text-[#2e7d32] tabular-nums mt-1">
              {effectivePaid.toLocaleString()} {effectiveCurrency}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#fef2f2] border border-[#fecaca]">
            <p className="text-[11px] font-mono uppercase text-[#b91c1c]">Remaining Balance</p>
            <p className="font-mono text-lg font-bold text-[#b91c1c] tabular-nums mt-1">
              {remainingBalance.toLocaleString()} {effectiveCurrency}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-xs text-[#5f4b54]">
            Reminder notices are automatically delivered every 3 days until tuition is cleared.
          </p>
          <button
            type="button"
            onClick={onOpenPayments}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            Submit Tuition Receipt
          </button>
        </div>
      </div>
    );
  }

  // Gate 2: Not academically graduated yet
  if (!isGraduated || !gradRecord) {
    return (
      <div className="bg-white border border-[#e6d5de] rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#f6eef2] border border-[#e6d5de] text-[#7a1c4b] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#2e7d32]">
              Financial Clearance Verified (Zero Balance)
            </p>
            <h2 className="font-display text-2xl font-bold text-[#521031] mt-1">
              Awaiting Registrar Academic Graduation Clearance
            </h2>
            <p className="text-sm text-[#5f4b54] mt-1.5 leading-relaxed">
              Your tuition balance is clear ({effectivePaid.toLocaleString()} {effectiveCurrency} paid). Your official printable graduation certificate will appear here automatically as soon as the Academic Registrar marks your {profile?.programTrack || 'program'} requirements as completed.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const activeTemplate = template || getDefaultCertificateTemplate(gradRecord.programLevel);
  const dateDisplay = gradRecord.graduatedDateIso
    ? new Date(gradRecord.graduatedDateIso).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
  const serialDisplay = gradRecord.certificateSerialNumber || 'ISSUING-SERIAL...';
  const resolvedBody = renderCertificateBody(
    activeTemplate.bodyTextTemplate,
    gradRecord.studentFullName,
    activeTemplate.certificateTitle,
    dateDisplay,
    serialDisplay
  );

  return (
    <div className="space-y-5">
      {/* Screen-only Action Toolbar */}
      <div className="print:hidden bg-white border border-[#e6d5de] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#2e7d32] shrink-0" />
          <div>
            <p className="font-mono text-xs font-bold uppercase text-[#2e7d32]">
              Verified &amp; Eligible · Serial {serialDisplay}
            </p>
            <h2 className="font-display text-lg font-bold text-[#521031]">
              Official Graduation Certificate Ready
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#521031] text-white text-xs font-bold hover:bg-[#7a1c4b] cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print / Save Official Certificate
        </button>
      </div>

      {/* Printable Official Graduation Certificate */}
      <div className="ibc-print-certificate relative bg-[#fffdf8] border-4 border-[#521031] rounded-xl p-6 sm:p-12 shadow-md overflow-hidden">
        {activeTemplate.uploadedTemplateDataUrl && (
          <img
            src={activeTemplate.uploadedTemplateDataUrl}
            alt="Certificate Background Template"
            className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
          />
        )}

        <div className="relative border-2 border-[#f4b41a] p-6 sm:p-10 space-y-8 bg-white/85">
          {/* Top Crest & Header */}
          <div className="text-center space-y-2">
            <img
              src={activeTemplate.officialSealDataUrl || IBC_OFFICIAL_CREST}
              alt="Issachar Bible College Official Seal"
              className="w-20 h-20 mx-auto rounded-full object-cover border-2 border-[#f4b41a]"
            />
            <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#7a1c4b]">
              Issachar Bible College · Ethiopia &amp; Worldwide
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#521031]">
              {activeTemplate.certificateTitle}
            </h1>
            <p className="font-mono text-xs text-[#5f4b54] tabular-nums">
              Certificate Serial No: <strong>{serialDisplay}</strong> · Student ID: {gradRecord.studentIdCode}
            </p>
          </div>

          {/* Recipient & Citation */}
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <p className="text-xs font-mono uppercase tracking-widest text-[#2e7d32] font-bold">
              Conferred Upon
            </p>
            <p className="font-display text-3xl sm:text-4xl font-bold text-[#2a1f24] border-b-2 border-[#e6d5de] pb-2">
              {gradRecord.studentFullName}
            </p>
            <p className="text-sm sm:text-base text-[#2a1f24] leading-relaxed">
              {resolvedBody}
            </p>
            <p className="font-mono text-xs text-[#5f4b54] tabular-nums pt-1">
              Date Conferred: {dateDisplay} · Financial Status: Cleared (0.00 Balance)
            </p>
          </div>

          {/* Leadership Signatures & Official Seal Row */}
          <div className="grid sm:grid-cols-3 gap-8 pt-6 border-t border-[#e6d5de] text-center">
            <SignatureBlock
              name={activeTemplate.collegePresidentName}
              title="College President"
              signUrl={activeTemplate.collegePresidentSignDataUrl}
            />
            <SignatureBlock
              name={activeTemplate.registrarName}
              title="Academic Registrar"
              signUrl={activeTemplate.registrarSignDataUrl}
            />
            <SignatureBlock
              name={activeTemplate.generalManagerName}
              title="General Manager"
              signUrl={activeTemplate.generalManagerSignDataUrl}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function SignatureBlock({
  name,
  title,
  signUrl,
}: {
  name: string;
  title: string;
  signUrl?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="h-14 flex items-end justify-center">
        {signUrl ? (
          <img src={signUrl} alt={`${title} Signature`} className="max-h-12 object-contain" />
        ) : (
          <span className="font-display italic text-base text-[#521031] opacity-80">{name}</span>
        )}
      </div>
      <div className="border-t border-[#2a1f24]/40 pt-1.5">
        <p className="text-xs font-bold text-[#2a1f24]">{name}</p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#5f4b54]">{title}</p>
      </div>
    </div>
  );
}

// --- Admin Certificates, Signatures & 3-Day Payment Alarm Panel (CPanel) ---
export function AdminCertificatesPanel({
  adminUser,
  canEditTemplates,
  users,
  payments,
  showToast,
}: {
  adminUser: User;
  canEditTemplates: boolean;
  users: UserProfileRecord[];
  payments: PaymentRecord[];
  showToast: (msg: string) => void;
}) {
  const [templates, setTemplates] = useState<CertificateTemplateRecord[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<ProgramCertLevel>('Degree');
  const [draftTemplate, setDraftTemplate] = useState<CertificateTemplateRecord>(() =>
    getDefaultCertificateTemplate('Degree')
  );
  const [savingTemplate, setSavingTemplate] = useState(false);

  const [records, setRecords] = useState<GraduationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningAlarms, setRunningAlarms] = useState(false);

  // Student clearance editor state
  const studentUsers = useMemo(
    () => users.filter((u) => u.role === 'student' || !u.staffRole || u.staffRole === 'student'),
    [users]
  );
  const [editStudentUid, setEditStudentUid] = useState('');
  const [editLevel, setEditLevel] = useState<ProgramCertLevel>('Degree');
  const [editGraduated, setEditGraduated] = useState(false);
  const [editRequired, setEditRequired] = useState('0');
  const [editPaid, setEditPaid] = useState('0');
  const [editCurrency, setEditCurrency] = useState<CurrencyCode>('ETB');
  const [editDueDate, setEditDueDate] = useState('');
  const [editGradDate, setEditGradDate] = useState('');
  const [savingRecord, setSavingRecord] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tmpls, recs] = await Promise.all([
        listCertificateTemplates(),
        listAllGraduationRecordsAdmin(),
      ]);
      setTemplates(tmpls);
      setRecords(recs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const found = templates.find((t) => t.programLevel === selectedLevel);
    setDraftTemplate(found || getDefaultCertificateTemplate(selectedLevel));
  }, [selectedLevel, templates]);

  // Populate student editor when selecting a student
  useEffect(() => {
    if (!editStudentUid && studentUsers.length > 0) {
      setEditStudentUid(studentUsers[0].userId);
      return;
    }
    if (!editStudentUid) return;
    const existingRec = records.find((r) => r.studentUserId === editStudentUid);
    const userObj = studentUsers.find((u) => u.userId === editStudentUid);
    const ledgerPaid = payments
      .filter((p) => p.userId === editStudentUid && p.status === 'verified')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);

    if (existingRec) {
      setEditLevel(existingRec.programLevel);
      setEditGraduated(existingRec.isAcademicallyGraduated);
      setEditRequired(String(existingRec.totalTuitionRequired));
      setEditPaid(String(existingRec.totalAmountPaid));
      setEditCurrency(existingRec.tuitionCurrency);
      setEditDueDate(existingRec.paymentDueDateIso || '');
      setEditGradDate(existingRec.graduatedDateIso || '');
    } else if (userObj) {
      setEditLevel(inferProgramCertLevel(userObj.programTrack));
      setEditGraduated(false);
      setEditRequired(String(userObj.tuitionTotal ?? 0));
      setEditPaid(String(ledgerPaid));
      setEditCurrency(userObj.tuitionCurrency === 'USD' ? 'USD' : 'ETB');
      setEditDueDate('');
      setEditGradDate('');
    }
  }, [editStudentUid, studentUsers, records, payments]);

  const handleImageUpload = async (
    file: File | null,
    field:
      | 'uploadedTemplateDataUrl'
      | 'officialSealDataUrl'
      | 'collegePresidentSignDataUrl'
      | 'registrarSignDataUrl'
      | 'generalManagerSignDataUrl'
  ) => {
    if (!file) return;
    try {
      const isBg = field === 'uploadedTemplateDataUrl';
      const safe = await validateAndPrepareSafeImage(file, {
        maxRawBytes: 5 * 1024 * 1024,
        maxWidth: isBg ? 1024 : 480,
        maxDataUrlLength: isBg ? 185000 : 100000,
      });
      setDraftTemplate((prev) => ({ ...prev, [field]: safe.dataUrl }));
      showToast(`Uploaded ${safe.safeName} (virus-verified).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image rejected by security check.');
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditTemplates) return;
    setSavingTemplate(true);
    try {
      await saveCertificateTemplate(adminUser.uid, {
        programLevel: draftTemplate.programLevel,
        certificateTitle: draftTemplate.certificateTitle,
        bodyTextTemplate: draftTemplate.bodyTextTemplate,
        uploadedTemplateDataUrl: draftTemplate.uploadedTemplateDataUrl || '',
        collegePresidentName: draftTemplate.collegePresidentName,
        collegePresidentSignDataUrl: draftTemplate.collegePresidentSignDataUrl || '',
        registrarName: draftTemplate.registrarName,
        registrarSignDataUrl: draftTemplate.registrarSignDataUrl || '',
        generalManagerName: draftTemplate.generalManagerName,
        generalManagerSignDataUrl: draftTemplate.generalManagerSignDataUrl || '',
        officialSealDataUrl: draftTemplate.officialSealDataUrl || '',
      });
      await loadAll();
      showToast(`Saved ${draftTemplate.programLevel} Certificate Template & Signatures.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save certificate template.');
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleSaveGradRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const userObj = studentUsers.find((u) => u.userId === editStudentUid);
    if (!userObj) return;
    setSavingRecord(true);
    try {
      const existing = records.find((r) => r.studentUserId === editStudentUid);
      const reqNum = Math.max(0, Number(editRequired) || 0);
      const paidNum = Math.max(0, Number(editPaid) || 0);
      let serial = existing?.certificateSerialNumber || '';
      if (editGraduated && reqNum - paidNum <= 0 && !serial) {
        const prefix = editLevel.slice(0, 3).toUpperCase();
        const year = new Date().getFullYear();
        const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
        serial = `IBC-${prefix}-${year}-${rand}`;
      }
      await upsertGraduationRecordAdmin({
        studentUserId: userObj.userId,
        studentFullName: userObj.displayName,
        studentIdCode: userObj.studentIdCode,
        programLevel: editLevel,
        isAcademicallyGraduated: editGraduated,
        totalTuitionRequired: reqNum,
        totalAmountPaid: paidNum,
        tuitionCurrency: editCurrency,
        paymentDueDateIso: editDueDate,
        lastPaymentAlarmSentIso: existing?.lastPaymentAlarmSentIso || '',
        certificateSerialNumber: serial,
        graduatedDateIso: editGraduated
          ? editGradDate || new Date().toISOString().slice(0, 10)
          : editGradDate,
      });
      await loadAll();
      showToast(`Updated graduation & financial clearance for ${userObj.displayName}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save graduation clearance.');
    } finally {
      setSavingRecord(false);
    }
  };

  const handleRunPaymentAlarms = async () => {
    setRunningAlarms(true);
    try {
      const token = await adminUser.getIdToken();
      const res = await triggerPaymentReminderSweepAdmin(token);
      await loadAll();
      if (res.alarmsSent > 0) {
        showToast(
          `Dispatched ${res.alarmsSent} payment reminder(s) to Inbox & live popups: ${res.alarmedStudents.join(', ')}`
        );
      } else {
        showToast(
          `Checked ${res.checkedCount} record(s): no overdue 3-day payment alarms due right now.`
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment alarm sweep failed.');
    } finally {
      setRunningAlarms(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: 3-Day Automated Payment Alarm Worker & Graduation Clearance */}
      <div className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#b91c1c]">
              Graduation Clearance &amp; 3-Day Payment Alarm Worker
            </p>
            <h2 className="font-display text-xl font-bold text-[#521031]">
              Student Graduation Eligibility &amp; Tuition Balance Gate
            </h2>
            <p className="text-xs text-[#5f4b54] mt-0.5">
              Certificates remain locked with a Payment Alarm until Remaining Balance is 0.00 and Academic Graduation is confirmed.
            </p>
          </div>
          <button
            type="button"
            disabled={runningAlarms}
            onClick={handleRunPaymentAlarms}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#b91c1c] text-white text-xs font-bold hover:bg-[#991b1b] disabled:opacity-50 cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5" />
            {runningAlarms ? 'Checking Balances...' : 'Run 3-Day Payment Alarm Sweep'}
          </button>
        </div>

        {/* Update Student Clearance Form */}
        <form
          onSubmit={handleSaveGradRecord}
          className="p-4 rounded-xl bg-[#fcf8fa] border border-[#e6d5de] grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Student Account</label>
            <select
              value={editStudentUid}
              onChange={(e) => setEditStudentUid(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
            >
              {studentUsers.map((u) => (
                <option key={u.userId} value={u.userId}>
                  {u.displayName} ({u.studentIdCode}) — {u.programTrack}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Program Level</label>
            <select
              value={editLevel}
              onChange={(e) => setEditLevel(e.target.value as ProgramCertLevel)}
              className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
            >
              {PROGRAM_CERT_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Currency</label>
            <select
              value={editCurrency}
              onChange={(e) => setEditCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
            >
              <option value="ETB">ETB</option>
              <option value="USD">USD</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
              Total Tuition Required
            </label>
            <input
              type="number"
              min={0}
              value={editRequired}
              onChange={(e) => setEditRequired(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Total Amount Paid</label>
            <input
              type="number"
              min={0}
              value={editPaid}
              onChange={(e) => setEditPaid(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Graduation Date</label>
            <input
              type="date"
              value={editGradDate}
              onChange={(e) => setEditGradDate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-[#521031] py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={editGraduated}
              onChange={(e) => setEditGraduated(e.target.checked)}
              className="accent-[#2e7d32] w-4 h-4"
            />
            Academically Graduated
          </label>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e6d5de]">
            <p className="text-xs font-mono tabular-nums text-[#5f4b54]">
              Computed Remaining Balance:{' '}
              <strong
                className={
                  Math.max(0, (Number(editRequired) || 0) - (Number(editPaid) || 0)) > 0
                    ? 'text-[#b91c1c]'
                    : 'text-[#2e7d32]'
                }
              >
                {Math.max(0, (Number(editRequired) || 0) - (Number(editPaid) || 0)).toLocaleString()}{' '}
                {editCurrency}
              </strong>
            </p>
            <button
              type="submit"
              disabled={savingRecord || !editStudentUid}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingRecord ? 'Saving Clearance...' : 'Save Graduation Record'}
            </button>
          </div>
        </form>

        {/* Graduation Clearance Table */}
        {loading ? (
          <p className="text-xs text-[#5f4b54]">Loading graduation clearance records...</p>
        ) : records.length === 0 ? (
          <p className="text-xs text-[#5f4b54]">
            No graduation clearance records created yet. Select a student above to initialize their graduation &amp; balance status.
          </p>
        ) : (
          <div className="overflow-x-auto border border-[#e6d5de] rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f6eef2] text-[#521031] uppercase font-mono">
                <tr>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Level</th>
                  <th className="px-4 py-2.5">Balance</th>
                  <th className="px-4 py-2.5">Graduated</th>
                  <th className="px-4 py-2.5">Certificate Serial</th>
                  <th className="px-4 py-2.5">Last 3-Day Alarm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e6ec]">
                {records.map((r) => {
                  const bal = Math.max(0, r.totalTuitionRequired - r.totalAmountPaid);
                  return (
                    <tr
                      key={r.studentUserId}
                      onClick={() => setEditStudentUid(r.studentUserId)}
                      className="hover:bg-[#fcf8fa] cursor-pointer"
                    >
                      <td className="px-4 py-3 font-semibold text-[#2a1f24]">
                        {r.studentFullName}{' '}
                        <span className="font-mono text-[11px] text-[#5f4b54]">
                          ({r.studentIdCode})
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono">{r.programLevel}</td>
                      <td
                        className={`px-4 py-3 font-mono font-bold tabular-nums ${
                          bal > 0 ? 'text-[#b91c1c]' : 'text-[#2e7d32]'
                        }`}
                      >
                        {bal > 0 ? `${bal.toLocaleString()} ${r.tuitionCurrency} DUE` : 'CLEARED (0)'}
                      </td>
                      <td className="px-4 py-3">
                        {r.isAcademicallyGraduated ? (
                          <span className="font-bold text-[#2e7d32]">Yes</span>
                        ) : (
                          <span className="text-[#5f4b54]">Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#521031] tabular-nums">
                        {r.certificateSerialNumber || 'Locked'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#5f4b54] tabular-nums">
                        {r.lastPaymentAlarmSentIso
                          ? new Date(r.lastPaymentAlarmSentIso).toLocaleDateString()
                          : 'Never'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 2: Certificate Template, Seal & 3 Leadership Signatures Configurator */}
      {canEditTemplates && (
        <form
          onSubmit={handleSaveTemplate}
          className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                Official Credential Designer
              </p>
              <h2 className="font-display text-xl font-bold text-[#521031]">
                Configure Graduation Certificate Templates, Seal &amp; Signatures
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PROGRAM_CERT_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                    selectedLevel === lvl
                      ? 'bg-[#521031] text-white'
                      : 'border border-[#e6d5de] bg-[#fcf8fa] text-[#521031]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Certificate Title ({selectedLevel} Level) *
              </label>
              <input
                type="text"
                required
                value={draftTemplate.certificateTitle}
                onChange={(e) =>
                  setDraftTemplate((p) => ({ ...p, certificateTitle: e.target.value }))
                }
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Body Citation Wording (supports {'{StudentName}'}, {'{Title}'}, {'{Date}'}, {'{SerialNo}'}) *
              </label>
              <textarea
                required
                rows={3}
                value={draftTemplate.bodyTextTemplate}
                onChange={(e) =>
                  setDraftTemplate((p) => ({ ...p, bodyTextTemplate: e.target.value }))
                }
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Background Certificate Template Image (Optional)
              </label>
              <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-[#7a1c4b]/50 bg-[#fcf8fa] text-xs font-semibold text-[#521031] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {draftTemplate.uploadedTemplateDataUrl
                    ? 'Template uploaded (click to replace)'
                    : 'Upload Template JPEG/PNG'}
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    void handleImageUpload(e.target.files?.[0] || null, 'uploadedTemplateDataUrl')
                  }
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Official College Seal / Stamp Image (Optional)
              </label>
              <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-[#7a1c4b]/50 bg-[#fcf8fa] text-xs font-semibold text-[#521031] cursor-pointer">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {draftTemplate.officialSealDataUrl
                    ? 'Custom Seal uploaded (click to replace)'
                    : 'Upload Official Seal PNG/JPEG'}
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    void handleImageUpload(e.target.files?.[0] || null, 'officialSealDataUrl')
                  }
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* 3 Leadership Signatories */}
          <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-[#f1e6ec]">
            <div className="space-y-2 p-3.5 rounded-lg bg-[#fcf8fa] border border-[#e6d5de]">
              <label className="block text-xs font-bold text-[#521031]">College President Name *</label>
              <input
                type="text"
                required
                value={draftTemplate.collegePresidentName}
                onChange={(e) =>
                  setDraftTemplate((p) => ({ ...p, collegePresidentName: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 bg-white border border-[#e6d5de] rounded text-xs"
              />
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7a1c4b] cursor-pointer">
                <Upload className="w-3 h-3" />
                {draftTemplate.collegePresidentSignDataUrl ? 'Signature Uploaded' : 'Upload Signature'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    void handleImageUpload(
                      e.target.files?.[0] || null,
                      'collegePresidentSignDataUrl'
                    )
                  }
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2 p-3.5 rounded-lg bg-[#fcf8fa] border border-[#e6d5de]">
              <label className="block text-xs font-bold text-[#521031]">Registrar Name *</label>
              <input
                type="text"
                required
                value={draftTemplate.registrarName}
                onChange={(e) =>
                  setDraftTemplate((p) => ({ ...p, registrarName: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 bg-white border border-[#e6d5de] rounded text-xs"
              />
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7a1c4b] cursor-pointer">
                <Upload className="w-3 h-3" />
                {draftTemplate.registrarSignDataUrl ? 'Signature Uploaded' : 'Upload Signature'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    void handleImageUpload(e.target.files?.[0] || null, 'registrarSignDataUrl')
                  }
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2 p-3.5 rounded-lg bg-[#fcf8fa] border border-[#e6d5de]">
              <label className="block text-xs font-bold text-[#521031]">General Manager Name *</label>
              <input
                type="text"
                required
                value={draftTemplate.generalManagerName}
                onChange={(e) =>
                  setDraftTemplate((p) => ({ ...p, generalManagerName: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 bg-white border border-[#e6d5de] rounded text-xs"
              />
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7a1c4b] cursor-pointer">
                <Upload className="w-3 h-3" />
                {draftTemplate.generalManagerSignDataUrl ? 'Signature Uploaded' : 'Upload Signature'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    void handleImageUpload(
                      e.target.files?.[0] || null,
                      'generalManagerSignDataUrl'
                    )
                  }
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingTemplate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              {savingTemplate ? 'Saving Template...' : `Save ${selectedLevel} Certificate Template`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
