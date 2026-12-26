import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import type { Lang } from '../data/ibcData';
import {
  createUserAccountBySuperAdmin,
  type AdminDirectoryRecord,
  type StaffRole,
  type UserProfileRecord,
} from '../lib/ibcService';

export interface RoleSetupPreset {
  id: string;
  portalLink: string;
  roleLabel: string;
  username: string;
  staffRole: StaffRole;
  programTrack: string;
  scope: string;
}

interface RoleAccountsSetupCardProps {
  presets: RoleSetupPreset[];
  users: UserProfileRecord[];
  admins: AdminDirectoryRecord[];
  lang: Lang;
  onCreated: () => Promise<void>;
  showToast: (message: string) => void;
}

interface RowDraft {
  displayName: string;
  email: string;
  password: string;
  showPassword: boolean;
  status: 'idle' | 'creating' | 'created' | 'error';
  message: string;
}

const DEFAULT_NAMES: Record<string, string> = {
  superadmin: 'Super Admin',
  genadmin: 'General Admin',
  teacher1: 'Staff / Teacher Admin',
  cashier1: 'Cashier Admin',
  abebe_k: 'Abebe K.',
  'abebe.k': 'Abebe K.',
};

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Failed to create account.');
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is disabled in Firebase Console. Enable it under Authentication -> Sign-in method.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'This email already has a Firebase account. Use a different email address.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network error while creating the account. Check your connection and retry.';
  }
  return raw;
}

