import { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  ExternalLink,
  FileBadge2,
  GraduationCap,
  KeyRound,
  Layers,
  LogOut,
  MailWarning,
  MessageSquare,
  Newspaper,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AdminDashTargetTab } from './AdminDashboardOverview';

interface CPanelTile {
  id: string;
  label: string;
  desc: string;
  icon: typeof Users;
  tab?: AdminDashTargetTab;
  action?: 'refresh' | 'home' | 'dashboard' | 'signout';
  badge?: number;
  show: boolean;
  keywords: string;
}

interface CPanelGroup {
  title: string;
  tiles: CPanelTile[];
}

interface CPanelClassicHomeProps {
  currentUserName: string;
  currentUserEmail: string;
  emailVerified: boolean;
  roleLabel: string;
  intakeOpen: boolean;
  wsConnected: boolean;
  onlineStaffCount: number;
  usersCount: number;
  adminsCount: number;
  paymentsCount: number;
  newsCount: number;
  pendingUsersCount: number;
  pendingPaymentsCount: number;
  pendingRegsCount: number;
  pendingAppsCount: number;
  pendingTeacherAppsCount: number;
  isSuperAdmin: boolean;
  isGeneralAdmin: boolean;
  canManagePayments: boolean;
  canManageContent: boolean;
  onJumpTab: (tab: AdminDashTargetTab) => void;
  onRefresh: () => void;
  onOpenHome: () => void;
  onOpenDashboard: () => void;
  onSignOut: () => void;
  showToast: (msg: string) => void;
}

const PRIVATE_ROLE_LINKS = [
  { label: 'Main cPanel', hash: '#cpanel' },
  { label: 'Super Admin', hash: '#cpanel-superadmin' },
  { label: 'General Admin', hash: '#cpanel-admin' },
  { label: 'Teachers / Staff', hash: '#cpanel-teachers' },
  { label: 'Cashier', hash: '#cpanel-cashier' },
];

