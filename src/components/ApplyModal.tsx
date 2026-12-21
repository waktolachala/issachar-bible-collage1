import { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileUp,
  Mail,
  MessageCircle,
  Wallet,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  COUNTRY_CODES,
  IBC_CONTACT,
  ID_DOCUMENT_TYPES,
  PROGRAMS_OVERVIEW,
  STUDY_MODE_OPTIONS,
  formatIntlPhone,
} from '../data/ibcData';
import {
  hasMaliciousPayload,
  notifyApplicationFeeLink,
  reportSecurityStrike,
  submitApplication,
  validateAndPrepareSafeDocument,
  type ApplicantGender,
  type FeeLinkDispatchResult,
  type FeeNotificationChannel,
  type PreparedSafeDocument,
} from '../lib/ibcService';
import { MessageLinks } from './MessageLinks';

interface ApplyModalProps {
  open: boolean;
  defaultProgram?: string;
  defaultStudyMode?: string;
  user: User | null;
  registrationOpen?: boolean;
  intakeLabel?: string;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onOpenPortalSignIn?: () => void;
  onOpenFeePayment?: () => void;
  onSubmitted: () => void;
}

const APPLICATION_CATEGORIES = [
  'Student Admission (E-Learning & Class Learning)',
  'International Student Transfer',
];

const OFFICIAL_BANKS = [
  { name: 'Berhan Bank', holder: 'Issachar Bible College', account: '113363320917' },
  { name: 'Commercial Bank of Ethiopia (CBE)', holder: 'Bekana Debela Gemechu', account: '1000300672877' },
  { name: 'Oromia Bank', holder: 'Issachor Bible College', account: '1905846400001' },
  { name: 'Telebirr', holder: 'Issachar Bible College', account: '+251 91 708 9715' },
];

