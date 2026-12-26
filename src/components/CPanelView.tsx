import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileBadge2,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MailWarning,
  MessageSquare,
  Newspaper,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCog,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  COUNTRY_CODES,
  PROGRAMS_OVERVIEW,
  formatIntlPhone,
  type Lang,
  type ViewId,
} from '../data/ibcData';
import { sendPasswordReset, sendVerificationEmailToUser } from '../lib/firebase';
import {
  adminUpdateUserRecord,
  buildApplicationFeeLinks,
  createAnnouncementAdmin,
  createCustomStaffRole,
  createUserAccountBySuperAdmin,
  deleteAnnouncementAdmin,
  deleteApplicationAdmin,
  fetchAdminDirectory,
  fetchAllApplicationsAdmin,
  fetchAllPaymentsAdmin,
  fetchAllScholarshipsAdmin,
  fetchAllUsersAdmin,
  fetchSecurityDevicesAdmin,
  getEffectiveApprovalStatus,
  listCustomStaffRoles,
  listStudentRegistrations,
  listTeacherApplications,
  listTeacherCourseAssignments,
  restoreSecurityDeviceAdmin,
  revokeAdminRole,
  updateAdminRole,
  updateApplicationAdmin,
  updateCampusSettings,
  updateStudentRegistrationStatus,
  updateTeacherApplicationStatus,
  verifyFeeAndUnlockRegistration,
  type AdminAssignableRole,
  type AdminDirectoryRecord,
  type AnnouncementCategory,
  type AnnouncementRecord,
  type ApplicationRecord,
  type ApplicationStatus,
  type ApprovalStatus,
  type CampusSettingsRecord,
  type CurrencyCode,
  type CustomStaffRoleRecord,
  type DeviceSecurityRecord,
  type LiveSessionRecord,
  type NewsPostRecord,
  type PaymentRecord,
  type ScholarshipRequestRecord,
  type StaffRole,
  type StudentRegistrationDossier,
  type TeacherApplicationRecord,
  type TeacherApplicationStatus,
  type TeacherCourseAssignmentRecord,
  type UserProfileRecord,
} from '../lib/ibcService';
import { AuthPanel } from './AuthPanel';
import { CampusCommHubPanel } from './CampusCommHubPanel';
import { AdminCertificatesPanel } from './CertificatesPanel';
import { CollegeChatHub } from './CollegeChatHub';
import { DynamicGovernancePanel } from './DynamicGovernancePanel';
import { FacultyChatPanel } from './FacultyChatPanel';
import { LiveSessionsManagerPanel } from './LiveSessionsSection';
import { WhatsAppIcon } from './MessageLinks';
import { NewsManagerPanel } from './NewsSection';
import { AdminPaymentsPanel } from './PaymentsSection';
import {
  RegistrationDocumentModal,
  type PreviewableDocument,
} from './RegistrationDocumentModal';
import { AdminScholarshipsPanel } from './ScholarshipsPanel';
import { StudentLookupPanel } from './StudentLookupPanel';
import { StudentScoresPanel } from './StudentScoresPanel';
import { HybridLearningPanel } from './HybridLearningPanel';
import { RoleAccountsSetupCard } from './RoleAccountsSetupCard';
import { AdminDashboardOverview } from './AdminDashboardOverview';
import { CPanelClassicHome } from './CPanelClassicHome';
import type {
  ActiveAudioCallState,
  LiveCommPacket,
  OnlineStaffMember,
} from '../hooks/useCampusCommHub';

type CPanelTab =
  | 'overview'
  | 'search'
  | 'staff'
  | 'hybrid_campus'
  | 'scores'
  | 'ai_chat'
  | 'communications'
  | 'certificates'
  | 'news'
  | 'live_sessions'
  | 'registrations'
  | 'teacher_apps'
  | 'faculty_inbox'
  | 'users'
  | 'payments'
  | 'applications'
  | 'announcements'
  | 'security'
  | 'sop';

interface CPanelViewProps {
  user: User | null;
  authReady: boolean;
  staffRole: AdminAssignableRole | null;
  portalHint?: 'superadmin' | 'admin' | 'teachers' | 'cashier' | null;
  profile: UserProfileRecord | null;
  newsPosts: NewsPostRecord[];
  liveSessions: LiveSessionRecord[];
  announcements: AnnouncementRecord[];
  lang: Lang;
  campusSettings?: CampusSettingsRecord;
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
  onCampusSettingsChanged?: () => Promise<void>;
  onSecurityStrike?: (record: DeviceSecurityRecord) => void;
  onSignIn: () => Promise<void>;
  onAuthComplete: (message: string) => Promise<void>;
  onRegistrationStateChange?: (active: boolean) => void;
  onRefreshAuthAndProfile: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onNavigate: (view: ViewId) => void;
  onNewsChanged: () => Promise<void>;
  onLiveSessionsChanged: () => Promise<void>;
  onAnnouncementsChanged: () => Promise<void>;
}

const ROLE_LABELS: Record<StaffRole, string> = {
  superadmin: 'Super Admin',
  admin: 'General Admin',
  staff: 'Staff / Teacher Admin',
  cashier: 'Cashier Admin',
  student: 'Approved Student',
};

const ROLE_PRESETS: {
  id: string;
  portalLink: string;
  roleLabel: string;
  username: string;
  staffRole: StaffRole;
  programTrack: string;
  scope: string;
}[] = [
  {
    id: 'superadmin',
    portalLink: '#cpanel-superadmin',
    roleLabel: 'Super Admin (Full Control)',
    username: 'superadmin',
    staffRole: 'superadmin',
    programTrack: 'Super Administration',
    scope: 'Full control + create staff/admin accounts',
  },
  {
    id: 'genadmin',
    portalLink: '#cpanel-admin',
    roleLabel: 'General Admin',
    username: 'genadmin',
    staffRole: 'admin',
    programTrack: 'College Administration',
    scope: 'Approvals, applications, news, notices & payments',
  },
  {
    id: 'teacher1',
    portalLink: '#cpanel-teachers',
    roleLabel: 'Staff / Teacher Admin',
    username: 'teacher1',
    staffRole: 'staff',
    programTrack: 'Faculty & Instruction',
    scope: 'Hybrid classes, grades, news posts & read student roster',
  },
  {
    id: 'cashier1',
    portalLink: '#cpanel-cashier',
    roleLabel: 'Cashier Admin',
    username: 'cashier1',
    staffRole: 'cashier',
    programTrack: 'Finance & Tuition Office',
    scope: 'Tuition payments ledger, fee verification & scholarships',
  },
  {
    id: 'student1',
    portalLink: '#dashboard',
    roleLabel: "Approved Student (Bachelor's)",
    username: 'abebe.k',
    staffRole: 'student',
    programTrack: 'Bachelor of Theology (BTh)',
    scope: 'Personal dashboard, ID card, courses & payments',
  },
];

function getRolePortalPath(role: StaffRole): string {
  switch (role) {
    case 'superadmin':
      return '#cpanel-superadmin';
    case 'admin':
      return '#cpanel-admin';
    case 'staff':
      return '#cpanel-teachers';
    case 'cashier':
      return '#cpanel-cashier';
    case 'student':
    default:
      return '#dashboard';
  }
}

const PORTAL_HINT_META: Record<
  'superadmin' | 'admin' | 'teachers' | 'cashier',
  { badge: string; heading: string; subtitle: string }
> = {
  superadmin: {
    badge: 'ISSACHOR BIBLE COLLEGE · #cpanel-superadmin',
    heading: 'Super Admin Control Panel Sign In',
    subtitle: 'Full college governance, staff/teacher account provisioning, security firewall, and system settings.',
  },
  admin: {
    badge: 'ISSACHOR BIBLE COLLEGE · #cpanel-admin',
    heading: 'General Admin Control Panel Sign In',
    subtitle: 'Student approvals, applications, announcements, payments overview, and campus communications.',
  },
  teachers: {
    badge: 'ISSACHOR BIBLE COLLEGE · #cpanel-teachers',
    heading: 'Staff & Teacher Admin Portal Sign In',
    subtitle: 'Hybrid classes, roll call, student grades, news updates, faculty inbox, and student lookup.',
  },
  cashier: {
    badge: 'ISSACHOR BIBLE COLLEGE · #cpanel-cashier',
    heading: 'Cashier Admin Portal Sign In',
    subtitle: 'Verify registration fees, tuition receipts, scholarship requests, and student payment links.',
  },
};

