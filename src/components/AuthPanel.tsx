import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FileUp,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  ACADEMIC_LEVEL_OPTIONS,
  COUNTRY_CODES,
  EDUCATION_LEVEL_OPTIONS,
  IBC_CONTACT,
  ID_DOCUMENT_TYPES,
  NATIONALITY_OPTIONS,
  PROGRAMS_OVERVIEW,
  STUDY_MODE_OPTIONS,
  formatIntlPhone,
  type Lang,
} from '../data/ibcData';
import {
  auth,
  registerWithEmailPassword,
  sendPasswordReset,
  signInWithEmailPassword,
} from '../lib/firebase';
import {
  createRegisteredUserProfile,
  hasMaliciousPayload,
  isUsernameAvailable,
  isValidUsername,
  normalizeUsername,
  notifyApplicationFeeLink,
  reportSecurityStrike,
  resolveEmailFromUsername,
  submitStudentRegistrationDossier,
  submitTeacherApplication,
  validateAndPrepareSafeDocument,
  type ApplicantGender,
  type ApplicantRole,
  type DeviceSecurityRecord,
  type FeeNotificationChannel,
  type PreparedSafeDocument,
} from '../lib/ibcService';
import { MessageLinks } from './MessageLinks';

interface AuthPanelProps {
  lang: Lang;
  initialTab?: 'login' | 'register';
  defaultProgram?: string;
  defaultStudyMode?: string;
  onGoogleSignIn?: () => Promise<void>;
  onAuthComplete: (message: string) => Promise<void>;
  onRegistrationStateChange?: (active: boolean) => void;
  onOpenCPanel?: () => void;
  registrationOpen?: boolean;
  intakeLabel?: string;
  onSecurityStrike?: (record: DeviceSecurityRecord) => void;
  signInOnly?: boolean;
  allowTeacherApplication?: boolean;
  bannerTitle?: string;
  bannerSubtitle?: string;
}

type PortalTab = 'login' | 'register' | 'teacher' | 'reset';

const REGISTRATION_BANKS = [
  {
    name: 'Berhan Bank',
    accountHolder: 'ISSACHOR BIBLE COLLEGE',
    accountNumber: '113363320917',
  },
  {
    name: 'Commercial Bank of Ethiopia (CBE)',
    accountHolder: 'Bekana Debela Gemechu',
    accountNumber: '1000300672877',
  },
  {
    name: 'Oromia Bank',
    accountHolder: 'Issachor Bible College',
    accountNumber: '1905846400001',
  },
  {
    name: 'Telebirr',
    accountHolder: 'ISSACHOR BIBLE COLLEGE',
    accountNumber: '+251 91 708 9715',
  },
];

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email & Password sign-in is not yet enabled in Firebase Console. Open Firebase Console → Authentication → Sign-in method → Email/Password, enable it, and try again.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect username/email or password. Please check your details and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email address already exists. Switch to Student Sign In instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a stronger password (at least 6 characters).';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (err instanceof Error) return err.message;
  return 'Authentication failed. Please try again.';
}

const MAX_PORTRAIT_RAW_BYTES = 4 * 1024 * 1024;
const MAX_SCAN_FILE_BYTES = 10 * 1024 * 1024;

function resolveAcademicLevelOption(progName?: string): string {
  const s = (progName || '').toLowerCase();
  if (s.includes('certificate')) return 'Certificate Program';
  if (s.includes('diploma')) return 'Diploma Program';
  if (s.includes('master') || s.includes('mdiv') || s.includes('thm')) return "Master's Degree";
  if (s.includes('bachelor') || s.includes('bth')) return "Bachelor's Degree";
  return progName && ACADEMIC_LEVEL_OPTIONS.includes(progName) ? progName : "Bachelor's Degree";
}