export function ApplyModal({
  open,
  defaultProgram,
  defaultStudyMode,
  user,
  registrationOpen = true,
  intakeLabel = '2026–2027 Academic Intake Open',
  onClose,
  onSignIn,
  onOpenPortalSignIn,
  onOpenFeePayment,
  onSubmitted,
}: ApplyModalProps) {
  const [applicationCategory, setApplicationCategory] = useState(APPLICATION_CATEGORIES[0]);
  const [firstName, setFirstName] = useState('');
  const [fathersName, setFathersName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<ApplicantGender>('Male');
  const [age, setAge] = useState('24');

  // ID Portrait & Passport / National ID
  const [idPhotoDataUrl, setIdPhotoDataUrl] = useState('');
  const [idPhotoName, setIdPhotoName] = useState('');
  const [idDocumentType, setIdDocumentType] = useState<string>(ID_DOCUMENT_TYPES[0]);
  const [idNumber, setIdNumber] = useState('');
  const [idScanDoc, setIdScanDoc] = useState<PreparedSafeDocument | null>(null);

  // CV or Academic Transcript & Supportive Letter
  const [cvDoc, setCvDoc] = useState<PreparedSafeDocument | null>(null);
  const [transcriptDoc, setTranscriptDoc] = useState<PreparedSafeDocument | null>(null);
  const [supportiveLetterDoc, setSupportiveLetterDoc] = useState<PreparedSafeDocument | null>(null);

  // Contact, International WhatsApp & Emergency Contact
  const [whatsappCode, setWhatsappCode] = useState('+251');
  const [whatsappLocal, setWhatsappLocal] = useState('');
  const [phoneCode, setPhoneCode] = useState('+251');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [email, setEmail] = useState('');
  const [countryCity, setCountryCity] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactEmail, setEmergencyContactEmail] = useState('');

  // Program & Fee Link Notification Preferences
  const [preferredLang, setPreferredLang] = useState('English');
  const [program, setProgram] = useState(defaultProgram || PROGRAMS_OVERVIEW[0].name);
  const [studyMode, setStudyMode] = useState(defaultStudyMode || STUDY_MODE_OPTIONS[0]);
  const [feeNotificationChannel, setFeeNotificationChannel] =
    useState<FeeNotificationChannel>('WhatsApp & Email');
  const [bankNameUsed, setBankNameUsed] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [dispatchResult, setDispatchResult] = useState<FeeLinkDispatchResult | null>(null);
  const [submittedWhatsapp, setSubmittedWhatsapp] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (open) {
      setProgram(defaultProgram || PROGRAMS_OVERVIEW[0].name);
      setStudyMode(defaultStudyMode || STUDY_MODE_OPTIONS[0]);
      if (user) {
        setEmail((prev) => prev || user.email || '');
        if (!firstName && user.displayName) {
          const parts = user.displayName.trim().split(/\s+/);
          if (parts[0]) setFirstName(parts[0]);
          if (parts[1]) setFathersName(parts[1]);
          if (parts.slice(2).length > 0) setLastName(parts.slice(2).join(' '));
        }
      }
      setError('');
      setDispatchResult(null);
      setCopiedLink(false);
      setSupportiveLetterDoc(null);
    }
  }, [open, defaultProgram, defaultStudyMode, user, firstName]);

  if (!open) return null;

  const handlePhotoUpload = async (file: File | null) => {
    if (!file) return;
    setError('');
    if (file.size > 4 * 1024 * 1024) {
      setError('ID portrait photo must be 4 MB or smaller.');
      return;
    }
    try {
      const prepared = await validateAndPrepareSafeDocument(file, {
        allowPdf: false,
        maxWidth: 420,
        maxDataUrlLength: 140000,
        label: 'ID portrait photo',
      });
      setIdPhotoDataUrl(prepared.dataUrl);
      setIdPhotoName(prepared.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process ID portrait photo.');
    }
  };

  const handleSafeFileUpload = async (
    file: File | null,
    setter: (doc: PreparedSafeDocument | null) => void,
    maxDataUrlLength: number
  ) => {
    if (!file) return;
    setError('');
    if (file.size > 10 * 1024 * 1024) {
      setError('Uploaded document must be 10 MB or smaller.');
      return;
    }
    try {
      const prepared = await validateAndPrepareSafeDocument(file, {
        allowPdf: true,
        maxWidth: 900,
        maxDataUrlLength,
        label: 'Uploaded document',
      });
      setter(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to validate uploaded file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!registrationOpen) {
      setError('Online admission intake is currently paused by administration.');
      return;
    }

    const inspectText = [
      firstName,
      fathersName,
      lastName,
      idNumber,
      emergencyContactName,
      emergencyContactEmail,
      email,
      countryCity,
      transactionRef,
      notes,
    ].join(' ');
    if (hasMaliciousPayload(inspectText)) {
      await reportSecurityStrike('Automated Exploit / Injection Attempt');
      setError('Invalid characters detected in form input.');
      return;
    }

    if (!user) {
      setError('Please sign in or register first so your application and fee notification link stay linked to your account.');
      return;
    }

    const cleanFirst = firstName.trim();
    const cleanFather = fathersName.trim();
    const cleanLast = lastName.trim();
    const combinedFullName = [cleanFirst, cleanFather, cleanLast].filter(Boolean).join(' ').trim();
    const parsedAge = Number(age);
    const formattedWhatsapp = formatIntlPhone(whatsappCode, whatsappLocal);
    const formattedPhone = phoneLocal.trim()
      ? formatIntlPhone(phoneCode, phoneLocal)
      : formattedWhatsapp;

    if (cleanFirst.length < 2 || cleanFather.length < 2 || cleanLast.length < 2) {
      setError("Please fill in your First Name, Father's Name, and Last Name.");
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 16 || parsedAge > 100) {
      setError('Please enter a valid age between 16 and 100.');
      return;
    }
    if (!idPhotoDataUrl) {
      setError('Please upload your ID Portrait Photo (JPG or PNG).');
      return;
    }
    if (idNumber.trim().length < 2 || !idScanDoc?.dataUrl) {
      setError('Please enter your Passport / National ID Number and upload your Passport / National ID scan.');
      return;
    }
    if (!cvDoc?.dataUrl && !transcriptDoc?.dataUrl) {
      setError('Please upload your CV / Resume or your Academic Transcript (at least one document is required).');
      return;
    }
    if (emergencyContactName.trim().length < 2 || !emergencyContactEmail.trim().includes('@')) {
      setError('Please enter your Emergency Contact Name and valid Emergency Contact Email.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Please enter your valid Email Address to receive your fee notification.');
      return;
    }
    if (whatsappLocal.replace(/\D/g, '').length < 6) {
      setError('Please enter a valid WhatsApp number with international country code.');
      return;
    }

    const combinedNotes = [
      countryCity.trim() ? `Country/City: ${countryCity.trim()}` : '',
      notes.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    setSubmitting(true);
    try {
      const created = await submitApplication(user.uid, {
        applicationCategory,
        firstName: cleanFirst,
        fathersName: cleanFather,
        lastName: cleanLast,
        fullName: combinedFullName,
        gender,
        age: parsedAge,
        idPhotoDataUrl,
        idDocumentType,
        idNumber: idNumber.trim(),
        idScanName: idScanDoc.name,
        idScanType: idScanDoc.type,
        idScanSizeBytes: idScanDoc.sizeBytes,
        idScanDataUrl: idScanDoc.dataUrl,
        cvName: cvDoc?.name || '',
        cvType: cvDoc?.type || '',
        cvSizeBytes: cvDoc?.sizeBytes || 0,
        cvDataUrl: cvDoc?.dataUrl || '',
        transcriptName: transcriptDoc?.name || '',
        transcriptType: transcriptDoc?.type || '',
        transcriptSizeBytes: transcriptDoc?.sizeBytes || 0,
        transcriptDataUrl: transcriptDoc?.dataUrl || '',
        supportiveLetterName: supportiveLetterDoc?.name || '',
        supportiveLetterType: supportiveLetterDoc?.type || '',
        supportiveLetterSizeBytes: supportiveLetterDoc?.sizeBytes || 0,
        supportiveLetterDataUrl: supportiveLetterDoc?.dataUrl || '',
        emergencyContactName: emergencyContactName.trim(),
        emergencyContactEmail: emergencyContactEmail.trim().toLowerCase(),
        phone: formattedPhone,
        whatsappCountryCode: whatsappCode,
        whatsapp: formattedWhatsapp,
        email: email.trim().toLowerCase(),
        preferredLang,
        program,
        studyMode,
        notes: combinedNotes,
        feeNotificationChannel,
        bankNameUsed: bankNameUsed.trim(),
        paymentTransactionReference: transactionRef.trim(),
      });

      const token = await user.getIdToken();
      const dispatched = await notifyApplicationFeeLink(token, {
        applicationId: created.applicationId,
        applicantUid: user.uid,
        fullName: combinedFullName,
        applicationCategory,
        program,
        whatsapp: formattedWhatsapp,
        email: email.trim().toLowerCase(),
        feeNotificationChannel,
      });

      setSubmittedWhatsapp(formattedWhatsapp);
      setSubmittedEmail(email.trim().toLowerCase());
      setDispatchResult(dispatched);
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyFeeLink = async () => {
    if (!dispatchResult?.feePaymentLink) return;
    try {
      await navigator.clipboard.writeText(dispatchResult.feePaymentLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#24161c]/70 flex items-center justify-center p-4">
      <div className="bg-white border border-[#e6d5de] rounded-xl max-w-3xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close application modal"
          className="absolute right-4 top-4 p-1.5 rounded-md text-[#5f4b54] hover:bg-[#f6eef2] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {dispatchResult ? (
          <div className="py-4 space-y-5">
            <div className="text-center space-y-2">
              <CheckCircle2 className="w-12 h-12 text-[#2e7d32] mx-auto" />
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#2e7d32] tabular-nums">
                Registered · Ref {dispatchResult.applicationId}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#521031]">
                Application Registered &amp; Fee Link Notification Ready
              </h2>
              <p className="text-sm text-[#5f4b54] max-w-xl mx-auto leading-relaxed">
                Your registration fee payment link has been generated and prepared for your{' '}
                <strong className="text-[#2a1f24]">{feeNotificationChannel}</strong> notification
                channel ({submittedWhatsapp} · {submittedEmail}).
              </p>
            </div>

            <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 space-y-2.5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                Official Registration Fee Payment Link
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={dispatchResult.feePaymentLink}
                  aria-label="Registration fee payment link"
                  className="flex-1 min-w-[200px] px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs font-mono text-[#521031]"
                />
                <button
                  type="button"
                  onClick={copyFeeLink}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-bold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedLink ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {dispatchResult.whatsappNotifyUrl && (
                <a
                  href={dispatchResult.whatsappNotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#25D366] text-white text-xs font-bold hover:brightness-95 tabular-nums"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Fee Link via WhatsApp ({submittedWhatsapp})
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {dispatchResult.mailtoNotifyUrl && (
                <a
                  href={dispatchResult.mailtoNotifyUrl}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031]"
                >
                  <Mail className="w-4 h-4" />
                  Send Fee Link to Email ({submittedEmail})
                </a>
              )}
            </div>

            <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4 text-xs text-[#78350f] space-y-1.5">
              <p className="font-bold text-[#521031]">Official College Registration Bank Accounts</p>
              {OFFICIAL_BANKS.map((bank) => (
                <p key={bank.account} className="tabular-nums">
                  <strong>{bank.name}:</strong> {bank.holder} —{' '}
                  <span className="font-mono font-bold text-[#521031]">{bank.account}</span>
                </p>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {onOpenFeePayment && (
                <button
                  type="button"
                  onClick={onOpenFeePayment}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] cursor-pointer"
                >
                  <Wallet className="w-4 h-4" />
                  Open Fee Payment Portal Now
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-md bg-[#521031] text-white text-xs font-bold hover:bg-[#7a1c4b] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7a1c4b] mb-1">
              School Administration &amp; Admissions · {intakeLabel}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#521031] mb-2">
              Apply for School Administration &amp; Admission
            </h2>
            {!registrationOpen && (
              <div className="mb-4 rounded-lg bg-[#fffbeb] border border-[#fde68a] p-3 text-xs text-[#78350f]">
                <strong>Notice:</strong> Online registration is temporarily paused by the Super Admin. Reach out via WhatsApp or Telegram below for the next intake date.
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <p className="text-xs text-[#5f4b54] leading-relaxed">
                Call <span className="tabular-nums font-semibold">{IBC_CONTACT.phone1}</span> /{' '}
                <span className="tabular-nums font-semibold">{IBC_CONTACT.phone2}</span>
              </p>
              <MessageLinks size="sm" />
            </div>

            {!user && (
              <div className="mb-5 p-4 bg-[#fcf8fa] border border-[#e6d5de] rounded-lg flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#2a1f24] leading-snug max-w-md">
                  Sign in or register first so your uploaded documents and fee payment link notification are securely tied to your account.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {onOpenPortalSignIn && (
                    <button
                      type="button"
                      onClick={onOpenPortalSignIn}
                      className="px-3.5 py-2 rounded-md border border-[#7a1c4b] bg-white text-[#7a1c4b] text-xs font-bold hover:bg-[#f6eef2] cursor-pointer whitespace-nowrap"
                    >
                      Sign In / Register
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-3.5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer whitespace-nowrap"
                  >
                    Google
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 1. Category & Academic Program */}
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Application Category *
                  </label>
                  <select
                    value={applicationCategory}
                    onChange={(e) => setApplicationCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                  >
                    {APPLICATION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Program / Track *
                  </label>
                  <select
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                  >
                    <option value="Student Admission (E-Learning & Class Learning)">
                      Student Admission (E-Learning &amp; Class Learning)
                    </option>
                    {PROGRAMS_OVERVIEW.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Learning Mode *
                  </label>
                  <select
                    value={studyMode}
                    onChange={(e) => setStudyMode(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                  >
                    {STUDY_MODE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Preferred Language
                  </label>
                  <select
                    value={preferredLang}
                    onChange={(e) => setPreferredLang(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                  >
                    <option>English</option>
                    <option>አማርኛ (Amharic)</option>
                    <option>Afaan Oromoo</option>
                    <option>ትግርኛ (Tigrinya)</option>
                    <option>Af-Soomaali (Somali)</option>
                    <option>Other Language</option>
                  </select>
                </div>
                <div className="rounded-lg bg-[#f6eef2] border border-[#e6d5de] px-3.5 py-2.5 text-xs text-[#5f4b54] flex items-center">
                  Only students apply online. Staff, Teachers &amp; Admins sign in via accounts created by the Super Admin.
                </div>
              </div>

              {/* 2. Full Name (First, Father's Name, Last) + Gender & Age */}
              <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 space-y-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                  Applicant Personal Details
                </p>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      First Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Father&apos;s Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fathersName}
                      onChange={(e) => setFathersName(e.target.value)}
                      placeholder="Father's name"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Grandfather / Surname"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Gender *</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as ApplicantGender)}
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Age *</label>
                    <input
                      type="number"
                      required
                      min={16}
                      max={100}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Country &amp; City *
                    </label>
                    <input
                      type="text"
                      required
                      value={countryCity}
                      onChange={(e) => setCountryCity(e.target.value)}
                      placeholder="e.g., Ethiopia, Addis Ababa"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>
              </div>

              {/* 3. ID Photo + Passport / National ID Scan & Number */}
              <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 space-y-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                  ID Portrait Photo &amp; Passport / National Identification
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-[70px] h-[90px] rounded-md border border-[#d6c2cb] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                    {idPhotoDataUrl ? (
                      <img
                        src={idPhotoDataUrl}
                        alt="ID photo preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-6 h-6 text-[#7a1c4b]/50" />
                    )}
                  </div>
                  <div className="flex-1 min-w-[210px] space-y-1.5">
                    <label className="block text-xs font-bold text-[#2a1f24]">
                      Photo Upload for ID (35×45 mm Portrait, JPG/PNG) *
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handlePhotoUpload(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-[#5f4b54] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#e6d5de] file:bg-white file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                    />
                    {idPhotoName && (
                      <p className="text-[11px] text-[#2e7d32] font-semibold">
                        ID portrait attached: {idPhotoName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Identification Type *
                    </label>
                    <select
                      value={idDocumentType}
                      onChange={(e) => setIdDocumentType(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      {ID_DOCUMENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Passport No / National ID No *
                    </label>
                    <input
                      type="text"
                      required
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      placeholder="Enter Passport or National ID number"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm font-mono tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Upload Passport / National ID Scan (PDF, JPG, PNG) *
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      void handleSafeFileUpload(e.target.files?.[0] || null, setIdScanDoc, 155000)
                    }
                    className="block w-full text-xs text-[#5f4b54] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#e6d5de] file:bg-white file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                  />
                  {idScanDoc && (
                    <p className="text-[11px] text-[#2e7d32] font-semibold mt-1 inline-flex items-center gap-1">
                      <FileUp className="w-3.5 h-3.5" />
                      {idScanDoc.name} ({Math.round(idScanDoc.sizeBytes / 1024)} KB)
                    </p>
                  )}
                </div>
              </div>

              {/* 4. Upload CV or Academic Transcript */}
              <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 space-y-3">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                    Academic Transcript or CV / Resume
                  </p>
                  <p className="text-xs text-[#5f4b54] mt-0.5">
                    Upload your CV / Resume or Academic Transcript (PDF, JPG, or PNG — at least one required).
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Upload CV / Resume
                    </label>
                    <input
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        void handleSafeFileUpload(e.target.files?.[0] || null, setCvDoc, 145000)
                      }
                      className="block w-full text-xs text-[#5f4b54] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#e6d5de] file:bg-white file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                    />
                    {cvDoc && (
                      <p className="text-[11px] text-[#2e7d32] font-semibold mt-1">
                        CV attached: {cvDoc.name}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Upload Academic Transcript
                    </label>
                    <input
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        void handleSafeFileUpload(
                          e.target.files?.[0] || null,
                          setTranscriptDoc,
                          145000
                        )
                      }
                      className="block w-full text-xs text-[#5f4b54] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#e6d5de] file:bg-white file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                    />
                    {transcriptDoc && (
                      <p className="text-[11px] text-[#2e7d32] font-semibold mt-1">
                        Transcript attached: {transcriptDoc.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* 5. Supportive / Recommendation Letter */}
              <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 space-y-2">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                    Supportive / Pastoral Recommendation Letter
                  </p>
                  <p className="text-xs text-[#5f4b54] mt-0.5">
                    Upload your pastoral recommendation, church endorsement, ministry reference, or academic supportive letter (PDF, JPG, or PNG).
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Upload Supportive Letter (PDF, JPG, PNG)
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      void handleSafeFileUpload(
                        e.target.files?.[0] || null,
                        setSupportiveLetterDoc,
                        145000
                      )
                    }
                    className="block w-full text-xs text-[#5f4b54] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#e6d5de] file:bg-white file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                  />
                  {supportiveLetterDoc && (
                    <p className="text-[11px] text-[#2e7d32] font-semibold mt-1 inline-flex items-center gap-1">
                      <FileUp className="w-3.5 h-3.5" />
                      Supportive letter attached: {supportiveLetterDoc.name} ({Math.round(supportiveLetterDoc.sizeBytes / 1024)} KB)
                    </p>
                  )}
                </div>
              </div>

              {/* 6. WhatsApp (International Code), Email & Emergency Contact */}
              <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-xl p-4 space-y-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                  WhatsApp, Email &amp; Emergency Contact
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      WhatsApp Number (with International Code) *
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={whatsappCode}
                        onChange={(e) => setWhatsappCode(e.target.value)}
                        aria-label="WhatsApp country dialing code"
                        className="w-28 shrink-0 px-2 py-2 bg-white border border-[#e6d5de] rounded-md text-xs font-semibold tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        required
                        value={whatsappLocal}
                        onChange={(e) => setWhatsappLocal(e.target.value)}
                        placeholder="956 572 400"
                        className="flex-1 px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Applicant Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Direct Telephone (Optional)
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        value={phoneCode}
                        onChange={(e) => setPhoneCode(e.target.value)}
                        aria-label="Phone country code"
                        className="w-24 shrink-0 px-2 py-2 bg-white border border-[#e6d5de] rounded-md text-xs font-semibold tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        value={phoneLocal}
                        onChange={(e) => setPhoneLocal(e.target.value)}
                        placeholder="Same as WA"
                        className="flex-1 px-2.5 py-2 bg-white border border-[#e6d5de] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Emergency Contact Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder="Next of kin / Guardian"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Emergency Contact Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={emergencyContactEmail}
                      onChange={(e) => setEmergencyContactEmail(e.target.value)}
                      placeholder="emergency@example.com"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>
              </div>

              {/* 6. Registration Fee & Notification Link Preference */}
              <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#521031]">
                    Registration Fee &amp; Fee Link Notification
                  </p>
                  <span className="text-[11px] font-semibold text-[#78350f]">
                    Instant fee link after submitting
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-[11px] text-[#78350f]">
                  {OFFICIAL_BANKS.map((b) => (
                    <div key={b.account} className="bg-white/85 border border-[#fde68a] rounded-lg p-2.5">
                      <p className="font-bold text-[#521031]">{b.name}</p>
                      <p>{b.holder}</p>
                      <p className="font-mono font-bold text-[#7a1c4b] tabular-nums mt-0.5">
                        {b.account}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Send Fee Link Notification To *
                    </label>
                    <select
                      value={feeNotificationChannel}
                      onChange={(e) =>
                        setFeeNotificationChannel(e.target.value as FeeNotificationChannel)
                      }
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs font-semibold focus:outline-none focus:border-[#7a1c4b]"
                    >
                      <option value="WhatsApp & Email">WhatsApp &amp; Email (Both)</option>
                      <option value="WhatsApp">WhatsApp Number Only</option>
                      <option value="Email">Email Address Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Bank Used (If Paid Already)
                    </label>
                    <select
                      value={bankNameUsed}
                      onChange={(e) => setBankNameUsed(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs focus:outline-none focus:border-[#7a1c4b]"
                    >
                      <option value="">Pay via Fee Link after submit</option>
                      {OFFICIAL_BANKS.map((b) => (
                        <option key={b.name} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Tx Reference (Optional)
                    </label>
                    <input
                      type="text"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="FT26... if already paid"
                      className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs font-mono tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                  Church Background / Motivation Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share your church ministry role, administrative background, or questions..."
                  className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
                  {error}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-[#5f4b54] hover:text-[#2a1f24] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !user}
                  className="px-5 py-2.5 rounded-md bg-[#f4b41a] text-[#2a1f24] text-sm font-bold hover:bg-[#e0a20f] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting
                    ? 'Submitting & Generating Fee Link...'
                    : 'Submit Application & Get Fee Link'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
