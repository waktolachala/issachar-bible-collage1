import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  FileBadge2,
  FileCheck2,
  FileText,
  GraduationCap,
  KeyRound,
  Layers,
  LayoutDashboard,
  Library,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Radio,
  Search,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ALL_COURSES,
  COUNTRY_CODES,
  DEFAULT_ANNOUNCEMENTS,
  IBC_CONTACT,
  PROGRAMS_OVERVIEW,
  formatIntlPhone,
  parsePhoneWithCode,
  type Lang,
  type ViewId,
} from '../data/ibcData';
import { HANDBOOK_CHAPTERS } from '../data/handbookData';
import { sendPasswordReset } from '../lib/firebase';
import { IbcLogo } from './IbcLogo';
import { MessageLinks, WhatsAppIcon } from './MessageLinks';
import { AuthPanel } from './AuthPanel';
import { CampusCommHubPanel } from './CampusCommHubPanel';
import { StudentCertificateView } from './CertificatesPanel';
import { CollegeChatHub } from './CollegeChatHub';
import { PendingApprovalView } from './PendingApprovalView';
import { AdminPaymentsPanel, StudentPaymentsPanel } from './PaymentsSection';
import {
  RegistrationDocumentModal,
  type PreviewableDocument,
} from './RegistrationDocumentModal';
import { StudentScholarshipsPanel } from './ScholarshipsPanel';
import { StudentScoresPanel } from './StudentScoresPanel';
import { StudentLookupPanel } from './StudentLookupPanel';
import { HybridLearningPanel } from './HybridLearningPanel';
import {
  adminUpdateUserRecord,
  buildApplicationFeeLinks,
  createAnnouncementAdmin,
  deleteAnnouncementAdmin,
  deleteApplicationAdmin,
  fetchAdminDirectory,
  fetchAllApplicationsAdmin,
  fetchAllPaymentsAdmin,
  fetchAllUsersAdmin,
  fetchMyScholarships,
  fetchMyStudentRegistration,
  getEffectiveApprovalStatus,
  listStudentRegistrations,
  listTeacherCourseAssignments,
  updateApplicationAdmin,
  updateUserProfileData,
  type AdminAssignableRole,
  type AdminDirectoryRecord,
  type AnnouncementCategory,
  type AnnouncementRecord,
  type ApplicationRecord,
  type ApplicationStatus,
  type ApprovalStatus,
  type CourseProgressRecord,
  type CourseStatus,
  type CurrencyCode,
  type DeviceSecurityRecord,
  type PaymentRecord,
  type QuizResultRecord,
  type ScholarshipRequestRecord,
  type StudentRegistrationDossier,
  type TeacherCourseAssignmentRecord,
  type UserProfileRecord,
} from '../lib/ibcService';
import type {
  ActiveAudioCallState,
  LiveCommPacket,
  OnlineStaffMember,
} from '../hooks/useCampusCommHub';

type DashTab =
  | 'overview'
  | 'courses'
  | 'scores'
  | 'handbook'
  | 'chat'
  | 'inbox'
  | 'payments'
  | 'scholarships'
  | 'certificate'
  | 'applications'
  | 'profile'
  | 'admin_apps'
  | 'admin_users'
  | 'admin_hybrid'
  | 'admin_scores'
  | 'admin_payments'
  | 'admin_announcements';

interface DashboardViewProps {
  user: User | null;
  authReady: boolean;
  workspaceLoading?: boolean;
  isAdmin: boolean;
  staffRole?: AdminAssignableRole | null;
  profile: UserProfileRecord | null;
  courseProgress: CourseProgressRecord[];
  completedChapters: Record<string, boolean>;
  quizResults: QuizResultRecord[];
  myApplications: ApplicationRecord[];
  payments: PaymentRecord[];
  announcements: AnnouncementRecord[];
  lang: Lang;
  requestedTab?: string;
  requestedChatChannel?: 'ai' | 'teachers' | 'admin';
  authInitialTab?: 'login' | 'register';
  authDefaultProgram?: string;
  authDefaultStudyMode?: string;
  registrationOpen?: boolean;
  intakeLabel?: string;
  wsConnected?: boolean;
  onlineStaff?: OnlineStaffMember[];
  lastLiveComm?: LiveCommPacket | null;
  activeCall?: ActiveAudioCallState | null;
  onStartAudioCall?: (targetUserId: string, targetName: string) => Promise<void>;
  onBroadcastCommunication?: (payload: {
    commId: string;
    recipientTarget: string;
    messageType: string;
    referenceNumber?: string;
    subject: string;
    bodyContent: string;
  }) => void;
  onSecurityStrike?: (record: DeviceSecurityRecord) => void;
  onOpenLive?: () => void;
  onLangChange: (lang: Lang) => void;
  onSignIn: () => Promise<void>;
  onAuthComplete: (message: string) => Promise<void>;
  onRegistrationStateChange?: (active: boolean) => void;
  onRefreshAuthAndProfile: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onNavigate: (view: ViewId, tab?: string) => void;
  onOpenApply: (program?: string, studyMode?: string) => void;
  onUpdateCourse: (course: {
    courseCode: string;
    courseTitle: string;
    program: string;
    status: CourseStatus;
    percentComplete: number;
    notes?: string;
  }) => Promise<void>;
  onRemoveCourse: (courseCode: string) => Promise<void>;
  onToggleChapter: (chapterId: string, title: string, nextCompleted: boolean) => Promise<void>;
  onProfileUpdated: () => Promise<void>;
  onPaymentsChanged: () => Promise<void>;
  onAnnouncementsChanged: () => Promise<void>;
}

const STATUS_LABEL: Record<ApplicationStatus, { text: string; color: string }> = {
  submitted: { text: 'Submitted', color: 'text-[#7a1c4b]' },
  under_review: { text: 'Under Review', color: 'text-[#c98f06]' },
  admitted: { text: 'Admitted', color: 'text-[#2e7d32]' },
  waitlisted: { text: 'Waitlisted', color: 'text-[#5f4b54]' },
};

