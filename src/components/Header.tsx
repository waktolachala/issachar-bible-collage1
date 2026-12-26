import { Radio, ShieldCheck } from 'lucide-react';
import { IbcLogo } from './IbcLogo';
import { UI_STRINGS, type Lang, type ViewId } from '../data/ibcData';

interface HeaderProps {
  view: ViewId;
  onNavigate: (view: ViewId) => void;
  lang: Lang;
  isAdmin?: boolean;
  onOpenApply: () => void;
  onOpenDonation: () => void;
  onOpenLive: () => void;
}

export function Header({
  view,
  onNavigate,
  lang,
  isAdmin = false,
  onOpenApply,
  onOpenDonation,
  onOpenLive,
}: HeaderProps) {
  const t = UI_STRINGS[lang];
  const navItems: { id: ViewId | 'donation'; label: string; isDonation?: boolean }[] = [
    { id: 'home', label: t.navHome },
    { id: 'programs', label: t.navPrograms },
    { id: 'classroom', label: t.navClassroom },
    { id: 'library', label: t.navLibrary },
    { id: 'donation', label: 'Partner & Donate', isDonation: true },
    { id: 'dashboard', label: t.navDashboard },
  ];

  return (
    <header className="print:hidden sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-sm border-b border-[#e6d5de]">
      <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-6">
        {/* Zone 1: Brand mark + single-line wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 shrink-0 cursor-pointer text-left focus:outline-none"
        >
          <IbcLogo size={36} />
          <span className="font-display font-bold text-[15px] xl:text-[16px] tracking-tight text-[#521031] whitespace-nowrap">
            {t.collegeName}
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => (item.isDonation ? onOpenDonation() : onNavigate(item.id as ViewId))}
                className={`relative py-1 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#7a1c4b]'
                    : 'text-[#5f4b54] hover:text-[#521031]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#7a1c4b]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Right-side Admin cPanel (if signed in as staff/admin), Live button & Primary Apply CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('cpanel')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'cpanel'
                  ? 'bg-[#7a1c4b] text-white'
                  : 'bg-[#521031] text-white hover:bg-[#7a1c4b]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#f4b41a]" />
              cPanel
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLive}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-[#521031] text-xs font-bold hover:border-[#7a1c4b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 text-[#b91c1c]" />
            Live
          </button>
          <button
            type="button"
            onClick={onOpenApply}
            className="px-4 py-2 rounded-md bg-[#f4b41a] text-[#2a1f24] text-sm font-bold hover:bg-[#e0a20f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.applyNow}
          </button>
        </div>
      </div>
    </header>
  );
}
