/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BookOpen, GraduationCap, Home, LayoutDashboard, Library } from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  ensureUserProfile,
  fetchAnnouncements,
  fetchCampusSettings,
  fetchChapterProgress,
  fetchCourseProgress,
  fetchMyApplications,
  fetchMyDeviceSecurityStatus,
  fetchMyPayments,
  fetchNewsPosts,
  fetchQuizResults,
  fetchUserProfile,
  getEffectiveApprovalStatus,
  getUserAdminRole,
  listLiveSessionsPublic,
  recordQuizResult,
  removeCourseProgress,
  saveCourseProgress,
  toggleChapterCompletion,
  type AdminAssignableRole,
  type AnnouncementRecord,
  type ApplicationRecord,
  type CampusSettingsRecord,
  type CourseProgressRecord,
  type CourseStatus,
  type DeviceSecurityRecord,
  type LiveSessionRecord,
  type NewsPostRecord,
  type PaymentRecord,
  type QuizResultRecord,
  type UserProfileRecord,
} from './lib/ibcService';
import {
  OFFICIAL_STEWARDSHIP_ACCOUNTS,
  UI_STRINGS,
  type CourseItem,
  type Lang,
  type ProgramOverview,
  type ViewId,
} from './data/ibcData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ProgramsView } from './components/ProgramsView';
import { ClassroomView } from './components/ClassroomView';
import { LibraryView } from './components/LibraryView';
import { DashboardView } from './components/DashboardView';
import { CPanelView } from './components/CPanelView';
import { ApplyModal } from './components/ApplyModal';
import { CampusLiveAlertsOverlay } from './components/CampusCommHubPanel';
import { ChatAssistant } from './components/ChatAssistant';
import { ProgramModeModal } from './components/ProgramModeModal';
import { SecurityGateOverlay } from './components/SecurityGateOverlay';
import { useCampusCommHub } from './hooks/useCampusCommHub';

const VALID_VIEWS: ViewId[] = ['home', 'programs', 'classroom', 'library', 'dashboard', 'cpanel'];

export type CPanelPortalHint = 'superadmin' | 'admin' | 'teachers' | 'cashier' | null;