export function CPanelClassicHome({
  currentUserName,
  currentUserEmail,
  emailVerified,
  roleLabel,
  intakeOpen,
  wsConnected,
  onlineStaffCount,
  usersCount,
  adminsCount,
  paymentsCount,
  newsCount,
  pendingUsersCount,
  pendingPaymentsCount,
  pendingRegsCount,
  pendingAppsCount,
  pendingTeacherAppsCount,
  isSuperAdmin,
  isGeneralAdmin,
  canManagePayments,
  canManageContent,
  onJumpTab,
  onRefresh,
  onOpenHome,
  onOpenDashboard,
  onSignOut,
  showToast,
}: CPanelClassicHomeProps) {
  const [query, setQuery] = useState('');

  const groups: CPanelGroup[] = useMemo(
    () => [
      {
        title: 'Users, Staff & Roles',
        tiles: [
          {
            id: 'users',
            label: isGeneralAdmin ? 'User Approvals' : 'Student Roster',
            desc: 'Approve, reject & edit accounts',
            icon: Users,
            tab: 'users',
            badge: isGeneralAdmin ? pendingUsersCount : undefined,
            show: true,
            keywords: 'users students approve pending accounts roster',
          },
          {
            id: 'search',
            label: 'Student & Pay Lookup',
            desc: 'Search by ID, phone or email',
            icon: Search,
            tab: 'search',
            show: true,
            keywords: 'search lookup id phone email payment link',
          },
          {
            id: 'staff',
            label: 'Staff & Role Manager',
            desc: isSuperAdmin ? 'Add all 5 role accounts & custom roles' : 'View staff directory',
            icon: UserCog,
            tab: 'staff',
            show: isGeneralAdmin,
            keywords: 'staff admin roles superadmin teacher cashier accounts passwords',
          },
          {
            id: 'teacher_apps',
            label: 'Teacher Applications',
            desc: 'Review faculty candidates',
            icon: GraduationCap,
            tab: 'teacher_apps',
            badge: pendingTeacherAppsCount,
            show: isGeneralAdmin,
            keywords: 'teacher faculty applications hire cv',
          },
        ],
      },
      {
        title: 'Finance, Tuition & Admissions',
        tiles: [
          {
            id: 'payments',
            label: canManagePayments ? 'Tuition & Scholarships' : 'Payments (View)',
            desc: 'Verify receipts & grant aid',
            icon: Wallet,
            tab: 'payments',
            badge: canManagePayments ? pendingPaymentsCount : undefined,
            show: true,
            keywords: 'payments tuition fee receipt telebirr bank scholarship finance',
          },
          {
            id: 'registrations',
            label: 'Registration Dossiers',
            desc: 'Verify fee & uploaded letters',
            icon: FileBadge2,
            tab: 'registrations',
            badge: pendingRegsCount,
            show: canManagePayments || isGeneralAdmin,
            keywords: 'registrations dossier transcript id supportive letter fee',
          },
          {
            id: 'applications',
            label: 'Admissions Applications',
            desc: 'Review & send fee payment links',
            icon: ClipboardCheck,
            tab: 'applications',
            badge: pendingAppsCount,
            show: canManagePayments || isGeneralAdmin,
            keywords: 'admissions apply applicants status link',
          },
          {
            id: 'certificates',
            label: 'Certificates & Alarms',
            desc: 'Templates, seals & balance alarms',
            icon: Award,
            tab: 'certificates',
            show: canManagePayments || isGeneralAdmin,
            keywords: 'certificates diploma seal signature alarm graduation',
          },
        ],
      },
      {
        title: 'Academics & E-Learning',
        tiles: [
          {
            id: 'hybrid_campus',
            label: 'Hybrid Classes',
            desc: 'On-Campus, E-Learning & roll call',
            icon: Layers,
            tab: 'hybrid_campus',
            show: canManageContent || isGeneralAdmin,
            keywords: 'classes courses hybrid elearning inclass attendance roll call',
          },
          {
            id: 'scores',
            label: 'Student Scores',
            desc: 'Enter exams, GPA & lock grades',
            icon: Award,
            tab: 'scores',
            show: canManageContent || isGeneralAdmin,
            keywords: 'scores grades gpa exam transcript midterm final',
          },
          {
            id: 'live_sessions',
            label: 'Live Sessions',
            desc: 'Schedule & manage live streams',
            icon: Radio,
            tab: 'live_sessions',
            show: canManageContent,
            keywords: 'live stream zoom youtube session schedule',
          },
          {
            id: 'sop',
            label: '7-Stage Campus SOP',
            desc: 'Operations workflow guide',
            icon: BookOpenCheck,
            tab: 'sop',
            show: true,
            keywords: 'sop guide workflow handbook operations',
          },
        ],
      },
      {
        title: 'Website & Content',
        tiles: [
          {
            id: 'news',
            label: 'News & Video Manager',
            desc: 'Publish posts to home page',
            icon: Newspaper,
            tab: 'news',
            show: canManageContent,
            keywords: 'news posts video photo home slider articles',
          },
          {
            id: 'announcements',
            label: 'Announcements',
            desc: 'Campus-wide notices & dates',
            icon: Bell,
            tab: 'announcements',
            show: canManageContent,
            keywords: 'announcements notice alert broadcast chapel',
          },
          {
            id: 'open_home',
            label: 'View Live Website',
            desc: 'Open public home page',
            icon: ExternalLink,
            action: 'home',
            show: true,
            keywords: 'website home public preview open',
          },
          {
            id: 'open_dash',
            label: 'Student Portal View',
            desc: 'Switch to personal dashboard',
            icon: UserPlus,
            action: 'dashboard',
            show: true,
            keywords: 'student dashboard portal profile',
          },
        ],
      },
      {
        title: 'Communication & Inbox',
        tiles: [
          {
            id: 'ai_chat',
            label: 'AI · Teacher · Admin Chat',
            desc: 'Unified support & tutor desk',
            icon: Bot,
            tab: 'ai_chat',
            show: true,
            keywords: 'chat ai tutor teacher admin support messages',
          },
          {
            id: 'communications',
            label: 'Official Letters & Calls',
            desc: 'Send letters, alerts & audio call',
            icon: Radio,
            tab: 'communications',
            show: true,
            keywords: 'letters official email call audio broadcast',
          },
          {
            id: 'faculty_inbox',
            label: 'Faculty Inbox',
            desc: 'Direct student-to-teacher messages',
            icon: MessageSquare,
            tab: 'faculty_inbox',
            show: canManageContent,
            keywords: 'inbox messages faculty questions student',
          },
        ],
      },
      {
        title: 'Security & System',
        tiles: [
          {
            id: 'security',
            label: 'Security & Firewall',
            desc: 'Blocked devices & threat logs',
            icon: ShieldAlert,
            tab: 'security',
            show: isGeneralAdmin,
            keywords: 'security firewall blocked strikes restore logs',
          },
          {
            id: 'refresh_data',
            label: 'Refresh Database',
            desc: 'Reload live cloud records',
            icon: RefreshCw,
            action: 'refresh',
            show: true,
            keywords: 'refresh reload sync database cloud',
          },
          {
            id: 'signout',
            label: 'Sign Out Safely',
            desc: 'End control panel session',
            icon: LogOut,
            action: 'signout',
            show: true,
            keywords: 'logout signout exit',
          },
        ],
      },
    ],
    [
      isSuperAdmin,
      isGeneralAdmin,
      canManagePayments,
      canManageContent,
      pendingUsersCount,
      pendingPaymentsCount,
      pendingRegsCount,
      pendingAppsCount,
      pendingTeacherAppsCount,
    ]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    return groups
      .map((group) => ({
        ...group,
        tiles: group.tiles.filter((t) => {
          if (!t.show) return false;
          if (!normalizedQuery) return true;
          return (
            t.label.toLowerCase().includes(normalizedQuery) ||
            t.desc.toLowerCase().includes(normalizedQuery) ||
            t.keywords.toLowerCase().includes(normalizedQuery) ||
            group.title.toLowerCase().includes(normalizedQuery)
          );
        }),
      }))
      .filter((g) => g.tiles.length > 0);
  }, [groups, normalizedQuery]);

  const handleTileClick = (tile: CPanelTile) => {
    if (tile.tab) {
      onJumpTab(tile.tab);
      return;
    }
    if (tile.action === 'refresh') onRefresh();
    else if (tile.action === 'home') onOpenHome();
    else if (tile.action === 'dashboard') onOpenDashboard();
    else if (tile.action === 'signout') onSignOut();
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="grid xl:grid-cols-12 gap-5 items-start">
      {/* Main cPanel Icon-Tile Area */}
      <div className="xl:col-span-9 space-y-4">
        {/* Classic cPanel Function Finder */}
        <div className="bg-white border border-[#e6d5de] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-md bg-[#521031] text-[#f4b41a] flex items-center justify-center font-mono text-xs font-extrabold">
              cP
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#521031] leading-none">
                ISSACHOR cPanel Tools
              </p>
              <p className="text-[10px] font-mono uppercase tracking-wide text-[#5f4b54] mt-0.5">
                Quick Launcher
              </p>
            </div>
          </div>

          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#7a1c4b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find functions quickly... (e.g. users, payments, news, grades, security)"
              className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#fcf8fa] border border-[#e6d5de] text-xs text-[#2a1f24] focus:outline-none focus:border-[#7a1c4b]"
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
        </div>

        {/* Grouped cPanel Tile Sections */}
        {filteredGroups.length === 0 ? (
          <div className="bg-white border border-[#e6d5de] rounded-xl p-8 text-center text-xs text-[#5f4b54]">
            No cPanel tools match &ldquo;{query}&rdquo;. Clear the search box to view all modules.
          </div>
        ) : (
          filteredGroups.map((group) => (
            <div
              key={group.title}
              className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden"
            >
              <div className="px-4 py-2.5 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center justify-between">
                <h3 className="font-sans text-xs font-extrabold uppercase tracking-wider text-[#521031]">
                  {group.title}
                </h3>
                <span className="font-mono text-[10px] font-semibold text-[#5f4b54] tabular-nums">
                  {group.tiles.length} {group.tiles.length === 1 ? 'tool' : 'tools'}
                </span>
              </div>

              <div className="p-3 grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {group.tiles.map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => handleTileClick(tile)}
                      className="text-left group flex flex-col gap-2 p-3 rounded-lg border border-[#f1e6ec] bg-[#fcf8fa] hover:bg-white hover:border-[#7a1c4b] transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-9 h-9 rounded-md bg-white border border-[#e6d5de] group-hover:border-[#7a1c4b]/50 flex items-center justify-center text-[#7a1c4b] shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        {typeof tile.badge === 'number' && tile.badge > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#fef3c7] border border-[#f5d07a] font-mono text-[10px] font-bold text-[#92400e] tabular-nums">
                            {tile.badge}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#2a1f24] group-hover:text-[#521031] leading-snug">
                          {tile.label}
                        </p>
                        <p className="text-[11px] text-[#5f4b54] leading-snug mt-0.5">
                          {tile.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Classic cPanel Right Sidebar: General Information & Private Links */}
      <aside className="xl:col-span-3 space-y-4">
        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#521031] text-white flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-[#f4b41a]" />
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider">
              General Information
            </h3>
          </div>
          <div className="p-4 space-y-3 text-xs divide-y divide-[#f1e6ec]">
            <div className="space-y-0.5">
              <p className="text-[10px] font-mono uppercase text-[#5f4b54]">Current User</p>
              <p className="font-bold text-[#2a1f24] truncate">{currentUserName}</p>
              <p className="text-[11px] text-[#5f4b54] truncate">{currentUserEmail}</p>
            </div>

            <div className="pt-2.5 space-y-0.5">
              <p className="text-[10px] font-mono uppercase text-[#5f4b54]">Role Access</p>
              <p className="font-bold text-[#7a1c4b] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2e7d32]" />
                {roleLabel}
              </p>
            </div>

            <div className="pt-2.5 flex items-center justify-between gap-2">
              <span className="text-[#5f4b54]">Email Verified</span>
              {emailVerified ? (
                <span className="inline-flex items-center gap-1 font-bold text-[#2e7d32]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Yes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-bold text-[#b45309]">
                  <MailWarning className="w-3.5 h-3.5" />
                  Pending
                </span>
              )}
            </div>

            <div className="pt-2.5 flex items-center justify-between gap-2">
              <span className="text-[#5f4b54]">Admissions Intake</span>
              <span
                className={`font-mono font-bold text-[11px] ${
                  intakeOpen ? 'text-[#2e7d32]' : 'text-[#b91c1c]'
                }`}
              >
                {intakeOpen ? 'OPEN' : 'PAUSED'}
              </span>
            </div>

            <div className="pt-2.5 flex items-center justify-between gap-2">
              <span className="text-[#5f4b54]">Realtime Hub</span>
              <span
                className={`font-mono font-bold text-[11px] ${
                  wsConnected ? 'text-[#2e7d32]' : 'text-[#5f4b54]'
                }`}
              >
                {wsConnected ? `ONLINE (${onlineStaffCount})` : 'STANDBY'}
              </span>
            </div>

            <div className="pt-2.5 space-y-1.5">
              <p className="text-[10px] font-mono uppercase text-[#5f4b54]">Live Records</p>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] tabular-nums">
                <div className="px-2 py-1.5 rounded bg-[#fcf8fa] border border-[#f1e6ec]">
                  <span className="text-[#5f4b54] block text-[10px]">Users</span>
                  <strong className="text-[#521031]">{usersCount}</strong>
                </div>
                <div className="px-2 py-1.5 rounded bg-[#fcf8fa] border border-[#f1e6ec]">
                  <span className="text-[#5f4b54] block text-[10px]">Staff</span>
                  <strong className="text-[#2e7d32]">{adminsCount || 1}</strong>
                </div>
                <div className="px-2 py-1.5 rounded bg-[#fcf8fa] border border-[#f1e6ec]">
                  <span className="text-[#5f4b54] block text-[10px]">Payments</span>
                  <strong className="text-[#521031]">{paymentsCount}</strong>
                </div>
                <div className="px-2 py-1.5 rounded bg-[#fcf8fa] border border-[#f1e6ec]">
                  <span className="text-[#5f4b54] block text-[10px]">News</span>
                  <strong className="text-[#7a1c4b]">{newsCount}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#f6eef2] border-b border-[#e6d5de] flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-[#7a1c4b]" />
            <h3 className="font-sans text-[11px] font-extrabold uppercase tracking-wider text-[#521031]">
              Private Staff Links
            </h3>
          </div>
          <div className="p-3 space-y-1.5">
            <p className="text-[10px] text-[#5f4b54] leading-snug px-1 pb-1">
              Not shown on the public website. Share only with authorized college staff.
            </p>
            {PRIVATE_ROLE_LINKS.map((link) => {
              const fullUrl = `${origin}/${link.hash}`;
              return (
                <button
                  key={link.hash}
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(fullUrl);
                    showToast(`Copied private ${link.label} link.`);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-[#f1e6ec] bg-[#fcf8fa] hover:border-[#7a1c4b] text-[11px] cursor-pointer"
                >
                  <span className="font-bold text-[#2a1f24] truncate">{link.label}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#7a1c4b] shrink-0">
                    <Copy className="w-3 h-3" />
                    Copy
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
