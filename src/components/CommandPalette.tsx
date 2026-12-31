import { useEffect, useMemo, useRef, useState } from 'react';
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
  Wrench,
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import type { ClientModule, MinecraftInstance, NavView, SavedServer, SwordSkin } from '../types';
import { SWORD_SKINS } from '../lib/constants';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  instances: MinecraftInstance[];
  modules?: ClientModule[];
  servers?: SavedServer[];
  onNavigate: (view: NavView) => void;
  onSelectInstance: (id: string) => void;
  onSelectSwordSkin: (skin: SwordSkin) => void;
  onToggleModule?: (id: string) => void;
  onCopyServerIp?: (address: string) => void;
  onOpenCrashAnalyzer: () => void;
  onOpenDownloadPage: () => void;
}

interface CommandAction {
  id: string;
  label: string;
  hint: string;
  icon: typeof Home;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  instances,
  modules = [],
  servers = [],
  onNavigate,
  onSelectInstance,
  onSelectSwordSkin,
  onToggleModule,
  onCopyServerIp,
  onOpenCrashAnalyzer,
  onOpenDownloadPage,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo<CommandAction[]>(() => {
    const nav: CommandAction[] = [
      { id: 'nav-home', label: 'Trang chủ', hint: 'Điều hướng', icon: Home, run: () => onNavigate('home') },
      { id: 'nav-instances', label: 'Thư viện phiên bản', hint: 'Điều hướng', icon: FolderKanban, run: () => onNavigate('instances') },
      { id: 'nav-modules', label: 'Module HUD (PvP & Hiển thị)', hint: 'Điều hướng', icon: Layers, run: () => onNavigate('modules') },
      { id: 'nav-gameui', label: 'Giao diện Minecraft Opsidian', hint: 'Điều hướng', icon: Palette, run: () => onNavigate('gameui') },
      { id: 'nav-browse', label: 'Tải Mod (Modrinth & CurseForge)', hint: 'Điều hướng', icon: Download, run: () => onNavigate('browse') },
      { id: 'nav-fps', label: 'Trung tâm tối ưu FPS', hint: 'Điều hướng', icon: Gauge, run: () => onNavigate('fps') },
      { id: 'nav-servers', label: 'Máy chủ Multiplayer', hint: 'Điều hướng', icon: Globe, run: () => onNavigate('servers') },
      { id: 'nav-accounts', label: 'Tài khoản Crack & Ely.by', hint: 'Điều hướng', icon: UserCircle2, run: () => onNavigate('accounts') },
      { id: 'nav-java', label: 'Cài đặt Java & Giao diện', hint: 'Điều hướng', icon: SlidersHorizontal, run: () => onNavigate('java') },
      { id: 'nav-export', label: 'Tải Opsidian Client (GitHub)', hint: 'Mở ngoài', icon: Box, run: onOpenDownloadPage },
      { id: 'nav-download-page', label: 'Mở GitHub opsidian-client', hint: 'Mở ngoài', icon: ExternalLink, run: onOpenDownloadPage },
      { id: 'tool-crash', label: 'Phân tích Crash Log / Sửa lỗi nhanh', hint: 'Công cụ', icon: Wrench, run: onOpenCrashAnalyzer },
    ];
    const profileActions: CommandAction[] = instances.map((inst) => ({
      id: `inst-${inst.id}`,
      label: `Chuyển hồ sơ: ${inst.name}`,
      hint: `MC ${inst.mcVersion}`,
      icon: FolderKanban,
      run: () => {
        onSelectInstance(inst.id);
        onNavigate('home');
      },
    }));
    const swordActions: CommandAction[] = (Object.keys(SWORD_SKINS) as SwordSkin[]).map((skin) => ({
      id: `sword-${skin}`,
      label: `Đổi kiếm: ${SWORD_SKINS[skin].label}`,
      hint: 'Con trỏ',
      icon: Sword,
      run: () => onSelectSwordSkin(skin),
    }));
    const moduleActions: CommandAction[] = onToggleModule
      ? modules.map((mod) => ({
          id: `mod-${mod.id}`,
          label: `${mod.enabled ? 'Tắt' : 'Bật'} module: ${mod.name}`,
          hint: mod.category.toUpperCase(),
          icon: Layers,
          run: () => onToggleModule(mod.id),
        }))
      : [];
    const serverActions: CommandAction[] = onCopyServerIp
      ? servers.map((srv) => ({
          id: `srv-${srv.id}`,
          label: `Sao chép IP: ${srv.name}`,
          hint: srv.address,
          icon: Globe,
          run: () => onCopyServerIp(srv.address),
        }))
      : [];
    return [...nav, ...profileActions, ...moduleActions, ...serverActions, ...swordActions];
  }, [
    instances,
    modules,
    servers,
    onNavigate,
    onSelectInstance,
    onSelectSwordSkin,
    onToggleModule,
    onCopyServerIp,
    onOpenCrashAnalyzer,
    onOpenDownloadPage,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 16);
    return actions
      .filter((a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q))
      .slice(0, 24);
  }, [actions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (filtered.length > 0 ? (idx + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) =>
        filtered.length > 0 ? (idx - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].run();
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center pt-[12vh] px-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm nhanh lệnh Opsidian Client"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#283544] bg-[#0e1318] shadow-2xl overflow-hidden animate-ops-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#1d2631]">
          <Search className="h-4 w-4 text-emerald-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tìm mục, phiên bản, module HUD, server IP... (↑↓ Enter)"
            className="flex-1 bg-transparent text-sm text-[#f0f4f3] placeholder:text-[#657980] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[#7f9499] hover:text-white"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#7f9499]">
              Không có kết quả khớp từ khóa.
            </div>
          ) : (
            filtered.map((action, idx) => {
              const Icon = action.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={action.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    action.run();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-left text-sm transition-colors ${
                    isSelected
                      ? 'bg-emerald-500/18 text-emerald-300'
                      : 'text-[#dbe5e7] hover:bg-emerald-500/12 hover:text-emerald-300'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 text-[#8ca0a5]" />
                    <span className="truncate">{action.label}</span>
                  </span>
                  <span className="text-xs text-[#6f8389] shrink-0 font-mono">{action.hint}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