export function CPanelView({
  user,
  authReady,
  staffRole,
  portalHint = null,
  profile,
  newsPosts,
  liveSessions,
  announcements,
  lang,
  campusSettings,
  registrationOpen = true,
  intakeLabel = '2026–2027 Academic Intake Open',
  wsConnected = false,
  onlineStaff = [],
  lastLiveComm = null,
  activeCall = null,
  onStartAudioCall,
  onBroadcastCommunication,
  onCampusSettingsChanged,
  onSecurityStrike,
  onSignIn,
  onAuthComplete,
  onRegistrationStateChange,
  onRefreshAuthAndProfile,
  onSignOut,
  onNavigate,
  onNewsChanged,
  onLiveSessionsChanged,
  onAnnouncementsChanged,
}: CPanelViewProps) {
  const [tab, setTab] = useState<CPanelTab>('overview');
  const [overviewMode, setOverviewMode] = useState<'cpanel' | 'dashboard'>('cpanel');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);

  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [admins, setAdmins] = useState<AdminDirectoryRecord[]>([]);
  const [customRoles, setCustomRoles] = useState<CustomStaffRoleRecord[]>([]);
  const [teacherAssignments, setTeacherAssignments] = useState<TeacherCourseAssignmentRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [scholarships, setScholarships] = useState<ScholarshipRequestRecord[]>([]);
  const [securityDevices, setSecurityDevices] = useState<DeviceSecurityRecord[]>([]);
  const [restoringFingerprint, setRestoringFingerprint] = useState<string | null>(null);
  const [intakeOpenDraft, setIntakeOpenDraft] = useState<boolean>(
    campusSettings?.registrationOpen ?? registrationOpen
  );
  const [intakeLabelDraft, setIntakeLabelDraft] = useState<string>(
    campusSettings?.intakeLabel ?? intakeLabel
  );
  const [savingIntake, setSavingIntake] = useState(false);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [registrations, setRegistrations] = useState<StudentRegistrationDossier[]>([]);
  const [teacherApps, setTeacherApps] = useState<TeacherApplicationRecord[]>([]);
  const [previewDoc, setPreviewDoc] = useState<PreviewableDocument | null>(null);

  const [userFilter, setUserFilter] = useState<'all' | ApprovalStatus>('all');
  const [userSearch, setUserSearch] = useState('');
  const [regSearch, setRegSearch] = useState('');
  const [appFilter, setAppFilter] = useState<string>('all');

  // New announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCat, setAnnCat] = useState<AnnouncementCategory>('academic');
  const [creatingAnn, setCreatingAnn] = useState(false);

  // Create staff/student account form (Super Admin)
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPhoneCode, setNewPhoneCode] = useState('+251');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('staff');
  const [roleMode, setRoleMode] = useState<'select' | 'create_new'>('select');
  const [selectedCustomRoleName, setSelectedCustomRoleName] = useState<string>('');
  const [newCustomRoleName, setNewCustomRoleName] = useState<string>('');
  const [newRoleCanManageCourses, setNewRoleCanManageCourses] = useState(true);
  const [newRoleCanApproveStudents, setNewRoleCanApproveStudents] = useState(false);
  const [newRoleCanSendOfficialLetters, setNewRoleCanSendOfficialLetters] = useState(true);
  const [newRoleCanJoinAdminAudioCalls, setNewRoleCanJoinAdminAudioCalls] = useState(true);
  const [lastCreatedStaffCard, setLastCreatedStaffCard] = useState<{
    username: string;
    email: string;
    roleLabel: string;
    cpanelUrl: string;
  } | null>(null);
  const [copiedCPanelUrl, setCopiedCPanelUrl] = useState(false);
  const [newTrack, setNewTrack] = useState('Faculty & Instruction');
  const [newTuition, setNewTuition] = useState('0');
  const [newCurrency, setNewCurrency] = useState<CurrencyCode>('ETB');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [verifyingDispatch, setVerifyingDispatch] = useState(false);

  // Standalone + Add New Role drawer for Super Admin & General Admin
  const [standaloneRoleOpen, setStandaloneRoleOpen] = useState(false);
  const [standaloneRoleName, setStandaloneRoleName] = useState('');
  const [standaloneManageCourses, setStandaloneManageCourses] = useState(true);
  const [standaloneApproveStudents, setStandaloneApproveStudents] = useState(false);
  const [standaloneSendLetters, setStandaloneSendLetters] = useState(true);
  const [standaloneJoinCalls, setStandaloneJoinCalls] = useState(true);
  const [savingStandaloneRole, setSavingStandaloneRole] = useState(false);
  const [standaloneRoleError, setStandaloneRoleError] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3400);
  };

  const isSuperAdmin = staffRole === 'superadmin';
  const isGeneralAdmin = staffRole === 'superadmin' || staffRole === 'admin';
  const canManagePayments =
    staffRole === 'superadmin' || staffRole === 'admin' || staffRole === 'cashier';
  const canManageContent =
    staffRole === 'superadmin' || staffRole === 'admin' || staffRole === 'staff';

  useEffect(() => {
    if (!staffRole || !portalHint) return;
    if (portalHint === 'cashier' && (staffRole === 'cashier' || staffRole === 'admin' || staffRole === 'superadmin')) {
      setTab('payments');
    } else if (portalHint === 'teachers' && (staffRole === 'staff' || staffRole === 'admin' || staffRole === 'superadmin')) {
      setTab('hybrid_campus');
    } else if ((portalHint === 'superadmin' || portalHint === 'admin') && (staffRole === 'superadmin' || staffRole === 'admin')) {
      setTab('overview');
    }
  }, [staffRole, portalHint]);

  useEffect(() => {
    setIntakeOpenDraft(campusSettings?.registrationOpen ?? registrationOpen);
    setIntakeLabelDraft(campusSettings?.intakeLabel ?? intakeLabel);
  }, [campusSettings, registrationOpen, intakeLabel]);

  const loadCPanelData = useCallback(async () => {
    if (!user || !staffRole) return;
    setLoading(true);
    try {
      const tasks: Promise<void>[] = [
        fetchAllUsersAdmin().then(setUsers).catch(() => setUsers([])),
        fetchAdminDirectory().then(setAdmins).catch(() => setAdmins([])),
        listCustomStaffRoles().then(setCustomRoles).catch(() => setCustomRoles([])),
        listTeacherCourseAssignments().then(setTeacherAssignments).catch(() => setTeacherAssignments([])),
        fetchAllPaymentsAdmin().then(setPayments).catch(() => setPayments([])),
        fetchAllScholarshipsAdmin().then(setScholarships).catch(() => setScholarships([])),
        listStudentRegistrations().then(setRegistrations).catch(() => setRegistrations([])),
        fetchAllApplicationsAdmin().then(setApplications).catch(() => setApplications([])),
      ];
      if (isGeneralAdmin) {
        tasks.push(
          listTeacherApplications().then(setTeacherApps).catch(() => setTeacherApps([]))
        );
      } else {
        setTeacherApps([]);
      }
      if (isGeneralAdmin) {
        tasks.push(
          user
            .getIdToken()
            .then((token) => fetchSecurityDevicesAdmin(token))
            .then(setSecurityDevices)
            .catch(() => setSecurityDevices([]))
        );
      } else {
        setSecurityDevices([]);
      }
      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  }, [user, staffRole, isGeneralAdmin]);

  useEffect(() => {
    void loadCPanelData();
  }, [loadCPanelData]);

  const pendingUsersCount = useMemo(
    () => users.filter((u) => getEffectiveApprovalStatus(u, u.role === 'admin') === 'pending').length,
    [users]
  );

  const pendingPaymentsCount = useMemo(
    () => payments.filter((p) => p.status === 'pending').length,
    [payments]
  );

  const pendingAppsCount = useMemo(
    () => applications.filter((a) => a.status === 'submitted' || a.status === 'under_review').length,
    [applications]
  );

  const pendingRegsCount = useMemo(
    () => registrations.filter((r) => r.status === 'pending').length,
    [registrations]
  );

  const pendingTeacherAppsCount = useMemo(
    () => teacherApps.filter((t) => t.status === 'submitted' || t.status === 'under_review').length,
    [teacherApps]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const sorted = [...users].sort((a, b) => {
      const order: Record<ApprovalStatus, number> = { pending: 0, rejected: 1, approved: 2 };
      const sa = getEffectiveApprovalStatus(a, a.role === 'admin');
      const sb = getEffectiveApprovalStatus(b, b.role === 'admin');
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
  }, [users, userFilter, userSearch]);

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    if (!q) return registrations;
    return registrations.filter((r) => {
      const fields = [r.fullName, r.email, r.phone, r.whatsapp, r.idNumber, r.userId, r.username, r.paymentTransactionReference];
      if (fields.some((f) => (f || '').toLowerCase().includes(q))) return true;
      if (qDigits.length >= 3) {
        if (
          (r.phone && r.phone.replace(/\D/g, '').includes(qDigits)) ||
          (r.whatsapp && r.whatsapp.replace(/\D/g, '').includes(qDigits))
        ) {
          return true;
        }
      }
      return false;
    });
  }, [registrations, regSearch]);

  const filteredApps = useMemo(() => {
    if (appFilter === 'all') return applications;
    return applications.filter((a) => a.status === appFilter);
  }, [applications, appFilter]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="h-44 bg-white border border-[#e6d5de] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    const hintMeta = portalHint ? PORTAL_HINT_META[portalHint] : null;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const roleChips: { label: string; hash: string; active: boolean }[] = [
      { label: 'Main cPanel', hash: '#cpanel', active: !portalHint },
      { label: 'Super Admin', hash: '#cpanel-superadmin', active: portalHint === 'superadmin' },
      { label: 'General Admin', hash: '#cpanel-admin', active: portalHint === 'admin' },
      { label: 'Teachers / Staff', hash: '#cpanel-teachers', active: portalHint === 'teachers' },
      { label: 'Cashier', hash: '#cpanel-cashier', active: portalHint === 'cashier' },
    ];
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-10 pb-12 space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-[#521031] text-[#f4b41a] font-mono text-lg font-extrabold flex items-center justify-center mx-auto mb-3 shadow-xs">
            cP
          </div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7a1c4b] mb-2">
            {hintMeta ? hintMeta.badge : 'ISSACHOR BIBLE COLLEGE · #cpanel'}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#521031]">
            {hintMeta ? hintMeta.heading : 'Website cPanel & Admin Control Panel'}
          </h1>
          <p className="text-sm text-[#5f4b54] mt-1 max-w-2xl mx-auto">
            {hintMeta
              ? hintMeta.subtitle
              : 'Sign in with an authorized Super Admin, General Admin, Staff / Teacher, or Cashier account — or submit a Staff / Teacher Request for Super Admin approval.'}
          </p>
        </div>

        {/* Interactive Role Portal Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {roleChips.map((chip) => (
            <button
              key={chip.hash}
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.location.hash = chip.hash;
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                chip.active
                  ? 'bg-[#521031] text-white border-[#521031]'
                  : 'bg-white text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <AuthPanel
          lang={lang}
          signInOnly
          allowTeacherApplication
          bannerTitle={hintMeta ? hintMeta.heading : 'Authorized cPanel Sign In & Staff Request'}
          bannerSubtitle="Existing Super Admin, General Admin, Teachers, Cashiers, and Staff sign in here. New faculty/staff can submit a pending request for Super Admin approval (admin access is never auto-granted)."
          registrationOpen={registrationOpen}
          intakeLabel={intakeLabel}
          onSecurityStrike={onSecurityStrike}
          onGoogleSignIn={onSignIn}
          onAuthComplete={onAuthComplete}
          onRegistrationStateChange={onRegistrationStateChange}
        />

        {/* Complete cPanel & Admin Portal Directory */}
        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-xs font-extrabold uppercase tracking-wider text-[#521031]">
                All cPanel &amp; Portal Links Directory
              </h2>
              <p className="text-[11px] text-[#5f4b54] mt-0.5">
                First-time Super Admin: sign in with your owner email, verify your inbox, and open Staff, Roles &amp; Teachers to activate all 5 role accounts.
              </p>
            </div>
            {toast && <span className="text-xs font-bold text-[#2e7d32]">{toast}</span>}
          </div>
          <div className="divide-y divide-[#f1e6ec]">
            {[
              { label: 'Main Website cPanel', hash: '#cpanel', role: 'All authorized staff & admins' },
              { label: 'Super Admin Control Panel', hash: '#cpanel-superadmin', role: 'Full control + creates all role accounts' },
              { label: 'General Admin Control Panel', hash: '#cpanel-admin', role: 'Approvals, admissions, news & payments' },
              { label: 'Teachers & Staff Portal', hash: '#cpanel-teachers', role: 'Hybrid classes, roll call & grades' },
              { label: 'Cashier & Finance Portal', hash: '#cpanel-cashier', role: 'Tuition receipts & scholarships' },
              { label: 'Student Portal & Registration', hash: '#dashboard', role: 'Unified sign in + new student signup' },
            ].map((row) => {
              const fullUrl = `${origin}/${row.hash}`;
              return (
                <div key={row.hash} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#2a1f24]">{row.label}</p>
                    <p className="text-[11px] text-[#5f4b54]">{row.role}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={row.hash}
                      className="font-mono text-[11px] font-semibold text-[#7a1c4b] hover:underline"
                    >
                      /{row.hash}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(fullUrl);
                        showToast(`Copied ${row.label} link.`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[11px] font-bold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Copy
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (!staffRole) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
        <div className="bg-white border border-[#e6d5de] rounded-2xl p-8 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#7a1c4b] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#521031]">
            Authorized Staff &amp; Admin Only
          </h1>
          <p className="text-sm text-[#5f4b54] leading-relaxed">
            Your account ({user.email}) does not currently have Admin CPanel permissions. Ask the Super Admin to assign a staff role or return to your Student Dashboard.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-5 py-2.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
            >
              Open Student Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-5 py-2.5 rounded-md border border-[#e6d5de] text-xs font-bold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navGroups: {
    heading: string;
    items: {
      id: CPanelTab;
      label: string;
      icon: typeof LayoutDashboard;
      show: boolean;
      badge?: number;
    }[];
  }[] = [
    {
      heading: 'Dashboard',
      items: [
        { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard, show: true },
        { id: 'search', label: 'Student & Payment Search', icon: Search, show: true },
      ],
    },
    {
      heading: 'Admissions & Finance',
      items: [
        { id: 'users', label: isGeneralAdmin ? 'Approvals & Users' : 'Student Roster', icon: Users, show: true, badge: isGeneralAdmin ? pendingUsersCount : undefined },
        { id: 'registrations', label: 'Registrations & Fee Check', icon: FileBadge2, show: canManagePayments || isGeneralAdmin, badge: pendingRegsCount },
        { id: 'applications', label: 'Applications', icon: ClipboardCheck, show: canManagePayments || isGeneralAdmin, badge: pendingAppsCount },
        { id: 'payments', label: canManagePayments ? 'Tuition & Scholarships' : 'Payments (Read Only)', icon: Wallet, show: true, badge: canManagePayments ? pendingPaymentsCount : undefined },
        { id: 'certificates', label: 'Certificates & Alarms', icon: FileBadge2, show: canManagePayments || isGeneralAdmin },
        { id: 'teacher_apps', label: 'Teacher Apps', icon: GraduationCap, show: isGeneralAdmin, badge: pendingTeacherAppsCount },
      ],
    },
    {
      heading: 'Academics & Website',
      items: [
        { id: 'hybrid_campus', label: 'Hybrid Classes & Roll Call', icon: Layers, show: canManageContent || isGeneralAdmin },
        { id: 'scores', label: 'Student Scores & Grades', icon: Award, show: canManageContent || isGeneralAdmin },
        { id: 'live_sessions', label: 'Live Sessions', icon: Radio, show: canManageContent },
        { id: 'news', label: 'Home News & Videos', icon: Newspaper, show: canManageContent },
        { id: 'announcements', label: 'Announcements', icon: Bell, show: canManageContent },
        { id: 'sop', label: 'Campus 7-Stage SOP', icon: BookOpenCheck, show: true },
      ],
    },
    {
      heading: 'Communication',
      items: [
        { id: 'ai_chat', label: 'Chat: AI · Teachers · Admin', icon: Bot, show: true },
        { id: 'communications', label: 'Comms, Letters & Calls', icon: Radio, show: true },
        { id: 'faculty_inbox', label: 'Faculty Inbox', icon: MessageSquare, show: canManageContent },
      ],
    },
    {
      heading: 'System & Security',
      items: [
        { id: 'staff', label: 'Staff, Roles & Teachers', icon: UserCog, show: isGeneralAdmin },
        { id: 'security', label: 'Security & Firewall', icon: ShieldAlert, show: isGeneralAdmin },
      ],
    },
  ];

  const handleSaveStandaloneRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = standaloneRoleName.trim().slice(0, 80);
    if (clean.length < 2) {
      setStandaloneRoleError('Enter a role title of at least 2 characters.');
      return;
    }
    setStandaloneRoleError('');
    setSavingStandaloneRole(true);
    try {
      await createCustomStaffRole({
        roleName: clean,
        canManageCourses: standaloneManageCourses,
        canApproveStudents: standaloneApproveStudents,
        canSendOfficialLetters: standaloneSendLetters,
        canJoinAdminAudioCalls: standaloneJoinCalls,
      });
      setSelectedCustomRoleName(clean);
      setStandaloneRoleName('');
      setStandaloneRoleOpen(false);
      await loadCPanelData();
      showToast(`Added new staff role "${clean}".`);
    } catch (err) {
      setStandaloneRoleError(err instanceof Error ? err.message : 'Unable to save new role.');
    } finally {
      setSavingStandaloneRole(false);
    }
  };

  const handleSaveIntakeSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSavingIntake(true);
    try {
      await updateCampusSettings(user.uid, {
        registrationOpen: intakeOpenDraft,
        intakeLabel: intakeLabelDraft,
      });
      await onCampusSettingsChanged?.();
      showToast(
        intakeOpenDraft
          ? 'Online student registration intake is now OPEN.'
          : 'Online student registration intake is now PAUSED.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save registration settings.');
    } finally {
      setSavingIntake(false);
    }
  };

  const handleRestoreDevice = async (fingerprint: string) => {
    if (!isSuperAdmin) return;
    setRestoringFingerprint(fingerprint);
    try {
      const token = await user.getIdToken();
      await restoreSecurityDeviceAdmin(token, fingerprint);
      await loadCPanelData();
      showToast('Device strikes cleared and access restored.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to restore device access.');
    } finally {
      setRestoringFingerprint(null);
    }
  };

  const applyPreset = (preset: (typeof ROLE_PRESETS)[number]) => {
    if (!isSuperAdmin && (preset.staffRole === 'superadmin' || preset.staffRole === 'admin')) {
      showToast('Only Super Admin can create Super Admin or General Admin accounts.');
      return;
    }
    setNewUsername(preset.username);
    setNewRole(preset.staffRole);
    setNewTrack(preset.programTrack);
    setNewName(preset.roleLabel.replace(/\s*\(.*\)/, ''));
    setAccountError('');
    setTab('staff');
    showToast(`Preset loaded for @${preset.username}. Enter a real email and secure password to create.`);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError('');
    if (!isSuperAdmin && (newRole === 'superadmin' || newRole === 'admin')) {
      setAccountError('Only the Super Admin can create Super Admin or General Admin accounts.');
      return;
    }
    setCreatingAccount(true);
    try {
      let resolvedCustomRole = '';
      if (roleMode === 'create_new') {
        const cleanCustom = newCustomRoleName.trim().slice(0, 80);
        if (cleanCustom.length < 2) {
          throw new Error('Please enter a custom role name of at least 2 characters (e.g. "Academic Dean", "Campus Pastor").');
        }
        await createCustomStaffRole({
          roleName: cleanCustom,
          canManageCourses: newRoleCanManageCourses,
          canApproveStudents: newRoleCanApproveStudents,
          canSendOfficialLetters: newRoleCanSendOfficialLetters,
          canJoinAdminAudioCalls: newRoleCanJoinAdminAudioCalls,
        });
        resolvedCustomRole = cleanCustom;
      } else if (selectedCustomRoleName) {
        resolvedCustomRole = selectedCustomRoleName.trim().slice(0, 80);
      }

      const created = await createUserAccountBySuperAdmin({
        displayName: newName,
        username: newUsername,
        email: newEmail,
        password: newPassword,
        phone: formatIntlPhone(newPhoneCode, newPhone),
        programTrack: newTrack,
        preferredLang: lang,
        staffRole: newRole,
        customRoleName: resolvedCustomRole,
        tuitionTotal: Number(newTuition) || 0,
        tuitionCurrency: newCurrency,
      });

      const dedicatedUrl = `${window.location.origin}/${getRolePortalPath(newRole)}`;
      setLastCreatedStaffCard({
        username: created.username,
        email: created.email,
        roleLabel: resolvedCustomRole || ROLE_LABELS[newRole],
        cpanelUrl: dedicatedUrl,
      });

      setNewName('');
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewPhone('');
      setNewTuition('0');
      setNewCustomRoleName('');
      setSelectedCustomRoleName('');
      await loadCPanelData();
      showToast(`Created account @${created.username} with role "${resolvedCustomRole || ROLE_LABELS[newRole]}". Dedicated cPanel login: ${dedicatedUrl}`);
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setCreatingAnn(true);
    try {
      await createAnnouncementAdmin(user.uid, {
        title: annTitle,
        body: annBody,
        category: annCat,
      });
      setAnnTitle('');
      setAnnBody('');
      await onAnnouncementsChanged();
      showToast('Announcement published.');
    } finally {
      setCreatingAnn(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
      {/* Header */}
      <div className="pb-6 mb-6 border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#521031] text-[#f4b41a] font-mono text-base font-extrabold flex items-center justify-center shrink-0">
            cP
          </div>
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2e7d32] mb-0.5">
              Website cPanel · #cpanel · {ROLE_LABELS[staffRole]}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#521031] leading-tight">
              ISSACHOR BIBLE COLLEGE cPanel
            </h1>
            <p className="text-xs text-[#5f4b54] mt-0.5">
              Signed in as {profile?.displayName || user.displayName || user.email} · {user.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {toast && <span className="text-xs font-bold text-[#2e7d32]">{toast}</span>}
          <button
            type="button"
            onClick={() => void loadCPanelData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-3.5 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
          >
            Student Dashboard
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-3.5 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-semibold text-[#5f4b54] hover:text-[#521031] cursor-pointer"
          >
            View Home
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-semibold text-[#5f4b54] hover:text-[#521031] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Email Verification Notice */}
      {!user.emailVerified && (
        <div className="mb-6 bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#78350f]">
            <MailWarning className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Verify your email to unlock staff write permissions.</p>
              <p className="mt-0.5">
                Database security rules require a verified email before saving news, approving students, or recording payments.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={verifyingDispatch}
              onClick={async () => {
                setVerifyingDispatch(true);
                try {
                  await sendVerificationEmailToUser(user);
                  showToast('Verification email sent. Check your inbox.');
                } finally {
                  setVerifyingDispatch(false);
                }
              }}
              className="px-3 py-1.5 rounded bg-[#f4b41a] text-[#2a1f24] text-xs font-bold cursor-pointer"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={async () => {
                await user.reload();
                await onRefreshAuthAndProfile();
                showToast('Refreshed verification status.');
              }}
              className="px-3 py-1.5 rounded border border-[#d97706] text-[#78350f] text-xs font-bold cursor-pointer"
            >
              I&apos;ve Verified — Refresh
            </button>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#e6d5de] rounded-xl p-3 space-y-4">
          {navGroups.map((group) => {
            const visible = group.items.filter((item) => item.show);
            if (visible.length === 0) return null;
            return (
              <div key={group.heading} className="space-y-1">
                <p className="px-3 pt-1 pb-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5f4b54]">
                  {group.heading}
                </p>
                {visible.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#521031] text-white'
                          : 'text-[#2a1f24] hover:bg-[#f6eef2]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold tabular-nums shrink-0 ${
                            active
                              ? 'bg-[#f4b41a] text-[#2a1f24]'
                              : 'bg-[#fef3c7] text-[#92400e]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </aside>

        <section className="lg:col-span-9 space-y-6">
          {loading && (
            <div className="text-xs text-[#5f4b54]">Refreshing control panel data...</div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              {/* View Switcher: Classic cPanel Tools Grid vs Executive Admin Dashboard */}
              <div className="bg-white border border-[#e6d5de] rounded-xl p-1.5 inline-flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setOverviewMode('cpanel')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    overviewMode === 'cpanel'
                      ? 'bg-[#521031] text-white'
                      : 'text-[#5f4b54] hover:bg-[#f6eef2] hover:text-[#521031]'
                  }`}
                >
                  cPanel Tools Grid
                </button>
                <button
                  type="button"
                  onClick={() => setOverviewMode('dashboard')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    overviewMode === 'dashboard'
                      ? 'bg-[#521031] text-white'
                      : 'text-[#5f4b54] hover:bg-[#f6eef2] hover:text-[#521031]'
                  }`}
                >
                  Admin Dashboard Analytics
                </button>
              </div>

              {overviewMode === 'cpanel' ? (
                <CPanelClassicHome
                  currentUserName={profile?.displayName || user.displayName || user.email || 'Admin'}
                  currentUserEmail={user.email || ''}
                  emailVerified={user.emailVerified}
                  roleLabel={ROLE_LABELS[staffRole]}
                  intakeOpen={campusSettings?.registrationOpen ?? registrationOpen}
                  wsConnected={wsConnected}
                  onlineStaffCount={onlineStaff.length}
                  usersCount={users.length}
                  adminsCount={admins.length}
                  paymentsCount={payments.length}
                  newsCount={newsPosts.length}
                  pendingUsersCount={pendingUsersCount}
                  pendingPaymentsCount={pendingPaymentsCount}
                  pendingRegsCount={pendingRegsCount}
                  pendingAppsCount={pendingAppsCount}
                  pendingTeacherAppsCount={pendingTeacherAppsCount}
                  isSuperAdmin={isSuperAdmin}
                  isGeneralAdmin={isGeneralAdmin}
                  canManagePayments={canManagePayments}
                  canManageContent={canManageContent}
                  onJumpTab={(nextTab) => setTab(nextTab)}
                  onRefresh={() => void loadCPanelData()}
                  onOpenHome={() => onNavigate('home')}
                  onOpenDashboard={() => onNavigate('dashboard')}
                  onSignOut={() => void onSignOut()}
                  showToast={showToast}
                />
              ) : (
                <AdminDashboardOverview
                  users={users}
                  admins={admins}
                  customRoles={customRoles}
                  payments={payments}
                  scholarships={scholarships}
                  registrations={registrations}
                  applications={applications}
                  teacherApps={teacherApps}
                  newsPosts={newsPosts}
                  liveSessions={liveSessions}
                  announcements={announcements}
                  isSuperAdmin={isSuperAdmin}
                  isGeneralAdmin={isGeneralAdmin}
                  canManagePayments={canManagePayments}
                  canManageContent={canManageContent}
                  onJumpTab={(nextTab) => setTab(nextTab)}
                />
              )}

              <StudentLookupPanel
                users={users}
                registrations={registrations}
                payments={payments}
                applications={applications}
                onPreviewDoc={(doc) => setPreviewDoc(doc)}
                showToast={showToast}
              />

              {isSuperAdmin && (
                <RegistrationIntakeControlCard
                  openDraft={intakeOpenDraft}
                  labelDraft={intakeLabelDraft}
                  saving={savingIntake}
                  onToggleOpen={setIntakeOpenDraft}
                  onChangeLabel={setIntakeLabelDraft}
                  onSubmit={handleSaveIntakeSettings}
                />
              )}

              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-sans font-bold text-sm text-[#521031]">
                      Portal Role Links &amp; Access Matrix
                    </h2>
                    <p className="text-xs text-[#5f4b54] mt-0.5">
                      Share each role&apos;s direct link below. For security, passwords are never stored in code — Super Admin creates real accounts with unique passwords.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const origin = typeof window !== 'undefined' ? window.location.origin : '';
                      const text = ROLE_PRESETS.map(
                        (p) => `${p.roleLabel} (@${p.username}): ${origin}/${p.portalLink}`
                      ).join('\n');
                      navigator.clipboard?.writeText(text);
                      showToast('Copied all role portal links to clipboard.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] whitespace-nowrap cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy All Links
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#fcf8fa] border-b border-[#e6d5de] text-[#5f4b54] uppercase font-mono">
                      <tr>
                        <th className="px-5 py-3">Direct Portal Link</th>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3">Username</th>
                        <th className="px-5 py-3">Access Scope</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1e6ec]">
                      {ROLE_PRESETS.map((preset) => {
                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                        const fullUrl = `${origin}/${preset.portalLink}`;
                        return (
                          <tr key={preset.id}>
                            <td className="px-5 py-3.5 font-mono text-[#7a1c4b] whitespace-nowrap">
                              <a
                                href={preset.portalLink}
                                className="inline-flex items-center gap-1 hover:underline font-semibold"
                              >
                                <span>/{preset.portalLink}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </td>
                            <td className="px-5 py-3.5 font-bold text-[#2a1f24]">{preset.roleLabel}</td>
                            <td className="px-5 py-3.5 font-mono text-[#521031]">@{preset.username}</td>
                            <td className="px-5 py-3.5 text-[#5f4b54]">{preset.scope}</td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(fullUrl);
                                    showToast(`Copied ${preset.roleLabel} link.`);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[#521031] font-bold hover:border-[#7a1c4b] cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                  Copy Link
                                </button>
                                {isSuperAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => applyPreset(preset)}
                                    className="px-3 py-1 rounded border border-[#7a1c4b] text-[#7a1c4b] font-bold hover:bg-[#7a1c4b] hover:text-white transition-colors cursor-pointer"
                                  >
                                    Provision
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'staff' && isGeneralAdmin && (
            <div className="space-y-6">
              {/* Standalone + Add New Role Card for Super Admin & General Admin */}
              <div className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                      Custom Staff Roles &amp; Permissions ({customRoles.length})
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#521031]">
                      Staff Role Builder
                    </h2>
                    <p className="text-xs text-[#5f4b54] mt-0.5">
                      Create new college staff roles (e.g. Academic Dean, Finance Registrar, Student Chaplain) and assign them to staff or teachers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStandaloneRoleOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#f4b41a] text-[#2a1f24] text-xs font-extrabold hover:bg-[#e0a20f] cursor-pointer"
                  >
                    <UserCog className="w-4 h-4" />
                    {standaloneRoleOpen ? 'Close New Role Form' : '+ Add New Role'}
                  </button>
                </div>

                {standaloneRoleOpen && (
                  <form
                    onSubmit={handleSaveStandaloneRole}
                    className="rounded-xl bg-[#fcf8fa] border border-[#e6d5de] p-5 space-y-4"
                  >
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                          Role Title * (e.g. Academic Dean, Registrar, Finance Cashier)
                        </label>
                        <input
                          type="text"
                          required
                          value={standaloneRoleName}
                          onChange={(e) => setStandaloneRoleName(e.target.value)}
                          placeholder="Enter new staff role name..."
                          className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                      <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={standaloneManageCourses}
                          onChange={(e) => setStandaloneManageCourses(e.target.checked)}
                        />
                        <span>Can Manage Courses &amp; Grades</span>
                      </label>
                      <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={standaloneApproveStudents}
                          onChange={(e) => setStandaloneApproveStudents(e.target.checked)}
                        />
                        <span>Can Approve Student Registrations</span>
                      </label>
                      <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={standaloneSendLetters}
                          onChange={(e) => setStandaloneSendLetters(e.target.checked)}
                        />
                        <span>Can Send Official Letters &amp; Notices</span>
                      </label>
                      <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={standaloneJoinCalls}
                          onChange={(e) => setStandaloneJoinCalls(e.target.checked)}
                        />
                        <span>Can Join Admin Audio Calls</span>
                      </label>
                    </div>

                    {standaloneRoleError && (
                      <p className="text-xs font-semibold text-[#b91c1c]">{standaloneRoleError}</p>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setStandaloneRoleOpen(false)}
                        className="px-4 py-2 rounded-md border border-[#e6d5de] text-xs font-bold text-[#5f4b54] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingStandaloneRole}
                        className="px-4 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
                      >
                        {savingStandaloneRole ? 'Saving Role...' : 'Save New Role'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {isSuperAdmin && (
                <RoleAccountsSetupCard
                  presets={ROLE_PRESETS}
                  users={users}
                  admins={admins}
                  lang={lang}
                  onCreated={loadCPanelData}
                  showToast={showToast}
                />
              )}

              {/* Honest Password Security Notice */}
              <div className="rounded-xl bg-[#fcf8fa] border border-[#e6d5de] px-5 py-3.5 flex flex-wrap items-center gap-3 text-xs text-[#5f4b54]">
                <Lock className="w-4 h-4 text-[#7a1c4b] shrink-0" />
                <p className="flex-1 min-w-[240px]">
                  <strong className="text-[#521031]">Password Security:</strong> For safety, user passwords are encrypted by Firebase Authentication and cannot be viewed by anyone—including Super Admin or General Admin. Use <strong>Send Password Reset</strong> on any account below to let that user securely set a new password.
                </p>
              </div>

              {isGeneralAdmin && (
                <form
                  onSubmit={handleCreateAccount}
                  className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5"
                >
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#521031]">
                      {isSuperAdmin
                        ? 'Create Super Admin, General Admin, Staff, Cashier, or Student Account'
                        : 'Create Staff / Teacher, Cashier, or Approved Student Account'}
                    </h2>
                    <p className="text-xs text-[#5f4b54] mt-0.5">
                      {isSuperAdmin
                        ? 'Provisioning uses an isolated Firebase session so you stay signed in. New users receive a verification email to activate write permissions.'
                        : 'General Admin can create Staff/Teacher, Cashier, and Student accounts plus custom staff roles. Only Super Admin can create or modify Super Admin / General Admin accounts.'}
                    </p>
                  </div>

                {/* Newly Created Staff Credentials & Dedicated Link Card */}
                {lastCreatedStaffCard && (
                  <div className="bg-[#f0fdf4] border-2 border-[#86efac] rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[#166534] font-bold text-sm">
                        <CheckCircle2 className="w-5 h-5 text-[#16a34a]" />
                        <span>Staff / Faculty Account Successfully Created!</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLastCreatedStaffCard(null)}
                        className="text-xs text-[#166534] hover:underline cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3 text-xs bg-white rounded-lg p-3 border border-[#bbf7d0]">
                      <div>
                        <span className="text-[#5f4b54] block">Username:</span>
                        <strong className="font-mono text-[#15803d]">@{lastCreatedStaffCard.username}</strong>
                      </div>
                      <div>
                        <span className="text-[#5f4b54] block">Login Email:</span>
                        <strong className="text-[#15803d]">{lastCreatedStaffCard.email}</strong>
                      </div>
                      <div>
                        <span className="text-[#5f4b54] block">Assigned Role:</span>
                        <strong className="text-[#15803d]">{lastCreatedStaffCard.roleLabel}</strong>
                      </div>
                    </div>
                    <div className="pt-1">
                      <p className="text-xs text-[#166534] font-semibold mb-1">
                        Dedicated Staff &amp; Faculty cPanel Portal Link (give this URL to your staff member):
                      </p>
                      <div className="flex items-center gap-2 bg-white rounded-lg p-2 border border-[#bbf7d0]">
                        <input
                          type="text"
                          readOnly
                          value={lastCreatedStaffCard.cpanelUrl}
                          className="flex-1 min-w-0 bg-transparent text-xs font-mono text-[#1e293b] select-all outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(lastCreatedStaffCard.cpanelUrl);
                            setCopiedCPanelUrl(true);
                            setTimeout(() => setCopiedCPanelUrl(false), 2500);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#16a34a] text-white text-xs font-bold hover:bg-[#15803d] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedCPanelUrl ? 'Copied Link!' : 'Copy cPanel Link'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick Role Presets */}
                <div className="flex flex-wrap gap-2">
                  {ROLE_PRESETS.filter(
                    (preset) =>
                      isSuperAdmin ||
                      (preset.staffRole !== 'superadmin' && preset.staffRole !== 'admin')
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="px-3 py-1.5 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                    >
                      Preset: {preset.username} ({ROLE_LABELS[preset.staffRole]})
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g., Pastor Samuel Bekele"
                      className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Username *</label>
                    <input
                      type="text"
                      required
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value.toLowerCase())}
                      placeholder="teacher1"
                      className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="staff@example.com"
                      className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Initial Password * (min 6 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter a secure password"
                      className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Phone</label>
                    <div className="flex gap-1.5">
                      <select
                        value={newPhoneCode}
                        onChange={(e) => setNewPhoneCode(e.target.value)}
                        className="w-24 px-2 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        placeholder="917 089 715"
                        className="flex-1 min-w-0 px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                      Department / Program Track
                    </label>
                    <input
                      type="text"
                      value={newTrack}
                      onChange={(e) => setNewTrack(e.target.value)}
                      placeholder="e.g., Faculty & Instruction or Bachelor of Theology (BTh)"
                      className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
                    />
                  </div>
                </div>

                {/* Role Assignment: Select Role or Add New Role */}
                <div className="rounded-xl border border-[#e6d5de] bg-[#fcf8fa] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
                        Staff Role Assignment: Select Existing Role or Add New Custom Role
                      </p>
                      <p className="text-xs text-[#5f4b54]">
                        Choose from system/custom roles or create a new custom role with assigned permissions.
                      </p>
                    </div>
                    <div className="inline-flex rounded-lg border border-[#d6c2cb] p-0.5 bg-white">
                      <button
                        type="button"
                        onClick={() => setRoleMode('select')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                          roleMode === 'select'
                            ? 'bg-[#7a1c4b] text-white'
                            : 'text-[#5f4b54] hover:text-[#7a1c4b]'
                        }`}
                      >
                        Select Role
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRoleMode('create_new');
                          if (newRole === 'student') setNewRole('staff');
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                          roleMode === 'create_new'
                            ? 'bg-[#7a1c4b] text-white'
                            : 'text-[#5f4b54] hover:text-[#7a1c4b]'
                        }`}
                      >
                        + Add New Role
                      </button>
                    </div>
                  </div>

                  {roleMode === 'select' ? (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                          System Access Tier *
                        </label>
                        <select
                          value={newRole}
                          onChange={(e) => {
                            const val = e.target.value as StaffRole;
                            setNewRole(val);
                            if (val !== 'staff' && val !== 'admin') {
                              setSelectedCustomRoleName('');
                            }
                          }}
                          className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                        >
                          {isSuperAdmin && <option value="superadmin">Super Admin (Full Control)</option>}
                          {isSuperAdmin && <option value="admin">General Admin</option>}
                          <option value="staff">Staff / Teacher Admin</option>
                          <option value="cashier">Cashier Admin</option>
                          <option value="student">Approved Student</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                          Select Custom Role / Title (Optional)
                        </label>
                        <select
                          value={selectedCustomRoleName}
                          onChange={(e) => setSelectedCustomRoleName(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                        >
                          <option value="">Standard ({ROLE_LABELS[newRole]})</option>
                          {customRoles.map((r) => (
                            <option key={r.id} value={r.roleName}>
                              {r.roleName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 pt-1 border-t border-[#e6d5de]">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                            New Role Title * (e.g. Dean of Students, Registrar, Campus Pastor)
                          </label>
                          <input
                            type="text"
                            required={roleMode === 'create_new'}
                            value={newCustomRoleName}
                            onChange={(e) => setNewCustomRoleName(e.target.value)}
                            placeholder="e.g. Academic Dean or Registrar"
                            className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                            Base Security Clearance *
                          </label>
                          <select
                            value={newRole}
                            onChange={(e) => setNewRole(e.target.value as StaffRole)}
                            className="w-full px-3 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                          >
                            <option value="staff">Staff / Faculty Lecturer</option>
                            <option value="cashier">Finance Cashier</option>
                            {isSuperAdmin && <option value="admin">General Administrator</option>}
                            {isSuperAdmin && <option value="superadmin">Super Admin</option>}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#2a1f24] mb-2">
                          Granular Role Capabilities &amp; Permissions
                        </label>
                        <div className="grid sm:grid-cols-2 gap-2 text-xs">
                          <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newRoleCanManageCourses}
                              onChange={(e) => setNewRoleCanManageCourses(e.target.checked)}
                              className="rounded text-[#7a1c4b]"
                            />
                            <span>Can Manage Courses &amp; Lessons</span>
                          </label>
                          <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newRoleCanApproveStudents}
                              onChange={(e) => setNewRoleCanApproveStudents(e.target.checked)}
                              className="rounded text-[#7a1c4b]"
                            />
                            <span>Can Approve Student Registrations</span>
                          </label>
                          <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newRoleCanSendOfficialLetters}
                              onChange={(e) => setNewRoleCanSendOfficialLetters(e.target.checked)}
                              className="rounded text-[#7a1c4b]"
                            />
                            <span>Can Send Official Letters &amp; Notices</span>
                          </label>
                          <label className="flex items-center gap-2 p-2.5 rounded bg-white border border-[#e6d5de] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newRoleCanJoinAdminAudioCalls}
                              onChange={(e) => setNewRoleCanJoinAdminAudioCalls(e.target.checked)}
                              className="rounded text-[#7a1c4b]"
                            />
                            <span>Can Join Admin Audio Calls</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {newRole === 'student' && roleMode === 'select' && (
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#e6d5de]">
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-[#2a1f24] mb-1">Tuition Total</label>
                        <input
                          type="number"
                          min={0}
                          value={newTuition}
                          onChange={(e) => setNewTuition(e.target.value)}
                          className="w-full px-2.5 py-2 bg-white border border-[#e6d5de] rounded-md text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#2a1f24] mb-1">Currency</label>
                        <select
                          value={newCurrency}
                          onChange={(e) => setNewCurrency(e.target.value as CurrencyCode)}
                          className="w-full px-2 py-2 bg-white border border-[#e6d5de] rounded-md text-xs"
                        >
                          <option value="ETB">ETB</option>
                          <option value="USD">USD</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {accountError && (
                  <p className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
                    {accountError}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={creatingAccount}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {creatingAccount ? 'Creating Account...' : 'Create Account'}
                  </button>
                </div>
                </form>
              )}

              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de]">
                  <h3 className="font-sans font-bold text-sm text-[#521031]">
                    Assigned Staff &amp; Admin Directory ({admins.length})
                  </h3>
                </div>
                {admins.length === 0 ? (
                  <p className="p-8 text-xs text-[#5f4b54]">
                    Only the bootstrapped Super Admin account is currently active. Use the form above to add General Admin, Staff/Teacher, or Cashier accounts.
                  </p>
                ) : (
                  <div className="divide-y divide-[#f1e6ec]">
                    {admins.map((adm) => (
                      <AdminDirectoryRow
                        key={adm.uid}
                        record={adm}
                        isSuperAdmin={isSuperAdmin}
                        canManageRow={
                          isSuperAdmin || (isGeneralAdmin && (adm.role === 'staff' || adm.role === 'cashier'))
                        }
                        canResetPassword={isSuperAdmin || (isGeneralAdmin && adm.role !== 'superadmin')}
                        onSendReset={async () => {
                          await sendPasswordReset(adm.email);
                          showToast(`Password reset email sent to ${adm.email}.`);
                        }}
                        onUpdate={async (nextRole) => {
                          await updateAdminRole(adm.uid, {
                            email: adm.email,
                            role: nextRole,
                            username: adm.username,
                            displayName: adm.displayName,
                          });
                          await loadCPanelData();
                          showToast(`Updated role for ${adm.email} to ${ROLE_LABELS[nextRole]}.`);
                        }}
                        onRevoke={async () => {
                          await revokeAdminRole(adm.uid);
                          await loadCPanelData();
                          showToast(`Revoked admin role for ${adm.email}.`);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <DynamicGovernancePanel
                lang={lang}
                customRoles={customRoles}
                assignments={teacherAssignments}
                admins={admins}
                onReload={loadCPanelData}
                showToast={showToast}
              />
            </div>
          )}

          {tab === 'communications' && (
            <CampusCommHubPanel
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || user.email || 'Staff'}
              staffRole={staffRole}
              usersDirectory={users}
              adminsDirectory={admins}
              wsConnected={wsConnected}
              onlineStaff={onlineStaff}
              lastLiveComm={lastLiveComm}
              activeCall={activeCall}
              onStartAudioCall={onStartAudioCall}
              onBroadcastCommunication={onBroadcastCommunication || (() => undefined)}
              showToast={showToast}
            />
          )}

          {tab === 'certificates' && (canManagePayments || isGeneralAdmin) && (
            <AdminCertificatesPanel
              adminUser={user}
              canEditTemplates={isGeneralAdmin}
              users={users}
              payments={payments}
              showToast={showToast}
            />
          )}

          {tab === 'live_sessions' && canManageContent && (
            <LiveSessionsManagerPanel
              currentUserUid={user.uid}
              sessions={liveSessions}
              onRefresh={onLiveSessionsChanged}
            />
          )}

          {tab === 'news' && canManageContent && (
            <NewsManagerPanel
              authorUid={user.uid}
              authorName={profile?.displayName || user.displayName || 'IBC Administration'}
              posts={newsPosts}
              onNewsChanged={onNewsChanged}
              showToast={showToast}
            />
          )}

          {tab === 'search' && (
            <StudentLookupPanel
              users={users}
              registrations={registrations}
              payments={payments}
              applications={applications}
              onPreviewDoc={(doc) => setPreviewDoc(doc)}
              showToast={showToast}
            />
          )}

          {tab === 'registrations' && (canManagePayments || isGeneralAdmin) && (
            <div className="space-y-6">
              {isSuperAdmin && (
                <RegistrationIntakeControlCard
                  openDraft={intakeOpenDraft}
                  labelDraft={intakeLabelDraft}
                  saving={savingIntake}
                  onToggleOpen={setIntakeOpenDraft}
                  onChangeLabel={setIntakeLabelDraft}
                  onSubmit={handleSaveIntakeSettings}
                />
              )}
              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-sans font-bold text-sm text-[#521031]">
                      Student &amp; Staff Registrations &amp; Fee Verification ({filteredRegistrations.length})
                    </h2>
                    <p className="text-xs text-[#5f4b54] mt-0.5">
                      Cashier &amp; Admin verification desk: inspect ID-size portraits, passport/ID scans, transcripts, supportive letters, and bank fee receipts before unlocking dashboard access.
                    </p>
                  </div>
                  <div className="relative min-w-[220px]">
                    <Search className="w-3.5 h-3.5 text-[#7a1c4b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={regSearch}
                      onChange={(e) => setRegSearch(e.target.value)}
                      placeholder="Search ID, phone, email, or ref..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#e6d5de] rounded-md focus:outline-none focus:border-[#7a1c4b]"
                    />
                  </div>
                </div>
                {filteredRegistrations.length === 0 ? (
                  <p className="p-8 text-xs text-[#5f4b54]">No student or staff registration dossiers match this search.</p>
                ) : (
                  <div className="divide-y divide-[#f1e6ec]">
                    {filteredRegistrations.map((reg) => (
                      <StudentRegistrationRow
                        key={reg.userId}
                        dossier={reg}
                        canManualApprove={isGeneralAdmin}
                        onPreviewDoc={(doc) => setPreviewDoc(doc)}
                        onVerifyAndUnlock={async (nextNote) => {
                          await verifyFeeAndUnlockRegistration(reg.userId, nextNote);
                          await loadCPanelData();
                          showToast(`Verified fee & unlocked dashboard for ${reg.fullName}.`);
                        }}
                        onUpdate={async (nextStatus, nextNote) => {
                          await updateStudentRegistrationStatus(reg.userId, nextStatus, nextNote);
                          const existingUser = users.find((u) => u.userId === reg.userId);
                          if (existingUser) {
                            await adminUpdateUserRecord(reg.userId, {
                              approvalStatus: nextStatus,
                              approvalNote: nextNote,
                              programTrack: existingUser.programTrack || reg.programTrack,
                              studentIdCode: existingUser.studentIdCode,
                              tuitionTotal: Number(existingUser.tuitionTotal ?? 0),
                              tuitionCurrency: existingUser.tuitionCurrency === 'USD' ? 'USD' : 'ETB',
                            }).catch(() => undefined);
                          }
                          await loadCPanelData();
                          showToast(`Marked ${reg.fullName} as ${nextStatus}.`);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'teacher_apps' && isGeneralAdmin && (
            <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
              <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de]">
                <h2 className="font-sans font-bold text-sm text-[#521031]">
                  Faculty &amp; Teacher Applications ({teacherApps.length})
                </h2>
                <p className="text-xs text-[#5f4b54] mt-0.5">
                  Evaluate theological qualifications, teaching specializations, and ministry experience.
                </p>
              </div>
              {teacherApps.length === 0 ? (
                <p className="p-8 text-xs text-[#5f4b54]">No teacher applications submitted yet.</p>
              ) : (
                <div className="divide-y divide-[#f1e6ec]">
                  {teacherApps.map((app) => (
                    <TeacherApplicationRow
                      key={app.id}
                      app={app}
                      onUpdate={async (nextStatus, nextNote) => {
                        await updateTeacherApplicationStatus(app.id, nextStatus, nextNote);
                        await loadCPanelData();
                        showToast(`Updated teacher application for ${app.fullName}.`);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'faculty_inbox' && canManageContent && (
            <FacultyChatPanel
              mode="faculty"
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Faculty'}
            />
          )}

          {tab === 'users' && (
            <div className="space-y-6">
              <StudentLookupPanel
                users={users}
                registrations={registrations}
                payments={payments}
                applications={applications}
                onPreviewDoc={(doc) => setPreviewDoc(doc)}
                showToast={showToast}
              />

              <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
                <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-sans font-bold text-sm text-[#521031]">
                    {isGeneralAdmin
                      ? `Approvals & Student Accounts (${filteredUsers.length})`
                      : `Registered Roster — Read Only (${filteredUsers.length})`}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-[#7a1c4b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Filter by ID, phone, or email..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#e6d5de] rounded-md focus:outline-none focus:border-[#7a1c4b]"
                      />
                    </div>
                    <select
                      value={userFilter}
                      onChange={(e) => setUserFilter(e.target.value as 'all' | ApprovalStatus)}
                      className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#e6d5de] rounded-md"
                    >
                      <option value="all">All Statuses</option>
                      <option value="pending">Pending ({pendingUsersCount})</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                {filteredUsers.length === 0 ? (
                  <p className="p-8 text-xs text-[#5f4b54]">No accounts match this filter.</p>
                ) : (
                  <div className="divide-y divide-[#f1e6ec]">
                    {filteredUsers.map((u) => (
                      <CPanelUserRow
                        key={u.userId}
                        record={u}
                        isSuperAdmin={isSuperAdmin}
                        canEdit={
                          isSuperAdmin ||
                          (isGeneralAdmin &&
                            (u.role === 'student' || u.staffRole === 'staff' || u.staffRole === 'cashier'))
                        }
                        canChangeRole={
                          isSuperAdmin ||
                          (isGeneralAdmin &&
                            (u.role === 'student' || u.staffRole === 'staff' || u.staffRole === 'cashier'))
                        }
                        canResetPassword={
                          isSuperAdmin || (isGeneralAdmin && u.staffRole !== 'superadmin')
                        }
                        onSendReset={async () => {
                          await sendPasswordReset(u.email);
                          showToast(`Password reset email sent to ${u.email}.`);
                        }}
                        onSave={async (next) => {
                          await adminUpdateUserRecord(u.userId, next);
                          if (next.staffRole) {
                            const canSyncAdmin =
                              isSuperAdmin ||
                              next.staffRole === 'student' ||
                              next.staffRole === 'staff' ||
                              next.staffRole === 'cashier';
                            if (canSyncAdmin) {
                              if (next.staffRole === 'student') {
                                await revokeAdminRole(u.userId).catch(() => undefined);
                              } else {
                                await updateAdminRole(u.userId, {
                                  email: u.email,
                                  role: next.staffRole,
                                  username: u.username,
                                  displayName: u.displayName,
                                });
                              }
                            }
                          }
                          await loadCPanelData();
                          showToast(`Saved account for ${u.displayName}.`);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-6">
              <StudentLookupPanel
                users={users}
                registrations={registrations}
                payments={payments}
                applications={applications}
                title="Search Student Payments & Payment Links"
                subtitle="Search by Student ID, Passport/National ID, Phone, or Email to inspect payments and copy or send each student's payment link."
                onPreviewDoc={(doc) => setPreviewDoc(doc)}
                showToast={showToast}
              />
              <AdminPaymentsPanel
                users={users}
                payments={payments}
                readOnly={!canManagePayments}
                onPaymentsChanged={loadCPanelData}
                showToast={showToast}
              />
              {canManagePayments && (
                <AdminScholarshipsPanel
                  scholarships={scholarships}
                  onChanged={loadCPanelData}
                  showToast={showToast}
                />
              )}
            </div>
          )}

          {tab === 'applications' && (canManagePayments || isGeneralAdmin) && (
            <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
              <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-sans font-bold text-sm text-[#521031]">
                  Admission &amp; School Administration Applications ({filteredApps.length})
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
              {filteredApps.length === 0 ? (
                <p className="p-8 text-xs text-[#5f4b54]">No admission applications found.</p>
              ) : (
                <div className="divide-y divide-[#f1e6ec]">
                  {filteredApps.map((app) => (
                    <CPanelAppRow
                      key={app.id}
                      app={app}
                      canEditDecision={isGeneralAdmin}
                      onPreviewDoc={(doc) => setPreviewDoc(doc)}
                      onUpdate={async (nextStatus, nextNote) => {
                        await updateApplicationAdmin(app.id, {
                          status: nextStatus,
                          adminNote: nextNote,
                          program: app.program,
                        });
                        await loadCPanelData();
                        showToast(`Updated application for ${app.fullName}.`);
                      }}
                      onDelete={async () => {
                        await deleteApplicationAdmin(app.id);
                        await loadCPanelData();
                        showToast(`Deleted application for ${app.fullName}.`);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'announcements' && canManageContent && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateAnnouncement}
                className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-bold text-[#521031]">
                  Publish Campus Announcement
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2a1f24] mb-1">Category</label>
                    <select
                      value={annCat}
                      onChange={(e) => setAnnCat(e.target.value as AnnouncementCategory)}
                      className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm"
                    >
                      <option value="academic">Academic</option>
                      <option value="admissions">Admissions</option>
                      <option value="chapel">Chapel</option>
                      <option value="general">General</option>
                    </select>
                  </div>
                </div>
                <textarea
                  required
                  rows={3}
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={creatingAnn}
                    className="px-4 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold cursor-pointer"
                  >
                    {creatingAnn ? 'Publishing...' : 'Publish Announcement'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-[#e6d5de] rounded-xl divide-y divide-[#f1e6ec]">
                {announcements.length === 0 ? (
                  <p className="p-8 text-xs text-[#5f4b54]">No live announcements yet.</p>
                ) : (
                  announcements.map((a) => (
                    <div key={a.id} className="p-5 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs uppercase text-[#2e7d32] font-semibold">
                          {a.category}
                        </p>
                        <h4 className="font-bold text-sm text-[#2a1f24] mt-0.5">{a.title}</h4>
                        <p className="text-xs text-[#5f4b54] mt-1">{a.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAnnouncementAdmin(a.id);
                          await onAnnouncementsChanged();
                          showToast('Announcement deleted.');
                        }}
                        className="p-2 rounded border border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                        aria-label="Delete announcement"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'hybrid_campus' && (canManageContent || isGeneralAdmin) && (
            <HybridLearningPanel
              mode="teacher"
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Instructor'}
              isGeneralAdmin={isGeneralAdmin}
              adminsDirectory={admins}
              studentsDirectory={users}
              showToast={showToast}
            />
          )}

          {tab === 'scores' && (canManageContent || isGeneralAdmin) && (
            <StudentScoresPanel
              mode="admin"
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Instructor'}
              studentsDirectory={users}
              showToast={showToast}
            />
          )}

          {tab === 'ai_chat' && (
            <CollegeChatHub
              currentUserUid={user.uid}
              currentUserName={profile?.displayName || user.displayName || 'Admin'}
              staffRole={staffRole}
              studentProfile={profile}
              usersDirectory={users}
              adminsDirectory={admins}
              wsConnected={wsConnected}
              onlineStaff={onlineStaff}
              lastLiveComm={lastLiveComm}
              activeCall={activeCall}
              onStartAudioCall={onStartAudioCall}
              onBroadcastCommunication={onBroadcastCommunication}
              showToast={showToast}
            />
          )}

          {tab === 'security' && isGeneralAdmin && (
            <SuperAdminSecurityPanel
              devices={securityDevices}
              restoringFingerprint={restoringFingerprint}
              onRefresh={() => void loadCPanelData()}
              onRestore={(fp) => void handleRestoreDevice(fp)}
            />
          )}

          {tab === 'sop' && <CampusSevenStageSopPanel />}
        </section>
      </div>

      <RegistrationDocumentModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}

function AdminDirectoryRow({
  record,
  isSuperAdmin,
  canManageRow,
  canResetPassword,
  onSendReset,
  onUpdate,
  onRevoke,
}: {
  record: AdminDirectoryRecord;
  isSuperAdmin: boolean;
  canManageRow: boolean;
  canResetPassword: boolean;
  onSendReset: () => Promise<void>;
  onUpdate: (role: AdminAssignableRole) => Promise<void>;
  onRevoke: () => Promise<void>;
}) {
  const [role, setRole] = useState<AdminAssignableRole>(record.role);
  const [busy, setBusy] = useState(false);

  return (
    <div className="p-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="font-bold text-sm text-[#2a1f24]">
          {record.displayName || record.email}
          {record.username && (
            <span className="font-mono text-xs text-[#7a1c4b] ml-2">@{record.username}</span>
          )}
        </p>
        <p className="text-xs text-[#5f4b54] mt-0.5">
          {record.email} · Current: {ROLE_LABELS[record.role]}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canResetPassword && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onSendReset();
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[#521031] text-xs font-bold hover:border-[#7a1c4b] disabled:opacity-40 cursor-pointer"
          >
            <Mail className="w-3 h-3" />
            Send Password Reset
          </button>
        )}
        {canManageRow && (
          <>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminAssignableRole)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-[#fcf8fa] border border-[#e6d5de] rounded"
            >
              {isSuperAdmin && <option value="superadmin">Super Admin</option>}
              {isSuperAdmin && <option value="admin">General Admin</option>}
              <option value="staff">Staff / Teacher Admin</option>
              <option value="cashier">Cashier Admin</option>
            </select>
            <button
              type="button"
              disabled={busy || role === record.role}
              onClick={async () => {
                setBusy(true);
                try {
                  await onUpdate(role);
                } finally {
                  setBusy(false);
                }
              }}
              className="px-3 py-1.5 rounded bg-[#7a1c4b] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Save Role
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onRevoke();
                } finally {
                  setBusy(false);
                }
              }}
              className="px-3 py-1.5 rounded border border-[#fecaca] text-[#b91c1c] text-xs font-bold hover:bg-[#fef2f2] cursor-pointer"
            >
              Revoke
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function CPanelUserRow({
  record,
  isSuperAdmin,
  canEdit,
  canChangeRole,
  canResetPassword,
  onSendReset,
  onSave,
}: {
  record: UserProfileRecord;
  isSuperAdmin: boolean;
  canEdit: boolean;
  canChangeRole: boolean;
  canResetPassword: boolean;
  onSendReset: () => Promise<void>;
  onSave: (next: {
    role?: 'student' | 'admin';
    staffRole?: StaffRole;
    approvalStatus: ApprovalStatus;
    approvalNote: string;
    programTrack: string;
    studentIdCode: string;
    tuitionTotal: number;
    tuitionCurrency: CurrencyCode;
  }) => Promise<void>;
}) {
  const effectiveStatus = getEffectiveApprovalStatus(record, record.role === 'admin');
  const [status, setStatus] = useState<ApprovalStatus>(effectiveStatus);
  const [staffRole, setStaffRole] = useState<StaffRole>(
    record.staffRole || (record.role === 'admin' ? 'admin' : 'student')
  );
  const [studentIdCode, setStudentIdCode] = useState(record.studentIdCode);
  const [programTrack, setProgramTrack] = useState(record.programTrack || PROGRAMS_OVERVIEW[0].name);
  const [tuitionTotal, setTuitionTotal] = useState(String(record.tuitionTotal ?? 0));
  const [tuitionCurrency, setTuitionCurrency] = useState<CurrencyCode>(
    record.tuitionCurrency === 'USD' ? 'USD' : 'ETB'
  );
  const [note, setNote] = useState(record.approvalNote || '');
  const [busy, setBusy] = useState(false);

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-sm text-[#2a1f24]">
            {record.displayName}
            {record.username && (
              <span className="font-mono text-xs text-[#7a1c4b] ml-2">@{record.username}</span>
            )}
          </p>
          <p className="text-xs text-[#5f4b54] mt-0.5 tabular-nums">
            {record.email} · {record.studentIdCode} · {ROLE_LABELS[staffRole]} ·{' '}
            <span
              className={
                effectiveStatus === 'approved'
                  ? 'text-[#2e7d32] font-semibold'
                  : effectiveStatus === 'rejected'
                  ? 'text-[#b91c1c] font-semibold'
                  : 'text-[#c98f06] font-semibold'
              }
            >
              {effectiveStatus}
            </span>
          </p>
        </div>
        {canResetPassword && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onSendReset();
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-[#fcf8fa] text-[#521031] text-xs font-bold hover:border-[#7a1c4b] disabled:opacity-40 cursor-pointer"
          >
            <Mail className="w-3 h-3" />
            Send Password Reset
          </button>
        )}
      </div>

      {canEdit && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ApprovalStatus)}
            className="px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          {canChangeRole && (
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as StaffRole)}
              className="px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
            >
              <option value="student">Student</option>
              <option value="cashier">Cashier</option>
              <option value="staff">Staff / Teacher</option>
              {isSuperAdmin && <option value="admin">General Admin</option>}
              {isSuperAdmin && <option value="superadmin">Super Admin</option>}
            </select>
          )}
          <input
            type="text"
            value={studentIdCode}
            onChange={(e) => setStudentIdCode(e.target.value)}
            placeholder="IBC ID Code"
            className="px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs font-mono"
          />
          <input
            type="number"
            min={0}
            value={tuitionTotal}
            onChange={(e) => setTuitionTotal(e.target.value)}
            placeholder="Tuition"
            className="px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs tabular-nums"
          />
          <select
            value={tuitionCurrency}
            onChange={(e) => setTuitionCurrency(e.target.value as CurrencyCode)}
            className="px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
          >
            <option value="ETB">ETB</option>
            <option value="USD">USD</option>
          </select>
          <input
            type="text"
            value={programTrack}
            onChange={(e) => setProgramTrack(e.target.value)}
            placeholder="Program Track"
            className="sm:col-span-2 px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Admin note..."
            className="sm:col-span-2 px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave({
                  ...(canChangeRole
                    ? {
                        role: staffRole === 'student' ? 'student' : 'admin',
                        staffRole,
                      }
                    : {}),
                  approvalStatus: status,
                  approvalNote: note,
                  programTrack,
                  studentIdCode,
                  tuitionTotal: Number(tuitionTotal) || 0,
                  tuitionCurrency,
                });
              } finally {
                setBusy(false);
              }
            }}
            className="px-3 py-1.5 rounded bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Saving...' : 'Save Account'}
          </button>
        </div>
      )}
    </div>
  );
}

function CPanelAppRow({
  app,
  canEditDecision,
  onPreviewDoc,
  onUpdate,
  onDelete,
}: {
  app: ApplicationRecord;
  canEditDecision: boolean;
  onPreviewDoc: (doc: PreviewableDocument) => void;
  onUpdate: (status: ApplicationStatus, note: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [status, setStatus] = useState<ApplicationStatus>(app.status);
  const [note, setNote] = useState(app.adminNote || '');
  const [busy, setBusy] = useState(false);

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

  const fullNameLine =
    app.firstName && app.fathersName && app.lastName
      ? `${app.firstName} ${app.fathersName} ${app.lastName}`
      : app.fullName;

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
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
              title="Inspect ID Portrait Photo"
              className="shrink-0 w-[60px] h-[76px] rounded border border-[#d6c2cb] overflow-hidden bg-[#fcf8fa] hover:border-[#7a1c4b] cursor-pointer"
            >
              <img
                src={app.idPhotoDataUrl}
                alt={`${app.fullName} ID`}
                className="w-full h-full object-cover"
              />
            </button>
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#f6eef2] text-[#7a1c4b] border border-[#e6d5de]">
                {app.applicationCategory || 'Admission'}
              </span>
              <span className="font-mono text-[11px] text-[#5f4b54] tabular-nums">
                Ref: {app.id}
              </span>
            </div>
            <p className="font-bold text-sm text-[#2a1f24]">
              {fullNameLine}
              {(app.gender || app.age) && (
                <span className="text-xs font-normal text-[#5f4b54] ml-2 tabular-nums">
                  ({[app.gender, app.age ? `Age ${app.age}` : ''].filter(Boolean).join(', ')})
                </span>
              )}
            </p>
            <p className="text-xs text-[#5f4b54] tabular-nums">
              {app.program} · WhatsApp/Phone: {app.whatsapp || app.phone}
              {app.email ? ` · ${app.email}` : ''} · {app.preferredLang}
            </p>
            {(app.idDocumentType || app.idNumber) && (
              <p className="text-xs text-[#5f4b54] tabular-nums">
                <strong>ID:</strong> {app.idDocumentType || 'Passport / National ID'} · No:{' '}
                <span className="font-mono text-[#521031] font-semibold">{app.idNumber || 'N/A'}</span>
              </p>
            )}
            {(app.emergencyContactName || app.emergencyContactEmail) && (
              <p className="text-xs text-[#5f4b54]">
                <strong>Emergency Contact:</strong> {app.emergencyContactName || 'N/A'}
                {app.emergencyContactEmail ? ` (${app.emergencyContactEmail})` : ''}
              </p>
            )}
            {(app.feeNotificationChannel || app.bankNameUsed || app.paymentTransactionReference) && (
              <p className="text-xs text-[#5f4b54] tabular-nums">
                <strong>Fee Notification:</strong> {app.feeNotificationChannel || 'WhatsApp & Email'}
                {app.bankNameUsed ? ` · Bank: ${app.bankNameUsed}` : ''}
                {app.paymentTransactionReference ? ` · Ref: ${app.paymentTransactionReference}` : ''}
              </p>
            )}
            {app.notes && <p className="text-xs text-[#5f4b54] italic">“{app.notes}”</p>}
          </div>
        </div>
      </div>

      {/* Uploaded Dossier Document Previews & Fee Link Notifications */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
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
          Fee Payment Link
        </a>
      </div>

      {canEditDecision && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
            className="px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
          >
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="admitted">Admitted</option>
            <option value="waitlisted">Waitlisted</option>
          </select>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Counselor note..."
            className="flex-1 min-w-[180px] px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onUpdate(status, note);
              } finally {
                setBusy(false);
              }
            }}
            className="px-3 py-1.5 rounded bg-[#7a1c4b] text-white text-xs font-bold cursor-pointer"
          >
            Update
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onDelete();
              } finally {
                setBusy(false);
              }
            }}
            className="px-3 py-1.5 rounded border border-[#fecaca] text-[#b91c1c] text-xs font-bold cursor-pointer"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function buildWhatsAppHref(rawPhone: string): string | null {
  const digits = (rawPhone || '').replace(/[^\d]/g, '');
  return digits.length >= 7 ? `https://wa.me/${digits}` : null;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StudentRegistrationRow({
  dossier,
  canManualApprove,
  onPreviewDoc,
  onVerifyAndUnlock,
  onUpdate,
}: {
  dossier: StudentRegistrationDossier;
  canManualApprove: boolean;
  onPreviewDoc: (doc: PreviewableDocument) => void;
  onVerifyAndUnlock: (adminNote: string) => Promise<void>;
  onUpdate: (status: ApprovalStatus, adminNote: string) => Promise<void>;
}) {
  const [note, setNote] = useState(dossier.adminNote || '');
  const [busy, setBusy] = useState(false);
  const waHref = buildWhatsAppHref(dossier.whatsapp);

  const structuredName = [dossier.firstName, dossier.secondName, dossier.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  const displayFullName = structuredName || dossier.fullName;
  const applicantRoleLabel = dossier.applicantRole || 'Student';
  const feeVerified = Boolean(dossier.isRegistrationFeePaidAndVerified);

  const statusTone =
    dossier.status === 'approved'
      ? 'text-[#2e7d32]'
      : dossier.status === 'rejected'
      ? 'text-[#b91c1c]'
      : 'text-[#c98f06]';

  const commit = async (nextStatus: ApprovalStatus) => {
    setBusy(true);
    try {
      await onUpdate(nextStatus, note);
    } finally {
      setBusy(false);
    }
  };

  const commitVerifyUnlock = async () => {
    setBusy(true);
    try {
      await onVerifyAndUnlock(note);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-5 space-y-4">
      <div className="flex flex-wrap items-start gap-4">
        {/* 35×45 mm official portrait preview */}
        <div className="w-[70px] h-[90px] rounded-md border border-[#e6d5de] bg-[#fcf8fa] overflow-hidden shrink-0 flex items-center justify-center">
          {dossier.idPhotoDataUrl ? (
            <img
              src={dossier.idPhotoDataUrl}
              alt={`${displayFullName} ID portrait`}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[10px] font-semibold text-[#5f4b54] text-center px-1">
              35×45 mm
            </span>
          )}
        </div>

        <div className="flex-1 min-w-[240px] space-y-1.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-sm text-[#2a1f24]">{displayFullName}</h3>
                {dossier.username && (
                  <span className="font-mono text-xs text-[#7a1c4b]">@{dossier.username}</span>
                )}
                <span className="px-2 py-0.5 rounded border border-[#e6d5de] bg-[#fcf8fa] font-mono text-[10px] font-bold uppercase text-[#521031]">
                  {applicantRoleLabel}
                </span>
                {dossier.seekingScholarship && (
                  <span className="px-2 py-0.5 rounded border border-[#fde68a] bg-[#fffbeb] font-mono text-[10px] font-bold uppercase text-[#92400e]">
                    Scholarship Applicant
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5f4b54] tabular-nums mt-0.5">
                {dossier.programTrack} · {dossier.studyMode} · {dossier.nationality}
                {typeof dossier.age === 'number' ? ` · Age ${dossier.age}` : ''}
                {dossier.gender ? ` · ${dossier.gender}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold uppercase whitespace-nowrap ${
                  feeVerified
                    ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#2e7d32]'
                    : 'border-[#fde68a] bg-[#fffbeb] text-[#c98f06]'
                }`}
              >
                {feeVerified ? 'Fee Verified' : 'Pending Fee Check'}
              </span>
              <span className={`font-mono text-[11px] font-bold uppercase whitespace-nowrap ${statusTone}`}>
                {dossier.status}
              </span>
            </div>
          </div>

          <p className="text-xs text-[#5f4b54] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{dossier.email}</span>
            <span>·</span>
            <span>Tel: {dossier.phone}</span>
            {dossier.whatsapp && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span>WA: {dossier.whatsapp}</span>
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Message ${displayFullName} on WhatsApp`}
                      title="WhatsApp"
                      className="w-6 h-6 rounded-md bg-[#25D366] text-white inline-flex items-center justify-center hover:brightness-95"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                    </a>
                  )}
                </span>
              </>
            )}
          </p>

          <p className="text-xs text-[#5f4b54] tabular-nums">
            Highest Education: <strong className="text-[#2a1f24]">{dossier.highestEducation}</strong> ·{' '}
            {dossier.idDocumentType}: <span className="font-mono text-[#2a1f24]">{dossier.idNumber}</span>
          </p>

          {(dossier.emergencyContactFullName || dossier.emergencyContactPhone) && (
            <p className="text-xs text-[#5f4b54] tabular-nums">
              Emergency Contact:{' '}
              <strong className="text-[#2a1f24]">
                {dossier.emergencyContactFullName || '—'}
              </strong>
              {dossier.emergencyContactPhone ? ` · ${dossier.emergencyContactPhone}` : ''}
            </p>
          )}

          {(dossier.bankNameUsed || dossier.paymentTransactionReference) && (
            <div className="bg-[#fcf8fa] border border-[#e6d5de] rounded-md px-3 py-2 text-xs text-[#2a1f24] flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
              <span>
                <strong className="text-[#521031]">Bank:</strong> {dossier.bankNameUsed || '—'}
              </span>
              <span>
                <strong className="text-[#521031]">Tx Ref:</strong>{' '}
                <span className="font-mono font-bold text-[#7a1c4b]">
                  {dossier.paymentTransactionReference || '—'}
                </span>
              </span>
            </div>
          )}

          {dossier.seekingScholarship && dossier.scholarshipNeedSummary && (
            <p className="text-xs text-[#78350f] bg-[#fffbeb] border border-[#fde68a] rounded-md px-3 py-1.5">
              <strong>Scholarship Note:</strong> {dossier.scholarshipNeedSummary}
            </p>
          )}

          {/* Document Inspection Triggers */}
          {(dossier.idScanName || dossier.transcriptName || dossier.cvName || dossier.supportiveLetterName || dossier.feeReceiptName) && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              {dossier.idScanName &&
                (dossier.idScanDataUrl ? (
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-white text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#7a1c4b]" />
                    View ID / Passport
                    {dossier.idScanSizeBytes ? (
                      <span className="text-[#5f4b54] tabular-nums">
                        ({formatBytes(dossier.idScanSizeBytes)})
                      </span>
                    ) : null}
                  </button>
                ) : (
                  <span className="text-xs text-[#5f4b54]">ID: {dossier.idScanName}</span>
                ))}

              {dossier.transcriptName &&
                (dossier.transcriptDataUrl ? (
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-white text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#7a1c4b]" />
                    View Transcript
                    {dossier.transcriptSizeBytes ? (
                      <span className="text-[#5f4b54] tabular-nums">
                        ({formatBytes(dossier.transcriptSizeBytes)})
                      </span>
                    ) : null}
                  </button>
                ) : (
                  <span className="text-xs text-[#5f4b54]">Transcript: {dossier.transcriptName}</span>
                ))}

              {dossier.cvName &&
                (dossier.cvDataUrl ? (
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-white text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#7a1c4b]" />
                    View CV
                    {dossier.cvSizeBytes ? (
                      <span className="text-[#5f4b54] tabular-nums">
                        ({formatBytes(dossier.cvSizeBytes)})
                      </span>
                    ) : null}
                  </button>
                ) : (
                  <span className="text-xs text-[#5f4b54]">CV: {dossier.cvName}</span>
                ))}

              {dossier.supportiveLetterName &&
                (dossier.supportiveLetterDataUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewDoc({
                        title: `${displayFullName} — Supportive Letter`,
                        fileName: dossier.supportiveLetterName || 'supportive-letter',
                        dataUrl: dossier.supportiveLetterDataUrl || '',
                        mimeType: dossier.supportiveLetterType,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-white text-xs font-semibold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#7a1c4b]" />
                    View Supportive Letter
                    {dossier.supportiveLetterSizeBytes ? (
                      <span className="text-[#5f4b54] tabular-nums">
                        ({formatBytes(dossier.supportiveLetterSizeBytes)})
                      </span>
                    ) : null}
                  </button>
                ) : (
                  <span className="text-xs text-[#5f4b54]">Supportive Letter: {dossier.supportiveLetterName}</span>
                ))}

              {dossier.feeReceiptName &&
                (dossier.feeReceiptDataUrl ? (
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#fde68a] bg-[#fffbeb] text-xs font-bold text-[#78350f] hover:border-[#c98f06] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#c98f06]" />
                    View Fee Receipt
                    {dossier.feeReceiptSizeBytes ? (
                      <span className="text-[#78350f]/80 tabular-nums">
                        ({formatBytes(dossier.feeReceiptSizeBytes)})
                      </span>
                    ) : null}
                  </button>
                ) : (
                  <span className="text-xs text-[#5f4b54]">Fee Receipt: {dossier.feeReceiptName}</span>
                ))}
            </div>
          )}

          {dossier.backgroundStatement && (
            <p className="text-xs text-[#2a1f24] bg-[#fcf8fa] border border-[#f1e6ec] rounded-md px-3 py-2 leading-relaxed mt-2">
              {dossier.backgroundStatement}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Cashier / Registrar review note (visible to applicant)..."
          className="flex-1 min-w-[200px] px-3 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => void commitVerifyUnlock()}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {busy ? 'Verifying...' : feeVerified ? 'Verified & Unlocked' : 'Verify Fee & Unlock Dashboard'}
        </button>
        {canManualApprove && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void commit('approved')}
            className="px-3 py-1.5 rounded border border-[#bbf7d0] bg-[#f0fdf4] text-[#2e7d32] text-xs font-bold hover:bg-[#dcfce7] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Approve
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => void commit('rejected')}
          className="px-3.5 py-1.5 rounded border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c] text-xs font-bold hover:bg-[#fee2e2] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Reject
        </button>
      </div>
    </div>
  );
}

function TeacherApplicationRow({
  app,
  onUpdate,
}: {
  app: TeacherApplicationRecord;
  onUpdate: (status: TeacherApplicationStatus, adminNote: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<TeacherApplicationStatus>(app.status);
  const [note, setNote] = useState(app.adminNote || '');
  const [busy, setBusy] = useState(false);
  const waHref = buildWhatsAppHref(app.whatsapp);

  const statusTone =
    app.status === 'approved'
      ? 'text-[#2e7d32]'
      : app.status === 'declined'
      ? 'text-[#b91c1c]'
      : app.status === 'under_review'
      ? 'text-[#c98f06]'
      : 'text-[#7a1c4b]';

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="font-bold text-sm text-[#2a1f24]">{app.fullName}</h3>
            <span className={`font-mono text-[11px] font-bold uppercase whitespace-nowrap shrink-0 ${statusTone}`}>
              {app.status.replace('_', ' ')}
            </span>
          </div>
          <p className="text-xs text-[#5f4b54] tabular-nums">
            {app.highestQualification} · {app.specialization} · {app.teachingMode} ·{' '}
            {app.yearsExperience ?? 0} yrs exp · {app.nationality}
          </p>
          <p className="text-xs text-[#5f4b54] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{app.email}</span>
            <span>·</span>
            <span>Tel: {app.phone}</span>
            {app.whatsapp && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span>WA: {app.whatsapp}</span>
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Message ${app.fullName} on WhatsApp`}
                      title="WhatsApp"
                      className="w-6 h-6 rounded-full bg-[#25D366] text-white inline-flex items-center justify-center hover:brightness-95"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                    </a>
                  )}
                </span>
              </>
            )}
            {app.cvFileName && (
              <>
                <span>·</span>
                <span>CV: <strong className="text-[#521031]">{app.cvFileName}</strong></span>
              </>
            )}
          </p>
        </div>
      </div>

      {app.statement && (
        <p className="text-xs text-[#2a1f24] bg-[#fcf8fa] border border-[#f1e6ec] rounded-md px-3 py-2 leading-relaxed">
          {app.statement}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as TeacherApplicationStatus)}
          className="px-2.5 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs font-semibold"
        >
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="approved">Approved</option>
          <option value="declined">Declined</option>
        </select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Faculty committee review note..."
          className="flex-1 min-w-[180px] px-3 py-1.5 bg-[#fcf8fa] border border-[#e6d5de] rounded text-xs"
        />
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onUpdate(status, note);
            } finally {
              setBusy(false);
            }
          }}
          className="px-3.5 py-1.5 rounded bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {busy ? 'Saving...' : 'Save Review'}
        </button>
      </div>
    </div>
  );
}

function RegistrationIntakeControlCard({
  openDraft,
  labelDraft,
  saving,
  onToggleOpen,
  onChangeLabel,
  onSubmit,
}: {
  openDraft: boolean;
  labelDraft: string;
  saving: boolean;
  onToggleOpen: (next: boolean) => void;
  onChangeLabel: (next: string) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="bg-white border border-[#e6d5de] rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7a1c4b]">
            Stage 3 Governance · Online Admission Intake
          </p>
          <h3 className="font-sans font-bold text-sm text-[#521031] mt-0.5">
            Online Student Registration Toggle
          </h3>
          <p className="text-xs text-[#5f4b54]">
            Super Admin controls whether public online registration and admission intake are open or paused.
          </p>
        </div>
        <span
          className={`font-mono text-xs font-bold uppercase whitespace-nowrap ${
            openDraft ? 'text-[#2e7d32]' : 'text-[#b91c1c]'
          }`}
        >
          {openDraft ? 'Intake Open' : 'Intake Paused'}
        </span>
      </div>

      <div className="grid sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-4">
          <label className="block text-xs font-bold text-[#2a1f24] mb-1">Registration Window</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleOpen(true)}
              className={`px-3 py-2 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                openDraft
                  ? 'bg-[#2e7d32] text-white border-[#2e7d32]'
                  : 'bg-[#fcf8fa] text-[#5f4b54] border-[#e6d5de]'
              }`}
            >
              Open Intake
            </button>
            <button
              type="button"
              onClick={() => onToggleOpen(false)}
              className={`px-3 py-2 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                !openDraft
                  ? 'bg-[#b91c1c] text-white border-[#b91c1c]'
                  : 'bg-[#fcf8fa] text-[#5f4b54] border-[#e6d5de]'
              }`}
            >
              Pause Intake
            </button>
          </div>
        </div>

        <div className="sm:col-span-5">
          <label className="block text-xs font-bold text-[#2a1f24] mb-1">Intake Banner Label</label>
          <input
            type="text"
            value={labelDraft}
            onChange={(e) => onChangeLabel(e.target.value)}
            placeholder="2026–2027 Academic Intake Open"
            className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
          />
        </div>

        <div className="sm:col-span-3 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full px-4 py-2 rounded-md bg-[#521031] text-white text-xs font-bold hover:bg-[#7a1c4b] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Intake Setting'}
          </button>
        </div>
      </div>
    </form>
  );
}

function SuperAdminSecurityPanel({
  devices,
  restoringFingerprint,
  onRefresh,
  onRestore,
}: {
  devices: DeviceSecurityRecord[];
  restoringFingerprint: string | null;
  onRefresh: () => void;
  onRestore: (fingerprint: string) => void;
}) {
  const lockedCount = devices.filter((d) => d.isPermanentlyBlocked).length;
  const warnedCount = devices.filter((d) => !d.isPermanentlyBlocked && d.strikeCount >= 3).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#e6d5de] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#b91c1c]">
            Super Admin Only · Automated Intrusion &amp; Login Guard
          </p>
          <h2 className="font-display text-xl font-bold text-[#521031] mt-0.5">
            Security Firewall &amp; Device Strike Center
          </h2>
          <p className="text-xs text-[#5f4b54] mt-1 max-w-2xl">
            Monitors repeated failed sign-ins and suspicious form inputs. Devices receive an audible Security Alarm on Strike 3 and are automatically locked on Strike 4 until Super Admin restores access.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-xs font-bold text-[#521031] hover:border-[#7a1c4b] whitespace-nowrap cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Devices
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Tracked Devices</p>
          <p className="font-mono text-2xl font-semibold text-[#521031] tabular-nums mt-1">
            {devices.length}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Strike 3 Alarm Issued</p>
          <p className="font-mono text-2xl font-semibold text-[#c98f06] tabular-nums mt-1">
            {warnedCount}
          </p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5f4b54]">Locked Devices</p>
          <p className="font-mono text-2xl font-semibold text-[#b91c1c] tabular-nums mt-1">
            {lockedCount}
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de]">
          <h3 className="font-sans font-bold text-sm text-[#521031]">
            Device Security Ledger ({devices.length})
          </h3>
        </div>
        {devices.length === 0 ? (
          <p className="p-8 text-xs text-[#5f4b54]">
            No security strikes or blocked devices recorded. All active sessions are clean.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#fcf8fa] border-b border-[#e6d5de] text-[#5f4b54] uppercase font-mono">
                <tr>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Device / Browser</th>
                  <th className="px-4 py-3">Strikes</th>
                  <th className="px-4 py-3">Violation Reason</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Attempt (UTC)</th>
                  <th className="px-4 py-3 text-right">Super Admin Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e6ec]">
                {devices.map((item) => {
                  const statusLabel = item.isPermanentlyBlocked
                    ? 'LOCKED'
                    : item.strikeCount >= 3
                    ? 'ALARM SENT'
                    : 'Monitoring';
                  const statusTone = item.isPermanentlyBlocked
                    ? 'text-[#b91c1c]'
                    : item.strikeCount >= 3
                    ? 'text-[#c98f06]'
                    : 'text-[#2e7d32]';

                  return (
                    <tr key={item.deviceFingerprint}>
                      <td className="px-4 py-3.5 font-mono font-bold text-[#2a1f24] tabular-nums whitespace-nowrap">
                        {item.ipAddress}
                      </td>
                      <td className="px-4 py-3.5 text-[#5f4b54] max-w-[220px] truncate" title={item.userAgent}>
                        {item.userAgent}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-[#521031] tabular-nums whitespace-nowrap">
                        {item.strikeCount} / 3
                      </td>
                      <td className="px-4 py-3.5 text-[#2a1f24] max-w-[200px]">
                        {item.blockReason || '—'}
                      </td>
                      <td className={`px-4 py-3.5 font-mono font-bold uppercase whitespace-nowrap ${statusTone}`}>
                        {statusLabel}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#5f4b54] tabular-nums whitespace-nowrap">
                        {new Date(item.lastAttemptUtc).toISOString().replace('T', ' ').slice(0, 19)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {item.isPermanentlyBlocked || item.strikeCount > 0 ? (
                          <button
                            type="button"
                            disabled={restoringFingerprint === item.deviceFingerprint}
                            onClick={() => onRestore(item.deviceFingerprint)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
                          >
                            {item.isPermanentlyBlocked ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            {restoringFingerprint === item.deviceFingerprint
                              ? 'Restoring...'
                              : 'Restore Access'}
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#5f4b54]">
                            {item.unlockedBySuperAdmin
                              ? `Restored by ${item.unlockedBySuperAdmin}`
                              : 'Clear'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const SEVEN_STAGE_SOP: { stage: string; title: string; steps: string[] }[] = [
  {
    stage: 'Stage 1',
    title: 'Infrastructure, Security & Branding Setup',
    steps: [
      'Domain & SSL Hosting Configuration: Ensure mobile-responsive low-bandwidth delivery and HTTPS protection.',
      'Multilingual Interface: English, Amharic (አማርኛ), and Afaan Oromoo toggles across menus and student portal.',
      'Role-Based Access Control (RBAC): Super Admin (full control + intake toggle), General Admin, Teacher/Staff, and Cashier Admin.',
      'Security Firewall & Watermark Shield: Automated 3-strike alarm + lock protection and protected video watermarking.',
    ],
  },
  {
    stage: 'Stage 2',
    title: 'Curriculum Architecture & Media Ingestion',
    steps: [
      'Academic Hierarchy: Organize Certificate, Diploma, Bachelor (BTh), and Master (MTh) programs by course code and fee.',
      'Course Media Upload: Attach compressed PDF modules, study notes, and video lectures without breaking bandwidth limits.',
      'Live Sessions & News Feed: Schedule weekly live chapel/lectures and publish homepage ministry dispatches and 4-minute videos.',
    ],
  },
  {
    stage: 'Stage 3',
    title: 'Online Registration & Admissions Workflow',
    steps: [
      'Online Registration Toggle: Super Admin opens or pauses the active academic intake from Control Panel.',
      'International & Local Dossier Intake: Collect 35×45 mm ID portrait, passport/ID scan, transcripts, WhatsApp contact, and calling statement.',
      'Registrar Approval: General Admin reviews dossiers in CPanel and activates student ID numbers and portal access.',
    ],
  },
  {
    stage: 'Stage 4',
    title: 'Financial Verification & Cashier Approval',
    steps: [
      'Stewardship Banking Options: Display Berhan Bank (113363320917), CBE (1000300672877), Oromia Bank (1905846400001), and Telebirr (+251 91 708 9715).',
      'Receipt & QR Verification: Students upload deposit slips or scan transaction QR codes inside My Payments & Receipts.',
      'Scholarships & Tuition Credit: Students request 25%–50% bi-vocational scholarships or tuition credit approved within 24 hours.',
    ],
  },
  {
    stage: 'Stage 5',
    title: 'Classroom Delivery & Student Progression',
    steps: [
      'Protected Classroom Access: Enrolled and tuition-cleared students unlock watermarked video lectures and module readings.',
      'Chapter Checklists & Assessments: Students record chapter completions, notes, and auto-graded quizzes synced to their profile.',
    ],
  },
  {
    stage: 'Stage 6',
    title: 'Teacher Support & Pastoral Care',
    steps: [
      'Direct Faculty Correspondence: Students message instructors inside the Faculty Inbox / Chat panel filtered by course code.',
      'Live Ministry Mentoring: Schedule weekend cohorts and all-campus chapel fellowships through Live Sessions.',
    ],
  },
  {
    stage: 'Stage 7',
    title: 'Analytics, Archiving & Quality Control',
    steps: [
      'Ledger & Security Audits: Track pending registrations, tuition receipts, scholarship decisions, and security firewall strikes.',
      'Official Digital ID & Academic Records: Maintain printable Student ID cards and permanent course completion logs.',
    ],
  },
];

function CampusSevenStageSopPanel() {
  const handleDownloadSop = () => {
    const content = SEVEN_STAGE_SOP.map(
      (item) => `${item.stage}: ${item.title}\n${item.steps.map((s, idx) => `  ${idx + 1}. ${s}`).join('\n')}`
    ).join('\n\n');
    const blob = new Blob([`ISSACHOR BIBLE COLLEGE — 7-STAGE CAMPUS OPERATIONS SOP\n\n${content}\n`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'issachar-bible-college-7-stage-sop.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#e6d5de] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7a1c4b]">
            Institutional Governance Manual
          </p>
          <h2 className="font-display text-xl font-bold text-[#521031] mt-0.5">
            7-Stage Digital Campus Operations Blueprint
          </h2>
          <p className="text-xs text-[#5f4b54] mt-1">
            Standard operating workflow from infrastructure setup and online intake to cashier verification and classroom progression.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadSop}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download SOP (.txt)
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {SEVEN_STAGE_SOP.map((block) => (
          <div
            key={block.stage}
            className="bg-white border border-[#e6d5de] rounded-xl p-5 space-y-2.5"
          >
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
              {block.stage}
            </p>
            <h3 className="font-display text-lg font-bold text-[#521031]">{block.title}</h3>
            <ul className="space-y-1.5 text-xs text-[#5f4b54] leading-relaxed list-disc pl-4">
              {block.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}