export function DashboardView({
  user,
  authReady,
  workspaceLoading = false,
  isAdmin,
  staffRole = null,
  profile,
  courseProgress,
  completedChapters,
  quizResults,
  myApplications,
  payments,
  announcements,
  lang,
  requestedTab,
  requestedChatChannel = 'ai',
  authInitialTab = 'login',
  authDefaultProgram,
  authDefaultStudyMode,
  registrationOpen = true,
  intakeLabel = '2026–2027 Academic Intake Open',
  wsConnected = false,
  onlineStaff = [],
  lastLiveComm = null,
  activeCall = null,
  onStartAudioCall,
  onBroadcastCommunication,
  onSecurityStrike,
  onOpenLive,
  onLangChange,
  onSignIn,
  onAuthComplete,
  onRegistrationStateChange,
  onRefreshAuthAndProfile,
  onSignOut,
  onNavigate,
  onOpenApply,
  onUpdateCourse,
  onRemoveCourse,
  onToggleChapter,
  onProfileUpdated,
  onPaymentsChanged,
  onAnnouncementsChanged,
}: DashboardViewProps) {
  const [tab, setTab] = useState<DashTab>('overview');
  const [toast, setToast] = useState('');
  const [myScholarships, setMyScholarships] = useState<ScholarshipRequestRecord[]>([]);
  const [assignedCourses, setAssignedCourses] = useState<TeacherCourseAssignmentRecord[]>([]);
  const [registrationDossier, setRegistrationDossier] = useState<StudentRegistrationDossier | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewableDocument | null>(null);

  // Profile form state
  const [profName, setProfName] = useState('');
  const [profPhoneCode, setProfPhoneCode] = useState('+251');
  const [profPhone, setProfPhone] = useState('');
  const [profTrack, setProfTrack] = useState('');
  const [profLang, setProfLang] = useState<Lang>(lang);
  const [profBio, setProfBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  // Admin state
  const [adminApps, setAdminApps] = useState<ApplicationRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfileRecord[]>([]);
  const [adminPayments, setAdminPayments] = useState<PaymentRecord[]>([]);
  const [adminRegistrations, setAdminRegistrations] = useState<StudentRegistrationDossier[]>([]);
  const [adminDirectory, setAdminDirectory] = useState<AdminDirectoryRecord[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [appFilter, setAppFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<'all' | ApprovalStatus>('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnBody, setNewAnnBody] = useState('');
  const [newAnnCat, setNewAnnCat] = useState<AnnouncementCategory>('academic');
  const [creatingAnn, setCreatingAnn] = useState(false);

  useEffect(() => {
    if (profile) {
      const parsed = parsePhoneWithCode(profile.phone || '');
      setProfName(profile.displayName || '');
      setProfPhoneCode(parsed.code);
      setProfPhone(parsed.local);
      setProfTrack(profile.programTrack || PROGRAMS_OVERVIEW[0].name);
      setProfLang(profile.preferredLang || lang);
      setProfBio(profile.bio || '');
    }
  }, [profile, lang]);

  useEffect(() => {
    if (!isAdmin || !user) return;
    let active = true;
    setAdminLoading(true);
    Promise.all([
      fetchAllApplicationsAdmin().catch(() => []),
      fetchAllUsersAdmin().catch(() => []),
      fetchAllPaymentsAdmin().catch(() => []),
      listStudentRegistrations().catch(() => []),
      fetchAdminDirectory().catch(() => []),
    ])
      .then(([apps, users, payRows, regs, adminsDir]) => {
        if (!active) return;
        setAdminApps(apps);
        setAdminUsers(users);
        setAdminPayments(payRows);
        setAdminRegistrations(regs);
        setAdminDirectory(adminsDir);
      })
      .catch((err) => {
        console.error('Admin data load error:', err);
      })
      .finally(() => {
        if (active) setAdminLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, user, myApplications.length]);

  useEffect(() => {
    if (
      requestedTab &&
      ([
        'overview',
        'courses',
        'scores',
        'handbook',
        'chat',
        'inbox',
        'payments',
        'scholarships',
        'certificate',
        'applications',
        'profile',
        'admin_hybrid',
        'admin_scores',
        'admin_users',
        'admin_payments',
        'admin_apps',
        'admin_announcements',
      ] as string[]).includes(requestedTab)
    ) {
      setTab(requestedTab as DashTab);
    }
  }, [requestedTab]);

  useEffect(() => {
    if (!user) {
      setMyScholarships([]);
      setAssignedCourses([]);
      setRegistrationDossier(null);
      return;
    }
    const approved = isAdmin || getEffectiveApprovalStatus(profile, isAdmin) === 'approved';
    if (!approved) return;
    fetchMyScholarships(user.uid)
      .then(setMyScholarships)
      .catch(() => setMyScholarships([]));
    listTeacherCourseAssignments()
      .then(setAssignedCourses)
      .catch(() => setAssignedCourses([]));
    fetchMyStudentRegistration(user.uid)
      .then(setRegistrationDossier)
      .catch(() => setRegistrationDossier(null));
  }, [user, isAdmin, profile]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const completedChaptersCount = useMemo(
    () => HANDBOOK_CHAPTERS.filter((c) => completedChapters[c.id]).length,
    [completedChapters]
  );

  const avgCourseCompletion = useMemo(() => {
    if (courseProgress.length === 0) return 0;
    const sum = courseProgress.reduce((acc, c) => acc + c.percentComplete, 0);
    return Math.round(sum / courseProgress.length);
  }, [courseProgress]);

  const bestQuiz = useMemo(() => {
    if (quizResults.length === 0) return null;
    return quizResults.reduce((best, cur) =>
      cur.score / cur.total > best.score / best.total ? cur : best
    );
  }, [quizResults]);

  const tuitionCurrency: CurrencyCode = profile?.tuitionCurrency === 'USD' ? 'USD' : 'ETB';
  const tuitionTotal = Number(profile?.tuitionTotal ?? 0);
  const studentPaymentSummary = useMemo(() => {
    let verifiedPaid = 0;
    let pendingCount = 0;
    for (const p of payments) {
      if (p.status === 'verified' && p.currency === tuitionCurrency) {
        verifiedPaid += Number(p.amount) || 0;
      } else if (p.status === 'pending') {
        pendingCount += 1;
      }
    }
    const balance = Math.max(0, tuitionTotal - verifiedPaid);
    return { verifiedPaid, pendingCount, balance };
  }, [payments, tuitionCurrency, tuitionTotal]);

  const filteredAdminApps = useMemo(() => {
    if (appFilter === 'all') return adminApps;
    return adminApps.filter((a) => a.status === appFilter);
  }, [adminApps, appFilter]);

  const pendingApprovalsCount = useMemo(
    () => adminUsers.filter((u) => getEffectiveApprovalStatus(u, u.role === 'admin') === 'pending').length,
    [adminUsers]
  );

  const filteredAdminUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const sorted = [...adminUsers].sort((a, b) => {
      const sa = getEffectiveApprovalStatus(a, a.role === 'admin');
      const sb = getEffectiveApprovalStatus(b, b.role === 'admin');
      const order: Record<ApprovalStatus, number> = { pending: 0, rejected: 1, approved: 2 };
      return order[sa] - order[sb];
    });
    return sorted.filter((u) => {
      if (userFilter !== 'all' && getEffectiveApprovalStatus(u, u.role === 'admin') !== userFilter) {
        return false;
      }
      if (!q) return true;
      const fields = [u.studentIdCode, u.userId, u.email, u.phone, u.displayName, u.username];
      if (fields.some((f) => (f || '').toLowerCase().includes(q))) return true;
      if (qDigits.length >= 3 && u.phone && u.phone.replace(/\D/g, '').includes(qDigits)) {
        return true;
      }
      return false;
    });
  }, [adminUsers, userFilter, userSearchQuery]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="h-40 bg-white border border-[#e6d5de] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPanel
        lang={lang}
        initialTab={authInitialTab}
        defaultProgram={authDefaultProgram}
        defaultStudyMode={authDefaultStudyMode}
        onGoogleSignIn={onSignIn}
        onAuthComplete={onAuthComplete}
        onRegistrationStateChange={onRegistrationStateChange}
        onOpenCPanel={() => onNavigate('cpanel')}
        registrationOpen={registrationOpen}
        intakeLabel={intakeLabel}
        onSecurityStrike={onSecurityStrike}
      />
    );
  }

  if (workspaceLoading && !profile) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="h-48 bg-white border border-[#e6d5de] rounded-xl animate-pulse" />
      </div>
    );
  }

  const effectiveApproval = getEffectiveApprovalStatus(profile, isAdmin);
  if (!isAdmin && effectiveApproval !== 'approved') {
    return (
      <PendingApprovalView
        user={user}
        profile={profile}
        status={effectiveApproval}
        onRefreshStatus={onRefreshAuthAndProfile}
        onSignOut={onSignOut}
      />
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfileData(user.uid, {
        displayName: profName || user.displayName || 'IBC Student',
        preferredLang: profLang,
        programTrack: profTrack || PROGRAMS_OVERVIEW[0].name,
        phone: formatIntlPhone(profPhoneCode, profPhone),
        bio: profBio,
      });
      onLangChange(profLang);
      await onProfileUpdated();
      showToast('Profile updated.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnBody.trim()) return;
    setCreatingAnn(true);
    try {
      await createAnnouncementAdmin(user.uid, {
        title: newAnnTitle,
        body: newAnnBody,
        category: newAnnCat,
      });
      setNewAnnTitle('');
      setNewAnnBody('');
      await onAnnouncementsChanged();
      showToast('Announcement published.');
    } finally {
      setCreatingAnn(false);
    }
  };

  const handleSendPasswordReset = async () => {
    const email = user.email || profile?.email;
    if (!email) return;
    setSendingReset(true);
    try {
      await sendPasswordReset(email);
      showToast('Password reset link sent to your email.');
    } catch {
      showToast('Could not send reset email right now.');
    } finally {
      setSendingReset(false);
    }
  };

  const navStudent: { id: DashTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Portal Home', icon: LayoutDashboard },
    { id: 'courses', label: 'My Courses', icon: GraduationCap },
    { id: 'scores', label: 'Scores & Grades', icon: Award },
    { id: 'handbook', label: 'Handbook & Quizzes', icon: BookOpen },
    { id: 'inbox', label: 'Letters & Inbox', icon: Mail },
    { id: 'chat', label: 'Chat: AI · Teachers · Admin', icon: MessageSquare },
    { id: 'payments', label: 'My Payments', icon: CreditCard },
    { id: 'scholarships', label: 'Scholarships & Aid', icon: Award },
    { id: 'certificate', label: 'My Certificate', icon: GraduationCap },
    { id: 'applications', label: 'My Applications', icon: FileCheck2 },
    { id: 'profile', label: 'Portal Profile', icon: UserIcon },
  ];

  const navAdmin: { id: DashTab; label: string; icon: typeof ShieldCheck }[] = [
    { id: 'admin_hybrid', label: 'Hybrid Roll Call & Rooms', icon: Layers },
    { id: 'admin_scores', label: 'Student Scores', icon: Award },
    { id: 'admin_users', label: 'Approvals & Users', icon: Users },
    { id: 'admin_payments', label: 'Payments', icon: Wallet },
    { id: 'admin_apps', label: 'Review Applications', icon: ClipboardCheck },
    { id: 'admin_announcements', label: 'Announcements', icon: Bell },
  ];

  const combinedAnnouncements =
    announcements.length > 0
      ? announcements.map((a) => ({
          id: a.id,
          title: a.title,
          body: a.body,
          category: a.category,
          dateLabel: a.createdAt?.toDate ? a.createdAt.toDate().toLocaleDateString() : 'Campus Update',
        }))
      : DEFAULT_ANNOUNCEMENTS;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
      {/* Contextual Top Header */}
      <div className="print:hidden pb-6 mb-7 border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7a1c4b] mb-1">
            {isAdmin ? 'Administrator & Student Console' : 'Student Portal'} ·{' '}
            <span className="tabular-nums">{profile?.studentIdCode || 'IBC'}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#521031]">
            Welcome, {profile?.displayName || user.displayName || 'Student'}
          </h1>
          <p className="text-xs text-[#5f4b54] mt-1">
            {profile?.programTrack || 'Certificate in Biblical & Ministry Training'}
            {profile?.username ? ` · @${profile.username}` : ''} · {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {toast && (
            <span className="text-xs font-bold text-[#2e7d32]">{toast}</span>
          )}
          {onOpenLive && (
            <button
              type="button"
              onClick={onOpenLive}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-bold text-[#521031] hover:border-[#7a1c4b] cursor-pointer whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5 text-[#b91c1c]" />
              Live
            </button>
          )}
          {(isAdmin || staffRole) && (
            <button
              type="button"
              onClick={() => onNavigate('cpanel')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin CPanel
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenApply()}
            className="px-4 py-2 rounded-md bg-[#f4b41a] text-[#2a1f24] text-xs font-bold hover:bg-[#e0a20f] cursor-pointer whitespace-nowrap"
          >
            New Application
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-semibold text-[#5f4b54] hover:text-[#521031] hover:border-[#7a1c4b] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid lg:grid-cols-12 gap-8 items-start print:block">
        {/* Sidebar Navigation (240–260px) */}
        <aside className="print:hidden lg:col-span-3 bg-white border border-[#e6d5de] rounded-xl p-3 space-y-5">
          <div>
            <p className="px-3 mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5f4b54]">
              Student Workspace
            </p>
            <div className="space-y-0.5">
              {navStudent.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7a1c4b] text-white'
                        : 'text-[#2a1f24] hover:bg-[#f6eef2]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isAdmin && (
            <div className="pt-4 border-t border-[#e6d5de]">
              <p className="px-3 mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2e7d32] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Administration
              </p>
              <div className="space-y-0.5">
                {navAdmin.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2e7d32] text-white'
                          : 'text-[#2a1f24] hover:bg-[#f6eef2]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Links Box */}
          <div className="pt-4 border-t border-[#e6d5de] px-2 space-y-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5f4b54]">
              Quick Links
            </p>
            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="w-full text-left text-xs font-semibold text-[#7a1c4b] hover:underline flex items-center justify-between cursor-pointer"
            >
              <span>Course Catalog</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('classroom')}
              className="w-full text-left text-xs font-semibold text-[#7a1c4b] hover:underline flex items-center justify-between cursor-pointer"
            >
              <span>15-Ch. Handbook LMS</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="w-full text-left text-xs font-semibold text-[#7a1c4b] hover:underline flex items-center justify-between cursor-pointer"
            >
              <span>Digital Library</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <div className="pt-2 border-t border-[#f1e6ec] text-[11px] text-[#5f4b54] space-y-1.5">
              <a href={IBC_CONTACT.phone1Href} className="flex items-center gap-1.5 hover:text-[#521031] tabular-nums">
                <Phone className="w-3 h-3 text-[#7a1c4b] shrink-0" />
                {IBC_CONTACT.phone1}
              </a>
              <a href={`mailto:${IBC_CONTACT.email}`} className="flex items-center gap-1.5 hover:text-[#521031] truncate">
                <Mail className="w-3 h-3 text-[#7a1c4b] shrink-0" />
                <span className="truncate">{IBC_CONTACT.email}</span>
              </a>
              <MessageLinks size="sm" className="pt-1" />
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <section className="lg:col-span-9 space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#5f4b54]">Saved Courses</p>
                  <p className="font-mono text-3xl font-semibold text-[#521031] tabular-nums mt-1">
                    {courseProgress.length}
                  </p>
                  <p className="text-xs text-[#2e7d32] mt-1 tabular-nums">
                    Avg. {avgCourseCompletion}% complete
                  </p>
                </div>
                <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#5f4b54]">Handbook Chapters</p>
                  <p className="font-mono text-3xl font-semibold text-[#521031] tabular-nums mt-1">
                    {completedChaptersCount}/{HANDBOOK_CHAPTERS.length}
                  </p>
                  <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
                    {Math.round((completedChaptersCount / HANDBOOK_CHAPTERS.length) * 100)}% read
                  </p>
                </div>
                <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#5f4b54]">Best Quiz Score</p>
                  <p className="font-mono text-3xl font-semibold text-[#521031] tabular-nums mt-1">
                    {bestQuiz ? `${bestQuiz.score}/${bestQuiz.total}` : '—'}
                  </p>
                  <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
                    {quizResults.length} {quizResults.length === 1 ? 'attempt' : 'attempts'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('payments')}
                  className="bg-white border border-[#e6d5de] hover:border-[#7a1c4b] transition-colors rounded-xl p-5 text-left cursor-pointer"
                >
                  <p className="text-xs font-medium text-[#5f4b54]">Tuition Paid</p>
                  <p className="font-mono text-2xl font-semibold text-[#2e7d32] tabular-nums mt-1">
                    {studentPaymentSummary.verifiedPaid.toLocaleString()} {tuitionCurrency}
                  </p>
                  <p className="text-xs text-[#7a1c4b] mt-1 tabular-nums">
                    {tuitionTotal > 0
                      ? `Balance: ${studentPaymentSummary.balance.toLocaleString()} ${tuitionCurrency}`
                      : studentPaymentSummary.pendingCount > 0
                      ? `${studentPaymentSummary.pendingCount} pending review`
                      : `${payments.length} payment records →`}
                  </p>
                </button>
              </div>

              {/* Active Dashboard Profile & Digital Campus ID Card */}
              <DigitalIdCard
                name={profile?.displayName || user.displayName || 'IBC Member'}
                email={user.email || ''}
                username={profile?.username || registrationDossier?.username}
                photoURL={user.photoURL || profile?.photoURL}
                idCode={profile?.studentIdCode || 'IBC-MEMBER'}
                role={
                  isAdmin
                    ? 'Administrator & Faculty'
                    : registrationDossier?.applicantRole || 'Approved Student'
                }
                track={profile?.programTrack || 'Certificate in Biblical & Ministry Training'}
                phone={profile?.phone || ''}
                lang={profile?.preferredLang || lang}
                dossier={registrationDossier}
                onPreviewDoc={(doc) => setPreviewDoc(doc)}
              />

              {(isAdmin || staffRole) && (
                <div className="bg-white border border-[#e6d5de] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase text-[#2e7d32] mb-1">
                      {staffRole === 'superadmin'
                        ? 'Super Admin'
                        : staffRole === 'admin'
                        ? 'General Admin'
                        : staffRole === 'staff'
                        ? 'Faculty / Teacher'
                        : staffRole === 'cashier'
                        ? 'Finance Cashier'
                        : 'Admin'}{' '}
                      Summary &amp; Full Dashboard Access
                    </p>
                    <p className="text-sm text-[#2a1f24] tabular-nums">
                      <strong>{pendingApprovalsCount}</strong> pending approval ·{' '}
                      <strong>{adminUsers.length}</strong> total accounts ·{' '}
                      <strong>{adminPayments.filter((p) => p.status === 'pending').length}</strong> payments to verify ·{' '}
                      <strong>{adminApps.filter((a) => a.status === 'submitted').length}</strong> new applications
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('profile')}
                      className="px-3.5 py-2 rounded-md border border-[#e6d5de] text-xs font-bold text-[#521031] hover:bg-[#f6eef2] cursor-pointer"
                    >
                      Portal Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('admin_scores')}
                      className="px-3.5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                    >
                      Student Scores
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('admin_users')}
                      className="px-3.5 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] cursor-pointer"
                    >
                      Approvals &amp; Users
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('cpanel')}
                      className="px-3.5 py-2 rounded-md bg-[#521031] text-white text-xs font-bold hover:bg-[#7a1c4b] cursor-pointer"
                    >
                      Open CPanel →
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="grid sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('programs')}
                  className="bg-white border border-[#e6d5de] rounded-xl p-5 text-left hover:border-[#7a1c4b] transition-colors cursor-pointer"
                >
                  <GraduationCap className="w-5 h-5 text-[#7a1c4b] mb-3" />
                  <p className="font-bold text-sm text-[#2a1f24]">Browse Catalog</p>
                  <p className="text-xs text-[#5f4b54] mt-1">Search {ALL_COURSES.length} courses across 9 programs and save them.</p>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('classroom')}
                  className="bg-white border border-[#e6d5de] rounded-xl p-5 text-left hover:border-[#7a1c4b] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-5 h-5 text-[#2e7d32] mb-3" />
                  <p className="font-bold text-sm text-[#2a1f24]">Continue Handbook</p>
                  <p className="text-xs text-[#5f4b54] mt-1">Read Chapters 1–15, Appendices, and take the quiz.</p>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="bg-white border border-[#e6d5de] rounded-xl p-5 text-left hover:border-[#7a1c4b] transition-colors cursor-pointer"
                >
                  <Library className="w-5 h-5 text-[#c98f06] mb-3" />
                  <p className="font-bold text-sm text-[#2a1f24]">Digital Library</p>
                  <p className="text-xs text-[#5f4b54] mt-1">Reference syllabi, rubrics, and doctrinal guides.</p>
                </button>
              </div>

              {/* Campus Announcements */}
              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
                  <h2 className="font-sans font-bold text-sm text-[#521031]">Campus Announcements</h2>
                  <span className="font-mono text-xs text-[#5f4b54] tabular-nums">
                    {combinedAnnouncements.length} updates
                  </span>
                </div>
                <div className="divide-y divide-[#f1e6ec]">
                  {combinedAnnouncements.map((ann) => (
                    <div key={ann.id} className="p-5">
                      <p className="font-mono text-[11px] uppercase font-semibold text-[#2e7d32] mb-1">
                        {ann.category} · {ann.dateLabel}
                      </p>
                      <h3 className="font-sans font-bold text-sm text-[#2a1f24] mb-1">
                        {ann.title}
                      </h3>
                      <p className="text-xs text-[#5f4b54] leading-relaxed">{ann.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* MY COURSES */}
          {tab === 'courses' && (
            <div className="space-y-6">
              <HybridLearningPanel
                mode="student"
                currentUserUid={user.uid}
                currentUserName={profile?.displayName || user.displayName || 'IBC Student'}
                studentIdCode={profile?.studentIdCode || 'IBC'}
                isApprovedStudent={isAdmin || getEffectiveApprovalStatus(profile, isAdmin) === 'approved'}
                showToast={showToast}
              />

              {assignedCourses.length > 0 && (
                <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                  <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de]">
                    <h2 className="font-sans font-bold text-sm text-[#521031]">
                      Official Assigned Faculty Courses ({assignedCourses.length})
                    </h2>
                    <p className="text-xs text-[#5f4b54]">
                      Course codes and assigned instructors unlocked exclusively for approved portal accounts.
                    </p>
                  </div>
                  <div className="divide-y divide-[#f1e6ec]">
                    {assignedCourses.map((ac) => (
                      <div key={ac.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-mono font-bold text-[#7a1c4b] mr-2">{ac.courseCode}</span>
                          <span className="font-bold text-[#2a1f24]">{ac.courseTitle}</span>
                          <p className="text-[#5f4b54] mt-0.5">
                            Instructor: {ac.teacherFullName} · {ac.academicTerm}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-sans font-bold text-sm text-[#521031]">My Saved &amp; Enrolled Courses</h2>
                    <p className="text-xs text-[#5f4b54]">Update status, progress percentage, and personal study notes.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('programs')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Courses
                  </button>
                </div>

                {courseProgress.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-sm font-semibold text-[#521031] mb-2">No courses saved yet</p>
                    <p className="text-xs text-[#5f4b54] mb-5">
                      Browse Certificate, Diploma, Bachelor, or Master’s programs and click “Save Course”.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('programs')}
                      className="px-4 py-2 rounded-md bg-[#f4b41a] text-[#2a1f24] text-xs font-bold cursor-pointer"
                    >
                      Open Course Catalog
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#f1e6ec]">
                    {courseProgress.map((cp) => (
                      <CourseProgressRow
                        key={cp.courseCode}
                        cp={cp}
                        onUpdate={async (next) => {
                          await onUpdateCourse(next);
                          showToast(`${cp.courseCode} updated.`);
                        }}
                        onRemove={async () => {
                          await onRemoveCourse(cp.courseCode);
                          showToast(`Removed ${cp.courseCode}.`);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* HANDBOOK & QUIZZES */}
          {tab === 'handbook' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
                  <h2 className="font-sans font-bold text-sm text-[#521031]">
                    15-Chapter Curriculum Handbook Progress
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('classroom')}
                    className="text-xs font-bold text-[#7a1c4b] hover:underline cursor-pointer"
                  >
                    Open Reader →
                  </button>
                </div>
                <div className="divide-y divide-[#f1e6ec]">
                  {HANDBOOK_CHAPTERS.map((ch) => {
                    const done = Boolean(completedChapters[ch.id]);
                    return (
                      <label
                        key={ch.id}
                        className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#fcf8fa] cursor-pointer text-sm"
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() =>
                              onToggleChapter(ch.id, `Ch. ${ch.num}: ${ch.title}`, !done)
                            }
                            className="accent-[#2e7d32] w-4 h-4"
                          />
                          <span className="font-mono text-xs text-[#7a1c4b] tabular-nums">
                            {ch.num}
                          </span>
                          <span className={done ? 'text-[#2e7d32] font-medium' : 'text-[#2a1f24]'}>
                            {ch.title}
                          </span>
                        </span>
                        <span className="text-xs text-[#5f4b54]">
                          {done ? 'Completed' : 'Pending'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de]">
                  <h2 className="font-sans font-bold text-sm text-[#521031]">Quiz Attempt History</h2>
                </div>
                {quizResults.length === 0 ? (
                  <p className="p-6 text-xs text-[#5f4b54]">
                    No quiz attempts recorded yet. Open the Online Classroom and complete the Self-Check Quiz.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#e6d5de] uppercase text-[#5f4b54]">
                        <th className="py-2.5 px-5 font-semibold">Module</th>
                        <th className="py-2.5 px-5 font-semibold">Score</th>
                        <th className="py-2.5 px-5 font-semibold text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1e6ec]">
                      {quizResults.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3 px-5 font-medium text-[#2a1f24]">{r.quizId}</td>
                          <td className="py-3 px-5 font-mono font-semibold text-[#2e7d32] tabular-nums">
                            {r.score} / {r.total} ({Math.round((r.score / r.total) * 100)}%)
                          </td>
                          <td className="py-3 px-5 text-right text-[#5f4b54] tabular-nums">
                            {r.createdAt?.toDate ? r.createdAt.toDate().toLocaleDateString() : 'Just now'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* LETTERS & INBOX */}
          {tab === 'inbox' && (
            <CampusCommHubPanel
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Student'}
              staffRole={staffRole}
              wsConnected={wsConnected}
              onlineStaff={onlineStaff}
              lastLiveComm={lastLiveComm}
              activeCall={activeCall}
              onStartAudioCall={onStartAudioCall}
              onBroadcastCommunication={onBroadcastCommunication || (() => undefined)}
              showToast={showToast}
            />
          )}

          {/* MY SCORES & GRADES (END-TO-END) */}
          {tab === 'scores' && (
            <StudentScoresPanel
              mode="student"
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Student'}
              studentProfile={profile}
              quizResults={quizResults}
              showToast={showToast}
            />
          )}

          {/* UNIFIED CHAT: AI, TEACHERS & ADMIN */}
          {tab === 'chat' && (
            <CollegeChatHub
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Student'}
              staffRole={staffRole}
              studentProfile={profile}
              usersDirectory={isAdmin ? adminUsers : []}
              adminsDirectory={isAdmin ? adminDirectory : []}
              initialChannel={requestedChatChannel}
              wsConnected={wsConnected}
              onlineStaff={onlineStaff}
              lastLiveComm={lastLiveComm}
              activeCall={activeCall}
              onStartAudioCall={onStartAudioCall}
              onBroadcastCommunication={onBroadcastCommunication}
              showToast={showToast}
            />
          )}

          {/* MY PAYMENTS */}
          {tab === 'payments' && profile && (
            <StudentPaymentsPanel
              userId={user.uid}
              profile={profile}
              payments={payments}
              onPaymentsChanged={onPaymentsChanged}
              showToast={showToast}
            />
          )}

          {/* SCHOLARSHIPS & TUITION AID */}
          {tab === 'scholarships' && profile && (
            <StudentScholarshipsPanel
              userId={user.uid}
              profile={profile}
              scholarships={myScholarships}
              onChanged={async () => {
                const updated = await fetchMyScholarships(user.uid);
                setMyScholarships(updated);
              }}
              showToast={showToast}
            />
          )}

          {/* MY CERTIFICATE */}
          {tab === 'certificate' && (
            <StudentCertificateView
              user={user}
              profile={profile}
              payments={payments}
              onOpenPayments={() => setTab('payments')}
            />
          )}

          {/* MY APPLICATIONS */}
          {tab === 'applications' && (
            <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
              <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between gap-3">
                <h2 className="font-sans font-bold text-sm text-[#521031]">My Admission Applications</h2>
                <button
                  type="button"
                  onClick={() => onOpenApply()}
                  className="px-3.5 py-1.5 rounded-md bg-[#f4b41a] text-[#2a1f24] text-xs font-bold cursor-pointer"
                >
                  Apply Now
                </button>
              </div>
              {myApplications.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#5f4b54]">
                  You have not submitted an admission application yet.
                </div>
              ) : (
                <div className="divide-y divide-[#f1e6ec]">
                  {myApplications.map((app) => {
                    const feeLinks = buildApplicationFeeLinks({
                      applicationId: app.id,
                      fullName: app.fullName,
                      applicationCategory: app.applicationCategory,
                      program: app.program,
                      whatsapp: app.whatsapp || app.phone,
                      email: app.email,
                    });
                    return (
                      <div key={app.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-start gap-3.5 min-w-0 flex-1">
                            {app.idPhotoDataUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewDoc({
                                    title: `${app.fullName} — ID Portrait Photo`,
                                    fileName: `${app.id}-id-photo.jpg`,
                                    dataUrl: app.idPhotoDataUrl!,
                                    mimeType: 'image/jpeg',
                                  })
                                }
                                className="shrink-0 w-[56px] h-[72px] rounded border border-[#d6c2cb] overflow-hidden bg-[#fcf8fa] hover:border-[#7a1c4b] cursor-pointer"
                              >
                                <img
                                  src={app.idPhotoDataUrl}
                                  alt={`${app.fullName} ID`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            )}
                            <div className="min-w-0">
                              <p className={`font-mono text-xs font-bold uppercase ${STATUS_LABEL[app.status].color}`}>
                                {STATUS_LABEL[app.status].text} · {app.applicationCategory || 'Admission'} · {app.preferredLang}
                              </p>
                              <h3 className="font-sans font-bold text-base text-[#2a1f24] mt-0.5">
                                {app.program}
                              </h3>
                              <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
                                Applicant: {app.fullName} · WhatsApp/Phone: {app.whatsapp || app.phone}
                                {app.idNumber ? ` · ID: ${app.idNumber}` : ''}
                              </p>
                              {app.feeNotificationChannel && (
                                <p className="text-xs text-[#5f4b54] mt-0.5 tabular-nums">
                                  Fee Notification: {app.feeNotificationChannel}
                                  {app.paymentTransactionReference ? ` · Ref: ${app.paymentTransactionReference}` : ''}
                                </p>
                              )}
                              {app.adminNote && (
                                <p className="mt-2 text-xs text-[#2a1f24] bg-[#fcf8fa] border border-[#e6d5de] rounded-md px-3 py-2">
                                  <strong>Admissions Office:</strong> {app.adminNote}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-[#5f4b54] tabular-nums">
                            {app.createdAt?.toDate ? app.createdAt.toDate().toLocaleDateString() : 'Submitted'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setTab('payments')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#f4b41a] text-[#2a1f24] text-xs font-bold hover:brightness-95 cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Pay Registration Fee via Link
                          </button>
                          {feeLinks.whatsappNotifyUrl && (
                            <a
                              href={feeLinks.whatsappNotifyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#25D366] text-white text-xs font-bold hover:brightness-95"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                              WhatsApp Fee Link
                            </a>
                          )}
                          {feeLinks.mailtoNotifyUrl && (
                            <a
                              href={feeLinks.mailtoNotifyUrl}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#521031] text-white text-xs font-bold hover:bg-[#7a1c4b]"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              Email Fee Link
                            </a>
                          )}
                          {app.idScanDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  title: `${app.fullName} — Passport / National ID`,
                                  fileName: app.idScanName || 'id-document',
                                  dataUrl: app.idScanDataUrl!,
                                  mimeType: app.idScanType,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              My ID Scan
                            </button>
                          )}
                          {app.cvDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  title: `${app.fullName} — CV / Resume`,
                                  fileName: app.cvName || 'cv-document',
                                  dataUrl: app.cvDataUrl!,
                                  mimeType: app.cvType,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              My CV
                            </button>
                          )}
                          {app.transcriptDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  title: `${app.fullName} — Academic Transcript`,
                                  fileName: app.transcriptName || 'transcript-document',
                                  dataUrl: app.transcriptDataUrl!,
                                  mimeType: app.transcriptType,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                            >
                              <GraduationCap className="w-3.5 h-3.5" />
                              My Transcript
                            </button>
                          )}
                          {app.supportiveLetterDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  title: `${app.fullName} — Supportive / Recommendation Letter`,
                                  fileName: app.supportiveLetterName || 'supportive-letter',
                                  dataUrl: app.supportiveLetterDataUrl!,
                                  mimeType: app.supportiveLetterType,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                            >
                              <FileBadge2 className="w-3.5 h-3.5 text-[#7a1c4b]" />
                              My Supportive Letter
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MY PROFILE */}
          {tab === 'profile' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#e6d5de] rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 mb-5 border-b border-[#f1e6ec]">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7a1c4b] mb-1">
                      Portal Account Details
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#521031]">
                      {profile?.displayName || user.displayName || 'IBC Member'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={sendingReset}
                    onClick={handleSendPasswordReset}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-xs font-bold text-[#521031] hover:border-[#7a1c4b] disabled:opacity-50 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#7a1c4b]" />
                    {sendingReset ? 'Sending...' : 'Send Password Reset Email'}
                  </button>
                </div>

                <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                    <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Student ID</dt>
                    <dd className="font-mono font-bold text-[#521031] tabular-nums mt-0.5">
                      {profile?.studentIdCode || '—'}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                    <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Username</dt>
                    <dd className="font-mono font-bold text-[#521031] mt-0.5">
                      {profile?.username ? `@${profile.username}` : 'Not set'}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                    <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Approval Status</dt>
                    <dd className="font-bold text-[#2e7d32] mt-0.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isAdmin ? 'Admin (Approved)' : 'Approved'}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                    <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Email</dt>
                    <dd className="font-medium text-[#2a1f24] mt-0.5 break-all">
                      {user.email}
                      <span className={`ml-1.5 text-[10px] font-bold ${user.emailVerified ? 'text-[#2e7d32]' : 'text-[#c98f06]'}`}>
                        {user.emailVerified ? '(Verified)' : '(Unverified)'}
                      </span>
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                    <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Tuition Total</dt>
                    <dd className="font-mono font-bold text-[#521031] tabular-nums mt-0.5">
                      {tuitionTotal.toLocaleString()} {tuitionCurrency}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                    <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Verified Paid / Balance</dt>
                    <dd className="font-mono font-bold text-[#2e7d32] tabular-nums mt-0.5">
                      {studentPaymentSummary.verifiedPaid.toLocaleString()} /{' '}
                      <span className="text-[#7a1c4b]">
                        {studentPaymentSummary.balance.toLocaleString()} {tuitionCurrency}
                      </span>
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('payments')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    View All Payments ({payments.length})
                  </button>
                </div>
              </div>

              {registrationDossier && (
                <div className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#f1e6ec]">
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2e7d32]">
                        Verified Registration Dossier
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#521031]">
                        Identity, Academic &amp; Fee Verification Summary
                      </h3>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded border font-mono text-[11px] font-bold uppercase ${
                        registrationDossier.isRegistrationFeePaidAndVerified
                          ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#2e7d32]'
                          : 'border-[#fde68a] bg-[#fffbeb] text-[#c98f06]'
                      }`}
                    >
                      {registrationDossier.isRegistrationFeePaidAndVerified
                        ? 'Registration Fee Verified'
                        : 'Pending Fee Sync'}
                    </span>
                  </div>

                  <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                    <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                      <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Applicant Role &amp; Mode</dt>
                      <dd className="font-bold text-[#2a1f24] mt-0.5">
                        {registrationDossier.applicantRole || 'Student'} · {registrationDossier.studyMode}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                      <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Age &amp; Gender</dt>
                      <dd className="font-bold text-[#2a1f24] mt-0.5 tabular-nums">
                        {typeof registrationDossier.age === 'number' ? `${registrationDossier.age} yrs` : '—'}
                        {registrationDossier.gender ? ` · ${registrationDossier.gender}` : ''}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                      <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">
                        {registrationDossier.idDocumentType || 'Passport / National ID'}
                      </dt>
                      <dd className="font-mono font-bold text-[#521031] tabular-nums mt-0.5">
                        {registrationDossier.idNumber || '—'}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                      <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">WhatsApp &amp; Nationality</dt>
                      <dd className="font-medium text-[#2a1f24] mt-0.5 tabular-nums">
                        {registrationDossier.whatsapp || '—'} · {registrationDossier.nationality}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                      <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Emergency Contact</dt>
                      <dd className="font-medium text-[#2a1f24] mt-0.5 tabular-nums">
                        {registrationDossier.emergencyContactFullName || '—'}
                        {registrationDossier.emergencyContactPhone
                          ? ` · ${registrationDossier.emergencyContactPhone}`
                          : ''}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#f1e6ec]">
                      <dt className="text-[10px] uppercase tracking-wider text-[#5f4b54]">Fee Bank &amp; Reference</dt>
                      <dd className="font-mono font-bold text-[#7a1c4b] mt-0.5 tabular-nums">
                        {registrationDossier.bankNameUsed || '—'}{' '}
                        {registrationDossier.paymentTransactionReference
                          ? `(${registrationDossier.paymentTransactionReference})`
                          : ''}
                      </dd>
                    </div>
                  </dl>

                  {(registrationDossier.idScanDataUrl ||
                    registrationDossier.transcriptDataUrl ||
                    registrationDossier.cvDataUrl ||
                    registrationDossier.supportiveLetterDataUrl ||
                    registrationDossier.feeReceiptDataUrl) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {registrationDossier.idScanDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: `My ${registrationDossier.idDocumentType || 'ID / Passport'}`,
                              fileName: registrationDossier.idScanName || 'id-scan',
                              dataUrl: registrationDossier.idScanDataUrl || '',
                              mimeType: registrationDossier.idScanType,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#7a1c4b]" />
                          View ID / Passport
                        </button>
                      )}
                      {registrationDossier.transcriptDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: 'My Grade 1–10 Transcript',
                              fileName: registrationDossier.transcriptName || 'transcript',
                              dataUrl: registrationDossier.transcriptDataUrl || '',
                              mimeType: registrationDossier.transcriptType,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#7a1c4b]" />
                          View Grade 1–10 Transcript
                        </button>
                      )}
                      {registrationDossier.cvDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: 'My CV / Resume',
                              fileName: registrationDossier.cvName || 'cv-resume',
                              dataUrl: registrationDossier.cvDataUrl || '',
                              mimeType: registrationDossier.cvType,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#7a1c4b]" />
                          View CV
                        </button>
                      )}
                      {registrationDossier.supportiveLetterDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: 'My Supportive Letter',
                              fileName: registrationDossier.supportiveLetterName || 'supportive-letter',
                              dataUrl: registrationDossier.supportiveLetterDataUrl || '',
                              mimeType: registrationDossier.supportiveLetterType,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#7a1c4b]" />
                          View Supportive Letter
                        </button>
                      )}
                      {registrationDossier.feeReceiptDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: 'My Registration Fee Receipt',
                              fileName: registrationDossier.feeReceiptName || 'fee-receipt',
                              dataUrl: registrationDossier.feeReceiptDataUrl || '',
                              mimeType: registrationDossier.feeReceiptType,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#fde68a] bg-[#fffbeb] text-xs font-bold text-[#78350f] hover:border-[#c98f06] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#c98f06]" />
                          View Fee Receipt
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="bg-white border border-[#e6d5de] rounded-xl p-6 sm:p-8">
                <div className="pb-5 mb-6 border-b border-[#e6d5de]">
                  <h2 className="font-display text-2xl font-bold text-[#521031]">Edit Profile Information</h2>
                  <p className="text-xs text-[#5f4b54] mt-1">
                    Keep your contact phone, language, and academic track up to date.
                  </p>
                </div>
                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
              <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Phone / WhatsApp (International Code)
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={profPhoneCode}
                        onChange={(e) => setProfPhoneCode(e.target.value)}
                        aria-label="Country dialing code"
                        className="w-28 shrink-0 px-2 py-2 border border-[#e6d5de] rounded-md text-xs font-semibold tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        value={profPhone}
                        onChange={(e) => setProfPhone(e.target.value)}
                        placeholder="956 572 400"
                        className="flex-1 px-3 py-2 border border-[#e6d5de] rounded-md text-sm tabular-nums focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Preferred Language</label>
                    <select
                      value={profLang}
                      onChange={(e) => setProfLang(e.target.value as Lang)}
                      className="w-full px-3 py-2 border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                    >
                      <option value="en">English</option>
                      <option value="am">አማርኛ (Amharic)</option>
                      <option value="om">Afaan Oromoo</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Academic Track</label>
                  <select
                    value={profTrack}
                    onChange={(e) => setProfTrack(e.target.value)}
                    className="w-full px-3 py-2 border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                  >
                    <option value="Administration & Faculty">Administration &amp; Faculty</option>
                    {PROGRAMS_OVERVIEW.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2a1f24] mb-1">Ministry / Study Bio</label>
                  <textarea
                    rows={3}
                    value={profBio}
                    onChange={(e) => setProfBio(e.target.value)}
                    placeholder="Local church, calling, or theological study goals..."
                    className="w-full px-3 py-2 border border-[#e6d5de] rounded-md text-sm focus:outline-none focus:border-[#7a1c4b]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-sm font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
                </form>
              </div>
            </div>
          )}

          {/* ADMIN: APPLICATIONS */}
          {isAdmin && tab === 'admin_apps' && (
            <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
              <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-sans font-bold text-sm text-[#521031]">
                  Admin · Admissions Review ({filteredAdminApps.length})
                </h2>
                <select
                  value={appFilter}
                  onChange={(e) => setAppFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#e6d5de] rounded-md"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="admitted">Admitted</option>
                  <option value="waitlisted">Waitlisted</option>
                </select>
              </div>
              {adminLoading ? (
                <p className="p-8 text-xs text-[#5f4b54]">Loading applications...</p>
              ) : filteredAdminApps.length === 0 ? (
                <p className="p-8 text-xs text-[#5f4b54]">No applications match this filter.</p>
              ) : (
                <div className="divide-y divide-[#f1e6ec]">
                  {filteredAdminApps.map((app) => (
                    <AdminApplicationRow
                      key={app.id}
                      app={app}
                      onPreviewDoc={(doc) => setPreviewDoc(doc)}
                      onSave={async (status, adminNote, program) => {
                        await updateApplicationAdmin(app.id, { status, adminNote, program });
                        setAdminApps((prev) =>
                          prev.map((a) => (a.id === app.id ? { ...a, status, adminNote, program } : a))
                        );
                        showToast(`Updated ${app.fullName}.`);
                      }}
                      onDelete={async () => {
                        await deleteApplicationAdmin(app.id);
                        setAdminApps((prev) => prev.filter((a) => a.id !== app.id));
                        showToast('Application deleted.');
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADMIN: APPROVALS & USERS DIRECTORY */}
          {isAdmin && tab === 'admin_users' && (
            <div className="space-y-6">
              <StudentLookupPanel
                users={adminUsers}
                registrations={adminRegistrations}
                payments={adminPayments}
                applications={adminApps}
                onPreviewDoc={(doc) => setPreviewDoc(doc)}
                showToast={showToast}
              />

              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-sans font-bold text-sm text-[#521031]">
                      Admin · Account Approvals &amp; Users ({filteredAdminUsers.length})
                    </h2>
                    <p className="text-xs text-[#5f4b54]">
                      Approve registered users or search by ID number, phone, or email to view profiles and payment links.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[190px]">
                      <Search className="w-3.5 h-3.5 text-[#7a1c4b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={userSearchQuery}
                        onChange={(e) => setUserSearchQuery(e.target.value)}
                        placeholder="Search ID, phone, or email..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#e6d5de] rounded-md focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['all', 'pending', 'approved', 'rejected'] as const).map((statusKey) => (
                        <button
                          key={statusKey}
                          type="button"
                          onClick={() => setUserFilter(statusKey)}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold capitalize cursor-pointer border ${
                            userFilter === statusKey
                              ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                              : 'bg-white text-[#521031] border-[#e6d5de] hover:bg-[#fcf8fa]'
                          }`}
                        >
                          {statusKey}
                          {statusKey === 'pending' && pendingApprovalsCount > 0
                            ? ` (${pendingApprovalsCount})`
                            : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                {adminLoading ? (
                  <p className="p-8 text-xs text-[#5f4b54]">Loading user accounts...</p>
                ) : filteredAdminUsers.length === 0 ? (
                  <p className="p-8 text-xs text-[#5f4b54]">No accounts match this filter.</p>
                ) : (
                  <div className="divide-y divide-[#f1e6ec]">
                    {filteredAdminUsers.map((u) => (
                      <AdminUserApprovalRow
                        key={u.userId}
                        record={u}
                        onSave={async (updates) => {
                          await adminUpdateUserRecord(u.userId, updates);
                          setAdminUsers((prev) =>
                            prev.map((x) => (x.userId === u.userId ? { ...x, ...updates } : x))
                          );
                          showToast(`Updated ${u.displayName}.`);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ADMIN: PAYMENTS */}
          {isAdmin && tab === 'admin_payments' && (
            <div className="space-y-6">
              <StudentLookupPanel
                users={adminUsers}
                registrations={adminRegistrations}
                payments={adminPayments}
                applications={adminApps}
                title="Search Student Payments & Payment Links"
                subtitle="Search by Student ID, Passport/National ID, Phone, or Email to inspect payments and copy or send each student's payment link."
                onPreviewDoc={(doc) => setPreviewDoc(doc)}
                showToast={showToast}
              />
              <AdminPaymentsPanel
                users={adminUsers}
                payments={adminPayments}
                readOnly={staffRole === 'staff'}
                onPaymentsChanged={async () => {
                  const updated = await fetchAllPaymentsAdmin();
                  setAdminPayments(updated);
                  await onPaymentsChanged();
                }}
                showToast={showToast}
              />
            </div>
          )}

          {/* ADMIN: HYBRID CLASSES, ROOM SCHEDULES & ATTENDANCE */}
          {isAdmin && tab === 'admin_hybrid' && (
            <HybridLearningPanel
              mode="teacher"
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Instructor'}
              isGeneralAdmin={staffRole === 'superadmin' || staffRole === 'admin'}
              studentsDirectory={adminUsers}
              showToast={showToast}
            />
          )}

          {/* ADMIN: STUDENT SCORES & GRADEBOOK (END-TO-END) */}
          {isAdmin && tab === 'admin_scores' && (
            <StudentScoresPanel
              mode="admin"
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Instructor'}
              studentsDirectory={adminUsers}
              showToast={showToast}
            />
          )}

          {/* ADMIN: ANNOUNCEMENTS */}
          {isAdmin && tab === 'admin_announcements' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#e6d5de] rounded-xl p-6">
                <h2 className="font-display text-xl font-bold text-[#521031] mb-4">
                  Publish Campus Announcement
                </h2>
                <form onSubmit={handleCreateAnnouncement} className="space-y-3">
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newAnnTitle}
                      onChange={(e) => setNewAnnTitle(e.target.value)}
                      placeholder="Announcement title"
                      className="sm:col-span-2 px-3 py-2 border border-[#e6d5de] rounded-md text-sm"
                    />
                    <select
                      value={newAnnCat}
                      onChange={(e) => setNewAnnCat(e.target.value as AnnouncementCategory)}
                      className="px-3 py-2 border border-[#e6d5de] rounded-md text-sm"
                    >
                      <option value="academic">Academic</option>
                      <option value="admissions">Admissions</option>
                      <option value="chapel">Chapel &amp; Formation</option>
                      <option value="general">General</option>
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={newAnnBody}
                    onChange={(e) => setNewAnnBody(e.target.value)}
                    placeholder="Write the notice visible across student dashboards..."
                    className="w-full px-3 py-2 border border-[#e6d5de] rounded-md text-sm"
                  />
                  <button
                    type="submit"
                    disabled={creatingAnn}
                    className="px-4 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
                  >
                    {creatingAnn ? 'Publishing...' : 'Publish Announcement'}
                  </button>
                </form>
              </div>

              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de]">
                  <h3 className="font-sans font-bold text-sm text-[#521031]">
                    Published Notices ({announcements.length})
                  </h3>
                </div>
                {announcements.length === 0 ? (
                  <p className="p-6 text-xs text-[#5f4b54]">
                    No custom announcements published yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#f1e6ec]">
                    {announcements.map((ann) => (
                      <div key={ann.id} className="p-5 flex items-start justify-between gap-4">
                        <div>
                          <p className="font-mono text-[11px] uppercase text-[#2e7d32] font-semibold">
                            {ann.category}
                          </p>
                          <p className="font-bold text-sm text-[#2a1f24]">{ann.title}</p>
                          <p className="text-xs text-[#5f4b54] mt-1">{ann.body}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAnnouncementAdmin(ann.id);
                            await onAnnouncementsChanged();
                            showToast('Announcement deleted.');
                          }}
                          aria-label="Delete announcement"
                          className="p-1.5 text-[#5f4b54] hover:text-[#b91c1c] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      <RegistrationDocumentModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}

function AdminApplicationRow({
  app,
  onPreviewDoc,
  onSave,
  onDelete,
}: {
  app: ApplicationRecord;
  onPreviewDoc: (doc: PreviewableDocument) => void;
  onSave: (status: ApplicationStatus, adminNote: string, program: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [status, setStatus] = useState<ApplicationStatus>(app.status);
  const [note, setNote] = useState(app.adminNote || '');
  const [saving, setSaving] = useState(false);

  const feeLinks = useMemo(
    () =>
      buildApplicationFeeLinks({
        applicationId: app.id,
        fullName: app.fullName,
        applicationCategory: app.applicationCategory,
        program: app.program,
        whatsapp: app.whatsapp || app.phone,
        email: app.email,
      }),
    [app.id, app.fullName, app.applicationCategory, app.program, app.whatsapp, app.phone, app.email]
  );

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          {app.idPhotoDataUrl && (
            <button
              type="button"
              onClick={() =>
                onPreviewDoc({
                  title: `${app.fullName} — ID Portrait Photo`,
                  fileName: `${app.id}-id-photo.jpg`,
                  dataUrl: app.idPhotoDataUrl!,
                  mimeType: 'image/jpeg',
                })
              }
              className="shrink-0 w-[56px] h-[72px] rounded border border-[#d6c2cb] overflow-hidden bg-[#fcf8fa] hover:border-[#7a1c4b] cursor-pointer"
            >
              <img
                src={app.idPhotoDataUrl}
                alt={`${app.fullName} ID`}
                className="w-full h-full object-cover"
              />
            </button>
          )}
          <div className="min-w-0 space-y-0.5">
            <p className="font-bold text-sm text-[#2a1f24]">
              {app.fullName} ·{' '}
              <span className="font-mono text-xs text-[#7a1c4b] tabular-nums">
                {app.whatsapp || app.phone}
              </span>
              {(app.gender || app.age) && (
                <span className="text-xs font-normal text-[#5f4b54] ml-2 tabular-nums">
                  ({[app.gender, app.age ? `Age ${app.age}` : ''].filter(Boolean).join(', ')})
                </span>
              )}
            </p>
            <p className="text-xs text-[#5f4b54]">
              {app.applicationCategory ? `${app.applicationCategory} · ` : ''}
              {app.program} · {app.preferredLang} {app.email ? `· ${app.email}` : ''}
            </p>
            {(app.idDocumentType || app.idNumber) && (
              <p className="text-xs text-[#5f4b54] tabular-nums">
                ID ({app.idDocumentType || 'Passport/National ID'}):{' '}
                <span className="font-mono font-semibold text-[#521031]">{app.idNumber || 'N/A'}</span>
              </p>
            )}
            {(app.emergencyContactName || app.emergencyContactEmail) && (
              <p className="text-xs text-[#5f4b54]">
                Emergency: {app.emergencyContactName || 'N/A'}
                {app.emergencyContactEmail ? ` (${app.emergencyContactEmail})` : ''}
              </p>
            )}
            {app.notes && (
              <p className="text-xs text-[#5f4b54] italic mt-1">“{app.notes}”</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
            className="px-2.5 py-1.5 text-xs font-semibold border border-[#e6d5de] rounded bg-[#fcf8fa]"
          >
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="admitted">Admitted</option>
            <option value="waitlisted">Waitlisted</option>
          </select>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete application"
            className="p-1.5 text-[#5f4b54] hover:text-[#b91c1c] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {app.idScanDataUrl && (
          <button
            type="button"
            onClick={() =>
              onPreviewDoc({
                title: `${app.fullName} — Passport / National ID`,
                fileName: app.idScanName || 'id-document',
                dataUrl: app.idScanDataUrl!,
                mimeType: app.idScanType,
              })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            View ID Scan
          </button>
        )}
        {app.cvDataUrl && (
          <button
            type="button"
            onClick={() =>
              onPreviewDoc({
                title: `${app.fullName} — CV / Resume`,
                fileName: app.cvName || 'cv-document',
                dataUrl: app.cvDataUrl!,
                mimeType: app.cvType,
              })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            View CV
          </button>
        )}
        {app.transcriptDataUrl && (
          <button
            type="button"
            onClick={() =>
              onPreviewDoc({
                title: `${app.fullName} — Academic Transcript`,
                fileName: app.transcriptName || 'transcript-document',
                dataUrl: app.transcriptDataUrl!,
                mimeType: app.transcriptType,
              })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            View Transcript
          </button>
        )}
        {app.supportiveLetterDataUrl && (
          <button
            type="button"
            onClick={() =>
              onPreviewDoc({
                title: `${app.fullName} — Supportive / Recommendation Letter`,
                fileName: app.supportiveLetterName || 'supportive-letter',
                dataUrl: app.supportiveLetterDataUrl!,
                mimeType: app.supportiveLetterType,
              })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
          >
            <FileBadge2 className="w-3.5 h-3.5 text-[#7a1c4b]" />
            View Supportive Letter
          </button>
        )}
        {feeLinks.whatsappNotifyUrl && (
          <a
            href={feeLinks.whatsappNotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#25D366] text-white text-xs font-bold hover:brightness-95"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
            Send Fee Link (WhatsApp)
          </a>
        )}
        {feeLinks.mailtoNotifyUrl && (
          <a
            href={feeLinks.mailtoNotifyUrl}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#521031] text-white text-xs font-bold hover:bg-[#7a1c4b]"
          >
            <Mail className="w-3.5 h-3.5" />
            Send Fee Link (Email)
          </a>
        )}
        <a
          href={app.registrationFeePaymentLink || feeLinks.feePaymentLink}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white text-xs font-semibold text-[#521031] hover:border-[#7a1c4b]"
        >
          <ExternalLink className="w-3 h-3" />
          Fee Link
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add admissions counselor note..."
          className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-[#e6d5de] rounded-md"
        />
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onSave(status, note, app.program);
            } finally {
              setSaving(false);
            }
          }}
          className="px-3.5 py-1.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Review'}
        </button>
      </div>
    </div>
  );
}

function CourseProgressRow({
  cp,
  onUpdate,
  onRemove,
}: {
  cp: CourseProgressRecord;
  onUpdate: (course: {
    courseCode: string;
    courseTitle: string;
    program: string;
    status: CourseStatus;
    percentComplete: number;
    notes?: string;
  }) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const [pct, setPct] = useState(cp.percentComplete);

  useEffect(() => {
    setPct(cp.percentComplete);
  }, [cp.percentComplete]);

  const commitPct = (val: number) => {
    if (val === cp.percentComplete) return;
    const nextStatus: CourseStatus = val === 100 ? 'completed' : val > 0 ? 'in_progress' : 'saved';
    void onUpdate({ ...cp, status: nextStatus, percentComplete: val });
  };

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold text-[#7a1c4b]">
            {cp.courseCode} · <span className="capitalize">{cp.program}</span>
          </p>
          <h3 className="font-sans font-bold text-sm text-[#2a1f24]">{cp.courseTitle}</h3>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={cp.status}
            onChange={(e) => {
              const nextStatus = e.target.value as CourseStatus;
              const nextPct =
                nextStatus === 'completed'
                  ? 100
                  : nextStatus === 'saved'
                  ? 0
                  : Math.max(10, cp.percentComplete === 100 ? 50 : cp.percentComplete);
              setPct(nextPct);
              void onUpdate({ ...cp, status: nextStatus, percentComplete: nextPct });
            }}
            className="px-2.5 py-1.5 text-xs font-semibold bg-[#fcf8fa] border border-[#e6d5de] rounded-md"
          >
            <option value="saved">Saved</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${cp.courseCode}`}
            className="p-1.5 text-[#5f4b54] hover:text-[#b91c1c] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={pct}
          onChange={(e) => setPct(Number(e.target.value))}
          onPointerUp={() => commitPct(pct)}
          onKeyUp={() => commitPct(pct)}
          onBlur={() => commitPct(pct)}
          className="flex-1 accent-[#7a1c4b]"
        />
        <span className="font-mono text-xs font-semibold text-[#521031] tabular-nums w-12 text-right">
          {pct}%
        </span>
      </div>
    </div>
  );
}

function AdminUserApprovalRow({
  record,
  onSave,
}: {
  record: UserProfileRecord;
  onSave: (updates: {
    role: 'student' | 'admin';
    approvalStatus: ApprovalStatus;
    approvalNote: string;
    programTrack: string;
    studentIdCode: string;
    tuitionTotal: number;
    tuitionCurrency: CurrencyCode;
  }) => Promise<void>;
}) {
  const initialApproval = getEffectiveApprovalStatus(record, record.role === 'admin');
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>(initialApproval);
  const [role, setRole] = useState<'student' | 'admin'>(record.role);
  const [studentIdCode, setStudentIdCode] = useState(record.studentIdCode || '');
  const [programTrack, setProgramTrack] = useState(record.programTrack || PROGRAMS_OVERVIEW[0].name);
  const [tuitionTotal, setTuitionTotal] = useState(String(record.tuitionTotal ?? 0));
  const [tuitionCurrency, setTuitionCurrency] = useState<CurrencyCode>(
    record.tuitionCurrency === 'USD' ? 'USD' : 'ETB'
  );
  const [approvalNote, setApprovalNote] = useState(record.approvalNote || '');
  const [saving, setSaving] = useState(false);

  const commit = async (nextStatus?: ApprovalStatus) => {
    const finalStatus = nextStatus ?? approvalStatus;
    setApprovalStatus(finalStatus);
    setSaving(true);
    try {
      await onSave({
        role,
        approvalStatus: finalStatus,
        approvalNote,
        programTrack,
        studentIdCode,
        tuitionTotal: Math.max(0, Number(tuitionTotal) || 0),
        tuitionCurrency,
      });
    } finally {
      setSaving(false);
    }
  };

  const statusColor =
    approvalStatus === 'approved'
      ? 'text-[#2e7d32]'
      : approvalStatus === 'rejected'
      ? 'text-[#b91c1c]'
      : 'text-[#c98f06]';

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-sm text-[#2a1f24]">{record.displayName}</p>
            <span className={`font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 ${statusColor}`}>
              {approvalStatus === 'approved' ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : approvalStatus === 'rejected' ? (
                <XCircle className="w-3 h-3" />
              ) : (
                <Clock className="w-3 h-3" />
              )}
              {approvalStatus}
            </span>
          </div>
          <p className="text-xs text-[#5f4b54] mt-0.5 tabular-nums">
            {record.username ? `@${record.username} · ` : ''}
            {record.email}
            {record.phone ? ` · ${record.phone}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={saving || approvalStatus === 'approved'}
            onClick={() => void commit('approved')}
            className="px-3 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-40 cursor-pointer"
          >
            Approve
          </button>
          <button
            type="button"
            disabled={saving || approvalStatus === 'pending'}
            onClick={() => void commit('pending')}
            className="px-3 py-1.5 rounded-md border border-[#e6d5de] bg-[#fdf6e2] text-[#8a6100] text-xs font-bold hover:bg-[#faeab8] disabled:opacity-40 cursor-pointer"
          >
            Pending
          </button>
          <button
            type="button"
            disabled={saving || approvalStatus === 'rejected'}
            onClick={() => void commit('rejected')}
            className="px-3 py-1.5 rounded-md border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c] text-xs font-bold hover:bg-[#fee2e2] disabled:opacity-40 cursor-pointer"
          >
            Reject
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#5f4b54] mb-0.5">
            Student ID
          </label>
          <input
            type="text"
            value={studentIdCode}
            onChange={(e) => setStudentIdCode(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-[#e6d5de] rounded font-mono tabular-nums"
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="block text-[10px] font-semibold uppercase text-[#5f4b54] mb-0.5">
            Program Track
          </label>
          <select
            value={programTrack}
            onChange={(e) => setProgramTrack(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-[#e6d5de] rounded bg-white"
          >
            <option value="Administration & Faculty">Administration &amp; Faculty</option>
            {PROGRAMS_OVERVIEW.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#5f4b54] mb-0.5">
            Tuition Total
          </label>
          <div className="flex gap-1">
            <input
              type="number"
              min={0}
              step="0.01"
              value={tuitionTotal}
              onChange={(e) => setTuitionTotal(e.target.value)}
              className="w-full px-2 py-1.5 border border-[#e6d5de] rounded font-mono tabular-nums"
            />
            <select
              value={tuitionCurrency}
              onChange={(e) => setTuitionCurrency(e.target.value as CurrencyCode)}
              aria-label="Tuition currency"
              className="px-1.5 py-1.5 border border-[#e6d5de] rounded bg-white font-semibold"
            >
              <option value="ETB">ETB</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#5f4b54] mb-0.5">
            Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'student' | 'admin')}
            className="w-full px-2.5 py-1.5 border border-[#e6d5de] rounded bg-white font-semibold"
          >
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={approvalNote}
          onChange={(e) => setApprovalNote(e.target.value)}
          placeholder="Optional note visible to user on approval screen..."
          className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-[#e6d5de] rounded-md"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => void commit()}
          className="px-3.5 py-1.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}

function DigitalIdCard({
  name,
  email,
  username,
  photoURL,
  idCode,
  role,
  track,
  phone,
  lang,
  dossier,
  onPreviewDoc,
}: {
  name: string;
  email: string;
  username?: string;
  photoURL?: string;
  idCode: string;
  role: string;
  track: string;
  phone: string;
  lang: Lang;
  dossier: StudentRegistrationDossier | null;
  onPreviewDoc: (doc: PreviewableDocument) => void;
}) {
  const langLabel = lang === 'am' ? 'አማርኛ' : lang === 'om' ? 'Afaan Oromoo' : 'English';
  const structuredName = dossier
    ? [dossier.firstName, dossier.secondName, dossier.lastName].filter(Boolean).join(' ').trim()
    : '';
  const displayFullName = structuredName || dossier?.fullName || name;
  const displayPhoto = dossier?.idPhotoDataUrl || photoURL;
  const initials = displayFullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="ibc-hero-surface text-white rounded-xl p-5 sm:p-6 border border-[#f4b41a]/60 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/20">
        <div className="flex items-center gap-3">
          <IbcLogo size={40} />
          <div>
            <p className="font-display font-bold text-base leading-tight">
              ISSACHOR BIBLE COLLEGE
            </p>
            <p className="text-[11px] text-[#f4b41a]">
              Active Dashboard Profile &amp; Digital Campus ID
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dossier?.isRegistrationFeePaidAndVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2e7d32] text-white font-mono text-[10px] font-bold uppercase">
              <CheckCircle2 className="w-3 h-3" />
              Registration Fee Verified
            </span>
          )}
          <span className="font-mono text-xs font-semibold text-[#f4b41a] tabular-nums">
            {idCode}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        {displayPhoto ? (
          <img
            src={displayPhoto}
            alt={displayFullName}
            className="w-[72px] h-[92px] rounded-lg object-cover border-2 border-[#f4b41a] shrink-0 bg-white/10"
          />
        ) : (
          <div className="w-[72px] h-[92px] rounded-lg bg-white/15 border-2 border-[#f4b41a] flex items-center justify-center font-display font-bold text-xl text-[#f4b41a] shrink-0">
            {initials || 'IBC'}
          </div>
        )}
        <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 text-xs flex-1 min-w-[240px]">
          <div>
            <dt className="text-white/70 uppercase tracking-wide text-[10px]">Full Name</dt>
            <dd className="font-bold text-sm text-white">
              {displayFullName}
              {username && <span className="ml-2 font-mono text-[11px] text-white/80">@{username}</span>}
            </dd>
          </div>
          <div>
            <dt className="text-white/70 uppercase tracking-wide text-[10px]">Role &amp; Age / Gender</dt>
            <dd className="font-semibold text-[#f4b41a] tabular-nums">
              {role}
              {dossier && typeof dossier.age === 'number' ? ` · ${dossier.age} yrs` : ''}
              {dossier?.gender ? ` · ${dossier.gender}` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-white/70 uppercase tracking-wide text-[10px]">Academic Track</dt>
            <dd className="text-white/95">{track}</dd>
          </div>
          <div>
            <dt className="text-white/70 uppercase tracking-wide text-[10px]">Phone &amp; WhatsApp</dt>
            <dd className="text-white/95 tabular-nums">
              {phone || email}
              {dossier?.whatsapp ? ` · WA ${dossier.whatsapp}` : ''} · {langLabel}
            </dd>
          </div>
          {dossier && (
            <>
              <div>
                <dt className="text-white/70 uppercase tracking-wide text-[10px]">
                  {dossier.idDocumentType || 'Passport / National ID'}
                </dt>
                <dd className="font-mono text-white/95 tabular-nums">
                  {dossier.idNumber || '—'} · {dossier.nationality}
                </dd>
              </div>
              <div>
                <dt className="text-white/70 uppercase tracking-wide text-[10px]">Emergency Contact</dt>
                <dd className="text-white/95 tabular-nums">
                  {dossier.emergencyContactFullName || '—'}
                  {dossier.emergencyContactPhone ? ` · ${dossier.emergencyContactPhone}` : ''}
                </dd>
              </div>
              {(dossier.bankNameUsed || dossier.paymentTransactionReference) && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-white/70 uppercase tracking-wide text-[10px]">
                    Registration Payment Reference
                  </dt>
                  <dd className="font-mono text-[#f4b41a] tabular-nums">
                    {dossier.bankNameUsed || 'Verified Bank Deposit'}
                    {dossier.paymentTransactionReference
                      ? ` · Ref: ${dossier.paymentTransactionReference}`
                      : ''}
                  </dd>
                </div>
              )}
            </>
          )}
        </dl>
      </div>

      {dossier &&
        (dossier.idScanDataUrl ||
          dossier.transcriptDataUrl ||
          dossier.cvDataUrl ||
          dossier.feeReceiptDataUrl) && (
          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-white/70 mr-1">
              Submitted Dossier:
            </span>
            {dossier.idScanDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onPreviewDoc({
                    title: `${displayFullName} — ${dossier.idDocumentType || 'ID / Passport'}`,
                    fileName: dossier.idScanName || 'id-scan',
                    dataUrl: dossier.idScanDataUrl || '',
                    mimeType: dossier.idScanType,
                  })
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
              >
                <Eye className="w-3 h-3 text-[#f4b41a]" />
                ID / Passport
              </button>
            )}
            {dossier.transcriptDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onPreviewDoc({
                    title: `${displayFullName} — Grade 1–10 Transcript`,
                    fileName: dossier.transcriptName || 'transcript',
                    dataUrl: dossier.transcriptDataUrl || '',
                    mimeType: dossier.transcriptType,
                  })
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
              >
                <FileText className="w-3 h-3 text-[#f4b41a]" />
                Grade 1–10 Transcript
              </button>
            )}
            {dossier.cvDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onPreviewDoc({
                    title: `${displayFullName} — CV / Resume`,
                    fileName: dossier.cvName || 'cv-resume',
                    dataUrl: dossier.cvDataUrl || '',
                    mimeType: dossier.cvType,
                  })
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
              >
                <FileText className="w-3 h-3 text-[#f4b41a]" />
                CV
              </button>
            )}
            {dossier.feeReceiptDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onPreviewDoc({
                    title: `${displayFullName} — Registration Fee Receipt`,
                    fileName: dossier.feeReceiptName || 'fee-receipt',
                    dataUrl: dossier.feeReceiptDataUrl || '',
                    mimeType: dossier.feeReceiptType,
                  })
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#f4b41a] text-[#2a1f24] hover:brightness-95 text-[11px] font-bold cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                Fee Receipt
              </button>
            )}
          </div>
        )}
    </div>
  );
}