export function AuthPanel({
  lang,
  initialTab,
  defaultProgram,
  defaultStudyMode,
  onAuthComplete,
  onRegistrationStateChange,
  onOpenCPanel,
  registrationOpen = true,
  intakeLabel = '2026–2027 Academic Intake Open',
  onSecurityStrike,
  signInOnly = false,
  allowTeacherApplication = false,
  bannerTitle,
  bannerSubtitle,
}: AuthPanelProps) {
  const [mode, setMode] = useState<PortalTab>(signInOnly ? 'login' : initialTab || 'login');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Reset fields
  const [resetEmail, setResetEmail] = useState('');

  // Structured Student Registration fields
  const [applicantRole, setApplicantRole] = useState<ApplicantRole>('Student');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [lastName, setLastName] = useState('');
  const [age, setAge] = useState('22');
  const [gender, setGender] = useState<ApplicantGender>('Male');
  const [regEmail, setRegEmail] = useState('');
  const [nationality, setNationality] = useState('Ethiopia (+251)');
  const [academicLevel, setAcademicLevel] = useState(resolveAcademicLevelOption(defaultProgram));
  const [studyMode, setStudyMode] = useState(defaultStudyMode || STUDY_MODE_OPTIONS[0]);
  const [highestEducation, setHighestEducation] = useState('High School / Grade 12');

  useEffect(() => {
    if (signInOnly) {
      setMode('login');
      return;
    }
    if (initialTab) setMode(initialTab);
  }, [initialTab, signInOnly]);

  useEffect(() => {
    if (defaultProgram) {
      setAcademicLevel(resolveAcademicLevelOption(defaultProgram));
    }
    if (defaultStudyMode) {
      setStudyMode(defaultStudyMode);
    }
  }, [defaultProgram, defaultStudyMode]);
  const [phoneCode, setPhoneCode] = useState('+251');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [whatsappCode, setWhatsappCode] = useState('+251');
  const [whatsappLocal, setWhatsappLocal] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  const [idPhotoDataUrl, setIdPhotoDataUrl] = useState('');
  const [idPhotoName, setIdPhotoName] = useState('');
  const [idDocumentType, setIdDocumentType] = useState('International Passport');
  const [idNumber, setIdNumber] = useState('');
  const [idScanMeta, setIdScanMeta] = useState<PreparedSafeDocument | null>(null);
  const [transcriptMeta, setTranscriptMeta] = useState<PreparedSafeDocument | null>(null);
  const [cvMeta, setCvMeta] = useState<PreparedSafeDocument | null>(null);
  const [seekingScholarship, setSeekingScholarship] = useState(false);
  const [scholarshipNeedSummary, setScholarshipNeedSummary] = useState('');
  const [supportiveLetterMeta, setSupportiveLetterMeta] = useState<PreparedSafeDocument | null>(null);

  const [bankNameUsed, setBankNameUsed] = useState('Berhan Bank');
  const [transactionRef, setTransactionRef] = useState('');
  const [feeReceiptMeta, setFeeReceiptMeta] = useState<PreparedSafeDocument | null>(null);
  const [feeTiming, setFeeTiming] = useState<'receipt_now' | 'link_after'>('receipt_now');
  const [feeNotifyChannel, setFeeNotifyChannel] = useState<FeeNotificationChannel>('WhatsApp & Email');

  const [backgroundStatement, setBackgroundStatement] = useState('');
  const [username, setUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Teacher / Faculty Application fields
  const [tFullName, setTFullName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tNationality, setTNationality] = useState('Ethiopia (+251)');
  const [tQualification, setTQualification] = useState('');
  const [tSpecialization, setTSpecialization] = useState('');
  const [tTeachingMode, setTTeachingMode] = useState('Distance / Online');
  const [tPhoneCode, setTPhoneCode] = useState('+251');
  const [tPhoneLocal, setTPhoneLocal] = useState('');
  const [tWhatsappCode, setTWhatsappCode] = useState('+251');
  const [tWhatsappLocal, setTWhatsappLocal] = useState('');
  const [tYearsExp, setTYearsExp] = useState('3');
  const [tCvName, setTCvName] = useState('');
  const [tStatement, setTStatement] = useState('');
  const [tPassword, setTPassword] = useState('');
  const [tSubmittedRef, setTSubmittedRef] = useState<string | null>(null);

  const switchMode = (next: PortalTab) => {
    setMode(next);
    setError('');
    setInfo('');
  };

  const handlePortraitUpload = async (file?: File) => {
    if (!file) return;
    setError('');
    if (file.size > MAX_PORTRAIT_RAW_BYTES) {
      setError('Official ID-size photo source must be 4 MB or smaller.');
      return;
    }
    try {
      const prepared = await validateAndPrepareSafeDocument(file, {
        allowPdf: false,
        maxWidth: 420,
        maxDataUrlLength: 138000,
        label: 'ID-size portrait photo',
      });
      setIdPhotoDataUrl(prepared.dataUrl);
      setIdPhotoName(prepared.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process ID photo.');
    }
  };

  const handleSafeDocumentUpload = async (
    file: File | undefined,
    setter: (v: PreparedSafeDocument | null) => void,
    label: string,
    maxDataUrlLength = 158000
  ) => {
    if (!file) return;
    setError('');
    if (file.size > MAX_SCAN_FILE_BYTES) {
      setError(`${label} must be 10 MB or smaller.`);
      return;
    }
    try {
      const prepared = await validateAndPrepareSafeDocument(file, {
        allowPdf: true,
        maxWidth: 900,
        maxDataUrlLength,
        label,
      });
      setter(prepared);
    } catch (err) {
      setter(null);
      setError(err instanceof Error ? err.message : `Could not verify ${label}.`);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const identifier = loginIdentifier.trim();
    if (!identifier || !loginPassword) {
      setError('Enter your username or email and your password.');
      return;
    }

    if (hasMaliciousPayload(`${identifier} ${loginPassword}`)) {
      const strike = await reportSecurityStrike('Automated Exploit / Injection Attempt');
      if (strike) onSecurityStrike?.(strike);
      setError('Suspicious input detected and logged by system security.');
      return;
    }

    setBusy(true);
    try {
      let emailToUse = identifier;
      if (!identifier.includes('@')) {
        const cleanU = normalizeUsername(identifier);
        if (!isValidUsername(cleanU)) {
          const strike = await reportSecurityStrike('Failed Login Attempt');
          if (strike) onSecurityStrike?.(strike);
          setError('Enter a valid username (3–32 characters) or email address.');
          setBusy(false);
          return;
        }
        const resolved = await resolveEmailFromUsername(cleanU);
        if (!resolved) {
          const strike = await reportSecurityStrike('Failed Login Attempt');
          if (strike) onSecurityStrike?.(strike);
          setError(`No account found with username "${cleanU}". Register first or sign in with your email address.`);
          setBusy(false);
          return;
        }
        emailToUse = resolved;
      }

      await signInWithEmailPassword(emailToUse, loginPassword);
      await onAuthComplete('Signed in successfully.');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        const strike = await reportSecurityStrike('Failed Login Attempt');
        if (strike) onSecurityStrike?.(strike);
      }
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!registrationOpen) {
      setError('Online student registration is currently paused by college administration.');
      return;
    }

    const cleanFirst = firstName.trim();
    const cleanSecond = secondName.trim();
    const cleanLast = lastName.trim();
    const combinedName = [cleanFirst, cleanSecond, cleanLast].filter(Boolean).join(' ').slice(0, 120);
    const parsedAge = Number(age);

    if (
      hasMaliciousPayload(
        `${combinedName} ${regEmail} ${backgroundStatement} ${scholarshipNeedSummary} ${username} ${idNumber} ${emergencyName} ${transactionRef}`
      )
    ) {
      const strike = await reportSecurityStrike('Automated Exploit / Injection Attempt');
      if (strike) onSecurityStrike?.(strike);
      setError('Suspicious input detected and logged by system security.');
      return;
    }

    const cleanUsername = normalizeUsername(username);
    const cleanEmail = regEmail.trim().toLowerCase();
    const formattedPhone = formatIntlPhone(phoneCode, phoneLocal);
    const formattedWhatsapp = formatIntlPhone(whatsappCode, whatsappLocal);

    if (cleanFirst.length < 1 || cleanSecond.length < 1 || cleanLast.length < 1) {
      setError('Please enter your First Name, Second Name, and Last Name.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 16 || parsedAge > 100) {
      setError('Age must be between 16 and 100.');
      return;
    }
    if (!cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phoneLocal.replace(/\D/g, '').length < 6) {
      setError('Please enter a valid normal contact phone number.');
      return;
    }
    if (whatsappLocal.replace(/\D/g, '').length < 6) {
      setError('Please enter a valid WhatsApp number.');
      return;
    }
    if (!idPhotoDataUrl) {
      setError('Please upload your Official ID-Size Photo (JPG/PNG).');
      return;
    }
    if (idNumber.trim().length < 2) {
      setError('Please enter your Passport or National ID number.');
      return;
    }
    if (!idScanMeta || !idScanMeta.dataUrl) {
      setError('Please upload a verified Passport or National ID scan (PDF or JPG/PNG).');
      return;
    }
    if (applicantRole === 'Student' && (!transcriptMeta || !transcriptMeta.dataUrl)) {
      setError('Grade 1–10 Transcript (PDF or JPG/PNG) is required for Student registration.');
      return;
    }
    if (applicantRole === 'Staff' && (!cvMeta || !cvMeta.dataUrl)) {
      setError('Please attach your CV / Ministry Resume (PDF or JPG/PNG) for Staff registration.');
      return;
    }
    if (emergencyName.trim().length < 2 || emergencyPhone.trim().length < 5) {
      setError('Please provide an Emergency Contact full name and phone or email.');
      return;
    }
    if (feeTiming === 'receipt_now' && (transactionRef.trim().length < 3 || !feeReceiptMeta || !feeReceiptMeta.dataUrl)) {
      setError('Please enter your Registration Fee transaction reference and upload the bank receipt, or choose "Send Fee Payment Link via WhatsApp / Email".');
      return;
    }
    if (backgroundStatement.trim().length < 10) {
      setError('Please write a brief background history and statement of calling (at least 10 characters).');
      return;
    }
    if (!isValidUsername(cleanUsername)) {
      setError('Portal username must be 3–32 characters using lowercase letters, numbers, dots, underscores, or hyphens.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Create a portal password with at least 6 characters.');
      return;
    }

    setBusy(true);
    onRegistrationStateChange?.(true);
    try {
      const available = await isUsernameAvailable(cleanUsername);
      if (!available) {
        setError(`Username "@${cleanUsername}" is already taken. Please choose another username.`);
        setBusy(false);
        onRegistrationStateChange?.(false);
        return;
      }

      const user = await registerWithEmailPassword(cleanEmail, regPassword, combinedName);
      await createRegisteredUserProfile(user, {
        username: cleanUsername,
        displayName: combinedName,
        email: cleanEmail,
        phone: formattedPhone,
        programTrack: applicantRole === 'Staff' ? 'Administration & Faculty' : academicLevel,
        preferredLang: lang,
      });

      await submitStudentRegistrationDossier(user.uid, {
        applicantRole,
        firstName: cleanFirst,
        secondName: cleanSecond,
        lastName: cleanLast,
        fullName: combinedName,
        age: parsedAge,
        gender,
        email: cleanEmail,
        nationality,
        programTrack: applicantRole === 'Staff' ? 'Administration & Faculty' : academicLevel,
        studyMode,
        highestEducation,
        phone: formattedPhone,
        whatsappCountryCode: whatsappCode,
        whatsapp: formattedWhatsapp,
        emergencyContactFullName: emergencyName.trim(),
        emergencyContactPhone: emergencyPhone.trim(),
        idPhotoDataUrl,
        idDocumentType,
        idNumber: idNumber.trim(),
        idScanName: idScanMeta.name,
        idScanType: idScanMeta.type,
        idScanSizeBytes: idScanMeta.sizeBytes,
        idScanDataUrl: idScanMeta.dataUrl,
        transcriptName: transcriptMeta?.name || '',
        transcriptType: transcriptMeta?.type || '',
        transcriptSizeBytes: transcriptMeta?.sizeBytes || 0,
        transcriptDataUrl: transcriptMeta?.dataUrl || '',
        cvName: cvMeta?.name || '',
        cvType: cvMeta?.type || '',
        cvSizeBytes: cvMeta?.sizeBytes || 0,
        cvDataUrl: cvMeta?.dataUrl || '',
        seekingScholarship,
        scholarshipNeedSummary: seekingScholarship ? scholarshipNeedSummary.trim() : '',
        supportiveLetterName: supportiveLetterMeta?.name || '',
        supportiveLetterType: supportiveLetterMeta?.type || '',
        supportiveLetterSizeBytes: supportiveLetterMeta?.sizeBytes || 0,
        supportiveLetterDataUrl: supportiveLetterMeta?.dataUrl || '',
        bankNameUsed: feeTiming === 'receipt_now' ? bankNameUsed : '',
        paymentTransactionReference: feeTiming === 'receipt_now' ? transactionRef.trim() : '',
        feeReceiptName: feeTiming === 'receipt_now' ? feeReceiptMeta?.name || '' : '',
        feeReceiptType: feeTiming === 'receipt_now' ? feeReceiptMeta?.type || '' : '',
        feeReceiptSizeBytes: feeTiming === 'receipt_now' ? feeReceiptMeta?.sizeBytes || 0 : 0,
        feeReceiptDataUrl: feeTiming === 'receipt_now' ? feeReceiptMeta?.dataUrl || '' : '',
        backgroundStatement: backgroundStatement.trim(),
        username: cleanUsername,
      });

      if (feeTiming === 'link_after') {
        try {
          const idToken = await user.getIdToken();
          await notifyApplicationFeeLink(idToken, {
            applicationId: user.uid,
            applicantUid: user.uid,
            fullName: combinedName,
            applicationCategory: applicantRole === 'Staff' ? 'School Administration' : 'Student Registration',
            program: applicantRole === 'Staff' ? 'Administration & Faculty' : academicLevel,
            whatsapp: formattedWhatsapp,
            email: cleanEmail,
            feeNotificationChannel: feeNotifyChannel,
          });
        } catch {
          // Notification dispatch handled silently if offline
        }
      }

      await onAuthComplete(
        feeTiming === 'link_after'
          ? `Registration submitted. Your fee payment link notification has been prepared for ${feeNotifyChannel} (${formattedWhatsapp} / ${cleanEmail}).`
          : 'Registration submitted. Once Cashier & Admin verify your Registration Fee receipt, your Active Dashboard Profile will unlock.'
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      onRegistrationStateChange?.(false);
      setBusy(false);
    }
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setTSubmittedRef(null);

    if (tFullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!tEmail.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!tQualification.trim() || !tSpecialization.trim()) {
      setError('Please provide your highest qualification and teaching specialization.');
      return;
    }
    if (tPhoneLocal.replace(/\D/g, '').length < 6 || tWhatsappLocal.replace(/\D/g, '').length < 6) {
      setError('Please enter valid phone and WhatsApp numbers.');
      return;
    }
    if (tStatement.trim().length < 10) {
      setError('Please include a brief statement of faith and teaching philosophy.');
      return;
    }

    let uid = auth.currentUser?.uid || '';
    if (!uid && tPassword.length < 6) {
      setError('Create a portal password (at least 6 characters) so your faculty application is securely linked to your account.');
      return;
    }

    setBusy(true);
    try {
      if (!uid) {
        const user = await registerWithEmailPassword(tEmail.trim().toLowerCase(), tPassword, tFullName.trim());
        uid = user.uid;
      }

      const refId = await submitTeacherApplication(uid, {
        fullName: tFullName.trim(),
        email: tEmail.trim().toLowerCase(),
        nationality: tNationality,
        highestQualification: tQualification.trim(),
        specialization: tSpecialization.trim(),
        teachingMode: tTeachingMode,
        phone: formatIntlPhone(tPhoneCode, tPhoneLocal),
        whatsapp: formatIntlPhone(tWhatsappCode, tWhatsappLocal),
        yearsExperience: Number(tYearsExp) || 0,
        statement: tStatement.trim(),
        cvFileName: tCvName,
      });

      setTSubmittedRef(refId || 'RECEIVED');
      setInfo('Your faculty application has been submitted for academic leadership review in cPanel.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!resetEmail.trim().includes('@')) {
      setError('Enter the email address linked to your IBC account.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(resetEmail.trim().toLowerCase());
      setInfo('Password reset link sent. Check your inbox (and spam folder) to choose a new password.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <div className="bg-white border border-[#e6d5de] rounded-2xl overflow-hidden shadow-sm">
        {/* Top Banner */}
        <div className="bg-gradient-to-br from-[#7a1c4b] to-[#521031] text-white px-6 sm:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-[#f4b41a] text-xs font-extrabold uppercase tracking-wider mb-1.5">
                <LayoutDashboard className="w-3.5 h-3.5" />
                ISSACHOR BIBLE COLLEGE
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {bannerTitle || 'Unified Sign In Portal — All Users'}
              </h1>
              <p className="text-sm text-white/85 mt-1.5 leading-relaxed">
                {bannerSubtitle ||
                  'Students, Super Admin, General Admin, Admins, Teachers, Cashiers, and Staff sign in below with your username or email and password. New students can select Student Registration.'}
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        {!signInOnly && (
          <div className="grid grid-cols-2 border-b border-[#e6d5de] bg-[#fdf8fa]" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login' || mode === 'reset'}
              onClick={() => switchMode('login')}
              className={`py-3.5 px-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
                mode === 'login' || mode === 'reset'
                  ? 'border-[#7a1c4b] text-[#7a1c4b] bg-white'
                  : 'border-transparent text-[#5f4b54] hover:text-[#7a1c4b]'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`py-3.5 px-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
                mode === 'register'
                  ? 'border-[#7a1c4b] text-[#7a1c4b] bg-white'
                  : 'border-transparent text-[#5f4b54] hover:text-[#7a1c4b]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Student Registration</span>
            </button>
          </div>
        )}

        {signInOnly && allowTeacherApplication && (
          <div className="grid grid-cols-2 border-b border-[#e6d5de] bg-[#fdf8fa]" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login' || mode === 'reset'}
              onClick={() => switchMode('login')}
              className={`py-3.5 px-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
                mode === 'login' || mode === 'reset'
                  ? 'border-[#7a1c4b] text-[#7a1c4b] bg-white'
                  : 'border-transparent text-[#5f4b54] hover:text-[#7a1c4b]'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Admin &amp; Staff Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'teacher'}
              onClick={() => switchMode('teacher')}
              className={`py-3.5 px-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
                mode === 'teacher'
                  ? 'border-[#7a1c4b] text-[#7a1c4b] bg-white'
                  : 'border-transparent text-[#5f4b54] hover:text-[#7a1c4b]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Staff / Teacher Request</span>
            </button>
          </div>
        )}

        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-5 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-[#2e7d32] font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {/* TAB 1: STUDENT SIGN IN */}
          {mode === 'login' && (
            <div className="max-w-lg mx-auto">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Username or Email Address
                  </label>
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="e.g. abebe.k or name@example.com"
                    autoComplete="username"
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-[#2a1f24]">Password</label>
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs font-semibold text-[#7a1c4b] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full rounded-lg border border-[#d6c2cb] pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5f4b54] hover:text-[#7a1c4b] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#7a1c4b] text-white font-bold text-sm py-3 hover:bg-[#521031] transition disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!signInOnly && (
                  <div className="space-y-2 pt-1 text-center">
                    <p className="text-[11px] text-[#5f4b54] leading-relaxed">
                      After signing in, students open their Student Portal; Super Admin, General Admin, Admins, Teachers, Cashiers, and Staff open their role Control Panel automatically.
                    </p>
                    {onOpenCPanel && (
                      <button
                        type="button"
                        onClick={onOpenCPanel}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#7a1c4b] hover:text-[#521031] hover:underline cursor-pointer"
                      >
                        Open Admin cPanel &amp; Staff Request Portal
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </form>
            </div>
          )}

          {/* TAB 1b: PASSWORD RESET */}
          {mode === 'reset' && (
            <div className="max-w-lg mx-auto">
              <form onSubmit={handleReset} className="space-y-4">
                <div className="flex items-center gap-2 text-[#521031] font-bold text-sm">
                  <KeyRound className="w-4 h-4" /> Reset Your Password
                </div>
                <p className="text-xs text-[#5f4b54]">
                  Enter the email address you used when registering and we will send a password reset link.
                </p>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 rounded-lg bg-[#7a1c4b] text-white font-bold text-sm py-2.5 hover:bg-[#521031] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Sending...' : 'Send Reset Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="px-4 py-2.5 rounded-lg border border-[#d6c2cb] text-sm font-semibold text-[#5f4b54] hover:text-[#7a1c4b] cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: NEW INTERNATIONAL STUDENT REGISTRATION */}
          {mode === 'register' && !registrationOpen && (
            <div className="max-w-xl mx-auto py-8 text-center space-y-4">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#c98f06]">
                Intake Status · Closed
              </p>
              <h2 className="font-display text-2xl font-bold text-[#521031]">
                Online Registration Window Is Currently Closed
              </h2>
              <p className="text-sm text-[#5f4b54] leading-relaxed">
                <strong>{intakeLabel}:</strong> New student registrations are temporarily paused by the Registrar &amp; Super Admin. Already-enrolled students can sign in anytime using Student Sign In.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <MessageLinks size="md" />
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                >
                  Go to Student Sign In
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && registrationOpen && (
            <form onSubmit={handleRegister} className="space-y-6">
              <div className="border-b border-[#e6d5de] pb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-[#521031]">
                    New International Student Registration
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5f4b54] mt-1">
                    Complete all required fields below. Attach your Registration Fee receipt now or request a Fee Payment Link via WhatsApp / Email to unlock dashboard access once verified.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-bold text-[#2e7d32]">
                  {intakeLabel}
                </span>
              </div>

              {/* Section 1: Student Registration Scope */}
              <div className="rounded-xl border border-[#e6d5de] bg-[#fdf8fa] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                    Student Registration &amp; Admission Dossier
                  </p>
                  <p className="text-xs text-[#5f4b54]">
                    Requires Grade 1–10/12 Transcripts, Passport or National ID, ID Photo, and Registration Fee Receipt.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-bold text-[#7a1c4b] px-2.5 py-1 bg-white border border-[#e6d5de] rounded shrink-0">
                  Student Portal
                </span>
              </div>

              {/* Section 2: Personal Information */}
              <div className="space-y-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                  Section 2 · Personal &amp; Academic Details
                </p>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g. Marta"
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Second / Father&apos;s Name *</label>
                    <input
                      type="text"
                      required
                      value={secondName}
                      onChange={(e) => setSecondName(e.target.value)}
                      placeholder="e.g. Tesfaye"
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Last / Family Name *</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="e.g. Bekele"
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Age (16–100) *</label>
                    <input
                      type="number"
                      required
                      min={16}
                      max={100}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Gender *</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as ApplicantGender)}
                      className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Nationality *</label>
                    <select
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      {NATIONALITY_OPTIONS.map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {applicantRole === 'Student' && (
                    <div>
                      <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                        Applying Academic Level *
                      </label>
                      <select
                        value={academicLevel}
                        onChange={(e) => setAcademicLevel(e.target.value)}
                        className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                      >
                        {ACADEMIC_LEVEL_OPTIONS.map((lvl) => (
                          <option key={lvl} value={lvl}>{lvl}</option>
                        ))}
                        {defaultProgram && !ACADEMIC_LEVEL_OPTIONS.includes(defaultProgram) && (
                          <option value={defaultProgram}>{defaultProgram}</option>
                        )}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Preferred Study Mode *
                    </label>
                    <select
                      value={studyMode}
                      onChange={(e) => setStudyMode(e.target.value)}
                      className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      {STUDY_MODE_OPTIONS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Highest Completed Education *
                    </label>
                    <select
                      value={highestEducation}
                      onChange={(e) => setHighestEducation(e.target.value)}
                      className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      {EDUCATION_LEVEL_OPTIONS.map((ed) => (
                        <option key={ed} value={ed}>{ed}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Official ID-Size Photo (35x45 mm) */}
              <div className="rounded-xl border border-[#e6d5de] bg-[#fdf8fa] p-4 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="w-[88px] h-[113px] rounded-lg border-2 border-dashed border-[#c8a8b7] bg-white flex flex-col items-center justify-center overflow-hidden shrink-0 text-center">
                  {idPhotoDataUrl ? (
                    <img
                      src={idPhotoDataUrl}
                      alt="Official ID Portrait Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <Camera className="w-5 h-5 text-[#7a1c4b]/60 mb-1" />
                      <span className="text-[10px] font-bold text-[#7a1c4b] leading-tight">ID Photo</span>
                      <span className="text-[9px] text-[#5f4b54] tabular-nums">35×45 mm</span>
                    </>
                  )}
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-extrabold text-[#2a1f24]">
                    Official ID-Size Photo (35×45 mm) *
                  </p>
                  <p className="text-xs text-[#5f4b54]">
                    Upload a clear passport-style JPG or PNG image. Verified for image integrity and used on your Active Dashboard Profile.
                  </p>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#7a1c4b]/40 text-xs font-bold text-[#7a1c4b] hover:bg-[#7a1c4b] hover:text-white transition cursor-pointer">
                    <FileUp className="w-3.5 h-3.5" />
                    {idPhotoName ? 'Change Portrait Photo' : 'Upload ID-Size Photo'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      className="sr-only"
                      onChange={(e) => void handlePortraitUpload(e.target.files?.[0])}
                    />
                  </label>
                  {idPhotoName && (
                    <p className="text-[11px] font-semibold text-[#2e7d32]">Verified Portrait: {idPhotoName}</p>
                  )}
                </div>
              </div>

              {/* Section 3: Contact, Identification & Academic/CV Documents */}
              <div className="space-y-4 pt-2 border-t border-[#e6d5de]">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                  Section 3 · Contact, Identity &amp; Document Verification
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Normal Contact Phone *
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={phoneCode}
                        onChange={(e) => setPhoneCode(e.target.value)}
                        className="rounded-lg border border-[#d6c2cb] bg-white px-2 py-2.5 text-xs font-semibold tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={`n-${c.code}`} value={c.code}>{c.label}</option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        required
                        value={phoneLocal}
                        onChange={(e) => setPhoneLocal(e.target.value)}
                        placeholder="911 000 000"
                        className="flex-1 min-w-0 rounded-lg border border-[#d6c2cb] px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      WhatsApp Number (with Country Code) *
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={whatsappCode}
                        onChange={(e) => setWhatsappCode(e.target.value)}
                        className="rounded-lg border border-[#d6c2cb] bg-white px-2 py-2.5 text-xs font-semibold tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={`w-${c.code}`} value={c.code}>{c.label}</option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        required
                        value={whatsappLocal}
                        onChange={(e) => setWhatsappLocal(e.target.value)}
                        placeholder="911 000 000"
                        className="flex-1 min-w-0 rounded-lg border border-[#d6c2cb] px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      ID Document Type *
                    </label>
                    <select
                      value={idDocumentType}
                      onChange={(e) => setIdDocumentType(e.target.value)}
                      className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      {ID_DOCUMENT_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Passport / National ID Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      placeholder="e.g. EP1234567"
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Upload Passport or National ID (PDF or JPG/PNG) *
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                      onChange={(e) =>
                        void handleSafeDocumentUpload(
                          e.target.files?.[0],
                          setIdScanMeta,
                          'Passport / National ID',
                          160000
                        )
                      }
                      className="w-full text-xs text-[#5f4b54] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-[#fdf8fa] file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                    />
                    {idScanMeta && (
                      <p className="text-[11px] font-semibold text-[#2e7d32] mt-1">
                        Verified: {idScanMeta.name} ({Math.max(1, Math.round(idScanMeta.sizeBytes / 1024))} KB)
                      </p>
                    )}
                  </div>

                  {applicantRole === 'Student' ? (
                    <div>
                      <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                        Upload Grade 1–10 / Original Past Transcripts or Degrees (PDF or JPG/PNG) *
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                        onChange={(e) =>
                          void handleSafeDocumentUpload(
                            e.target.files?.[0],
                            setTranscriptMeta,
                            'Grade 1–10 Transcript',
                            160000
                          )
                        }
                        className="w-full text-xs text-[#5f4b54] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-[#fdf8fa] file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                      />
                      {transcriptMeta && (
                        <p className="text-[11px] font-semibold text-[#2e7d32] mt-1">
                          Verified: {transcriptMeta.name} ({Math.max(1, Math.round(transcriptMeta.sizeBytes / 1024))} KB)
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                        Upload Staff / Faculty CV (PDF or JPG/PNG) *
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                        onChange={(e) =>
                          void handleSafeDocumentUpload(
                            e.target.files?.[0],
                            setCvMeta,
                            'CV / Resume',
                            145000
                          )
                        }
                        className="w-full text-xs text-[#5f4b54] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-[#fdf8fa] file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                      />
                      {cvMeta && (
                        <p className="text-[11px] font-semibold text-[#2e7d32] mt-1">
                          Verified: {cvMeta.name} ({Math.max(1, Math.round(cvMeta.sizeBytes / 1024))} KB)
                        </p>
                      )}
                    </div>
                  )}

                  {applicantRole === 'Student' && (
                    <div className="md:col-span-2 space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                          Add Your CV / Ministry Resume (PDF or JPG/PNG, Optional)
                        </label>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                          onChange={(e) =>
                            void handleSafeDocumentUpload(
                              e.target.files?.[0],
                              setCvMeta,
                              'CV / Ministry Resume',
                              145000
                            )
                          }
                          className="w-full text-xs text-[#5f4b54] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-[#fdf8fa] file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                        />
                        {cvMeta && (
                          <p className="text-[11px] font-semibold text-[#2e7d32] mt-1">
                            Verified CV: {cvMeta.name} ({Math.max(1, Math.round(cvMeta.sizeBytes / 1024))} KB)
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#e6d5de] bg-[#fcf8fa] p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#521031]">
                              Supportive / Recommendation Letter (Students &amp; Scholarship-Seeking Students)
                            </p>
                            <p className="text-[11px] text-[#5f4b54]">
                              Attach a church, pastor, or ministry leader supportive letter (PDF or JPG/PNG). Recommended for general students and scholarship-seeking applicants.
                            </p>
                          </div>
                          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#7a1c4b] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={seekingScholarship}
                              onChange={(e) => setSeekingScholarship(e.target.checked)}
                              className="w-4 h-4 accent-[#7a1c4b] rounded cursor-pointer"
                            />
                            Seeking Tuition Scholarship / Waiver
                          </label>
                        </div>

                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                          onChange={(e) =>
                            void handleSafeDocumentUpload(
                              e.target.files?.[0],
                              setSupportiveLetterMeta,
                              'Supportive / Recommendation Letter',
                              148000
                            )
                          }
                          className="w-full text-xs text-[#5f4b54] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-white file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                        />
                        {supportiveLetterMeta && (
                          <p className="text-[11px] font-semibold text-[#2e7d32]">
                            Verified Supportive Letter: {supportiveLetterMeta.name} (
                            {Math.max(1, Math.round(supportiveLetterMeta.sizeBytes / 1024))} KB)
                          </p>
                        )}

                        {seekingScholarship && (
                          <div>
                            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                              Scholarship Financial Need &amp; Sponsor Summary (Optional)
                            </label>
                            <input
                              type="text"
                              maxLength={500}
                              value={scholarshipNeedSummary}
                              onChange={(e) => setScholarshipNeedSummary(e.target.value)}
                              placeholder="Briefly note your scholarship tier request (25% / 50% / Credit) or sponsoring church..."
                              className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#7a1c4b]"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Section 4: Emergency Contact */}
              <div className="space-y-3 pt-2 border-t border-[#e6d5de]">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                  Section 4 · Emergency Contact Person
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Emergency Contact Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      placeholder="Full name of next-of-kin or church sponsor"
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Emergency Contact Phone or Email *
                    </label>
                    <input
                      type="text"
                      required
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      placeholder="+251 9XX XXX XXX or email@example.com"
                      className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>
              </div>

              {/* Section 5: Registration Fee Payment & Fee Link Notification */}
              <div className="rounded-xl border border-[#e6d5de] bg-[#fcf8fa] p-4 sm:p-5 space-y-4">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                    Section 5 · Registration Fee Payment &amp; Fee Link Notification
                  </p>
                  <p className="text-xs text-[#5f4b54] mt-1">
                    Deposit your Registration Fee into one of our official accounts below (including Telebirr +251 91 708 9715), or submit first to receive a Fee Payment Link via WhatsApp or Email.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {REGISTRATION_BANKS.map((bank) => (
                    <div
                      key={bank.accountNumber}
                      className="rounded-lg bg-white border border-[#e6d5de] p-3 text-xs space-y-0.5"
                    >
                      <p className="font-bold text-[#521031]">{bank.name}</p>
                      <p className="text-[#5f4b54]">{bank.accountHolder}</p>
                      <p className="font-mono font-bold text-[#2a1f24] tabular-nums pt-0.5">
                        {bank.accountNumber}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFeeTiming('receipt_now')}
                    className={`p-3 rounded-lg border text-left text-xs font-bold transition cursor-pointer ${
                      feeTiming === 'receipt_now'
                        ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                        : 'bg-white text-[#2a1f24] border-[#d6c2cb] hover:border-[#7a1c4b]'
                    }`}
                  >
                    Upload Registration Fee Receipt Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeeTiming('link_after')}
                    className={`p-3 rounded-lg border text-left text-xs font-bold transition cursor-pointer ${
                      feeTiming === 'link_after'
                        ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                        : 'bg-white text-[#2a1f24] border-[#d6c2cb] hover:border-[#7a1c4b]'
                    }`}
                  >
                    Send Fee Payment Link to WhatsApp / Email After Registering
                  </button>
                </div>

                {feeTiming === 'receipt_now' ? (
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                        Bank / Method Used *
                      </label>
                      <select
                        value={bankNameUsed}
                        onChange={(e) => setBankNameUsed(e.target.value)}
                        className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                      >
                        {REGISTRATION_BANKS.map((b) => (
                          <option key={b.name} value={b.name}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                        Transaction Reference No. *
                      </label>
                      <input
                        type="text"
                        required
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder="e.g. FT2609183920"
                        className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                        Upload Fee Receipt (PDF or JPG/PNG) *
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                        onChange={(e) =>
                          void handleSafeDocumentUpload(
                            e.target.files?.[0],
                            setFeeReceiptMeta,
                            'Registration Fee Receipt',
                            160000
                          )
                        }
                        className="w-full text-xs text-[#5f4b54] file:mr-2 file:py-2 file:px-2.5 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-white file:text-xs file:font-bold file:text-[#521031] hover:file:border-[#7a1c4b] cursor-pointer"
                      />
                      {feeReceiptMeta && (
                        <p className="text-[11px] font-semibold text-[#2e7d32] mt-1">
                          Verified Slip: {feeReceiptMeta.name} ({Math.max(1, Math.round(feeReceiptMeta.sizeBytes / 1024))} KB)
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-[#e6d5de] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#5f4b54] max-w-md">
                      Choose where to send your Registration Fee Payment Link notification immediately after submitting:
                    </p>
                    <select
                      value={feeNotifyChannel}
                      onChange={(e) => setFeeNotifyChannel(e.target.value as FeeNotificationChannel)}
                      className="rounded-lg border border-[#d6c2cb] bg-[#fcf8fa] px-3 py-2 text-xs font-bold text-[#521031] focus:outline-none focus:border-[#7a1c4b]"
                    >
                      <option value="WhatsApp & Email">WhatsApp &amp; Email (Both)</option>
                      <option value="WhatsApp">WhatsApp Number Only</option>
                      <option value="Email">Email Address Only</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                  Background History &amp; Statement of Calling *
                </label>
                <textarea
                  rows={3}
                  required
                  value={backgroundStatement}
                  onChange={(e) => setBackgroundStatement(e.target.value)}
                  placeholder="Share your church background, previous ministry service, and calling."
                  className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                />
              </div>

              {/* Portal Credentials */}
              <div className="grid md:grid-cols-2 gap-4 pt-3 border-t border-[#e6d5de]">
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Create Portal Username *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. marta.t"
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Create Portal Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-lg border border-[#d6c2cb] pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5f4b54] hover:text-[#7a1c4b] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <p className="text-xs text-[#5f4b54]">
                  Need registration help? Direct message Admissions below.
                </p>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#7a1c4b] text-white font-extrabold text-sm px-6 py-3 hover:bg-[#521031] transition disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {busy
                    ? 'Submitting Registration...'
                    : feeTiming === 'link_after'
                    ? 'Submit Registration & Send Fee Link'
                    : 'Submit Registration & Fee Receipt'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: TEACHER / FACULTY APPLICATION */}
          {mode === 'teacher' && (
            <form onSubmit={handleTeacherSubmit} className="space-y-5">
              <div className="border-b border-[#e6d5de] pb-4">
                <h2 className="text-xl font-extrabold text-[#521031]">
                  Faculty &amp; Instructor Application
                </h2>
                <p className="text-xs sm:text-sm text-[#5f4b54] mt-1">
                  Apply to teach theology, biblical languages, counseling, leadership, or practical ministry courses online or on campus.
                </p>
              </div>

              {tSubmittedRef && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-[#2e7d32] font-semibold">
                  Application Reference: <span className="font-mono tabular-nums">{tSubmittedRef}</span> — Our Academic Dean will review your credentials inside cPanel and reach out via WhatsApp or email.
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={tFullName}
                    onChange={(e) => setTFullName(e.target.value)}
                    placeholder="Dr. / Rev. / Instructor Name"
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={tEmail}
                    onChange={(e) => setTEmail(e.target.value)}
                    placeholder="faculty@example.com"
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Nationality *</label>
                  <select
                    value={tNationality}
                    onChange={(e) => setTNationality(e.target.value)}
                    className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  >
                    {NATIONALITY_OPTIONS.map((n) => (
                      <option key={`t-${n}`} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Highest Degree / Qualification *
                  </label>
                  <input
                    type="text"
                    required
                    value={tQualification}
                    onChange={(e) => setTQualification(e.target.value)}
                    placeholder="e.g. MDiv, ThM, MA in Counseling, PhD"
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Specialization / Subject Areas *
                  </label>
                  <input
                    type="text"
                    required
                    value={tSpecialization}
                    onChange={(e) => setTSpecialization(e.target.value)}
                    placeholder="e.g. Systematic Theology, Homiletics, Missiology"
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Preferred Teaching Mode *
                  </label>
                  <select
                    value={tTeachingMode}
                    onChange={(e) => setTTeachingMode(e.target.value)}
                    className="w-full rounded-lg border border-[#d6c2cb] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  >
                    {STUDY_MODE_OPTIONS.map((m) => (
                      <option key={`tm-${m}`} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Normal Phone *</label>
                  <div className="flex gap-2">
                    <select
                      value={tPhoneCode}
                      onChange={(e) => setTPhoneCode(e.target.value)}
                      className="rounded-lg border border-[#d6c2cb] bg-white px-2 py-2.5 text-xs font-semibold tabular-nums"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={`tp-${c.code}`} value={c.code}>{c.label}</option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      required
                      value={tPhoneLocal}
                      onChange={(e) => setTPhoneLocal(e.target.value)}
                      placeholder="911 000 000"
                      className="flex-1 min-w-0 rounded-lg border border-[#d6c2cb] px-3 py-2.5 text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">WhatsApp Number *</label>
                  <div className="flex gap-2">
                    <select
                      value={tWhatsappCode}
                      onChange={(e) => setTWhatsappCode(e.target.value)}
                      className="rounded-lg border border-[#d6c2cb] bg-white px-2 py-2.5 text-xs font-semibold tabular-nums"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={`tw-${c.code}`} value={c.code}>{c.label}</option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      required
                      value={tWhatsappLocal}
                      onChange={(e) => setTWhatsappLocal(e.target.value)}
                      placeholder="911 000 000"
                      className="flex-1 min-w-0 rounded-lg border border-[#d6c2cb] px-3 py-2.5 text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Years of Teaching / Ministry Experience
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={tYearsExp}
                    onChange={(e) => setTYearsExp(e.target.value)}
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Attach CV / Credential File Name (optional)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,image/jpeg,image/png"
                    onChange={(e) => setTCvName(e.target.files?.[0]?.name || '')}
                    className="w-full text-xs text-[#5f4b54] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#d6c2cb] file:bg-[#fdf8fa] file:text-xs file:font-bold file:text-[#521031] cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                  Statement of Faith &amp; Teaching Philosophy *
                </label>
                <textarea
                  rows={4}
                  required
                  value={tStatement}
                  onChange={(e) => setTStatement(e.target.value)}
                  placeholder="Briefly describe your theological conviction, teaching experience, and ministry background."
                  className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                />
              </div>

              {!auth.currentUser && (
                <div className="max-w-sm">
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                    Create Portal Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={tPassword}
                    onChange={(e) => setTPassword(e.target.value)}
                    placeholder="Used to track your application status"
                    className="w-full rounded-lg border border-[#d6c2cb] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#7a1c4b] text-white font-extrabold text-sm px-6 py-3 hover:bg-[#521031] transition disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {busy ? 'Submitting...' : 'Submit Teacher Application'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* Direct Message Quick Bar */}
          <div className="mt-8 pt-5 border-t border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#5f4b54]">
              Direct Admissions Contact: <span className="font-bold text-[#2a1f24] tabular-nums">{IBC_CONTACT.phone1}</span>
            </p>
            <MessageLinks size="sm" />
          </div>
        </div>
      </div>
    </div>
  );
}
