import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileBadge2,
  Layers,
  Newspaper,
  Radio,
  Search,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import {
  getEffectiveApprovalStatus,
  type AdminDirectoryRecord,
  type AnnouncementRecord,
  type ApplicationRecord,
  type CustomStaffRoleRecord,
  type LiveSessionRecord,
  type NewsPostRecord,
  type PaymentRecord,
  type ScholarshipRequestRecord,
  type StudentRegistrationDossier,
  type TeacherApplicationRecord,
  type UserProfileRecord,
} from '../lib/ibcService';

export type AdminDashTargetTab =
  | 'overview'
  | 'search'
  | 'hybrid_campus'
  | 'scores'
  | 'ai_chat'
  | 'communications'
  | 'staff'
  | 'certificates'
  | 'security'
  | 'live_sessions'
  | 'news'
  | 'registrations'
  | 'teacher_apps'
  | 'faculty_inbox'
  | 'users'
  | 'payments'
  | 'applications'
  | 'announcements'
  | 'sop';

interface AdminDashboardOverviewProps {
  users: UserProfileRecord[];
  admins: AdminDirectoryRecord[];
  customRoles: CustomStaffRoleRecord[];
  payments: PaymentRecord[];
  scholarships: ScholarshipRequestRecord[];
  registrations: StudentRegistrationDossier[];
  applications: ApplicationRecord[];
  teacherApps: TeacherApplicationRecord[];
  newsPosts: NewsPostRecord[];
  liveSessions: LiveSessionRecord[];
  announcements: AnnouncementRecord[];
  isSuperAdmin: boolean;
  isGeneralAdmin: boolean;
  canManagePayments: boolean;
  canManageContent: boolean;
  onJumpTab: (tab: AdminDashTargetTab) => void;
}

function fmtMoney(amount: number, currency: 'ETB' | 'USD'): string {
  return `${Math.round(amount).toLocaleString()} ${currency}`;
}