function parseLocationRoute(): { view: ViewId; portalHint: CPanelPortalHint } {
  if (typeof window === 'undefined') return { view: 'home', portalHint: null };
  const rawHash = window.location.hash.replace(/^#/, '').toLowerCase().trim();
  const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');

  // Dedicated CPanel hash links
  if (rawHash === 'cpanel-superadmin' || rawHash === 'superadmin') {
    return { view: 'cpanel', portalHint: 'superadmin' };
  }
  if (rawHash === 'cpanel-admin' || rawHash === 'cpanel-genadmin') {
    return { view: 'cpanel', portalHint: 'admin' };
  }
  if (
    rawHash === 'cpanel-staff' ||
    rawHash === 'cpanel-teacher' ||
    rawHash === 'cpanel-teachers' ||
    rawHash === 'cpanel-faculty'
  ) {
    return { view: 'cpanel', portalHint: 'teachers' };
  }
  if (rawHash === 'cpanel-cashier' || rawHash === 'cpanel-finance') {
    return { view: 'cpanel', portalHint: 'cashier' };
  }
  if (rawHash === 'cpanel' || rawHash.startsWith('cpanel?')) {
    return { view: 'cpanel', portalHint: null };
  }

  // Dedicated CPanel path links (works with SPA fallback)
  if (rawPath === '/cpanel/superadmin') return { view: 'cpanel', portalHint: 'superadmin' };
  if (rawPath === '/cpanel/admin' || rawPath === '/cpanel/genadmin') {
    return { view: 'cpanel', portalHint: 'admin' };
  }
  if (
    rawPath === '/cpanel/staff' ||
    rawPath === '/cpanel/teacher' ||
    rawPath === '/cpanel/teachers' ||
    rawPath === '/cpanel/faculty'
  ) {
    return { view: 'cpanel', portalHint: 'teachers' };
  }
  if (rawPath === '/cpanel/cashier' || rawPath === '/cpanel/finance') {
    return { view: 'cpanel', portalHint: 'cashier' };
  }
  if (rawPath === '/cpanel') return { view: 'cpanel', portalHint: null };

  if (rawHash === 'portal') return { view: 'dashboard', portalHint: null };
  if ((VALID_VIEWS as string[]).includes(rawHash)) {
    return { view: rawHash as ViewId, portalHint: null };
  }
  return { view: 'home', portalHint: null };
}

function IbcApp() {
  const initialRoute = useMemo(() => parseLocationRoute(), []);
  const [view, setView] = useState<ViewId>(initialRoute.view);
  const [cpanelPortalHint, setCpanelPortalHint] = useState<CPanelPortalHint>(
    initialRoute.portalHint
  );
  const [programsTab, setProgramsTab] = useState<string>('overview');
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('ibc_lang');
    return saved === 'am' || saved === 'om' ? saved : 'en';
  });

  const [applyOpen, setApplyOpen] = useState(false);
  const [applyProgram, setApplyProgram] = useState<string | undefined>(undefined);
  const [applyStudyMode, setApplyStudyMode] = useState<string | undefined>(undefined);
  const [selectedModeProgram, setSelectedModeProgram] = useState<ProgramOverview | null>(null);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');
  const [authDefaultProgram, setAuthDefaultProgram] = useState<string | undefined>(undefined);
  const [authDefaultStudyMode, setAuthDefaultStudyMode] = useState<string | undefined>(undefined);
  const [donationOpen, setDonationOpen] = useState(false);
  const [requestedDashTab, setRequestedDashTab] = useState<string | undefined>(() => {
    if (typeof window === 'undefined') return undefined;
    const params = new URLSearchParams(window.location.search);
    return params.get('payApp') ? 'payments' : undefined;
  });
  const [requestedChatChannel, setRequestedChatChannel] = useState<'ai' | 'teachers' | 'admin'>('ai');

  // Public news posts, live sessions, campus settings & device firewall status
  const [newsPosts, setNewsPosts] = useState<NewsPostRecord[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSessionRecord[]>([]);
  const [campusSettings, setCampusSettings] = useState<CampusSettingsRecord>({
    registrationOpen: true,
    intakeLabel: '2026–2027 Academic Intake Open',
  });
  const [deviceSecurity, setDeviceSecurity] = useState<DeviceSecurityRecord | null>(null);
  const [alarmAcked, setAlarmAcked] = useState(false);

  // Firebase auth & data state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [staffRole, setStaffRole] = useState<AdminAssignableRole | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [courseProgress, setCourseProgress] = useState<CourseProgressRecord[]>([]);
  const [completedChapters, setCompletedChapters] = useState<Record<string, boolean>>({});
  const [quizResults, setQuizResults] = useState<QuizResultRecord[]>([]);
  const [myApplications, setMyApplications] = useState<ApplicationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [statusBanner, setStatusBanner] = useState('');
  const registeringRef = useRef(false);
  const commHub = useCampusCommHub(user);

  const handleLangChange = (next: Lang) => {
    setLang(next);
    localStorage.setItem('ibc_lang', next);
  };

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 3000);
  };

  const refreshNews = useCallback(async () => {
    const posts = await fetchNewsPosts();
    setNewsPosts(posts);
  }, []);

  const refreshLiveSessions = useCallback(async () => {
    const sessions = await listLiveSessionsPublic();
    setLiveSessions(sessions);
  }, []);

  const refreshCampusSettings = useCallback(async () => {
    const settings = await fetchCampusSettings();
    setCampusSettings(settings);
  }, []);

  const refreshSecurityStatus = useCallback(async () => {
    const status = await fetchMyDeviceSecurityStatus();
    setDeviceSecurity(status);
  }, []);

  useEffect(() => {
    void refreshNews();
    void refreshLiveSessions();
    void refreshCampusSettings();
    void refreshSecurityStatus();
  }, [refreshNews, refreshLiveSessions, refreshCampusSettings, refreshSecurityStatus]);

  useEffect(() => {
    const onRouteChange = () => {
      const next = parseLocationRoute();
      setView(next.view);
      setCpanelPortalHint(next.portalHint);
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  const clearWorkspace = useCallback(() => {
    setStaffRole(null);
    setIsAdmin(false);
    setProfile(null);
    setCourseProgress([]);
    setCompletedChapters({});
    setQuizResults([]);
    setMyApplications([]);
    setPayments([]);
    setAnnouncements([]);
  }, []);

  const loadUserWorkspace = useCallback(
    async (currentUser: User): Promise<{ staffRole: AdminAssignableRole | null; isAdmin: boolean }> => {
      setWorkspaceLoading(true);
      try {
        const [resolvedRole, prof, apps] = await Promise.all([
          getUserAdminRole(currentUser),
          ensureUserProfile(currentUser, lang),
          fetchMyApplications(currentUser.uid),
        ]);

        const adminFlag = resolvedRole !== null;
        setStaffRole(resolvedRole);
        setIsAdmin(adminFlag);
        setProfile(prof);
        setMyApplications(apps);

        const approved =
          adminFlag || getEffectiveApprovalStatus(prof, adminFlag) === 'approved';

        if (!approved) {
          setCourseProgress([]);
          setCompletedChapters({});
          setQuizResults([]);
          setPayments([]);
          setAnnouncements([]);
          return { staffRole: resolvedRole, isAdmin: adminFlag };
        }

        const [courses, chapters, quizzes, payRows, anns] = await Promise.all([
          fetchCourseProgress(currentUser.uid),
          fetchChapterProgress(currentUser.uid),
          fetchQuizResults(currentUser.uid),
          fetchMyPayments(currentUser.uid),
          fetchAnnouncements(),
        ]);

        setCourseProgress(courses);
        const chMap: Record<string, boolean> = {};
        for (const ch of chapters) {
          chMap[ch.chapterId] = ch.completed;
        }
        setCompletedChapters(chMap);
        setQuizResults(quizzes);
        setPayments(payRows);
        setAnnouncements(anns);
        return { staffRole: resolvedRole, isAdmin: adminFlag };
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [lang]
  );

  const openRoleCPanel = useCallback((role: AdminAssignableRole) => {
    const hint: CPanelPortalHint =
      role === 'superadmin'
        ? 'superadmin'
        : role === 'admin'
        ? 'admin'
        : role === 'cashier'
        ? 'cashier'
        : 'teachers';
    const hash =
      role === 'superadmin'
        ? '#cpanel-superadmin'
        : role === 'admin'
        ? '#cpanel-admin'
        : role === 'cashier'
        ? '#cpanel-cashier'
        : '#cpanel-teachers';
    setCpanelPortalHint(hint);
    setView('cpanel');
    if (typeof window !== 'undefined' && window.location.hash !== hash) {
      window.location.hash = hash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        if (registeringRef.current) {
          return;
        }
        try {
          await loadUserWorkspace(currentUser);
        } catch (err) {
          console.error('Workspace load error:', err);
        }
      } else {
        clearWorkspace();
        setWorkspaceLoading(false);
      }
    });
    return unsub;
  }, [loadUserWorkspace, clearWorkspace]);

  const progressMap = useMemo(() => {
    const map: Record<string, CourseProgressRecord> = {};
    for (const cp of courseProgress) {
      map[cp.courseCode] = cp;
    }
    return map;
  }, [courseProgress]);

  const handleNavigate = (nextView: ViewId, tab?: string) => {
    if (nextView === 'programs' && tab) {
      setProgramsTab(tab);
    }
    if (nextView === 'dashboard' && tab) {
      setRequestedDashTab(tab);
    }
    setView(nextView);
    if (typeof window !== 'undefined' && window.location.hash !== `#${nextView}`) {
      window.location.hash = `#${nextView}`;
    }
    if (nextView === 'home' && tab === 'live-sessions') {
      setTimeout(() => {
        document.getElementById('live-sessions')?.scrollIntoView({ behavior: 'smooth' });
      }, 90);
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenApply = (program?: string, studyMode?: string) => {
    setApplyProgram(program);
    setApplyStudyMode(studyMode);
    setApplyOpen(true);
  };

  const handleOpenRegisterWithMode = (program: string, studyMode: string) => {
    setAuthInitialTab('register');
    setAuthDefaultProgram(program);
    setAuthDefaultStudyMode(studyMode);
    handleNavigate('dashboard');
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      notify('Signed in successfully.');
    } catch (err) {
      console.error('Sign in failed:', err);
      notify('Sign in was canceled or blocked. Please allow popups and try again.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    notify('Signed out.');
  };

  const isApprovedAccount = useMemo(
    () => Boolean(user) && (isAdmin || getEffectiveApprovalStatus(profile, isAdmin) === 'approved'),
    [user, isAdmin, profile]
  );

  const handleSaveCatalogCourse = async (course: CourseItem) => {
    if (!user) {
      setView('dashboard');
      notify('Sign in or register to save courses to your dashboard.');
      return;
    }
    if (!isApprovedAccount) {
      setView('dashboard');
      notify('Your account is awaiting admin approval before saving courses.');
      return;
    }
    const existing = progressMap[course.code];
    await saveCourseProgress(user.uid, {
      courseCode: course.code,
      courseTitle: course.title.en,
      program: course.program,
      status: existing?.status || 'saved',
      percentComplete: existing?.percentComplete ?? 0,
      notes: existing?.notes || '',
    });
    const refreshed = await fetchCourseProgress(user.uid);
    setCourseProgress(refreshed);
    notify(existing ? `${course.code} is already in your dashboard.` : `Saved ${course.code} to Dashboard.`);
  };

  const handleUpdateCourse = async (course: {
    courseCode: string;
    courseTitle: string;
    program: string;
    status: CourseStatus;
    percentComplete: number;
    notes?: string;
  }) => {
    if (!user) return;
    await saveCourseProgress(user.uid, course);
    const refreshed = await fetchCourseProgress(user.uid);
    setCourseProgress(refreshed);
  };

  const handleRemoveCourse = async (courseCode: string) => {
    if (!user) return;
    await removeCourseProgress(user.uid, courseCode);
    setCourseProgress((prev) => prev.filter((c) => c.courseCode !== courseCode));
  };

  const handleToggleChapter = async (chapterId: string, title: string, nextCompleted: boolean) => {
    if (!user) {
      setView('dashboard');
      notify('Sign in to track handbook chapter progress.');
      return;
    }
    if (!isApprovedAccount) {
      setView('dashboard');
      notify('Your account is awaiting admin approval before tracking progress.');
      return;
    }
    await toggleChapterCompletion(user.uid, chapterId, title, nextCompleted);
    setCompletedChapters((prev) => ({ ...prev, [chapterId]: nextCompleted }));
  };

  const handleSaveQuizScore = async (quizId: string, score: number, total: number) => {
    if (!user || !isApprovedAccount) return;
    await recordQuizResult(user.uid, quizId, score, total);
    const refreshed = await fetchQuizResults(user.uid);
    setQuizResults(refreshed);
  };

  const t = UI_STRINGS[lang];

  return (
    <div className="min-h-screen flex flex-col bg-[#fcf8fa] text-[#2a1f24]">
      <Header
        view={view}
        onNavigate={handleNavigate}
        lang={lang}
        isAdmin={isAdmin}
        onOpenApply={() => handleOpenApply()}
        onOpenDonation={() => setDonationOpen(true)}
        onOpenLive={() => handleNavigate('home', 'live-sessions')}
      />

      {statusBanner && (
        <div className="bg-[#521031] text-white text-center text-xs font-semibold py-2 px-4">
          {statusBanner}
        </div>
      )}

      <main className="flex-1 pb-20 md:pb-0">
        {view === 'home' && (
          <HomeView
            lang={lang}
            newsPosts={newsPosts}
            liveSessions={liveSessions}
            canManageNews={staffRole === 'superadmin' || staffRole === 'admin' || staffRole === 'staff'}
            currentUser={user}
            currentUserName={profile?.displayName || user?.displayName || ''}
            isAdmin={isAdmin}
            canModerateComments={staffRole === 'superadmin' || staffRole === 'admin'}
            onRequireSignIn={() => {
              setAuthInitialTab('login');
              handleNavigate('dashboard');
            }}
            onLangChange={handleLangChange}
            onNavigate={handleNavigate}
            onOpenApply={handleOpenApply}
            onSelectProgramForMode={(prog) => setSelectedModeProgram(prog)}
          />
        )}

        {view === 'programs' && (
          <ProgramsView
            key={programsTab}
            lang={lang}
            onLangChange={handleLangChange}
            initialTab={programsTab}
            progressMap={progressMap}
            onSaveCourse={handleSaveCatalogCourse}
            onOpenApply={handleOpenApply}
            onSelectProgramForMode={(prog) => setSelectedModeProgram(prog)}
          />
        )}

        {view === 'classroom' && (
          <ClassroomView
            completedChapters={completedChapters}
            onToggleChapter={handleToggleChapter}
            onSaveQuizScore={handleSaveQuizScore}
            isSignedIn={isApprovedAccount}
            onRequireSignIn={() => setView('dashboard')}
            currentUserUid={user?.uid}
            currentUserName={profile?.displayName || user?.displayName || ''}
            profile={profile}
          />
        )}

        {view === 'library' && <LibraryView onNavigate={handleNavigate} />}

        {view === 'dashboard' && (
          <DashboardView
            user={user}
            authReady={authReady}
            workspaceLoading={workspaceLoading}
            isAdmin={isAdmin}
            staffRole={staffRole}
            profile={profile}
            courseProgress={courseProgress}
            completedChapters={completedChapters}
            quizResults={quizResults}
            myApplications={myApplications}
            payments={payments}
            announcements={announcements}
            lang={lang}
            requestedTab={requestedDashTab}
            requestedChatChannel={requestedChatChannel}
            authInitialTab={authInitialTab}
            authDefaultProgram={authDefaultProgram}
            authDefaultStudyMode={authDefaultStudyMode}
            registrationOpen={campusSettings.registrationOpen}
            intakeLabel={campusSettings.intakeLabel}
            wsConnected={commHub.wsConnected}
            onlineStaff={commHub.onlineStaff}
            lastLiveComm={commHub.lastLiveComm}
            activeCall={commHub.activeCall}
            onStartAudioCall={commHub.startAudioCall}
            onBroadcastCommunication={commHub.broadcastCommunication}
            onOpenLive={() => handleNavigate('home', 'live-sessions')}
            onSecurityStrike={(rec) => {
              setAlarmAcked(false);
              setDeviceSecurity(rec);
            }}
            onLangChange={handleLangChange}
            onSignIn={handleSignIn}
            onAuthComplete={async (message) => {
              if (auth.currentUser) {
                const res = await loadUserWorkspace(auth.currentUser);
                if (res.staffRole) {
                  openRoleCPanel(res.staffRole);
                  const roleTitle =
                    res.staffRole === 'superadmin'
                      ? 'Super Admin'
                      : res.staffRole === 'admin'
                      ? 'General Admin'
                      : res.staffRole === 'cashier'
                      ? 'Cashier'
                      : 'Staff / Teacher';
                  notify(`Signed in as ${roleTitle}. Opening your Admin Control Panel.`);
                  return;
                }
              }
              notify(message);
            }}
            onRegistrationStateChange={(active) => {
              registeringRef.current = active;
            }}
            onRefreshAuthAndProfile={async () => {
              if (auth.currentUser) {
                await loadUserWorkspace(auth.currentUser);
              }
            }}
            onSignOut={handleSignOut}
            onNavigate={handleNavigate}
            onOpenApply={handleOpenApply}
            onUpdateCourse={handleUpdateCourse}
            onRemoveCourse={handleRemoveCourse}
            onToggleChapter={handleToggleChapter}
            onProfileUpdated={async () => {
              if (user) {
                const updated = await fetchUserProfile(user.uid);
                if (updated) setProfile(updated);
              }
            }}
            onPaymentsChanged={async () => {
              if (user) {
                const payRows = await fetchMyPayments(user.uid);
                setPayments(payRows);
              }
            }}
            onAnnouncementsChanged={async () => {
              const anns = await fetchAnnouncements();
              setAnnouncements(anns);
            }}
          />
        )}

        {view === 'cpanel' && (
          <CPanelView
            user={user}
            authReady={authReady}
            staffRole={staffRole}
            portalHint={cpanelPortalHint}
            profile={profile}
            newsPosts={newsPosts}
            liveSessions={liveSessions}
            announcements={announcements}
            lang={lang}
            campusSettings={campusSettings}
            registrationOpen={campusSettings.registrationOpen}
            intakeLabel={campusSettings.intakeLabel}
            wsConnected={commHub.wsConnected}
            onlineStaff={commHub.onlineStaff}
            lastLiveComm={commHub.lastLiveComm}
            activeCall={commHub.activeCall}
            onStartAudioCall={commHub.startAudioCall}
            onBroadcastCommunication={commHub.broadcastCommunication}
            onCampusSettingsChanged={refreshCampusSettings}
            onSecurityStrike={(rec) => {
              setAlarmAcked(false);
              setDeviceSecurity(rec);
            }}
            onSignIn={handleSignIn}
            onAuthComplete={async (message) => {
              if (auth.currentUser) {
                const res = await loadUserWorkspace(auth.currentUser);
                if (res.staffRole && !cpanelPortalHint) {
                  openRoleCPanel(res.staffRole);
                }
              }
              notify(message);
            }}
            onRegistrationStateChange={(active) => {
              registeringRef.current = active;
            }}
            onRefreshAuthAndProfile={async () => {
              if (auth.currentUser) {
                await loadUserWorkspace(auth.currentUser);
              }
            }}
            onSignOut={handleSignOut}
            onNavigate={handleNavigate}
            onNewsChanged={refreshNews}
            onLiveSessionsChanged={refreshLiveSessions}
            onAnnouncementsChanged={async () => {
              const anns = await fetchAnnouncements();
              setAnnouncements(anns);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="print:hidden md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#e6d5de] grid grid-cols-5 h-16"
      >
        {(
          [
            { id: 'home', label: t.navHome, icon: Home },
            { id: 'programs', label: t.navPrograms, icon: GraduationCap },
            { id: 'classroom', label: t.navClassroom, icon: BookOpen },
            { id: 'library', label: t.navLibrary, icon: Library },
            { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[#7a1c4b]' : 'text-[#5f4b54]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <ProgramModeModal
        program={selectedModeProgram}
        onClose={() => setSelectedModeProgram(null)}
        onApply={(programName, studyMode) => {
          setSelectedModeProgram(null);
          handleOpenApply(programName, studyMode);
        }}
        onRegister={(programName, studyMode) => {
          setSelectedModeProgram(null);
          handleOpenRegisterWithMode(programName, studyMode);
        }}
        onInspectCourses={(prog) => {
          setSelectedModeProgram(null);
          handleNavigate(
            'programs',
            prog.id === 'bth'
              ? 'degree'
              : prog.id === 'mabs'
              ? 'biblical'
              : prog.id === 'macl'
              ? 'leadership'
              : prog.id === 'mam'
              ? 'missiology'
              : prog.id === 'thm'
              ? 'overview'
              : prog.id
          );
        }}
      />

      <ApplyModal
        open={applyOpen}
        defaultProgram={applyProgram}
        defaultStudyMode={applyStudyMode}
        user={user}
        registrationOpen={campusSettings.registrationOpen}
        intakeLabel={campusSettings.intakeLabel}
        onClose={() => setApplyOpen(false)}
        onSignIn={handleSignIn}
        onOpenPortalSignIn={() => {
          setApplyOpen(false);
          setAuthInitialTab('login');
          handleNavigate('dashboard');
        }}
        onOpenFeePayment={() => {
          setApplyOpen(false);
          handleNavigate('dashboard', 'payments');
        }}
        onSubmitted={async () => {
          if (user) {
            const apps = await fetchMyApplications(user.uid);
            setMyApplications(apps);
          }
        }}
      />

      <div className="print:hidden">
        <ChatAssistant
          currentUserUid={user?.uid}
          isApprovedAccount={isApprovedAccount}
          onOpenPortalChat={(channel) => {
            setRequestedChatChannel(channel);
            handleNavigate('dashboard', 'chat');
          }}
        />
      </div>

      <DonationModal
        open={donationOpen}
        onClose={() => setDonationOpen(false)}
        onOpenPayments={() => handleNavigate('dashboard', 'payments')}
        onOpenScholarships={() => handleNavigate('dashboard', 'scholarships')}
      />

      <SecurityGateOverlay
        security={deviceSecurity}
        alarmAcked={alarmAcked}
        onAckAlarm={() => setAlarmAcked(true)}
        onRefreshStatus={() => void refreshSecurityStatus()}
        onOpenSuperAdminLogin={() => handleNavigate('cpanel')}
        isCPanelRoute={view === 'cpanel'}
      />

      <CampusLiveAlertsOverlay
        incomingCall={commHub.incomingCall}
        activeCall={commHub.activeCall}
        callStatusNotice={commHub.callStatusNotice}
        paymentAlarmPopup={commHub.paymentAlarmPopup}
        remoteAudioRef={commHub.remoteAudioRef}
        onAcceptCall={commHub.acceptIncomingCall}
        onRejectCall={commHub.rejectIncomingCall}
        onEndCall={commHub.endAudioCall}
        onToggleMute={commHub.toggleMute}
        onDismissAlarm={commHub.dismissPaymentAlarm}
        onOpenPayments={() => handleNavigate('dashboard', 'payments')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <IbcApp />
    </ErrorBoundary>
  );
}

function DonationModal({
  open,
  onClose,
  onOpenPayments,
  onOpenScholarships,
}: {
  open: boolean;
  onClose: () => void;
  onOpenPayments: () => void;
  onOpenScholarships: () => void;
}) {
  const [showAccounts, setShowAccounts] = useState(false);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-6">
        <button
          type="button"
          onClick={() => {
            setShowAccounts(false);
            onClose();
          }}
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 text-lg font-bold cursor-pointer"
        >
          ✕
        </button>

        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7a1c4b] mb-1.5">
            05. Stewardship &amp; Finance · Official Bank Accounts &amp; Tuition Verification
          </p>
          <h2 className="font-display text-2xl font-bold text-[#521031] mb-1.5">
            Partner with Theological Education in Ethiopia &amp; Beyond
          </h2>
          <p className="text-xs sm:text-sm text-[#5f4b54] leading-relaxed">
            Support theological scholarships, library resources, and mission training — or submit your registration fee and tuition bank receipt for Cashier verification before unlocking tuition status and protected classroom video access.
          </p>
        </div>

        <div className="rounded-xl bg-[#f6eef2] border border-[#e6d5de] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-xl">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2e7d32]">
                Scholarships &amp; Free Registration
              </p>
              <h3 className="font-display text-lg font-bold text-[#521031] mt-0.5">
                Equipping Bi-Vocational Ministers
              </h3>
              <p className="text-xs text-[#5f4b54] mt-1 leading-relaxed">
                We believe financial constraints should never prevent a called believer from studying God&apos;s Word. Apply for 25% to 50% tuition scholarships or view our official bank accounts and Telebirr details.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs shrink-0">
              <div className="bg-white border border-[#e6d5de] rounded-lg px-3 py-2">
                <p className="text-[10px] font-mono uppercase text-[#5f4b54]">Cashier Verification Time</p>
                <p className="font-bold text-[#521031] mt-0.5">Within 24 Hours</p>
              </div>
              <div className="bg-white border border-[#e6d5de] rounded-lg px-3 py-2">
                <p className="text-[10px] font-mono uppercase text-[#5f4b54]">Curriculum Access</p>
                <p className="font-bold text-[#2e7d32] mt-0.5">Instant upon Approval</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e6d5de]">
            <button
              type="button"
              onClick={() => setShowAccounts((prev) => !prev)}
              className="px-5 py-2.5 rounded-lg bg-[#f4b41a] text-[#2a1f24] text-xs font-extrabold hover:bg-[#e0a20f] transition cursor-pointer"
            >
              Open Enrolled Portal &amp; Request Scholarship
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAccounts(false);
                onClose();
              }}
              className="px-4 py-2.5 rounded-lg bg-white border border-[#e6d5de] text-gray-700 text-xs font-bold hover:bg-gray-50 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {showAccounts && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              {OFFICIAL_STEWARDSHIP_ACCOUNTS.map((acct) => (
                <div key={acct.id} className="border border-[#e6d5de] rounded-xl p-4 bg-[#fdf8fa]">
                  <p className="text-xs font-bold text-[#7a1c4b] uppercase tracking-wide">{acct.name}</p>
                  <p className="text-[11px] text-[#5f4b54] mt-0.5">{acct.subtitle}</p>
                  <p className="text-xs font-bold text-[#2a1f24] mt-2">{acct.holder}</p>
                  <p className="font-mono text-base font-extrabold text-[#521031] mt-1 tabular-nums">
                    {acct.account}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#fcf8fa] border border-[#e6d5de] p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#2a1f24] max-w-md leading-relaxed">
                <strong>Protected Classroom Shield:</strong> Video lectures are level-locked with watermarking and anti-piracy protection for approved students. Direct deposits are verified inside our secure cPanel by the finance cashier.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAccounts(false);
                    onClose();
                    onOpenPayments();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] transition whitespace-nowrap cursor-pointer"
                >
                  Submit Receipt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAccounts(false);
                    onClose();
                    onOpenScholarships();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] transition whitespace-nowrap cursor-pointer"
                >
                  Go to Scholarship Portal
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