export function RoleAccountsSetupCard({
  presets,
  users,
  admins,
  lang,
  onCreated,
  showToast,
}: RoleAccountsSetupCardProps) {
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>(() => {
    const init: Record<string, RowDraft> = {};
    for (const preset of presets) {
      init[preset.id] = {
        displayName: DEFAULT_NAMES[preset.username] || preset.roleLabel,
        email: '',
        password: '',
        showPassword: false,
        status: 'idle',
        message: '',
      };
    }
    return init;
  });
  const [bulkRunning, setBulkRunning] = useState(false);

  const existingByUsername = useMemo(() => {
    const map = new Map<string, { email: string; displayName: string }>();
    for (const u of users) {
      const uname = (u.username || '').trim().toLowerCase();
      if (uname) {
        map.set(uname, { email: u.email, displayName: u.displayName });
      }
    }
    for (const a of admins) {
      const uname = (a.username || '').trim().toLowerCase();
      if (uname && !map.has(uname)) {
        map.set(uname, { email: a.email, displayName: a.displayName || a.email });
      }
    }
    return map;
  }, [users, admins]);

  const createdCount = useMemo(
    () =>
      presets.filter(
        (p) =>
          existingByUsername.has(p.username.toLowerCase()) ||
          drafts[p.id]?.status === 'created'
      ).length,
    [presets, existingByUsername, drafts]
  );

  const readyRows = useMemo(
    () =>
      presets.filter((p) => {
        if (existingByUsername.has(p.username.toLowerCase())) return false;
        const d = drafts[p.id];
        if (!d || d.status === 'created' || d.status === 'creating') return false;
        return d.email.trim().includes('@') && d.password.length >= 6 && d.displayName.trim().length >= 2;
      }),
    [presets, existingByUsername, drafts]
  );

  const updateDraft = (id: string, patch: Partial<RowDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {
          displayName: '',
          email: '',
          password: '',
          showPassword: false,
          status: 'idle',
          message: '',
        }),
        ...patch,
      },
    }));
  };

  const createSingleRow = async (preset: RoleSetupPreset, refreshAfter = true): Promise<boolean> => {
    const d = drafts[preset.id];
    if (!d) return false;
    const cleanName = d.displayName.trim();
    const cleanEmail = d.email.trim().toLowerCase();

    if (cleanName.length < 2) {
      updateDraft(preset.id, { status: 'error', message: 'Enter a full name (min 2 chars).' });
      return false;
    }
    if (!cleanEmail.includes('@')) {
      updateDraft(preset.id, { status: 'error', message: 'Enter a valid email address.' });
      return false;
    }
    if (d.password.length < 6) {
      updateDraft(preset.id, { status: 'error', message: 'Password must be at least 6 characters.' });
      return false;
    }

    updateDraft(preset.id, { status: 'creating', message: 'Creating account...' });
    try {
      await createUserAccountBySuperAdmin({
        displayName: cleanName,
        username: preset.username,
        email: cleanEmail,
        password: d.password,
        phone: '',
        programTrack: preset.programTrack,
        preferredLang: lang,
        staffRole: preset.staffRole,
        tuitionTotal: 0,
        tuitionCurrency: 'ETB',
      });
      updateDraft(preset.id, {
        status: 'created',
        password: '',
        showPassword: false,
        message: 'Created. Verification email sent.',
      });
      if (refreshAfter) {
        await onCreated();
        showToast(`Created @${preset.username} (${preset.roleLabel}).`);
      }
      return true;
    } catch (err) {
      updateDraft(preset.id, {
        status: 'error',
        message: formatAuthError(err),
      });
      return false;
    }
  };

  const handleCreateAllReady = async () => {
    if (readyRows.length === 0 || bulkRunning) return;
    setBulkRunning(true);
    let okCount = 0;
    try {
      for (const preset of readyRows) {
        const ok = await createSingleRow(preset, false);
        if (ok) okCount += 1;
      }
      await onCreated();
      showToast(
        okCount === readyRows.length
          ? `Created all ${okCount} accounts successfully.`
          : `Created ${okCount} of ${readyRows.length} accounts. Review any highlighted row.`
      );
    } finally {
      setBulkRunning(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
      <div className="px-6 py-4 bg-[#fcf8fa] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b] tabular-nums">
            Quick Setup: {createdCount} of {presets.length} Role Accounts Added
          </p>
          <h2 className="font-display text-xl font-bold text-[#521031]">
            Add All 5 Staff, Admin &amp; Student Portal Accounts
          </h2>
          <p className="text-xs text-[#5f4b54] mt-0.5">
            Enter a real email and password for each role you want to activate now. Passwords are never saved in the site code, and you stay signed in as Super Admin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCreateAllReady()}
          disabled={readyRows.length === 0 || bulkRunning}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {bulkRunning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          {bulkRunning
            ? 'Creating Accounts...'
            : `Create All Ready (${readyRows.length})`}
        </button>
      </div>

      <div className="divide-y divide-[#f1e6ec]">
        {presets.map((preset) => {
          const existing = existingByUsername.get(preset.username.toLowerCase());
          const d = drafts[preset.id];
          const isAdded = Boolean(existing) || d?.status === 'created';
          const isCreating = d?.status === 'creating';
          const portalUrl = `${origin}/${preset.portalLink}`;

          return (
            <div
              key={preset.id}
              className={`px-6 py-4 space-y-3 ${isAdded ? 'bg-[#f4fbf6]' : 'bg-white'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#2a1f24]">{preset.roleLabel}</span>
                    <span className="px-2 py-0.5 rounded bg-[#f6eef2] border border-[#e6d5de] font-mono text-[11px] font-semibold text-[#521031]">
                      @{preset.username}
                    </span>
                    {isAdded && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#dcfce7] border border-[#86efac] text-[#166534] text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        Added
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5f4b54] mt-0.5">
                    Portal:{' '}
                    <span className="font-mono text-[#7a1c4b] font-semibold">
                      /{preset.portalLink}
                    </span>{' '}
                    &middot; {preset.scope}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(portalUrl);
                    showToast(`Copied portal link for @${preset.username}.`);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#e6d5de] bg-white text-[11px] font-bold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copy Link
                </button>
              </div>

              {existing ? (
                <p className="text-xs text-[#166534]">
                  Active account: <strong>{existing.displayName}</strong> ({existing.email}).
                </p>
              ) : d?.status === 'created' ? (
                <p className="text-xs text-[#166534] font-semibold">{d.message}</p>
              ) : (
                <div className="space-y-2">
                  <div className="grid sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={d?.displayName || ''}
                        disabled={isCreating || bulkRunning}
                        onChange={(e) => updateDraft(preset.id, { displayName: e.target.value })}
                        placeholder="Full name"
                        className="w-full px-2.5 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs disabled:opacity-60"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={d?.email || ''}
                        disabled={isCreating || bulkRunning}
                        onChange={(e) =>
                          updateDraft(preset.id, { email: e.target.value, status: 'idle', message: '' })
                        }
                        placeholder={`${preset.username}@yourcollege.edu`}
                        autoComplete="off"
                        className="w-full px-2.5 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs disabled:opacity-60"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
                        Password * (min 6)
                      </label>
                      <div className="relative">
                        <input
                          type={d?.showPassword ? 'text' : 'password'}
                          value={d?.password || ''}
                          disabled={isCreating || bulkRunning}
                          minLength={6}
                          onChange={(e) =>
                            updateDraft(preset.id, { password: e.target.value, status: 'idle', message: '' })
                          }
                          placeholder="Enter password"
                          autoComplete="new-password"
                          className="w-full pl-2.5 pr-8 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft(preset.id, { showPassword: !d?.showPassword })
                          }
                          aria-label={d?.showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5f4b54] hover:text-[#521031] cursor-pointer"
                        >
                          {d?.showPassword ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        disabled={isCreating || bulkRunning}
                        onClick={() => void createSingleRow(preset, true)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
                      >
                        {isCreating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UserPlus className="w-3.5 h-3.5" />
                        )}
                        {isCreating ? 'Adding...' : 'Create'}
                      </button>
                    </div>
                  </div>

                  {d?.status === 'error' && d.message && (
                    <div className="flex items-start gap-2 text-xs text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{d.message}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-6 py-3 bg-[#fcf8fa] border-t border-[#e6d5de] text-[11px] text-[#5f4b54]">
        Tip: New staff, admins, and students receive a verification email after creation. They must verify that email before signing in at their dedicated portal link.
      </div>
    </div>
  );
}
