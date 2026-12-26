import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  limit,
  serverTimestamp,
  orderBy,
  increment,
  Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, ADMIN_EMAIL, createUserAccountAsAdmin } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import type { Lang } from '../data/ibcData';

export type CourseStatus = 'saved' | 'in_progress' | 'completed';
export type ApplicationStatus = 'submitted' | 'under_review' | 'admitted' | 'waitlisted';
export type AnnouncementCategory = 'academic' | 'admissions' | 'chapel' | 'general';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type CurrencyCode = 'ETB' | 'USD';
export type PaymentStatus = 'pending' | 'verified' | 'rejected';
export type StaffRole = 'student' | 'cashier' | 'staff' | 'admin' | 'superadmin';
export type AdminAssignableRole = Exclude<StaffRole, 'student'>;
export type NewsMediaType = 'text' | 'photo' | 'video';
export type NewsCategory = 'news' | 'campus' | 'event' | 'sermon' | 'announcement';
export type PaymentMethod =
  | 'Telebirr'
  | 'CBE Bank Transfer'
  | 'Berhan Bank'
  | 'Oromia Bank'
  | 'Abyssinia Bank'
  | 'Awash Bank'
  | 'Cash'
  | 'International Transfer'
  | 'Other';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Telebirr',
  'CBE Bank Transfer',
  'Berhan Bank',
  'Oromia Bank',
  'Abyssinia Bank',
  'Awash Bank',
  'Cash',
  'International Transfer',
  'Other',
];

export const USERNAME_REGEX = /^[a-z0-9_.-]{3,32}$/;

