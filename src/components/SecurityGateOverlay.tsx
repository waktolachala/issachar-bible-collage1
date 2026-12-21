import { useEffect } from 'react';
import { AlertTriangle, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import type { DeviceSecurityRecord } from '../lib/ibcService';

export function playSecurityWarningTone() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      try {
        osc.stop();
        void ctx.close();
      } catch {
        // ignore close errors
      }
    }, 800);
  } catch {
    // ignore Web Audio restrictions
  }
}

interface SecurityGateOverlayProps {
  security: DeviceSecurityRecord | null;
  alarmAcked: boolean;
  onAckAlarm: () => void;
  onRefreshStatus: () => void;
  onOpenSuperAdminLogin: () => void;
  isCPanelRoute: boolean;
}

export function SecurityGateOverlay({
  security,
  alarmAcked,
  onAckAlarm,
  onRefreshStatus,
  onOpenSuperAdminLogin,
  isCPanelRoute,
}: SecurityGateOverlayProps) {
  useEffect(() => {
    if (security && security.strikeCount === 3 && !security.isPermanentlyBlocked && !alarmAcked) {
      playSecurityWarningTone();
    }
  }, [security, alarmAcked]);

  if (!security) return null;

  // Strike 4+: Hard Block Gate (allow #cpanel Super Admin sign-in route so Super Admin can unlock)
  if (security.isPermanentlyBlocked && !isCPanelRoute) {
    return (
      <div className="fixed inset-0 z-[70] bg-[#14070c]/95 text-white flex items-center justify-center p-5">
        <div className="max-w-lg w-full bg-[#1e0b13] border-2 border-[#b91c1c] rounded-xl p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#b91c1c]/20 text-[#f87171] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#f87171]">
            403 · Device Access Rejected
          </p>
          <h1 className="font-display text-2xl font-bold text-white">
            Device Access Temporarily Locked
          </h1>
          <p className="text-sm text-white/85 leading-relaxed">
            Your device (<span className="font-mono font-bold tabular-nums">{security.ipAddress}</span>) reached{' '}
            <strong className="tabular-nums">{security.strikeCount}</strong> security strikes.
          </p>
          <p className="text-xs text-white/75 bg-black/30 border border-white/10 rounded-lg px-4 py-2.5">
            <strong>Reason:</strong> {security.blockReason || 'Repeated unauthorized or invalid attempts'}
          </p>
          <p className="text-xs text-white/80 leading-relaxed">
            Only the <strong>Super Admin</strong> can review and restore access for this device from the Control Panel Security Center.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRefreshStatus}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white text-[#2a1f24] text-xs font-bold hover:bg-gray-100 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Check Access Status
            </button>
            <button
              type="button"
              onClick={onOpenSuperAdminLogin}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-white/30 text-white text-xs font-semibold hover:bg-white/10 whitespace-nowrap cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#f4b41a]" />
              Super Admin Unlock Sign-In
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Strike 3 Warning Alarm
  if (security.strikeCount === 3 && security.isWarningIssued && !alarmAcked) {
    return (
      <div className="fixed inset-0 z-[70] bg-[#1a0404]/85 flex items-center justify-center p-5">
        <div className="max-w-lg w-full bg-[#2b0709] border-2 border-[#ef4444] text-white rounded-xl p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#ef4444]/20 text-[#fca5a5] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#fca5a5]">
            Security Alarm · Strike 3 of 3
          </p>
          <h2 className="font-display text-2xl font-bold text-white">
            Final Security Warning
          </h2>
          <p className="text-sm text-white/90 leading-relaxed">
            Suspicious activity or repeated failed login attempts were detected from your device (
            <span className="font-mono font-semibold tabular-nums">{security.ipAddress}</span>).
          </p>
          <p className="text-xs text-[#fde68a] bg-black/30 border border-[#ef4444]/40 rounded-lg p-3 leading-relaxed">
            <strong>Final Notice:</strong> One more failed or unauthorized attempt will lock this device until a Super Admin manually restores access.
          </p>
          <button
            type="button"
            onClick={onAckAlarm}
            className="px-5 py-2.5 rounded-md bg-[#f4b41a] text-[#2a1f24] text-xs font-extrabold hover:bg-[#e0a20f] cursor-pointer"
          >
            Acknowledge Warning &amp; Continue Carefully
          </button>
        </div>
      </div>
    );
  }

  return null;
}
