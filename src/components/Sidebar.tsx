import {
  Box,
  Download,
  ExternalLink,
  FolderKanban,
  Gauge,
  Globe,
  Home,
  Layers,
  Palette,
  Search,
  SlidersHorizontal,
  Sword,
  UserCircle2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { NavView, PlayerAccount } from '../types';
import { getAccountTypeLabel, resolveAccountAvatar } from '../lib/constants';
import { OpsidianLogo } from './OpsidianLogo';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  activeAccount: PlayerAccount;
  activeInstanceName: string;
  totalModsCount: number;
  swordCursorEnabled: boolean;
  swordSoundEnabled: boolean;
  onToggleSwordCursor: () => void;
  onToggleSwordSound: () => void;
  onOpenCommandPalette: () => void;
  onOpenDownloadPage: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'instances', label: 'Phiên bản', icon: FolderKanban },
  { id: 'modules', label: 'Module HUD', icon: Layers },
  { id: 'gameui', label: 'Giao diện MC', icon: Palette },
  { id: 'browse', label: 'Tải Mod', icon: Download },
  { id: 'fps', label: 'Tối ưu FPS', icon: Gauge },
  { id: 'servers', label: 'Máy chủ', icon: Globe },
  { id: 'accounts', label: 'Tài khoản', icon: UserCircle2 },
  { id: 'java', label: 'Cài đặt Java', icon: SlidersHorizontal },
  { id: 'export', label: 'Tải Client', icon: Box },
];

export function Sidebar({
  activeView,
  onSelectView,
  activeAccount,
  activeInstanceName,
  totalModsCount,
  swordCursorEnabled,
  swordSoundEnabled,
  onToggleSwordCursor,
  onToggleSwordSound,
  onOpenCommandPalette,
  onOpenDownloadPage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col justify-between bg-[#0b0e12]/95 backdrop-blur border-r border-[#1b222c]">
      <div>
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#181f28]">
          <button
            type="button"
            onClick={() => {
              onSelectView('home');
              onCloseMobile();
            }}
            className="group flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
          >
            <OpsidianLogo className="h-9 w-9 shrink-0 rounded-xl shadow-[0_0_16px_rgba(52,211,153,0.18)] transition-transform duration-200 group-hover:scale-105" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#f3f7f6] whitespace-nowrap">
              Opsidian Client
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng menu"
            className="lg:hidden p-2 rounded-md text-[#8fa3a8] hover:text-white hover:bg-[#192029]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="px-3 py-4 space-y-1" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'export') {
                    onOpenDownloadPage();
                  } else {
                    onSelectView(item.id);
                  }
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  active
                    ? 'bg-gradient-to-r from-emerald-500/18 to-violet-500/10 text-emerald-400 translate-x-0.5'
                    : 'text-[#96a9ae] hover:bg-[#141920] hover:text-[#f0f4f3]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'export' && (
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-3 pt-2 space-y-2">
          <button
            type="button"
            onClick={() => {
              onOpenCommandPalette();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#1d2631] bg-[#0f1318] hover:border-[#2e3c4c] text-xs text-[#8ea2a7] hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              <span>Tìm nhanh...</span>
            </span>
            <span className="font-mono text-[10px] text-[#6d8288]">Ctrl+K</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-lg border border-[#1a222b] bg-[#0f1318] p-1">
            <button
              type="button"
              onClick={onToggleSwordCursor}
              className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                swordCursorEnabled
                  ? 'bg-emerald-500/18 text-emerald-300'
                  : 'text-[#879ba0] hover:text-white'
              }`}
              title="Bật/tắt con trỏ thanh kiếm"
            >
              <Sword className="h-3.5 w-3.5" />
              <span>Kiếm: {swordCursorEnabled ? 'Bật' : 'Tắt'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleSwordSound}
              aria-label="Bật/tắt âm thanh chém"
              title="Âm thanh chém"
              className={`p-1.5 rounded-md transition-colors ${
                swordSoundEnabled
                  ? 'text-violet-300 hover:bg-violet-500/15'
                  : 'text-[#6c7f85] hover:text-white'
              }`}
            >
              {swordSoundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenDownloadPage();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-500/25 bg-emerald-500/8 hover:bg-emerald-500/18 text-xs font-medium text-emerald-300 transition-colors whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Trang tải (GitHub)</span>
            </span>
            <span className="font-mono text-[10px] text-emerald-400/80">Releases</span>
          </button>
          <PWAInstallButton compact />
        </div>
      </div>

      <div className="border-t border-[#181f28] p-3.5">
        <button
          type="button"
          onClick={() => {
            onSelectView('accounts');
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 rounded-lg p-2 text-left hover:bg-[#141920] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <SafeImage
            src={resolveAccountAvatar(activeAccount)}
            alt={activeAccount.username}
            className="h-10 w-10 rounded-lg object-cover shrink-0 bg-[#1a222b]"
            fallbackClassName="h-10 w-10 rounded-lg shrink-0"
            fallbackLabel={activeAccount.username}
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#f0f4f3] truncate">
              {activeAccount.username}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#7f9499] truncate">
              <span
                className={
                  activeAccount.type === 'microsoft'
                    ? 'text-sky-400'
                    : activeAccount.type === 'elyby'
                    ? 'text-violet-400'
                    : 'text-emerald-400'
                }
              >
                {getAccountTypeLabel(activeAccount.type)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeInstanceName}</span>
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-20">
        {content}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Đóng thanh bên"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/75"
          />
          <div className="relative w-64 max-w-[82vw] h-full z-10 animate-ops-enter">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