export interface UserProfileRecord {
  userId: string;
  username?: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredLang: Lang;
  programTrack: string;
  studentIdCode: string;
  phone?: string;
  bio?: string;
  role: 'student' | 'admin';
  staffRole?: StaffRole;
  customRoleName?: string;
  approvalStatus?: ApprovalStatus;
  approvalNote?: string;
  tuitionTotal?: number;
  tuitionCurrency?: CurrencyCode;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AdminDirectoryRecord {
  uid: string;
  email: string;
  role: AdminAssignableRole;
  customRoleName?: string;
  username?: string;
  displayName?: string;
  addedAt?: Timestamp;
}

export interface NewsPostRecord {
  id: string;
  title: string;
  body: string;
  mediaType: NewsMediaType;
  mediaUrl?: string;
  videoDurationSeconds?: number;
  category: NewsCategory;
  authorName: string;
  authorUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  studentName: string;
  studentIdCode: string;
  amount: number;
  currency: CurrencyCode;
  purpose: string;
  method: PaymentMethod;
  reference: string;
  paymentDate: string;
  status: PaymentStatus;
  studentNote?: string;
  adminNote?: string;
  qrPayload?: string;
  qrVerificationUrl?: string;
  receiptImageDataUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CourseProgressRecord {
  userId: string;
  courseCode: string;
  courseTitle: string;
  program: string;
  status: CourseStatus;
  percentComplete: number;
  notes?: string;
  updatedAt?: Timestamp;
}

export interface ChapterProgressRecord {
  userId: string;
  chapterId: string;
  chapterTitle: string;
  completed: boolean;
  updatedAt?: Timestamp;
}

export interface QuizResultRecord {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  total: number;
  createdAt?: Timestamp;
}

export type FeeNotificationChannel = 'WhatsApp & Email' | 'WhatsApp' | 'Email';

export interface ApplicationRecord {
  id: string;
  applicantUid: string;
  applicationCategory?: string;
  firstName?: string;
  fathersName?: string;
  lastName?: string;
  fullName: string;
  gender?: ApplicantGender;
  age?: number;
  idPhotoDataUrl?: string;
  idDocumentType?: string;
  idNumber?: string;
  idScanName?: string;
  idScanType?: string;
  idScanSizeBytes?: number;
  idScanDataUrl?: string;
  cvName?: string;
  cvType?: string;
  cvSizeBytes?: number;
  cvDataUrl?: string;
  transcriptName?: string;
  transcriptType?: string;
  transcriptSizeBytes?: number;
  transcriptDataUrl?: string;
  supportiveLetterName?: string;
  supportiveLetterType?: string;
  supportiveLetterSizeBytes?: number;
  supportiveLetterDataUrl?: string;
  emergencyContactName?: string;
  emergencyContactEmail?: string;
  phone: string;
  whatsappCountryCode?: string;
  whatsapp?: string;
  email?: string;
  preferredLang: string;
  program: string;
  studyMode?: string;
  notes?: string;
  feeNotificationChannel?: FeeNotificationChannel;
  registrationFeePaymentLink?: string;
  feeLinkNotifiedAtIso?: string;
  bankNameUsed?: string;
  paymentTransactionReference?: string;
  status: ApplicationStatus;
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  authorUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function sanitizeCourseId(code: string): string {
  return code.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'COURSE';
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '');
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_REGEX.test(normalizeUsername(raw));
}

function generateStudentCode(uid: string): string {
  const year = new Date().getFullYear();
  const suffix = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toUpperCase();
  return `IBC-${year}-${suffix}`;
}

export function getEffectiveApprovalStatus(
  profile: UserProfileRecord | null,
  isAdmin: boolean
): ApprovalStatus {
  if (isAdmin) return 'approved';
  if (!profile) return 'pending';
  if (profile.approvalStatus === 'approved') return 'approved';
  if (profile.approvalStatus === 'rejected') return 'rejected';
  return 'pending';
}

export async function getUserAdminRole(user: User): Promise<AdminAssignableRole | null> {
  if (user.emailVerified && user.email === ADMIN_EMAIL) {
    return 'superadmin';
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data() as { role?: string };
    const r = data.role;
    if (r === 'superadmin' || r === 'admin' || r === 'staff' || r === 'cashier') {
      return r;
    }
    return 'admin';
  } catch {
    return null;
  }
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  const role = await getUserAdminRole(user);
  return role !== null;
}

export async function resolveEmailFromUsername(usernameInput: string): Promise<string | null> {
  const normalized = normalizeUsername(usernameInput);
  if (!USERNAME_REGEX.test(normalized)) {
    return null;
  }
  const ref = doc(db, 'usernames', normalized);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return null;
  }
  const data = snap.data() as { email?: string };
  return data.email || null;
}

export async function isUsernameAvailable(usernameInput: string): Promise<boolean> {
  const normalized = normalizeUsername(usernameInput);
  if (!USERNAME_REGEX.test(normalized)) return false;
  const snap = await getDoc(doc(db, 'usernames', normalized));
  return !snap.exists();
}

export async function createRegisteredUserProfile(
  user: User,
  registration: {
    username: string;
    displayName: string;
    email: string;
    phone: string;
    programTrack: string;
    preferredLang: Lang;
  }
): Promise<UserProfileRecord> {
  const cleanUsername = normalizeUsername(registration.username);
  const isBootstrapAdmin = user.emailVerified && user.email === ADMIN_EMAIL;

  // Reserve username first if provided and valid
  if (cleanUsername && USERNAME_REGEX.test(cleanUsername)) {
    const unamePath = `usernames/${cleanUsername}`;
    try {
      await setDoc(doc(db, 'usernames', cleanUsername), {
        userId: user.uid,
        email: registration.email.trim().toLowerCase().slice(0, 160),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, unamePath);
    }
  }

  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const profilePayload = {
      userId: user.uid,
      username: cleanUsername,
      displayName: registration.displayName.trim().slice(0, 120),
      email: registration.email.trim().toLowerCase().slice(0, 160),
      photoURL: (user.photoURL || '').slice(0, 500),
      preferredLang: registration.preferredLang,
      programTrack: (registration.programTrack || 'Certificate in Biblical & Ministry Training').slice(0, 120),
      studentIdCode: generateStudentCode(user.uid),
      phone: registration.phone.trim().slice(0, 40),
      bio: '',
      role: (isBootstrapAdmin ? 'admin' : 'student') as 'admin' | 'student',
      approvalStatus: (isBootstrapAdmin ? 'approved' : 'pending') as ApprovalStatus,
      approvalNote: '',
      tuitionTotal: 0,
      tuitionCurrency: 'ETB' as CurrencyCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    const snap = await getDoc(ref);
    return snap.data() as UserProfileRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureUserProfile(user: User, preferredLang: Lang): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfileRecord;
    }

    const isBootstrapAdmin = user.emailVerified && user.email === ADMIN_EMAIL;
    const profilePayload = {
      userId: user.uid,
      username: '',
      displayName: (user.displayName || user.email?.split('@')[0] || 'IBC Student').slice(0, 120),
      email: (user.email || '').slice(0, 160),
      photoURL: (user.photoURL || '').slice(0, 500),
      preferredLang,
      programTrack: isBootstrapAdmin
        ? 'Administration & Faculty'
        : 'Certificate in Biblical & Ministry Training',
      studentIdCode: generateStudentCode(user.uid),
      phone: '',
      bio: '',
      role: (isBootstrapAdmin ? 'admin' : 'student') as 'admin' | 'student',
      approvalStatus: (isBootstrapAdmin ? 'approved' : 'pending') as ApprovalStatus,
      approvalNote: '',
      tuitionTotal: 0,
      tuitionCurrency: 'ETB' as CurrencyCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    const createdSnap = await getDoc(ref);
    return createdSnap.data() as UserProfileRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserProfile(userId: string): Promise<UserProfileRecord | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    return snap.exists() ? (snap.data() as UserProfileRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfileData(
  userId: string,
  updates: {
    displayName: string;
    preferredLang: Lang;
    programTrack: string;
    phone: string;
    bio: string;
  }
) {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: updates.displayName.trim().slice(0, 120),
      preferredLang: updates.preferredLang,
      programTrack: updates.programTrack.trim().slice(0, 120),
      phone: updates.phone.trim().slice(0, 40),
      bio: updates.bio.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateUserRecord(
  userId: string,
  updates: {
    role?: 'student' | 'admin';
    staffRole?: StaffRole;
    customRoleName?: string;
    approvalStatus: ApprovalStatus;
    approvalNote: string;
    programTrack: string;
    studentIdCode: string;
    tuitionTotal: number;
    tuitionCurrency: CurrencyCode;
  }
) {
  const path = `users/${userId}`;
  try {
    const safeTuition = Math.max(0, Math.min(10000000, Number(updates.tuitionTotal) || 0));
    const payload: Record<string, unknown> = {
      approvalStatus: updates.approvalStatus,
      approvalNote: updates.approvalNote.trim().slice(0, 500),
      programTrack: updates.programTrack.trim().slice(0, 120),
      studentIdCode: updates.studentIdCode.trim().slice(0, 40),
      tuitionTotal: safeTuition,
      tuitionCurrency: updates.tuitionCurrency,
      updatedAt: serverTimestamp(),
    };
    if (updates.role) payload.role = updates.role;
    if (updates.staffRole) payload.staffRole = updates.staffRole;
    if (updates.customRoleName !== undefined) {
      payload.customRoleName = updates.customRoleName.trim().slice(0, 80);
    }
    await updateDoc(doc(db, 'users', userId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfileRecord[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfileRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Payments ---
export async function fetchMyPayments(userId: string): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))
      .sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPaymentsAdmin(): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))
      .sort((a, b) => {
        const at = a.createdAt?.toMillis?.() ?? 0;
        const bt = b.createdAt?.toMillis?.() ?? 0;
        return bt - at;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitStudentPayment(
  userId: string,
  profile: UserProfileRecord,
  payload: {
    amount: number;
    currency: CurrencyCode;
    purpose: string;
    method: PaymentMethod;
    reference: string;
    paymentDate: string;
    studentNote: string;
    qrPayload?: string;
    qrVerificationUrl?: string;
    receiptImageDataUrl?: string;
  }
): Promise<string> {
  const path = 'payments';
  try {
    const cleanQrUrl = (payload.qrVerificationUrl || '').trim();
    const safeQrUrl = /^https?:\/\/.+$/i.test(cleanQrUrl) ? cleanQrUrl.slice(0, 500) : '';
    const cleanReceipt = (payload.receiptImageDataUrl || '').trim();
    const safeReceipt =
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(cleanReceipt) &&
      cleanReceipt.length <= 200000
        ? cleanReceipt
        : '';

    const ref = await addDoc(collection(db, path), {
      userId,
      studentName: profile.displayName.slice(0, 120),
      studentIdCode: profile.studentIdCode.slice(0, 40),
      amount: Math.max(0.01, Math.min(10000000, Number(payload.amount))),
      currency: payload.currency,
      purpose: payload.purpose.trim().slice(0, 120),
      method: payload.method,
      reference: payload.reference.trim().slice(0, 80),
      paymentDate: payload.paymentDate.trim().slice(0, 24),
      status: 'pending' as PaymentStatus,
      studentNote: payload.studentNote.trim().slice(0, 500),
      adminNote: '',
      qrPayload: (payload.qrPayload || '').trim().slice(0, 1000),
      qrVerificationUrl: safeQrUrl,
      receiptImageDataUrl: safeReceipt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminCreatePayment(payload: {
  userId: string;
  studentName: string;
  studentIdCode: string;
  amount: number;
  currency: CurrencyCode;
  purpose: string;
  method: PaymentMethod;
  reference: string;
  paymentDate: string;
  status: PaymentStatus;
  adminNote: string;
}): Promise<string> {
  const path = 'payments';
  try {
    const ref = await addDoc(collection(db, path), {
      userId: payload.userId,
      studentName: payload.studentName.trim().slice(0, 120),
      studentIdCode: payload.studentIdCode.trim().slice(0, 40),
      amount: Math.max(0.01, Math.min(10000000, Number(payload.amount))),
      currency: payload.currency,
      purpose: payload.purpose.trim().slice(0, 120),
      method: payload.method,
      reference: payload.reference.trim().slice(0, 80),
      paymentDate: payload.paymentDate.trim().slice(0, 24),
      status: payload.status,
      studentNote: '',
      adminNote: payload.adminNote.trim().slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdatePayment(
  paymentId: string,
  updates: {
    status: PaymentStatus;
    adminNote: string;
  }
) {
  const path = `payments/${paymentId}`;
  try {
    await updateDoc(doc(db, 'payments', paymentId), {
      status: updates.status,
      adminNote: updates.adminNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeletePayment(paymentId: string) {
  const path = `payments/${paymentId}`;
  try {
    await deleteDoc(doc(db, 'payments', paymentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Course Progress ---
export async function fetchCourseProgress(userId: string): Promise<CourseProgressRecord[]> {
  const path = `users/${userId}/progress`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs.map((d) => d.data() as CourseProgressRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourseProgress(
  userId: string,
  course: {
    courseCode: string;
    courseTitle: string;
    program: string;
    status: CourseStatus;
    percentComplete: number;
    notes?: string;
  }
) {
  const id = sanitizeCourseId(course.courseCode);
  const path = `users/${userId}/progress/${id}`;
  try {
    const ref = doc(db, 'users', userId, 'progress', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        courseTitle: course.courseTitle.slice(0, 200),
        program: course.program.slice(0, 80),
        status: course.status,
        percentComplete: Math.max(0, Math.min(100, Math.round(course.percentComplete))),
        notes: (course.notes ?? '').slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        courseCode: id,
        courseTitle: course.courseTitle.slice(0, 200),
        program: course.program.slice(0, 80),
        status: course.status,
        percentComplete: Math.max(0, Math.min(100, Math.round(course.percentComplete))),
        notes: (course.notes ?? '').slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCourseProgress(userId: string, courseCode: string) {
  const id = sanitizeCourseId(courseCode);
  const path = `users/${userId}/progress/${id}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'progress', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Handbook Chapters ---
export async function fetchChapterProgress(userId: string): Promise<ChapterProgressRecord[]> {
  const path = `users/${userId}/chapters`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.data() as ChapterProgressRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleChapterCompletion(
  userId: string,
  chapterId: string,
  chapterTitle: string,
  completed: boolean
) {
  const safeId = chapterId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  const path = `users/${userId}/chapters/${safeId}`;
  try {
    const ref = doc(db, 'users', userId, 'chapters', safeId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        chapterTitle: chapterTitle.slice(0, 200),
        completed,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        chapterId: safeId,
        chapterTitle: chapterTitle.slice(0, 200),
        completed,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Quiz Results ---
export async function fetchQuizResults(userId: string): Promise<QuizResultRecord[]> {
  const path = `users/${userId}/quizResults`;
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(20))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizResultRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordQuizResult(
  userId: string,
  quizId: string,
  score: number,
  total: number
) {
  const path = `users/${userId}/quizResults`;
  try {
    await addDoc(collection(db, path), {
      userId,
      quizId: quizId.slice(0, 60),
      score,
      total,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface ApplicationSubmissionPayload {
  applicationCategory?: string;
  firstName: string;
  fathersName: string;
  lastName: string;
  fullName: string;
  gender: ApplicantGender;
  age: number;
  idPhotoDataUrl: string;
  idDocumentType: string;
  idNumber: string;
  idScanName: string;
  idScanType: string;
  idScanSizeBytes: number;
  idScanDataUrl: string;
  cvName?: string;
  cvType?: string;
  cvSizeBytes?: number;
  cvDataUrl?: string;
  transcriptName?: string;
  transcriptType?: string;
  transcriptSizeBytes?: number;
  transcriptDataUrl?: string;
  supportiveLetterName?: string;
  supportiveLetterType?: string;
  supportiveLetterSizeBytes?: number;
  supportiveLetterDataUrl?: string;
  emergencyContactName: string;
  emergencyContactEmail: string;
  phone: string;
  whatsappCountryCode: string;
  whatsapp: string;
  email: string;
  preferredLang: string;
  program: string;
  studyMode?: string;
  notes: string;
  feeNotificationChannel: FeeNotificationChannel;
  bankNameUsed?: string;
  paymentTransactionReference?: string;
}

export interface FeeLinkDispatchResult {
  applicationId: string;
  feePaymentLink: string;
  whatsappNotifyUrl: string | null;
  mailtoNotifyUrl: string | null;
  dispatchedAtIso: string;
  externalWebhookDelivered?: boolean;
}

export function buildApplicationFeeLinks(params: {
  applicationId: string;
  fullName: string;
  applicationCategory?: string;
  program: string;
  whatsapp?: string;
  email?: string;
  origin?: string;
}): {
  feePaymentLink: string;
  whatsappNotifyUrl: string | null;
  mailtoNotifyUrl: string | null;
} {
  const baseOrigin = (
    params.origin ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://issachorbiblecollege.org')
  ).replace(/\/+$/, '');
  const feePaymentLink = `${baseOrigin}/?payApp=${encodeURIComponent(params.applicationId)}#dashboard`;
  const category = params.applicationCategory || 'School Administration';
  const msg =
    `ISSACHOR BIBLE COLLEGE (IBC) — Registration Fee Payment Link\n` +
    `Applicant: ${params.fullName}\n` +
    `Category: ${category} (${params.program})\n` +
    `Application Ref: ${params.applicationId}\n\n` +
    `Open Registration Fee Payment Link:\n${feePaymentLink}\n\n` +
    `Official Bank Accounts:\n` +
    `• Berhan Bank — ISSACHOR BIBLE COLLEGE: 113363320917\n` +
    `• Commercial Bank (CBE) — Bekana Debela Gemechu: 1000300672877\n` +
    `• Oromia Bank — Issachor Bible College: 1905846400001\n` +
    `• Telebirr — ISSACHOR BIBLE COLLEGE: +251 91 708 9715`;

  const waDigits = (params.whatsapp || '').replace(/[^\d]/g, '');
  const whatsappNotifyUrl =
    waDigits.length >= 7 ? `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}` : null;

  const cleanEmail = (params.email || '').trim();
  const mailtoNotifyUrl = cleanEmail.includes('@')
    ? `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(
        `IBC Registration Fee Payment Link — Ref ${params.applicationId}`
      )}&body=${encodeURIComponent(msg)}`
    : null;

  return { feePaymentLink, whatsappNotifyUrl, mailtoNotifyUrl };
}

export async function notifyApplicationFeeLink(
  idToken: string,
  payload: {
    applicationId: string;
    applicantUid?: string;
    fullName: string;
    applicationCategory?: string;
    program: string;
    whatsapp: string;
    email: string;
    feeNotificationChannel: FeeNotificationChannel;
  }
): Promise<FeeLinkDispatchResult> {
  const localLinks = buildApplicationFeeLinks(payload);
  const nowIso = new Date().toISOString();
  try {
    const resp = await fetch('/api/applications/fee-link-notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      return {
        applicationId: payload.applicationId,
        feePaymentLink: localLinks.feePaymentLink,
        whatsappNotifyUrl: localLinks.whatsappNotifyUrl,
        mailtoNotifyUrl: localLinks.mailtoNotifyUrl,
        dispatchedAtIso: nowIso,
      };
    }
    const data = (await resp.json()) as Partial<FeeLinkDispatchResult>;
    return {
      applicationId: data.applicationId || payload.applicationId,
      feePaymentLink: data.feePaymentLink || localLinks.feePaymentLink,
      whatsappNotifyUrl: data.whatsappNotifyUrl ?? localLinks.whatsappNotifyUrl,
      mailtoNotifyUrl: data.mailtoNotifyUrl ?? localLinks.mailtoNotifyUrl,
      dispatchedAtIso: data.dispatchedAtIso || nowIso,
      externalWebhookDelivered: data.externalWebhookDelivered,
    };
  } catch {
    return {
      applicationId: payload.applicationId,
      feePaymentLink: localLinks.feePaymentLink,
      whatsappNotifyUrl: localLinks.whatsappNotifyUrl,
      mailtoNotifyUrl: localLinks.mailtoNotifyUrl,
      dispatchedAtIso: nowIso,
    };
  }
}

// --- Admission Applications ---
export async function submitApplication(
  userId: string,
  payload: ApplicationSubmissionPayload
): Promise<{ applicationId: string; feePaymentLink: string; notifiedAtIso: string }> {
  const path = 'applications';
  try {
    const newRef = doc(collection(db, path));
    const nowIso = new Date().toISOString();
    const { feePaymentLink } = buildApplicationFeeLinks({
      applicationId: newRef.id,
      fullName: payload.fullName,
      applicationCategory: payload.applicationCategory,
      program: payload.program,
      whatsapp: payload.whatsapp,
      email: payload.email,
    });
    const safeAge = Math.max(16, Math.min(100, Math.round(Number(payload.age) || 20)));
    await setDoc(newRef, {
      applicantUid: userId,
      applicationCategory: (payload.applicationCategory || 'School Administration').trim().slice(0, 60),
      firstName: payload.firstName.trim().slice(0, 80),
      fathersName: payload.fathersName.trim().slice(0, 80),
      lastName: payload.lastName.trim().slice(0, 80),
      fullName: payload.fullName.trim().slice(0, 120),
      gender:
        payload.gender === 'Male' || payload.gender === 'Female' || payload.gender === 'Prefer not to say'
          ? payload.gender
          : 'Male',
      age: safeAge,
      idPhotoDataUrl: (payload.idPhotoDataUrl || '').slice(0, 145000),
      idDocumentType: payload.idDocumentType.trim().slice(0, 80),
      idNumber: payload.idNumber.trim().slice(0, 80),
      idScanName: (payload.idScanName || '').slice(0, 160),
      idScanType: (payload.idScanType || '').slice(0, 100),
      idScanSizeBytes: Math.max(0, Math.min(20000000, Number(payload.idScanSizeBytes) || 0)),
      idScanDataUrl: (payload.idScanDataUrl || '').slice(0, 160000),
      cvName: (payload.cvName || '').slice(0, 160),
      cvType: (payload.cvType || '').slice(0, 100),
      cvSizeBytes: Math.max(0, Math.min(20000000, Number(payload.cvSizeBytes) || 0)),
      cvDataUrl: (payload.cvDataUrl || '').slice(0, 150000),
      transcriptName: (payload.transcriptName || '').slice(0, 160),
      transcriptType: (payload.transcriptType || '').slice(0, 100),
      transcriptSizeBytes: Math.max(0, Math.min(20000000, Number(payload.transcriptSizeBytes) || 0)),
      transcriptDataUrl: (payload.transcriptDataUrl || '').slice(0, 150000),
      supportiveLetterName: (payload.supportiveLetterName || '').slice(0, 160),
      supportiveLetterType: (payload.supportiveLetterType || '').slice(0, 100),
      supportiveLetterSizeBytes: Math.max(0, Math.min(20000000, Number(payload.supportiveLetterSizeBytes) || 0)),
      supportiveLetterDataUrl: (payload.supportiveLetterDataUrl || '').slice(0, 150000),
      emergencyContactName: payload.emergencyContactName.trim().slice(0, 120),
      emergencyContactEmail: payload.emergencyContactEmail.trim().toLowerCase().slice(0, 160),
      phone: payload.phone.trim().slice(0, 40),
      whatsappCountryCode: payload.whatsappCountryCode.trim().slice(0, 10),
      whatsapp: payload.whatsapp.trim().slice(0, 40),
      email: payload.email.trim().toLowerCase().slice(0, 160),
      preferredLang: payload.preferredLang.trim().slice(0, 40),
      program: payload.program.trim().slice(0, 120),
      studyMode: (payload.studyMode || 'E-Learning (Online)').trim().slice(0, 80),
      notes: payload.notes.trim().slice(0, 1000),
      feeNotificationChannel: payload.feeNotificationChannel || 'WhatsApp & Email',
      registrationFeePaymentLink: feePaymentLink.slice(0, 500),
      feeLinkNotifiedAtIso: nowIso,
      bankNameUsed: (payload.bankNameUsed || '').trim().slice(0, 100),
      paymentTransactionReference: (payload.paymentTransactionReference || '').trim().slice(0, 80),
      status: 'submitted',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      applicationId: newRef.id,
      feePaymentLink,
      notifiedAtIso: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyApplications(userId: string): Promise<ApplicationRecord[]> {
  const path = 'applications';
  try {
    const q = query(
      collection(db, path),
      where('applicantUid', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllApplicationsAdmin(): Promise<ApplicationRecord[]> {
  const path = 'applications';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateApplicationAdmin(
  appId: string,
  updates: { status: ApplicationStatus; adminNote: string; program: string }
) {
  const path = `applications/${appId}`;
  try {
    await updateDoc(doc(db, 'applications', appId), {
      status: updates.status,
      adminNote: updates.adminNote.trim().slice(0, 1000),
      program: updates.program.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteApplicationAdmin(appId: string) {
  const path = `applications/${appId}`;
  try {
    await deleteDoc(doc(db, 'applications', appId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Campus Announcements ---
export async function fetchAnnouncements(): Promise<AnnouncementRecord[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAnnouncementAdmin(
  authorUid: string,
  payload: { title: string; body: string; category: AnnouncementCategory }
) {
  const path = 'announcements';
  try {
    await addDoc(collection(db, path), {
      title: payload.title.trim().slice(0, 160),
      body: payload.body.trim().slice(0, 2000),
      category: payload.category,
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAnnouncementAdmin(id: string) {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Home Page News & Media Posts ---
export async function fetchNewsPosts(): Promise<NewsPostRecord[]> {
  const path = 'news';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsPostRecord, 'id'>) }));
  } catch (error) {
    console.warn('Could not load news posts:', error);
    return [];
  }
}

export async function createNewsPost(
  authorUid: string,
  authorName: string,
  payload: {
    title: string;
    body: string;
    mediaType: NewsMediaType;
    mediaUrl?: string;
    videoDurationSeconds?: number;
    category: NewsCategory;
  }
): Promise<string> {
  const path = 'news';
  try {
    const cleanMediaUrl = (payload.mediaUrl || '').trim();
    if (cleanMediaUrl.length > 450000) {
      throw new Error('Media data is too large. Please choose a smaller image or paste a web URL.');
    }
    const safeDuration =
      payload.mediaType === 'video'
        ? Math.max(0, Math.min(240, Math.round(Number(payload.videoDurationSeconds) || 0)))
        : 0;

    const docData: Record<string, unknown> = {
      title: payload.title.trim().slice(0, 160),
      body: payload.body.trim().slice(0, 4000),
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaType === 'text' ? '' : cleanMediaUrl,
      videoDurationSeconds: safeDuration,
      category: payload.category,
      authorName: (authorName || 'IBC Administration').trim().slice(0, 120),
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, path), docData);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNewsPost(
  postId: string,
  authorName: string,
  payload: {
    title: string;
    body: string;
    mediaType: NewsMediaType;
    mediaUrl?: string;
    videoDurationSeconds?: number;
    category: NewsCategory;
  }
) {
  const path = `news/${postId}`;
  try {
    const cleanMediaUrl = (payload.mediaUrl || '').trim();
    if (cleanMediaUrl.length > 450000) {
      throw new Error('Media data is too large. Please choose a smaller image or paste a web URL.');
    }
    const safeDuration =
      payload.mediaType === 'video'
        ? Math.max(0, Math.min(240, Math.round(Number(payload.videoDurationSeconds) || 0)))
        : 0;

    await updateDoc(doc(db, 'news', postId), {
      title: payload.title.trim().slice(0, 160),
      body: payload.body.trim().slice(0, 4000),
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaType === 'text' ? '' : cleanMediaUrl,
      videoDurationSeconds: safeDuration,
      category: payload.category,
      authorName: (authorName || 'IBC Administration').trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNewsPost(postId: string) {
  const path = `news/${postId}`;
  try {
    await deleteDoc(doc(db, 'news', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Super Admin: Staff & User Account Provisioning ---
export async function fetchAdminDirectory(): Promise<AdminDirectoryRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as {
        email?: string;
        role?: string;
        customRoleName?: string;
        username?: string;
        displayName?: string;
        addedAt?: Timestamp;
      };
      const role: AdminAssignableRole =
        data.role === 'superadmin' ||
        data.role === 'admin' ||
        data.role === 'staff' ||
        data.role === 'cashier'
          ? data.role
          : 'admin';
      return {
        uid: d.id,
        email: data.email || '',
        role,
        customRoleName: data.customRoleName || '',
        username: data.username || '',
        displayName: data.displayName || '',
        addedAt: data.addedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserAccountBySuperAdmin(payload: {
  displayName: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  programTrack: string;
  preferredLang: Lang;
  staffRole: StaffRole;
  customRoleName?: string;
  tuitionTotal?: number;
  tuitionCurrency?: CurrencyCode;
}): Promise<{ uid: string; email: string; username: string }> {
  const cleanUsername = normalizeUsername(payload.username);
  if (!USERNAME_REGEX.test(cleanUsername)) {
    throw new Error('Username must be 3–32 characters using lowercase letters, numbers, dots, underscores, or hyphens.');
  }
  const available = await isUsernameAvailable(cleanUsername);
  if (!available) {
    throw new Error(`Username "@${cleanUsername}" is already taken.`);
  }
  const cleanEmail = payload.email.trim().toLowerCase();
  if (!cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (payload.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const createdUser = await createUserAccountAsAdmin(
    cleanEmail,
    payload.password,
    payload.displayName
  );
  const uid = createdUser.uid;

  // 1) Reserve username lookup
  try {
    await setDoc(doc(db, 'usernames', cleanUsername), {
      userId: uid,
      email: cleanEmail.slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `usernames/${cleanUsername}`);
  }

  // 2) Create approved profile document
  const safeTuition = Math.max(0, Math.min(10000000, Number(payload.tuitionTotal) || 0));
  const isPrivileged = payload.staffRole !== 'student';
  const cleanCustomRole = (payload.customRoleName || '').trim().slice(0, 80);
  try {
    await setDoc(doc(db, 'users', uid), {
      userId: uid,
      username: cleanUsername,
      displayName: payload.displayName.trim().slice(0, 120),
      email: cleanEmail.slice(0, 160),
      photoURL: '',
      preferredLang: payload.preferredLang,
      programTrack: payload.programTrack.trim().slice(0, 120) || 'Administration & Faculty',
      studentIdCode: isPrivileged
        ? `IBC-STF-${uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase()}`
        : generateStudentCode(uid),
      phone: payload.phone.trim().slice(0, 40),
      bio: '',
      role: isPrivileged ? 'admin' : 'student',
      staffRole: payload.staffRole,
      customRoleName: cleanCustomRole,
      approvalStatus: 'approved' as ApprovalStatus,
      approvalNote: 'Provisioned by Super Admin',
      tuitionTotal: safeTuition,
      tuitionCurrency: (payload.tuitionCurrency === 'USD' ? 'USD' : 'ETB') as CurrencyCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }

  // 3) Grant role in /admins/{uid} if staff/admin role
  if (isPrivileged) {
    try {
      await setDoc(doc(db, 'admins', uid), {
        email: cleanEmail.slice(0, 160),
        role: payload.staffRole,
        customRoleName: cleanCustomRole,
        username: cleanUsername.slice(0, 32),
        displayName: payload.displayName.trim().slice(0, 120),
        addedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${uid}`);
    }
  }

  return { uid, email: cleanEmail, username: cleanUsername };
}

export async function updateAdminRole(
  uid: string,
  payload: {
    email: string;
    role: AdminAssignableRole;
    customRoleName?: string;
    username?: string;
    displayName?: string;
  }
) {
  const path = `admins/${uid}`;
  try {
    const ref = doc(db, 'admins', uid);
    const snap = await getDoc(ref);
    const cleanCustomRole = (payload.customRoleName || '').trim().slice(0, 80);
    if (snap.exists()) {
      await updateDoc(ref, {
        email: payload.email.trim().toLowerCase().slice(0, 160),
        role: payload.role,
        customRoleName: cleanCustomRole,
        username: (payload.username || '').trim().slice(0, 32),
        displayName: (payload.displayName || '').trim().slice(0, 120),
      });
    } else {
      await setDoc(ref, {
        email: payload.email.trim().toLowerCase().slice(0, 160),
        role: payload.role,
        customRoleName: cleanCustomRole,
        username: (payload.username || '').trim().slice(0, 32),
        displayName: (payload.displayName || '').trim().slice(0, 120),
        addedAt: serverTimestamp(),
      });
    }
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        role: 'admin',
        staffRole: payload.role,
        customRoleName: cleanCustomRole,
        approvalStatus: 'approved',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokeAdminRole(uid: string) {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        role: 'student',
        staffRole: 'student',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Client-side image compression helper (keeps Firestore docs well under 1 MB) ---
export async function compressImageToDataUrl(
  file: File,
  maxWidth = 640,
  maxBytes = 150000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file. Please select a JPEG or PNG image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Unable to process image in this browser.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxBytes && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > maxBytes) {
          // One more shrink pass if still over target size
          const shrinkCanvas = document.createElement('canvas');
          shrinkCanvas.width = Math.max(1, Math.round(width * 0.65));
          shrinkCanvas.height = Math.max(1, Math.round(height * 0.65));
          const sctx = shrinkCanvas.getContext('2d');
          if (sctx) {
            sctx.fillStyle = '#ffffff';
            sctx.fillRect(0, 0, shrinkCanvas.width, shrinkCanvas.height);
            sctx.drawImage(img, 0, 0, shrinkCanvas.width, shrinkCanvas.height);
            dataUrl = shrinkCanvas.toDataURL('image/jpeg', 0.62);
          }
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

// --- Safe File Upload Signature / Virus-Guard Helper ---
export interface PreparedSafeDocument {
  name: string;
  type: string;
  sizeBytes: number;
  dataUrl: string;
}

const BLOCKED_SCRIPT_OR_EXE_REGEX = /\.(exe|bat|cmd|sh|msi|dll|scr|vbs|js|mjs|ts|html|htm|svg|php|py|rb|pl|jar)$/i;

export async function validateAndPrepareSafeDocument(
  file: File,
  options?: {
    allowPdf?: boolean;
    maxWidth?: number;
    maxDataUrlLength?: number;
    label?: string;
  }
): Promise<PreparedSafeDocument> {
  const allowPdf = options?.allowPdf !== false;
  const maxWidth = options?.maxWidth ?? 900;
  const maxDataUrlLength = options?.maxDataUrlLength ?? 160000;
  const label = options?.label || 'Uploaded file';

  const cleanName = file.name.trim().slice(0, 160);
  if (!cleanName || BLOCKED_SCRIPT_OR_EXE_REGEX.test(cleanName)) {
    throw new Error(`${label} rejected by security filter: executable or script files are strictly prohibited.`);
  }

  const lower = cleanName.toLowerCase();
  const isPdfExt = lower.endsWith('.pdf') || file.type === 'application/pdf';
  const isImgExt =
    /\.(jpe?g|png|webp)$/i.test(lower) || /^image\/(jpeg|jpg|png|webp)$/i.test(file.type);

  if (!isImgExt && !(allowPdf && isPdfExt)) {
    throw new Error(
      allowPdf
        ? `${label} must be a valid PDF, JPG/JPEG, or PNG file.`
        : `${label} must be a valid JPG/JPEG or PNG image.`
    );
  }

  // Inspect file header magic bytes to reject spoofed extensions / disguised binaries
  const headerBuffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(headerBuffer);
  const isPdfMagic =
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d; // -
  const isJpegMagic =
    bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPngMagic =
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const isWebpMagic =
    bytes.length >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50; // P

  if (isPdfExt && allowPdf) {
    if (!isPdfMagic) {
      throw new Error(`${label} failed PDF signature verification (%PDF- header missing).`);
    }
    const maxPdfRawBytes = Math.floor(maxDataUrlLength * 0.72);
    if (file.size > maxPdfRawBytes) {
      const maxKb = Math.round(maxPdfRawBytes / 1024);
      throw new Error(
        `${label} PDF is ${Math.round(file.size / 1024)} KB (max ${maxKb} KB for inline PDF). Please compress the PDF or upload a clear JPG/PNG photo instead.`
      );
    }
    const pdfDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(`Unable to read ${label}.`));
      reader.onload = () => {
        const res = String(reader.result || '');
        const normalized = res.startsWith('data:application/pdf;base64,')
          ? res
          : res.replace(/^data:[^;]*;base64,/, 'data:application/pdf;base64,');
        if (!/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/.test(normalized)) {
          reject(new Error(`${label} could not be encoded as a valid PDF.`));
          return;
        }
        resolve(normalized);
      };
      reader.readAsDataURL(file);
    });
    return {
      name: cleanName,
      type: 'application/pdf',
      sizeBytes: file.size,
      dataUrl: pdfDataUrl,
    };
  }

  if (!isJpegMagic && !isPngMagic && !isWebpMagic) {
    throw new Error(`${label} failed image signature verification. Please upload a real JPG or PNG image.`);
  }

  const compressedDataUrl = await compressImageToDataUrl(file, maxWidth, maxDataUrlLength);
  return {
    name: cleanName,
    type: file.type || 'image/jpeg',
    sizeBytes: file.size,
    dataUrl: compressedDataUrl,
  };
}

// --- Student & Staff Registration Dossiers (/studentRegistrations/{userId}) ---
export type ApplicantRole = 'Student' | 'Staff';
export type ApplicantGender = 'Male' | 'Female' | 'Prefer not to say';

export interface StudentRegistrationDossier {
  userId: string;
  applicantRole?: ApplicantRole;
  firstName?: string;
  secondName?: string;
  lastName?: string;
  fullName: string;
  age?: number;
  gender?: ApplicantGender;
  email: string;
  nationality: string;
  programTrack: string;
  studyMode: string;
  highestEducation: string;
  phone: string;
  whatsappCountryCode?: string;
  whatsapp: string;
  emergencyContactFullName?: string;
  emergencyContactPhone?: string;
  idPhotoDataUrl?: string;
  idDocumentType: string;
  idNumber: string;
  idScanName?: string;
  idScanType?: string;
  idScanSizeBytes?: number;
  idScanDataUrl?: string;
  transcriptName?: string;
  transcriptType?: string;
  transcriptSizeBytes?: number;
  transcriptDataUrl?: string;
  cvName?: string;
  cvType?: string;
  cvSizeBytes?: number;
  cvDataUrl?: string;
  bankNameUsed?: string;
  paymentTransactionReference?: string;
  feeReceiptName?: string;
  feeReceiptType?: string;
  feeReceiptSizeBytes?: number;
  feeReceiptDataUrl?: string;
  seekingScholarship?: boolean;
  scholarshipNeedSummary?: string;
  supportiveLetterName?: string;
  supportiveLetterType?: string;
  supportiveLetterSizeBytes?: number;
  supportiveLetterDataUrl?: string;
  backgroundStatement: string;
  username: string;
  isRegistrationFeePaidAndVerified?: boolean;
  isAdminApproved?: boolean;
  approvedAtIso?: string;
  status: ApprovalStatus;
  adminNote?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function submitStudentRegistrationDossier(
  userId: string,
  payload: Omit<
    StudentRegistrationDossier,
    | 'userId'
    | 'status'
    | 'adminNote'
    | 'isRegistrationFeePaidAndVerified'
    | 'isAdminApproved'
    | 'approvedAtIso'
    | 'createdAt'
    | 'updatedAt'
  >
): Promise<void> {
  const path = `studentRegistrations/${userId}`;
  try {
    const safeAge =
      typeof payload.age === 'number' && !Number.isNaN(payload.age)
        ? Math.max(16, Math.min(100, Math.round(payload.age)))
        : 20;
    await setDoc(doc(db, 'studentRegistrations', userId), {
      userId,
      applicantRole: payload.applicantRole === 'Staff' ? 'Staff' : 'Student',
      firstName: (payload.firstName || '').trim().slice(0, 80),
      secondName: (payload.secondName || '').trim().slice(0, 80),
      lastName: (payload.lastName || '').trim().slice(0, 80),
      fullName: payload.fullName.trim().slice(0, 120),
      age: safeAge,
      gender:
        payload.gender === 'Male' || payload.gender === 'Female' || payload.gender === 'Prefer not to say'
          ? payload.gender
          : 'Male',
      email: payload.email.trim().toLowerCase().slice(0, 160),
      nationality: payload.nationality.trim().slice(0, 100),
      programTrack: payload.programTrack.trim().slice(0, 120),
      studyMode: payload.studyMode.trim().slice(0, 80),
      highestEducation: payload.highestEducation.trim().slice(0, 100),
      phone: payload.phone.trim().slice(0, 40),
      whatsappCountryCode: (payload.whatsappCountryCode || '+251').trim().slice(0, 10),
      whatsapp: payload.whatsapp.trim().slice(0, 40),
      emergencyContactFullName: (payload.emergencyContactFullName || '').trim().slice(0, 120),
      emergencyContactPhone: (payload.emergencyContactPhone || '').trim().slice(0, 40),
      idPhotoDataUrl: (payload.idPhotoDataUrl || '').slice(0, 145000),
      idDocumentType: payload.idDocumentType.trim().slice(0, 80),
      idNumber: payload.idNumber.trim().slice(0, 80),
      idScanName: (payload.idScanName || '').slice(0, 160),
      idScanType: (payload.idScanType || '').slice(0, 100),
      idScanSizeBytes: Math.max(0, Math.min(20000000, Number(payload.idScanSizeBytes) || 0)),
      idScanDataUrl: (payload.idScanDataUrl || '').slice(0, 165000),
      transcriptName: (payload.transcriptName || '').slice(0, 160),
      transcriptType: (payload.transcriptType || '').slice(0, 100),
      transcriptSizeBytes: Math.max(0, Math.min(20000000, Number(payload.transcriptSizeBytes) || 0)),
      transcriptDataUrl: (payload.transcriptDataUrl || '').slice(0, 165000),
      cvName: (payload.cvName || '').slice(0, 160),
      cvType: (payload.cvType || '').slice(0, 100),
      cvSizeBytes: Math.max(0, Math.min(20000000, Number(payload.cvSizeBytes) || 0)),
      cvDataUrl: (payload.cvDataUrl || '').slice(0, 150000),
      bankNameUsed: (payload.bankNameUsed || '').trim().slice(0, 100),
      paymentTransactionReference: (payload.paymentTransactionReference || '').trim().slice(0, 80),
      feeReceiptName: (payload.feeReceiptName || '').slice(0, 160),
      feeReceiptType: (payload.feeReceiptType || '').slice(0, 100),
      feeReceiptSizeBytes: Math.max(0, Math.min(20000000, Number(payload.feeReceiptSizeBytes) || 0)),
      feeReceiptDataUrl: (payload.feeReceiptDataUrl || '').slice(0, 165000),
      seekingScholarship: Boolean(payload.seekingScholarship),
      scholarshipNeedSummary: (payload.scholarshipNeedSummary || '').trim().slice(0, 500),
      supportiveLetterName: (payload.supportiveLetterName || '').slice(0, 160),
      supportiveLetterType: (payload.supportiveLetterType || '').slice(0, 100),
      supportiveLetterSizeBytes: Math.max(0, Math.min(20000000, Number(payload.supportiveLetterSizeBytes) || 0)),
      supportiveLetterDataUrl: (payload.supportiveLetterDataUrl || '').slice(0, 150000),
      backgroundStatement: payload.backgroundStatement.trim().slice(0, 3000),
      username: normalizeUsername(payload.username).slice(0, 32),
      isRegistrationFeePaidAndVerified: false,
      isAdminApproved: false,
      approvedAtIso: '',
      status: 'pending' as ApprovalStatus,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyStudentRegistration(
  userId: string
): Promise<StudentRegistrationDossier | null> {
  const path = `studentRegistrations/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'studentRegistrations', userId));
    return snap.exists() ? (snap.data() as StudentRegistrationDossier) : null;
  } catch {
    return null;
  }
}

export async function listStudentRegistrations(): Promise<StudentRegistrationDossier[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'studentRegistrations'), orderBy('createdAt', 'desc'), limit(200))
    );
    return snap.docs.map((d) => d.data() as StudentRegistrationDossier);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'studentRegistrations');
    return [];
  }
}

export async function updateStudentRegistrationStatus(
  userId: string,
  status: ApprovalStatus,
  adminNote: string
): Promise<void> {
  const path = `studentRegistrations/${userId}`;
  try {
    const approved = status === 'approved';
    await updateDoc(doc(db, 'studentRegistrations', userId), {
      status,
      isAdminApproved: approved,
      ...(approved ? { approvedAtIso: new Date().toISOString() } : {}),
      adminNote: adminNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function verifyFeeAndUnlockRegistration(
  userId: string,
  adminNote: string
): Promise<void> {
  const regPath = `studentRegistrations/${userId}`;
  const note = (adminNote || 'Registration fee verified & dashboard access unlocked.').trim().slice(0, 500);
  try {
    await updateDoc(doc(db, 'studentRegistrations', userId), {
      isRegistrationFeePaidAndVerified: true,
      isAdminApproved: true,
      approvedAtIso: new Date().toISOString(),
      status: 'approved' as ApprovalStatus,
      adminNote: note,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, regPath);
  }

  const userPath = `users/${userId}`;
  try {
    const userSnap = await getDoc(doc(db, 'users', userId));
    if (userSnap.exists()) {
      await updateDoc(doc(db, 'users', userId), {
        approvalStatus: 'approved' as ApprovalStatus,
        approvalNote: note,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

// --- Teacher Applications (/teacherApplications/{appId}) ---
export type TeacherApplicationStatus = 'submitted' | 'under_review' | 'approved' | 'declined';

export interface TeacherApplicationRecord {
  id: string;
  applicantUid: string;
  fullName: string;
  email: string;
  nationality: string;
  highestQualification: string;
  specialization: string;
  teachingMode: string;
  phone: string;
  whatsapp: string;
  yearsExperience?: number;
  statement: string;
  cvFileName?: string;
  status: TeacherApplicationStatus;
  adminNote?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function submitTeacherApplication(
  applicantUid: string,
  payload: Omit<TeacherApplicationRecord, 'id' | 'applicantUid' | 'status' | 'adminNote' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'teacherApplications'), {
      applicantUid,
      fullName: payload.fullName.trim().slice(0, 120),
      email: payload.email.trim().toLowerCase().slice(0, 160),
      nationality: payload.nationality.trim().slice(0, 100),
      highestQualification: payload.highestQualification.trim().slice(0, 120),
      specialization: payload.specialization.trim().slice(0, 200),
      teachingMode: payload.teachingMode.trim().slice(0, 80),
      phone: payload.phone.trim().slice(0, 40),
      whatsapp: payload.whatsapp.trim().slice(0, 40),
      yearsExperience: Math.max(0, Math.min(80, Number(payload.yearsExperience) || 0)),
      statement: payload.statement.trim().slice(0, 3000),
      cvFileName: (payload.cvFileName || '').slice(0, 160),
      status: 'submitted' as TeacherApplicationStatus,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'teacherApplications');
    return '';
  }
}

export async function listTeacherApplications(): Promise<TeacherApplicationRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'teacherApplications'), orderBy('createdAt', 'desc'), limit(200))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TeacherApplicationRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teacherApplications');
    return [];
  }
}

export async function updateTeacherApplicationStatus(
  id: string,
  status: TeacherApplicationStatus,
  adminNote: string
): Promise<void> {
  const path = `teacherApplications/${id}`;
  try {
    await updateDoc(doc(db, 'teacherApplications', id), {
      status,
      adminNote: adminNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Live Sessions (/liveSessions/{sessionId}) ---
export interface LiveSessionRecord {
  id: string;
  title: string;
  program: string;
  schedule: string;
  instructor: string;
  cohort: string;
  status: 'live' | 'scheduled' | 'recorded';
  description?: string;
  streamUrl?: string;
  authorUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function listLiveSessionsPublic(): Promise<LiveSessionRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'liveSessions'), orderBy('createdAt', 'desc'), limit(60))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LiveSessionRecord, 'id'>),
    }));
  } catch (error) {
    console.warn('Could not fetch live sessions:', error);
    return [];
  }
}

export async function createLiveSession(
  authorUid: string,
  payload: Omit<LiveSessionRecord, 'id' | 'authorUid' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  try {
    const cleanUrl = (payload.streamUrl || '').trim();
    const safeUrl = /^https?:\/\/.+/.test(cleanUrl) ? cleanUrl.slice(0, 500) : '';
    const ref = await addDoc(collection(db, 'liveSessions'), {
      title: payload.title.trim().slice(0, 180),
      program: payload.program.trim().slice(0, 80),
      schedule: payload.schedule.trim().slice(0, 120),
      instructor: payload.instructor.trim().slice(0, 120),
      cohort: payload.cohort.trim().slice(0, 140),
      status: payload.status,
      description: (payload.description || '').trim().slice(0, 1500),
      streamUrl: safeUrl,
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'liveSessions');
    return '';
  }
}

export async function updateLiveSession(
  sessionId: string,
  payload: Partial<Pick<LiveSessionRecord, 'title' | 'program' | 'schedule' | 'instructor' | 'cohort' | 'status' | 'description' | 'streamUrl'>>
): Promise<void> {
  const path = `liveSessions/${sessionId}`;
  try {
    const updateData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (payload.title !== undefined) updateData.title = payload.title.trim().slice(0, 180);
    if (payload.program !== undefined) updateData.program = payload.program.trim().slice(0, 80);
    if (payload.schedule !== undefined) updateData.schedule = payload.schedule.trim().slice(0, 120);
    if (payload.instructor !== undefined) updateData.instructor = payload.instructor.trim().slice(0, 120);
    if (payload.cohort !== undefined) updateData.cohort = payload.cohort.trim().slice(0, 140);
    if (payload.status !== undefined) updateData.status = payload.status;
    if (payload.description !== undefined) updateData.description = payload.description.trim().slice(0, 1500);
    if (payload.streamUrl !== undefined) {
      const cleanUrl = payload.streamUrl.trim();
      updateData.streamUrl = /^https?:\/\/.+/.test(cleanUrl) ? cleanUrl.slice(0, 500) : '';
    }
    await updateDoc(doc(db, 'liveSessions', sessionId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLiveSession(sessionId: string): Promise<void> {
  const path = `liveSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'liveSessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Faculty Messages (/facultyMessages/{messageId}) ---
export interface FacultyMessageRecord {
  id: string;
  studentUid: string;
  studentName: string;
  studentIdCode: string;
  programTrack: string;
  courseCode: string;
  senderUid: string;
  senderName: string;
  senderRole: 'student' | 'faculty';
  body: string;
  createdAt?: Timestamp | null;
}

export async function listStudentFacultyMessages(studentUid: string): Promise<FacultyMessageRecord[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'facultyMessages'),
        where('studentUid', '==', studentUid),
        limit(200)
      )
    );
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FacultyMessageRecord, 'id'>),
    }));
    items.sort((a, b) => {
      const ta = a.createdAt ? a.createdAt.toMillis() : 0;
      const tb = b.createdAt ? b.createdAt.toMillis() : 0;
      return ta - tb;
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'facultyMessages');
    return [];
  }
}

export async function listAllFacultyMessages(): Promise<FacultyMessageRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'facultyMessages'), orderBy('createdAt', 'desc'), limit(250))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FacultyMessageRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'facultyMessages');
    return [];
  }
}

export async function sendFacultyMessage(payload: {
  studentUid: string;
  studentName: string;
  studentIdCode: string;
  programTrack: string;
  courseCode: string;
  senderUid: string;
  senderName: string;
  senderRole: 'student' | 'faculty';
  body: string;
}): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'facultyMessages'), {
      studentUid: payload.studentUid.trim().slice(0, 128),
      studentName: payload.studentName.trim().slice(0, 120),
      studentIdCode: payload.studentIdCode.trim().slice(0, 40),
      programTrack: payload.programTrack.trim().slice(0, 120),
      courseCode: (payload.courseCode.trim() || 'GENERAL').slice(0, 40),
      senderUid: payload.senderUid.trim().slice(0, 128),
      senderName: payload.senderName.trim().slice(0, 120),
      senderRole: payload.senderRole,
      body: payload.body.trim().slice(0, 2000),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'facultyMessages');
    return '';
  }
}

// --- Campus Settings (/campusSettings/global) ---
export interface CampusSettingsRecord {
  registrationOpen: boolean;
  intakeLabel: string;
  updatedByUid?: string;
  updatedAt?: Timestamp;
}

export async function fetchCampusSettings(): Promise<CampusSettingsRecord> {
  const path = 'campusSettings/global';
  try {
    const snap = await getDoc(doc(db, 'campusSettings', 'global'));
    if (!snap.exists()) {
      return {
        registrationOpen: true,
        intakeLabel: '2026–2027 Academic Intake Open',
      };
    }
    const d = snap.data() as Partial<CampusSettingsRecord>;
    return {
      registrationOpen: d.registrationOpen !== false,
      intakeLabel: d.intakeLabel || '2026–2027 Academic Intake',
      updatedByUid: d.updatedByUid,
      updatedAt: d.updatedAt,
    };
  } catch {
    return {
      registrationOpen: true,
      intakeLabel: '2026–2027 Academic Intake Open',
    };
  }
}

export async function updateCampusSettings(
  adminUid: string,
  payload: { registrationOpen: boolean; intakeLabel: string }
): Promise<void> {
  const path = 'campusSettings/global';
  try {
    await setDoc(doc(db, 'campusSettings', 'global'), {
      registrationOpen: Boolean(payload.registrationOpen),
      intakeLabel: (payload.intakeLabel.trim() || '2026–2027 Academic Intake').slice(0, 120),
      updatedByUid: adminUid.trim().slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Scholarships & Tuition Credit (/scholarships/{scholarshipId}) ---
export type ScholarshipTier =
  | '25% Tuition Scholarship'
  | '50% Tuition Scholarship'
  | 'Tuition Credit Approval'
  | 'Free Registration Waiver';

export type ScholarshipStatus = 'pending' | 'approved' | 'rejected';

export interface ScholarshipRequestRecord {
  id: string;
  userId: string;
  studentName: string;
  studentIdCode: string;
  programTrack: string;
  requestedTier: ScholarshipTier;
  ministryRole: string;
  financialReason: string;
  supportiveLetterName?: string;
  supportiveLetterType?: string;
  supportiveLetterSizeBytes?: number;
  supportiveLetterDataUrl?: string;
  status: ScholarshipStatus;
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export async function fetchMyScholarships(userId: string): Promise<ScholarshipRequestRecord[]> {
  const path = 'scholarships';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('userId', '==', userId), limit(50))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ScholarshipRequestRecord, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function fetchAllScholarshipsAdmin(): Promise<ScholarshipRequestRecord[]> {
  const path = 'scholarships';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ScholarshipRequestRecord, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function submitScholarshipRequest(
  userId: string,
  profile: UserProfileRecord,
  payload: {
    requestedTier: ScholarshipTier;
    ministryRole: string;
    financialReason: string;
    supportiveLetterName?: string;
    supportiveLetterType?: string;
    supportiveLetterSizeBytes?: number;
    supportiveLetterDataUrl?: string;
  }
): Promise<string> {
  const path = 'scholarships';
  try {
    const ref = await addDoc(collection(db, path), {
      userId,
      studentName: profile.displayName.slice(0, 120),
      studentIdCode: profile.studentIdCode.slice(0, 40),
      programTrack: profile.programTrack.slice(0, 120),
      requestedTier: payload.requestedTier,
      ministryRole: payload.ministryRole.trim().slice(0, 120),
      financialReason: payload.financialReason.trim().slice(0, 1500),
      supportiveLetterName: (payload.supportiveLetterName || '').slice(0, 160),
      supportiveLetterType: (payload.supportiveLetterType || '').slice(0, 100),
      supportiveLetterSizeBytes: Math.max(0, Math.min(20000000, Number(payload.supportiveLetterSizeBytes) || 0)),
      supportiveLetterDataUrl: (payload.supportiveLetterDataUrl || '').slice(0, 150000),
      status: 'pending' as ScholarshipStatus,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function adminUpdateScholarship(
  scholarshipId: string,
  updates: { status: ScholarshipStatus; adminNote: string }
): Promise<void> {
  const path = `scholarships/${scholarshipId}`;
  try {
    await updateDoc(doc(db, 'scholarships', scholarshipId), {
      status: updates.status,
      adminNote: updates.adminNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Smart Security & Device Strike Center Client API ---
export interface DeviceSecurityRecord {
  deviceFingerprint: string;
  ipAddress: string;
  userAgent: string;
  strikeCount: number;
  isWarningIssued: boolean;
  isPermanentlyBlocked: boolean;
  blockReason: string;
  lastAttemptUtc: string;
  blockedAtUtc: string | null;
  unlockedBySuperAdmin: string | null;
}

const CLIENT_MALICIOUS_PATTERN =
  /(\b(union\s+select|drop\s+table|insert\s+into|delete\s+from|xp_cmdshell|exec\s*\()\b|<script\b|javascript:|onerror=|onload=|\.\.\/\.\.\/)/i;

export function hasMaliciousPayload(input: string): boolean {
  return CLIENT_MALICIOUS_PATTERN.test(input);
}

export async function fetchMyDeviceSecurityStatus(): Promise<DeviceSecurityRecord | null> {
  try {
    const resp = await fetch('/api/security/status');
    if (!resp.ok) return null;
    return (await resp.json()) as DeviceSecurityRecord;
  } catch {
    return null;
  }
}

export async function reportSecurityStrike(reason: string): Promise<DeviceSecurityRecord | null> {
  try {
    const resp = await fetch('/api/security/strike', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason.slice(0, 255) }),
    });
    const data = (await resp.json()) as DeviceSecurityRecord;
    return data;
  } catch {
    return null;
  }
}

export async function fetchSecurityDevicesAdmin(idToken: string): Promise<DeviceSecurityRecord[]> {
  const resp = await fetch('/api/security/devices', {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!resp.ok) {
    throw new Error('Unable to load security device records.');
  }
  const data = (await resp.json()) as { devices?: DeviceSecurityRecord[] };
  return Array.isArray(data.devices) ? data.devices : [];
}

export async function restoreSecurityDeviceAdmin(
  idToken: string,
  fingerprint: string
): Promise<DeviceSecurityRecord> {
  const resp = await fetch(`/api/security/restore/${encodeURIComponent(fingerprint)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!resp.ok) {
    throw new Error('Failed to restore device access.');
  }
  const data = (await resp.json()) as { device: DeviceSecurityRecord };
  return data.device;
}

// --- Safe File Upload & Virus/Signature Guard ---
const BLOCKED_EXECUTABLE_EXTS = ['.exe', '.bat', '.cmd', '.sh', '.msi', '.js', '.vbs', '.php', '.html', '.svg'];
const ALLOWED_SAFE_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

export async function validateAndPrepareSafeImage(
  file: File,
  options: { maxRawBytes?: number; maxWidth?: number; maxDataUrlLength?: number } = {}
): Promise<{ safeName: string; dataUrl: string }> {
  const maxRawBytes = options.maxRawBytes ?? 5 * 1024 * 1024;
  const maxWidth = options.maxWidth ?? 720;
  const maxDataUrlLength = options.maxDataUrlLength ?? 150000;

  if (file.size <= 0 || file.size > maxRawBytes) {
    throw new Error(`File must be between 1 byte and ${Math.round(maxRawBytes / (1024 * 1024))} MB.`);
  }
  const cleanName = file.name.trim().replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'image.jpg';
  const lower = cleanName.toLowerCase();
  if (BLOCKED_EXECUTABLE_EXTS.some((ext) => lower.endsWith(ext))) {
    throw new Error('Security Block: Executable or script files are prohibited.');
  }
  if (!ALLOWED_SAFE_IMAGE_EXTS.some((ext) => lower.endsWith(ext))) {
    throw new Error('Only clean JPEG, PNG, or WEBP image files are permitted.');
  }

  // Magic-byte verification on header bytes
  const headerBuf = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const isJpeg = headerBuf[0] === 0xff && headerBuf[1] === 0xd8 && headerBuf[2] === 0xff;
  const isPng =
    headerBuf[0] === 0x89 &&
    headerBuf[1] === 0x50 &&
    headerBuf[2] === 0x4e &&
    headerBuf[3] === 0x47;
  const isWebp =
    headerBuf[0] === 0x52 &&
    headerBuf[1] === 0x49 &&
    headerBuf[2] === 0x46 &&
    headerBuf[3] === 0x46 &&
    headerBuf[8] === 0x57 &&
    headerBuf[9] === 0x45 &&
    headerBuf[10] === 0x42 &&
    headerBuf[11] === 0x50;

  if (!isJpeg && !isPng && !isWebp) {
    throw new Error('Security Guard: File signature does not match a genuine JPEG, PNG, or WEBP image.');
  }

  const dataUrl = await compressImageToDataUrl(file, maxWidth, maxDataUrlLength);
  return { safeName: cleanName, dataUrl };
}

// --- Dynamic Custom Staff Roles (/customStaffRoles/{roleId}) ---
export interface CustomStaffRoleRecord {
  id: string;
  roleName: string;
  canManageCourses: boolean;
  canApproveStudents: boolean;
  canSendOfficialLetters: boolean;
  canJoinAdminAudioCalls: boolean;
  createdAt?: Timestamp;
}

export async function listCustomStaffRoles(): Promise<CustomStaffRoleRecord[]> {
  const path = 'customStaffRoles';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(80)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CustomStaffRoleRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function createCustomStaffRole(payload: {
  roleName: string;
  canManageCourses: boolean;
  canApproveStudents: boolean;
  canSendOfficialLetters: boolean;
  canJoinAdminAudioCalls: boolean;
}): Promise<string> {
  const path = 'customStaffRoles';
  try {
    const cleanName = payload.roleName.trim().slice(0, 80);
    if (cleanName.length < 2) {
      throw new Error('Role name must be at least 2 characters.');
    }
    const ref = await addDoc(collection(db, path), {
      roleName: cleanName,
      canManageCourses: Boolean(payload.canManageCourses),
      canApproveStudents: Boolean(payload.canApproveStudents),
      canSendOfficialLetters: Boolean(payload.canSendOfficialLetters),
      canJoinAdminAudioCalls: Boolean(payload.canJoinAdminAudioCalls),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function deleteCustomStaffRole(roleId: string): Promise<void> {
  const path = `customStaffRoles/${roleId}`;
  try {
    await deleteDoc(doc(db, 'customStaffRoles', roleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Teacher Course Assignments (/teacherCourseAssignments/{assignmentId}) ---
export interface TeacherCourseAssignmentRecord {
  id: string;
  teacherUserId: string;
  teacherFullName: string;
  courseCode: string;
  courseTitle: string;
  academicTerm: string;
  assignedAt?: Timestamp;
}

export async function listTeacherCourseAssignments(): Promise<TeacherCourseAssignmentRecord[]> {
  const path = 'teacherCourseAssignments';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('assignedAt', 'desc'), limit(200)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TeacherCourseAssignmentRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function assignCourseToTeacher(payload: {
  teacherUserId: string;
  teacherFullName: string;
  courseCode: string;
  courseTitle: string;
  academicTerm: string;
}): Promise<string> {
  const path = 'teacherCourseAssignments';
  try {
    const ref = await addDoc(collection(db, path), {
      teacherUserId: payload.teacherUserId.trim().slice(0, 128),
      teacherFullName: payload.teacherFullName.trim().slice(0, 150),
      courseCode: payload.courseCode.trim().toUpperCase().slice(0, 50),
      courseTitle: payload.courseTitle.trim().slice(0, 150),
      academicTerm: (payload.academicTerm.trim() || 'Term 1 - 2026').slice(0, 50),
      assignedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function deleteTeacherCourseAssignment(assignmentId: string): Promise<void> {
  const path = `teacherCourseAssignments/${assignmentId}`;
  try {
    await deleteDoc(doc(db, 'teacherCourseAssignments', assignmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTeacherWithCourseBySuperAdmin(payload: {
  fullName: string;
  email: string;
  username: string;
  password: string;
  phone?: string;
  preferredLang: Lang;
  courseCode: string;
  courseTitle: string;
  academicTerm: string;
  customRoleName?: string;
}): Promise<{ uid: string; username: string; assignmentId: string }> {
  const created = await createUserAccountBySuperAdmin({
    displayName: payload.fullName,
    username: payload.username,
    email: payload.email,
    password: payload.password,
    phone: payload.phone || '',
    programTrack: 'Faculty & Instruction',
    preferredLang: payload.preferredLang,
    staffRole: 'staff',
    tuitionTotal: 0,
    tuitionCurrency: 'ETB',
  });

  if (payload.customRoleName?.trim()) {
    await updateAdminRole(created.uid, {
      email: created.email,
      role: 'staff',
      customRoleName: payload.customRoleName.trim(),
      username: created.username,
      displayName: payload.fullName,
    });
  }

  const assignmentId = await assignCourseToTeacher({
    teacherUserId: created.uid,
    teacherFullName: payload.fullName,
    courseCode: payload.courseCode,
    courseTitle: payload.courseTitle,
    academicTerm: payload.academicTerm,
  });

  return { uid: created.uid, username: created.username, assignmentId };
}

// --- Internal Communications & Official Letters (/internalCommunications/{commId}) ---
export type InternalMessageType = 'CHAT' | 'OFFICIAL_LETTER' | 'PAYMENT_ALARM';
export type CommSenderRole = StaffRole | 'system';

export interface InternalCommunicationRecord {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: CommSenderRole;
  recipientTarget: string;
  messageType: InternalMessageType;
  referenceNumber?: string;
  subject: string;
  bodyContent: string;
  attachmentName?: string;
  attachmentDataUrl?: string;
  isRead: boolean;
  sentAt?: Timestamp;
}

export async function listAccessibleCommunications(
  currentUid: string,
  staffRole: AdminAssignableRole | null
): Promise<InternalCommunicationRecord[]> {
  const path = 'internalCommunications';
  try {
    if (staffRole === 'superadmin' || staffRole === 'admin') {
      const snap = await getDocs(
        query(collection(db, path), orderBy('sentAt', 'desc'), limit(200))
      );
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<InternalCommunicationRecord, 'id'>),
      }));
    }

    const targets = ['ALL_USERS', currentUid];
    if (staffRole) {
      targets.push('ALL_ADMINS', 'ALL_STAFF', 'ALL_TEACHERS');
    }

    const [receivedSnap, sentSnap] = await Promise.all([
      getDocs(query(collection(db, path), where('recipientTarget', 'in', targets), limit(150))),
      getDocs(query(collection(db, path), where('senderId', '==', currentUid), limit(100))),
    ]);

    const merged = new Map<string, InternalCommunicationRecord>();
    for (const d of [...receivedSnap.docs, ...sentSnap.docs]) {
      merged.set(d.id, {
        id: d.id,
        ...(d.data() as Omit<InternalCommunicationRecord, 'id'>),
      });
    }
    return Array.from(merged.values()).sort(
      (a, b) => (b.sentAt?.toMillis?.() ?? 0) - (a.sentAt?.toMillis?.() ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function sendInternalCommunication(payload: {
  senderId: string;
  senderName: string;
  senderRole: CommSenderRole;
  recipientTarget: string;
  messageType: InternalMessageType;
  referenceNumber?: string;
  subject: string;
  bodyContent: string;
  attachmentName?: string;
  attachmentDataUrl?: string;
}): Promise<string> {
  const path = 'internalCommunications';
  try {
    const cleanDataUrl = (payload.attachmentDataUrl || '').trim();
    const safeDataUrl =
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(cleanDataUrl) &&
      cleanDataUrl.length <= 200000
        ? cleanDataUrl
        : '';

    const ref = await addDoc(collection(db, path), {
      senderId: payload.senderId.trim().slice(0, 128),
      senderName: payload.senderName.trim().slice(0, 120),
      senderRole: payload.senderRole,
      recipientTarget: payload.recipientTarget.trim().slice(0, 128),
      messageType: payload.messageType,
      referenceNumber: (payload.referenceNumber || '').trim().slice(0, 50),
      subject: payload.subject.trim().slice(0, 200),
      bodyContent: payload.bodyContent.trim().slice(0, 4000),
      attachmentName: (payload.attachmentName || '').trim().slice(0, 160),
      attachmentDataUrl: safeDataUrl,
      isRead: false,
      sentAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function markInternalCommunicationRead(commId: string, isRead = true): Promise<void> {
  const path = `internalCommunications/${commId}`;
  try {
    await updateDoc(doc(db, 'internalCommunications', commId), { isRead });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInternalCommunication(commId: string): Promise<void> {
  const path = `internalCommunications/${commId}`;
  try {
    await deleteDoc(doc(db, 'internalCommunications', commId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Graduation Certificates & Academic/Financial Clearance ---
export type ProgramCertLevel = 'Service' | 'Diploma' | 'Degree' | 'Masters';

export const PROGRAM_CERT_LEVELS: ProgramCertLevel[] = [
  'Service',
  'Diploma',
  'Degree',
  'Masters',
];

export function inferProgramCertLevel(programTrack: string): ProgramCertLevel {
  const t = (programTrack || '').toLowerCase();
  if (t.includes('master') || t.includes('mdiv') || t.includes('thm') || t.includes('post-graduate')) {
    return 'Masters';
  }
  if (t.includes('bachelor') || t.includes('bth') || t.includes('degree') || t.includes('undergraduate')) {
    return 'Degree';
  }
  if (t.includes('diploma')) {
    return 'Diploma';
  }
  return 'Service';
}

export interface CertificateTemplateRecord {
  programLevel: ProgramCertLevel;
  certificateTitle: string;
  bodyTextTemplate: string;
  uploadedTemplateDataUrl?: string;
  collegePresidentName: string;
  collegePresidentSignDataUrl?: string;
  registrarName: string;
  registrarSignDataUrl?: string;
  generalManagerName: string;
  generalManagerSignDataUrl?: string;
  officialSealDataUrl?: string;
  savedByUid: string;
  updatedAt?: Timestamp;
}

export function getDefaultCertificateTemplate(level: ProgramCertLevel): CertificateTemplateRecord {
  const titles: Record<ProgramCertLevel, string> = {
    Service: 'Certificate in Biblical & Ministry Service',
    Diploma: 'Diploma in Theology & Pastoral Ministry',
    Degree: 'Bachelor of Theology (BTh)',
    Masters: 'Master of Divinity / Master of Theology',
  };
  return {
    programLevel: level,
    certificateTitle: titles[level],
    bodyTextTemplate:
      'Be it known that {StudentName}, having faithfully fulfilled all academic requirements, Scripture study modules, and ministerial character standards of ISSACHOR BIBLE COLLEGE, is hereby conferred this {Title} on {Date}.',
    uploadedTemplateDataUrl: '',
    collegePresidentName: 'Rev. Dr. Bekana Debela Gemechu',
    collegePresidentSignDataUrl: '',
    registrarName: 'Office of the Academic Registrar',
    registrarSignDataUrl: '',
    generalManagerName: 'Executive General Manager',
    generalManagerSignDataUrl: '',
    officialSealDataUrl: '',
    savedByUid: 'system',
  };
}

export async function listCertificateTemplates(): Promise<CertificateTemplateRecord[]> {
  const path = 'certificateTemplates';
  try {
    const snap = await getDocs(query(collection(db, path), limit(10)));
    const map = new Map<ProgramCertLevel, CertificateTemplateRecord>();
    for (const lvl of PROGRAM_CERT_LEVELS) {
      map.set(lvl, getDefaultCertificateTemplate(lvl));
    }
    for (const d of snap.docs) {
      const data = d.data() as CertificateTemplateRecord;
      if (PROGRAM_CERT_LEVELS.includes(data.programLevel)) {
        map.set(data.programLevel, data);
      }
    }
    return PROGRAM_CERT_LEVELS.map((l) => map.get(l)!);
  } catch {
    return PROGRAM_CERT_LEVELS.map((l) => getDefaultCertificateTemplate(l));
  }
}

export async function getCertificateTemplate(level: ProgramCertLevel): Promise<CertificateTemplateRecord> {
  const path = `certificateTemplates/${level}`;
  try {
    const snap = await getDoc(doc(db, 'certificateTemplates', level));
    if (!snap.exists()) return getDefaultCertificateTemplate(level);
    return snap.data() as CertificateTemplateRecord;
  } catch {
    return getDefaultCertificateTemplate(level);
  }
}

export async function saveCertificateTemplate(
  adminUid: string,
  payload: Omit<CertificateTemplateRecord, 'savedByUid' | 'updatedAt'>
): Promise<void> {
  const path = `certificateTemplates/${payload.programLevel}`;
  try {
    await setDoc(doc(db, 'certificateTemplates', payload.programLevel), {
      programLevel: payload.programLevel,
      certificateTitle: payload.certificateTitle.trim().slice(0, 200),
      bodyTextTemplate: payload.bodyTextTemplate.trim().slice(0, 2000),
      uploadedTemplateDataUrl: (payload.uploadedTemplateDataUrl || '').slice(0, 220000),
      collegePresidentName: payload.collegePresidentName.trim().slice(0, 120),
      collegePresidentSignDataUrl: (payload.collegePresidentSignDataUrl || '').slice(0, 120000),
      registrarName: payload.registrarName.trim().slice(0, 120),
      registrarSignDataUrl: (payload.registrarSignDataUrl || '').slice(0, 120000),
      generalManagerName: payload.generalManagerName.trim().slice(0, 120),
      generalManagerSignDataUrl: (payload.generalManagerSignDataUrl || '').slice(0, 120000),
      officialSealDataUrl: (payload.officialSealDataUrl || '').slice(0, 160000),
      savedByUid: adminUid.trim().slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface GraduationRecord {
  studentUserId: string;
  studentFullName: string;
  studentIdCode: string;
  programLevel: ProgramCertLevel;
  isAcademicallyGraduated: boolean;
  totalTuitionRequired: number;
  totalAmountPaid: number;
  tuitionCurrency: CurrencyCode;
  paymentDueDateIso?: string;
  lastPaymentAlarmSentIso?: string;
  certificateSerialNumber: string;
  graduatedDateIso?: string;
  updatedAt?: Timestamp;
}

export async function fetchMyGraduationRecord(userId: string): Promise<GraduationRecord | null> {
  const path = `graduationRecords/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'graduationRecords', userId));
    return snap.exists() ? (snap.data() as GraduationRecord) : null;
  } catch {
    return null;
  }
}

export async function listAllGraduationRecordsAdmin(): Promise<GraduationRecord[]> {
  const path = 'graduationRecords';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    return snap.docs.map((d) => d.data() as GraduationRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function upsertGraduationRecordAdmin(
  payload: Omit<GraduationRecord, 'updatedAt'>
): Promise<void> {
  const path = `graduationRecords/${payload.studentUserId}`;
  try {
    await setDoc(doc(db, 'graduationRecords', payload.studentUserId), {
      studentUserId: payload.studentUserId.trim().slice(0, 128),
      studentFullName: payload.studentFullName.trim().slice(0, 120),
      studentIdCode: payload.studentIdCode.trim().slice(0, 40),
      programLevel: payload.programLevel,
      isAcademicallyGraduated: Boolean(payload.isAcademicallyGraduated),
      totalTuitionRequired: Math.max(0, Math.min(10000000, Number(payload.totalTuitionRequired) || 0)),
      totalAmountPaid: Math.max(0, Math.min(10000000, Number(payload.totalAmountPaid) || 0)),
      tuitionCurrency: payload.tuitionCurrency === 'USD' ? 'USD' : 'ETB',
      paymentDueDateIso: (payload.paymentDueDateIso || '').slice(0, 40),
      lastPaymentAlarmSentIso: (payload.lastPaymentAlarmSentIso || '').slice(0, 40),
      certificateSerialNumber: (payload.certificateSerialNumber || '').slice(0, 60),
      graduatedDateIso: (payload.graduatedDateIso || '').slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function mintCertificateSerialForStudent(
  userId: string,
  programLevel: ProgramCertLevel
): Promise<string> {
  const prefix = programLevel.slice(0, 3).toUpperCase();
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  const serial = `IBC-${prefix}-${year}-${rand}`;
  const path = `graduationRecords/${userId}`;
  try {
    await updateDoc(doc(db, 'graduationRecords', userId), {
      certificateSerialNumber: serial,
      updatedAt: serverTimestamp(),
    });
    return serial;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    return serial;
  }
}

export async function triggerPaymentReminderSweepAdmin(idToken: string): Promise<{
  checkedCount: number;
  alarmsSent: number;
  alarmedStudents: string[];
}> {
  const resp = await fetch('/api/finance/send-payment-alarms', {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const data = (await resp.json()) as {
    checkedCount?: number;
    alarmsSent?: number;
    alarmedStudents?: string[];
    error?: string;
  };
  if (!resp.ok) {
    throw new Error(data.error || 'Failed to run payment reminder sweep.');
  }
  return {
    checkedCount: data.checkedCount ?? 0,
    alarmsSent: data.alarmsSent ?? 0,
    alarmedStudents: Array.isArray(data.alarmedStudents) ? data.alarmedStudents : [],
  };
}

// --- Social Interactions on News Posts (/newsComments, /commentAdminMeta & /newsLikes) ---
export interface NewsCommentRecord {
  id: string;
  postId: string;
  authorUid: string;
  authorName: string;
  authorRole?: string;
  verifiedRealName?: string;
  identityProvider?: string;
  socialProfilePictureUrl?: string;
  countryName?: string;
  countryCode?: string;
  cityName?: string;
  isSuspectedAiOrBot?: boolean;
  aiConfidenceScore?: number;
  detectionReason?: string;
  body: string;
  isLockedImmutable?: boolean;
  isHiddenByAdmin?: boolean;
  createdAt?: Timestamp;
}

export interface CommentAdminMetaRecord {
  commentId: string;
  postId: string;
  authorUid: string;
  ipAddress: string;
  socialEmailOrId: string;
  typingDurationSeconds: number;
  createdAt?: Timestamp;
}

export async function listAllNewsComments(): Promise<NewsCommentRecord[]> {
  const path = 'newsComments';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(300)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NewsCommentRecord, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function listCommentAdminMetaAdmin(): Promise<Record<string, CommentAdminMetaRecord>> {
  const path = 'commentAdminMeta';
  try {
    const snap = await getDocs(query(collection(db, path), limit(300)));
    const map: Record<string, CommentAdminMetaRecord> = {};
    for (const d of snap.docs) {
      map[d.id] = d.data() as CommentAdminMetaRecord;
    }
    return map;
  } catch {
    return {};
  }
}

export async function addNewsComment(payload: {
  postId: string;
  authorUid: string;
  authorName: string;
  authorRole?: string;
  verifiedRealName: string;
  identityProvider: string;
  socialProfilePictureUrl: string;
  socialEmailOrId: string;
  typingDurationSeconds: number;
  idToken: string;
  body: string;
}): Promise<string> {
  const safePostId = payload.postId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'post';
  const cleanBody = payload.body.trim().slice(0, 2000);
  const safeTyping = Math.max(0, Math.min(36000, Number(payload.typingDurationSeconds) || 0));

  // Server-side IP geolocation + AI/Bot comment analysis
  let intel = {
    ipAddress: 'verified-session',
    countryName: 'Campus / Verified Network',
    countryCode: 'NET',
    cityName: 'Addis Ababa',
    isSuspectedAiOrBot: false,
    aiConfidenceScore: 5,
    detectionReason: `Natural human pacing (${safeTyping.toFixed(1)}s)`,
  };

  try {
    const resp = await fetch('/api/comments/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${payload.idToken}`,
      },
      body: JSON.stringify({
        commentText: cleanBody,
        typingDurationSeconds: safeTyping,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as Partial<typeof intel>;
      intel = {
        ipAddress: String(data.ipAddress || intel.ipAddress).slice(0, 45),
        countryName: String(data.countryName || intel.countryName).slice(0, 100),
        countryCode: String(data.countryCode || intel.countryCode).slice(0, 10),
        cityName: String(data.cityName || intel.cityName).slice(0, 100),
        isSuspectedAiOrBot: Boolean(data.isSuspectedAiOrBot),
        aiConfidenceScore: Math.max(0, Math.min(100, Math.round(Number(data.aiConfidenceScore ?? 5)))),
        detectionReason: String(data.detectionReason || intel.detectionReason).slice(0, 200),
      };
    }
  } catch {
    // retain safe fallback telemetry if analysis service temporarily unreachable
  }

  const commentRef = doc(collection(db, 'newsComments'));
  const commentId = commentRef.id;
  const path = `newsComments/${commentId}`;

  try {
    const safePhoto = /^https?:\/\//i.test(payload.socialProfilePictureUrl || '')
      ? payload.socialProfilePictureUrl.trim().slice(0, 300)
      : '';

    await setDoc(commentRef, {
      postId: safePostId,
      authorUid: payload.authorUid.trim().slice(0, 128),
      authorName: payload.authorName.trim().slice(0, 120) || 'Campus Member',
      authorRole: (payload.authorRole || 'Student').trim().slice(0, 60),
      verifiedRealName: payload.verifiedRealName.trim().slice(0, 150) || payload.authorName.trim().slice(0, 120),
      identityProvider: (payload.identityProvider || 'Verified Student/Staff').trim().slice(0, 50),
      socialProfilePictureUrl: safePhoto,
      countryName: intel.countryName,
      countryCode: intel.countryCode,
      cityName: intel.cityName,
      isSuspectedAiOrBot: intel.isSuspectedAiOrBot,
      aiConfidenceScore: intel.aiConfidenceScore,
      detectionReason: intel.detectionReason,
      body: cleanBody,
      isLockedImmutable: true,
      isHiddenByAdmin: false,
      createdAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'commentAdminMeta', commentId), {
      commentId,
      postId: safePostId,
      authorUid: payload.authorUid.trim().slice(0, 128),
      ipAddress: intel.ipAddress,
      socialEmailOrId: (payload.socialEmailOrId || '').trim().slice(0, 200),
      typingDurationSeconds: safeTyping,
      createdAt: serverTimestamp(),
    }).catch(() => undefined);

    return commentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function toggleHideNewsCommentAdmin(
  commentId: string,
  nextHidden: boolean
): Promise<void> {
  const path = `newsComments/${commentId}`;
  try {
    await updateDoc(doc(db, 'newsComments', commentId), {
      isHiddenByAdmin: Boolean(nextHidden),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNewsComment(commentId: string): Promise<void> {
  const path = `newsComments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'newsComments', commentId));
    await deleteDoc(doc(db, 'commentAdminMeta', commentId)).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface NewsLikeRecord {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  createdAt?: Timestamp;
}

export async function listAllNewsLikes(): Promise<NewsLikeRecord[]> {
  const path = 'newsLikes';
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NewsLikeRecord, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function toggleNewsLike(
  postId: string,
  userId: string,
  userName: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const safePostId = postId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'post';
  const likeId = `${safePostId}__${userId}`;
  const path = `newsLikes/${likeId}`;
  try {
    const ref = doc(db, 'newsLikes', likeId);
    if (currentlyLiked) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      postId: safePostId,
      userId: userId.trim().slice(0, 128),
      userName: userName.trim().slice(0, 120) || 'Reader',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return currentlyLiked;
  }
}

// --- End-to-End Student Course Scores & Gradebook (/studentGrades/{gradeId}) ---
export type LetterGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D' | 'F';
export type GradeStatus = 'in_progress' | 'passed' | 'needs_retake';

export interface StudentGradeRecord {
  id: string;
  studentUid: string;
  studentName: string;
  studentIdCode: string;
  programTrack: string;
  courseCode: string;
  courseTitle: string;
  academicTerm: string;
  attendanceScore: number;
  assignmentScore: number;
  midtermScore: number;
  finalExamScore: number;
  totalScore: number;
  letterGrade: LetterGrade;
  gpaPoints: number;
  status: GradeStatus;
  remarks?: string;
  gradedByUid: string;
  gradedByName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function computeGradeMetrics(
  attendanceScore: number,
  assignmentScore: number,
  midtermScore: number,
  finalExamScore: number
): {
  attendance: number;
  assignment: number;
  midterm: number;
  finalExam: number;
  totalScore: number;
  letterGrade: LetterGrade;
  gpaPoints: number;
  status: GradeStatus;
} {
  const attendance = Math.max(0, Math.min(10, Number(attendanceScore) || 0));
  const assignment = Math.max(0, Math.min(20, Number(assignmentScore) || 0));
  const midterm = Math.max(0, Math.min(30, Number(midtermScore) || 0));
  const finalExam = Math.max(0, Math.min(40, Number(finalExamScore) || 0));
  const totalScore = Math.round((attendance + assignment + midterm + finalExam) * 10) / 10;

  let letterGrade: LetterGrade = 'F';
  let gpaPoints = 0;
  if (totalScore >= 95) {
    letterGrade = 'A+';
    gpaPoints = 4.0;
  } else if (totalScore >= 90) {
    letterGrade = 'A';
    gpaPoints = 4.0;
  } else if (totalScore >= 85) {
    letterGrade = 'A-';
    gpaPoints = 3.7;
  } else if (totalScore >= 80) {
    letterGrade = 'B+';
    gpaPoints = 3.3;
  } else if (totalScore >= 75) {
    letterGrade = 'B';
    gpaPoints = 3.0;
  } else if (totalScore >= 70) {
    letterGrade = 'B-';
    gpaPoints = 2.7;
  } else if (totalScore >= 65) {
    letterGrade = 'C+';
    gpaPoints = 2.3;
  } else if (totalScore >= 60) {
    letterGrade = 'C';
    gpaPoints = 2.0;
  } else if (totalScore >= 55) {
    letterGrade = 'C-';
    gpaPoints = 1.7;
  } else if (totalScore >= 50) {
    letterGrade = 'D';
    gpaPoints = 1.0;
  }

  const status: GradeStatus =
    finalExam === 0 && totalScore < 50
      ? 'in_progress'
      : totalScore >= 50
      ? 'passed'
      : 'needs_retake';

  return { attendance, assignment, midterm, finalExam, totalScore, letterGrade, gpaPoints, status };
}

export async function listMyStudentGrades(studentUid: string): Promise<StudentGradeRecord[]> {
  const path = 'studentGrades';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('studentUid', '==', studentUid), limit(150))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<StudentGradeRecord, 'id'>) }))
      .sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function listAllStudentGradesAdmin(): Promise<StudentGradeRecord[]> {
  const path = 'studentGrades';
  try {
    const snap = await getDocs(query(collection(db, path), limit(400)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<StudentGradeRecord, 'id'>) }))
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function upsertStudentGradeAdmin(payload: {
  gradeId?: string;
  studentUid: string;
  studentName: string;
  studentIdCode: string;
  programTrack: string;
  courseCode: string;
  courseTitle: string;
  academicTerm: string;
  attendanceScore: number;
  assignmentScore: number;
  midtermScore: number;
  finalExamScore: number;
  statusOverride?: GradeStatus;
  remarks?: string;
  gradedByUid: string;
  gradedByName: string;
}): Promise<string> {
  const cleanCode = sanitizeCourseId(payload.courseCode.toUpperCase());
  const docId = (payload.gradeId || `${payload.studentUid}_${cleanCode}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `studentGrades/${docId}`;
  try {
    const metrics = computeGradeMetrics(
      payload.attendanceScore,
      payload.assignmentScore,
      payload.midtermScore,
      payload.finalExamScore
    );
    const ref = doc(db, 'studentGrades', docId);
    const existingSnap = await getDoc(ref);
    const baseData = {
      studentUid: payload.studentUid.trim().slice(0, 128),
      studentName: payload.studentName.trim().slice(0, 120),
      studentIdCode: payload.studentIdCode.trim().slice(0, 40) || 'IBC',
      programTrack: payload.programTrack.trim().slice(0, 120) || 'General Track',
      courseCode: payload.courseCode.trim().toUpperCase().slice(0, 40),
      courseTitle: payload.courseTitle.trim().slice(0, 160),
      academicTerm: payload.academicTerm.trim().slice(0, 60) || '2026 Academic Year',
      attendanceScore: metrics.attendance,
      assignmentScore: metrics.assignment,
      midtermScore: metrics.midterm,
      finalExamScore: metrics.finalExam,
      totalScore: metrics.totalScore,
      letterGrade: metrics.letterGrade,
      gpaPoints: metrics.gpaPoints,
      status: payload.statusOverride || metrics.status,
      remarks: (payload.remarks || '').trim().slice(0, 400),
      gradedByUid: payload.gradedByUid.trim().slice(0, 128),
      gradedByName: payload.gradedByName.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return docId;
  }
}

export async function deleteStudentGradeAdmin(gradeId: string): Promise<void> {
  const path = `studentGrades/${gradeId}`;
  try {
    await deleteDoc(doc(db, 'studentGrades', gradeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// HYBRID LEARNING SYSTEM: IN-CLASS, E-LEARNING & HYBRID COURSES + ATTENDANCE
// ============================================================================

export type LearningMode = 'InClass' | 'ELearning' | 'Hybrid';
export type HybridProgramLevel = 'Service' | 'Diploma' | 'Degree' | 'Masters';

export interface HybridCourseRecord {
  id: string;
  courseCode: string;
  title: string;
  programLevel: HybridProgramLevel;
  academicTerm: string;
  deliveryMode: LearningMode;
  assignedTeacherUserId: string;
  assignedTeacherName: string;
  campusRoomNumber: string;
  inClassScheduleDays: string;
  liveStreamUrl: string;
  nextLiveSessionIso?: string;
  updatedByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StudentCourseEnrollmentRecord {
  id: string;
  studentUserId: string;
  studentFullName: string;
  studentIdCode: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  programLevel: HybridProgramLevel;
  studentStudyMode: LearningMode;
  inClassDaysPresent: number;
  inClassDaysAbsent: number;
  onlineLiveSessionsAttended: number;
  quizOrClassworkScore: number;
  assignmentOrPracticumScore: number;
  finalExamGrade: number;
  isPassed: boolean;
  isGradeLockedByTeacher: boolean;
  enrolledAt?: Timestamp;
  updatedAt?: Timestamp;
}

function sanitizeHttpUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, 500);
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`.slice(0, 500);
  return '';
}

export async function listHybridCourses(): Promise<HybridCourseRecord[]> {
  const path = 'hybridCourses';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<HybridCourseRecord, 'id'>) }))
      .sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function upsertHybridCourseAdmin(payload: {
  courseId?: string;
  courseCode: string;
  title: string;
  programLevel: HybridProgramLevel;
  academicTerm: string;
  deliveryMode: LearningMode;
  assignedTeacherUserId: string;
  assignedTeacherName: string;
  campusRoomNumber: string;
  inClassScheduleDays: string;
  liveStreamUrl: string;
  nextLiveSessionIso?: string;
  updatedByUid: string;
}): Promise<string> {
  const cleanCode = payload.courseCode.trim().toUpperCase().slice(0, 40);
  const docId = (payload.courseId || sanitizeCourseId(cleanCode) || `course_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128);
  const path = `hybridCourses/${docId}`;
  try {
    const ref = doc(db, 'hybridCourses', docId);
    const existing = await getDoc(ref);
    const body = {
      courseCode: cleanCode,
      title: payload.title.trim().slice(0, 150),
      programLevel: payload.programLevel,
      academicTerm: payload.academicTerm.trim().slice(0, 50) || 'Term 1 - 2026',
      deliveryMode: payload.deliveryMode,
      assignedTeacherUserId: payload.assignedTeacherUserId.trim().slice(0, 128),
      assignedTeacherName: payload.assignedTeacherName.trim().slice(0, 150),
      campusRoomNumber: payload.campusRoomNumber.trim().slice(0, 100),
      inClassScheduleDays: payload.inClassScheduleDays.trim().slice(0, 100),
      liveStreamUrl: sanitizeHttpUrl(payload.liveStreamUrl),
      nextLiveSessionIso: (payload.nextLiveSessionIso || '').trim().slice(0, 50),
      updatedByUid: payload.updatedByUid.trim().slice(0, 128),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, body);
    } else {
      await setDoc(ref, { ...body, createdAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return docId;
  }
}

export async function updateHybridCourseSchedule(
  courseId: string,
  payload: {
    campusRoomNumber: string;
    inClassScheduleDays: string;
    liveStreamUrl?: string;
    deliveryMode?: LearningMode;
    nextLiveSessionIso?: string;
    updatedByUid: string;
  }
): Promise<void> {
  const path = `hybridCourses/${courseId}`;
  try {
    const patch: Record<string, unknown> = {
      campusRoomNumber: payload.campusRoomNumber.trim().slice(0, 100),
      inClassScheduleDays: payload.inClassScheduleDays.trim().slice(0, 100),
      updatedByUid: payload.updatedByUid.trim().slice(0, 128),
      updatedAt: serverTimestamp(),
    };
    if (payload.liveStreamUrl !== undefined) {
      patch.liveStreamUrl = sanitizeHttpUrl(payload.liveStreamUrl);
    }
    if (payload.deliveryMode !== undefined) {
      patch.deliveryMode = payload.deliveryMode;
    }
    if (payload.nextLiveSessionIso !== undefined) {
      patch.nextLiveSessionIso = payload.nextLiveSessionIso.trim().slice(0, 50);
    }
    await updateDoc(doc(db, 'hybridCourses', courseId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHybridCourseAdmin(courseId: string): Promise<void> {
  const path = `hybridCourses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'hybridCourses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listMyCourseEnrollments(
  studentUserId: string
): Promise<StudentCourseEnrollmentRecord[]> {
  const path = 'courseEnrollments';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('studentUserId', '==', studentUserId), limit(150))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<StudentCourseEnrollmentRecord, 'id'>) }))
      .sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function listAllCourseEnrollmentsAdmin(
  courseId?: string
): Promise<StudentCourseEnrollmentRecord[]> {
  const path = 'courseEnrollments';
  try {
    const q = courseId
      ? query(collection(db, path), where('courseId', '==', courseId), limit(250))
      : query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<StudentCourseEnrollmentRecord, 'id'>) }))
      .sort((a, b) => a.studentFullName.localeCompare(b.studentFullName));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function enrollStudentInHybridCourse(payload: {
  studentUserId: string;
  studentFullName: string;
  studentIdCode: string;
  course: HybridCourseRecord;
  studentStudyMode: LearningMode;
}): Promise<string> {
  const uid = payload.studentUserId.trim().slice(0, 128);
  const courseId = payload.course.id.trim().slice(0, 128);
  const docId = `${uid}__${courseId}`;
  const path = `courseEnrollments/${docId}`;
  try {
    const ref = doc(db, 'courseEnrollments', docId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        studentStudyMode: payload.studentStudyMode,
        updatedAt: serverTimestamp(),
      });
      return docId;
    }
    await setDoc(ref, {
      studentUserId: uid,
      studentFullName: payload.studentFullName.trim().slice(0, 150) || 'IBC Student',
      studentIdCode: payload.studentIdCode.trim().slice(0, 40) || 'IBC',
      courseId,
      courseCode: payload.course.courseCode.trim().slice(0, 40),
      courseTitle: payload.course.title.trim().slice(0, 150),
      programLevel: payload.course.programLevel,
      studentStudyMode: payload.studentStudyMode,
      inClassDaysPresent: 0,
      inClassDaysAbsent: 0,
      onlineLiveSessionsAttended: 0,
      quizOrClassworkScore: 0,
      assignmentOrPracticumScore: 0,
      finalExamGrade: 0,
      isPassed: false,
      isGradeLockedByTeacher: false,
      enrolledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return docId;
  }
}

export async function updateEnrollmentStudyMode(
  enrollmentId: string,
  studentStudyMode: LearningMode
): Promise<void> {
  const path = `courseEnrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'courseEnrollments', enrollmentId), {
      studentStudyMode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markInClassAttendance(
  enrollmentId: string,
  isPresent: boolean
): Promise<void> {
  const path = `courseEnrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'courseEnrollments', enrollmentId), {
      ...(isPresent
        ? { inClassDaysPresent: increment(1) }
        : { inClassDaysAbsent: increment(1) }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logStudentJoinOnlineLive(enrollmentId: string): Promise<void> {
  const path = `courseEnrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'courseEnrollments', enrollmentId), {
      onlineLiveSessionsAttended: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateHybridEnrollmentGrade(payload: {
  enrollmentId: string;
  quizOrClassworkScore: number;
  assignmentOrPracticumScore: number;
  finalExamGrade: number;
  isGradeLockedByTeacher: boolean;
}): Promise<void> {
  const path = `courseEnrollments/${payload.enrollmentId}`;
  try {
    const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(Number(n || 0) * 10) / 10));
    const quiz = clamp(payload.quizOrClassworkScore);
    const assignment = clamp(payload.assignmentOrPracticumScore);
    const finalExam = clamp(payload.finalExamGrade);
    const isPassed = finalExam >= 60;
    await updateDoc(doc(db, 'courseEnrollments', payload.enrollmentId), {
      quizOrClassworkScore: quiz,
      assignmentOrPracticumScore: assignment,
      finalExamGrade: finalExam,
      isPassed,
      isGradeLockedByTeacher: Boolean(payload.isGradeLockedByTeacher),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}