export function AdminDashboardOverview({
  users,
  admins,
  customRoles,
  payments,
  scholarships,
  registrations,
  applications,
  teacherApps,
  newsPosts,
  liveSessions,
  announcements,
  isSuperAdmin,
  isGeneralAdmin,
  canManagePayments,
  canManageContent,
  onJumpTab,
}: AdminDashboardOverviewProps) {
  const stats = useMemo(() => {
    let approvedUsers = 0;
    let pendingUsers = 0;
    let rejectedUsers = 0;

    for (const u of users) {
      const status = getEffectiveApprovalStatus(u, u.role === 'admin');
      if (status === 'approved') approvedUsers += 1;
      else if (status === 'rejected') rejectedUsers += 1;
      else pendingUsers += 1;
    }

    let verifiedPayments = 0;
    let pendingPayments = 0;
    let rejectedPayments = 0;
    let verifiedEtb = 0;
    let verifiedUsd = 0;

    for (const p of payments) {
      if (p.status === 'verified') {
        verifiedPayments += 1;
        if (p.currency === 'USD') verifiedUsd += Number(p.amount) || 0;
        else verifiedEtb += Number(p.amount) || 0;
      } else if (p.status === 'rejected') {
        rejectedPayments += 1;
      } else {
        pendingPayments += 1;
      }
    }

    const pendingApps = applications.filter(
      (a) => a.status === 'submitted' || a.status === 'under_review'
    ).length;
    const pendingRegs = registrations.filter((r) => r.status === 'pending').length;
    const pendingScholarships = scholarships.filter((s) => s.status === 'pending').length;
    const pendingTeacherApps = teacherApps.filter(
      (t) => t.status === 'submitted' || t.status === 'under_review'
    ).length;

    const programCounts = new Map<string, number>();
    const addProgram = (raw?: string) => {
      const name = (raw || '').trim();
      if (!name) return;
      programCounts.set(name, (programCounts.get(name) || 0) + 1);
    };
    for (const u of users) {
      if (u.role === 'student') addProgram(u.programTrack);
    }
    for (const a of applications) addProgram(a.program);

    const topPrograms = Array.from(programCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      approvedUsers,
      pendingUsers,
      rejectedUsers,
      verifiedPayments,
      pendingPayments,
      rejectedPayments,
      verifiedEtb,
      verifiedUsd,
      pendingApps,
      pendingRegs,
      pendingScholarships,
      pendingTeacherApps,
      topPrograms,
    };
  }, [users, payments, applications, registrations, scholarships, teacherApps]);

  const queueItems = useMemo(() => {
    const items: { label: string; count: number; tab: AdminDashTargetTab; show: boolean }[] = [
      { label: 'User Approvals', count: stats.pendingUsers, tab: 'users', show: isGeneralAdmin },
      { label: 'Fee & Tuition Receipts', count: stats.pendingPayments, tab: 'payments', show: canManagePayments },
      { label: 'Scholarship Requests', count: stats.pendingScholarships, tab: 'payments', show: canManagePayments },
      { label: 'Student Registrations', count: stats.pendingRegs, tab: 'registrations', show: canManagePayments || isGeneralAdmin },
      { label: 'Admissions Apps', count: stats.pendingApps, tab: 'applications', show: canManagePayments || isGeneralAdmin },
      { label: 'Teacher Apps', count: stats.pendingTeacherApps, tab: 'teacher_apps', show: isGeneralAdmin },
    ];
    return items.filter((i) => i.show && i.count > 0);
  }, [stats, isGeneralAdmin, canManagePayments]);

  const totalActionQueue = queueItems.reduce((sum, item) => sum + item.count, 0);

  const quickActions: {
    label: string;
    desc: string;
    tab: AdminDashTargetTab;
    icon: typeof Users;
    show: boolean;
  }[] = [
    { label: 'Student Lookup', desc: 'Search ID, phone, email & pay link', tab: 'search', icon: Search, show: true },
    { label: 'Approve Users', desc: 'Activate student & staff access', tab: 'users', icon: Users, show: isGeneralAdmin },
    { label: 'Payments & Aid', desc: 'Verify receipts & scholarships', tab: 'payments', icon: Wallet, show: canManagePayments },
    { label: 'Registrations', desc: 'Review dossiers & uploaded docs', tab: 'registrations', icon: FileBadge2, show: canManagePayments || isGeneralAdmin },
    { label: 'Hybrid Classes', desc: 'Courses, E-Learning & roll call', tab: 'hybrid_campus', icon: Layers, show: canManageContent || isGeneralAdmin },
    { label: 'Student Scores', desc: 'Enter grades & lock transcripts', tab: 'scores', icon: Award, show: canManageContent || isGeneralAdmin },
    { label: 'News & Videos', desc: 'Publish to home page slider', tab: 'news', icon: Newspaper, show: canManageContent },
    { label: 'Staff & Roles', desc: isSuperAdmin ? 'Create 5 portal role accounts' : 'Manage staff roles', tab: 'staff', icon: UserCog, show: isGeneralAdmin },
    { label: 'Live & Notices', desc: 'Manage classes & broadcasts', tab: 'live_sessions', icon: Radio, show: canManageContent },
  ];

  const recentApps = useMemo(() => {
    return [...applications]
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      .slice(0, 5);
  }, [applications]);

  const recentPayments = useMemo(() => {
    return [...payments]
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      .slice(0, 5);
  }, [payments]);

  const maxProgramCount = Math.max(1, ...stats.topPrograms.map((p) => p.count));
  const usersDenom = Math.max(1, users.length);
  const paymentsDenom = Math.max(1, payments.length);

  return (
    <div className="space-y-6">
      {/* Live Action Queue Banner */}
      {totalActionQueue > 0 ? (
        <div className="bg-[#fffbeb] border border-[#f5d07a] rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#78350f]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <h2 className="font-sans text-sm font-bold">
                Needs Your Attention ({totalActionQueue} pending {totalActionQueue === 1 ? 'item' : 'items'})
              </h2>
            </div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#92400e]">
              Click any item to review
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {queueItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onJumpTab(item.tab)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-[#f5d07a] text-xs font-bold text-[#78350f] hover:border-[#b45309] transition-colors cursor-pointer"
              >
                <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-[#fef3c7] text-[#92400e]">
                  {item.count}
                </span>
                <span>{item.label}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-[#f4fbf6] border border-[#b7e1c4] rounded-xl px-5 py-3.5 flex items-center gap-2.5 text-xs text-[#166534]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-semibold">All review queues are clear.</span>
          <span className="text-[#166534]/80">
            No pending approvals, fee receipts, or applications waiting right now.
          </span>
        </div>
      )}

      {/* Executive KPI Grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onJumpTab('users')}
          className="text-left bg-white border border-[#e6d5de] hover:border-[#7a1c4b] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5f4b54]">
            Registered Accounts
          </p>
          <p className="font-mono text-3xl font-semibold text-[#521031] tabular-nums mt-1.5">
            {users.length}
          </p>
          <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
            <span className="text-[#2e7d32] font-semibold">{stats.approvedUsers} approved</span>
            {' · '}
            {stats.pendingUsers} pending
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpTab(isGeneralAdmin ? 'staff' : 'users')}
          className="text-left bg-white border border-[#e6d5de] hover:border-[#7a1c4b] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5f4b54]">
            Staff &amp; Admin Team
          </p>
          <p className="font-mono text-3xl font-semibold text-[#2e7d32] tabular-nums mt-1.5">
            {admins.length || 1}
          </p>
          <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
            {customRoles.length} custom {customRoles.length === 1 ? 'role' : 'roles'} defined
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpTab('payments')}
          className="text-left bg-white border border-[#e6d5de] hover:border-[#7a1c4b] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5f4b54]">
            Verified Tuition (ETB)
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#521031] tabular-nums mt-1.5 truncate">
            {fmtMoney(stats.verifiedEtb, 'ETB')}
          </p>
          <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
            {stats.verifiedPayments} verified · {stats.pendingPayments} pending
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpTab('payments')}
          className="text-left bg-white border border-[#e6d5de] hover:border-[#7a1c4b] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5f4b54]">
            Verified Tuition (USD)
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#7a1c4b] tabular-nums mt-1.5 truncate">
            {fmtMoney(stats.verifiedUsd, 'USD')}
          </p>
          <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
            {scholarships.length} scholarship {scholarships.length === 1 ? 'request' : 'requests'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpTab(canManagePayments || isGeneralAdmin ? 'registrations' : 'overview')}
          className="text-left bg-white border border-[#e6d5de] hover:border-[#7a1c4b] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5f4b54]">
            Admissions &amp; Dossiers
          </p>
          <p className="font-mono text-3xl font-semibold text-[#521031] tabular-nums mt-1.5">
            {applications.length + registrations.length}
          </p>
          <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
            {applications.length} apps · {registrations.length} registrations
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpTab(canManageContent ? 'news' : 'overview')}
          className="text-left bg-white border border-[#e6d5de] hover:border-[#7a1c4b] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5f4b54]">
            Website Content
          </p>
          <p className="font-mono text-3xl font-semibold text-[#7a1c4b] tabular-nums mt-1.5">
            {newsPosts.length + liveSessions.length}
          </p>
          <p className="text-xs text-[#5f4b54] mt-1 tabular-nums">
            {newsPosts.length} news · {liveSessions.length} live · {announcements.length} notices
          </p>
        </button>
      </div>

      {/* Quick Admin Actions */}
      <div className="bg-white border border-[#e6d5de] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-sans text-sm font-bold text-[#521031]">
              Quick Control Panel Shortcuts
            </h2>
            <p className="text-xs text-[#5f4b54]">
              Jump directly to the tools available for your role.
            </p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickActions
            .filter((action) => action.show)
            .map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.tab}
                  type="button"
                  onClick={() => onJumpTab(action.tab)}
                  className="text-left flex items-start gap-3 p-3.5 rounded-lg border border-[#e6d5de] bg-[#fcf8fa] hover:bg-white hover:border-[#7a1c4b] transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-md bg-white border border-[#e6d5de] flex items-center justify-center shrink-0 text-[#7a1c4b]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#2a1f24]">{action.label}</p>
                    <p className="text-[11px] text-[#5f4b54] leading-snug mt-0.5">{action.desc}</p>
                  </div>
                </button>
              );
            })}
        </div>
      </div>

      {/* Visual Status & Program Breakdown */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Approval Status Breakdown */}
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5 space-y-4">
          <h3 className="font-sans text-sm font-bold text-[#521031]">
            Account Status
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Approved', count: stats.approvedUsers, color: 'bg-[#2e7d32]' },
              { label: 'Pending Review', count: stats.pendingUsers, color: 'bg-[#d97706]' },
              { label: 'Rejected', count: stats.rejectedUsers, color: 'bg-[#b91c1c]' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5f4b54] font-medium">{row.label}</span>
                  <span className="font-mono font-semibold text-[#2a1f24] tabular-nums">
                    {row.count} ({Math.round((row.count / usersDenom) * 100)}%)
                  </span>
                </div>
                <div className="h-2 rounded-sm bg-[#f6eef2] overflow-hidden">
                  <div
                    className={`h-full ${row.color}`}
                    style={{ width: `${Math.min(100, (row.count / usersDenom) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Payments Breakdown */}
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5 space-y-4">
          <h3 className="font-sans text-sm font-bold text-[#521031]">
            Payments Verification
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Verified', count: stats.verifiedPayments, color: 'bg-[#2e7d32]' },
              { label: 'Pending', count: stats.pendingPayments, color: 'bg-[#f4b41a]' },
              { label: 'Rejected', count: stats.rejectedPayments, color: 'bg-[#b91c1c]' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5f4b54] font-medium">{row.label}</span>
                  <span className="font-mono font-semibold text-[#2a1f24] tabular-nums">
                    {row.count} ({Math.round((row.count / paymentsDenom) * 100)}%)
                  </span>
                </div>
                <div className="h-2 rounded-sm bg-[#f6eef2] overflow-hidden">
                  <div
                    className={`h-full ${row.color}`}
                    style={{ width: `${Math.min(100, (row.count / paymentsDenom) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Academic Programs */}
        <div className="bg-white border border-[#e6d5de] rounded-xl p-5 space-y-4">
          <h3 className="font-sans text-sm font-bold text-[#521031]">
            Top Programs
          </h3>
          {stats.topPrograms.length === 0 ? (
            <p className="text-xs text-[#5f4b54] py-4">
              Program distribution will appear as students register or apply.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.topPrograms.map((prog) => (
                <div key={prog.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#2a1f24] font-medium truncate">{prog.name}</span>
                    <span className="font-mono font-semibold text-[#7a1c4b] tabular-nums shrink-0">
                      {prog.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-sm bg-[#f6eef2] overflow-hidden">
                    <div
                      className="h-full bg-[#7a1c4b]"
                      style={{ width: `${Math.min(100, (prog.count / maxProgramCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Feeds */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#521031] flex items-center gap-1.5">
              <ClipboardCheck className="w-3.5 h-3.5" />
              Recent Applications
            </h3>
            {(canManagePayments || isGeneralAdmin) && (
              <button
                type="button"
                onClick={() => onJumpTab('applications')}
                className="text-xs font-bold text-[#7a1c4b] hover:underline cursor-pointer"
              >
                View all
              </button>
            )}
          </div>
          {recentApps.length === 0 ? (
            <p className="p-5 text-xs text-[#5f4b54]">No applications submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#f1e6ec]">
              {recentApps.map((app) => (
                <div key={app.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#2a1f24] truncate">{app.fullName}</p>
                    <p className="text-[11px] text-[#5f4b54] truncate">
                      {app.program} {app.studyMode ? `· ${app.studyMode}` : ''}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded border border-[#e6d5de] bg-[#fcf8fa] font-mono text-[10px] font-semibold uppercase text-[#521031] shrink-0">
                    {app.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#521031] flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              Recent Payments
            </h3>
            <button
              type="button"
              onClick={() => onJumpTab('payments')}
              className="text-xs font-bold text-[#7a1c4b] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          {recentPayments.length === 0 ? (
            <p className="p-5 text-xs text-[#5f4b54]">No payment records submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#f1e6ec]">
              {recentPayments.map((pay) => (
                <div key={pay.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#2a1f24] truncate">{pay.studentName}</p>
                    <p className="text-[11px] text-[#5f4b54] truncate">
                      {pay.method} · {pay.purpose}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-bold text-[#521031] tabular-nums">
                      {fmtMoney(pay.amount, pay.currency)}
                    </p>
                    <p className={`font-mono text-[10px] font-semibold uppercase ${
                      pay.status === 'verified'
                        ? 'text-[#2e7d32]'
                        : pay.status === 'rejected'
                        ? 'text-[#b91c1c]'
                        : 'text-[#b45309]'
                    }`}>
                      {pay.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
