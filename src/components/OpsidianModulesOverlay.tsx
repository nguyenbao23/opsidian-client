import { useMemo, useState } from 'react';
import {
  Check,
  Crosshair,
  Eye,
  Gauge,
  Keyboard,
  Move,
  Palette,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import type { ClientModule, McUiTheme, MinecraftInstance, ModuleCategory, NavView } from '../types';
import { MC_UI_THEMES } from '../lib/constants';
import { loadCrosshairConfig } from './CrosshairDesigner';
import { HudDragCanvas } from './HudDragCanvas';

export type OverlayTab = 'modules' | 'layout' | 'settings';

const OVERLAY_CATEGORIES: Array<{
  id: 'all' | ModuleCategory;
  label: string;
  icon: typeof Swords;
}> = [
  { id: 'all', label: 'Tất cả', icon: Sparkles },
  { id: 'pvp', label: 'PvP', icon: Swords },
  { id: 'hud', label: 'HUD', icon: Eye },
  { id: 'visual', label: 'Hiển thị', icon: Crosshair },
  { id: 'performance', label: 'Hiệu năng', icon: Gauge },
  { id: 'utility', label: 'Tiện ích', icon: Zap },
];

const CATEGORY_LABELS: Record<ModuleCategory, string> = {
  pvp: 'PvP',
  hud: 'HUD',
  visual: 'Hiển thị',
  performance: 'Hiệu năng',
  utility: 'Tiện ích',
};

interface OpsidianModulesOverlayProps {
  open: boolean;
  initialTab?: OverlayTab;
  activeInstance: MinecraftInstance;
  modules: ClientModule[];
  uiTheme: McUiTheme;
  autoCleanMods: boolean;
  inGameNotifications: boolean;
  onClose: () => void;
  onToggleModule: (id: string) => void;
  onUpdateModule: (id: string, patch: Partial<ClientModule>) => void;
  onResetPositions: () => void;
  onChangeUiTheme: (theme: McUiTheme) => void;
  onToggleAutoCleanMods: (enabled: boolean) => void;
  onToggleInGameNotifications: (enabled: boolean) => void;
  onNavigate: (view: NavView) => void;
}

export function OpsidianModulesOverlay({
  open,
  initialTab = 'modules',
  activeInstance,
  modules,
  uiTheme,
  autoCleanMods,
  inGameNotifications,
  onClose,
  onToggleModule,
  onUpdateModule,
  onResetPositions,
  onChangeUiTheme,
  onToggleAutoCleanMods,
  onToggleInGameNotifications,
  onNavigate,
}: OpsidianModulesOverlayProps) {
  const [tab, setTab] = useState<OverlayTab>(initialTab);
  const [category, setCategory] = useState<'all' | ModuleCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Sync tab when opened explicitly on a different tab
  const [lastOpen, setLastOpen] = useState(false);
  if (open && !lastOpen) {
    setLastOpen(true);
    setTab(initialTab);
  } else if (!open && lastOpen) {
    setLastOpen(false);
  }

  const theme = MC_UI_THEMES[uiTheme] || MC_UI_THEMES.obsidian_emerald;
  const crosshair = useMemo(() => loadCrosshairConfig(), [open]);

  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | ModuleCategory, number> = {
      all: modules.length,
      pvp: 0,
      hud: 0,
      visual: 0,
      performance: 0,
      utility: 0,
    };
    for (const m of modules) {
      counts[m.category] = (counts[m.category] || 0) + 1;
    }
    return counts;
  }, [modules]);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return modules.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        CATEGORY_LABELS[m.category].toLowerCase().includes(q)
      );
    });
  }, [modules, category, query]);

  if (!open) return null;

  const enabledCount = modules.filter((m) => m.enabled).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md animate-ops-enter"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Opsidian Client Overlay (RShift)"
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden animate-ops-modal"
        style={{ background: 'rgba(10, 14, 19, 0.94)', borderColor: theme.border }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: `linear-gradient(135deg, ${theme.accent}, ${theme.accentSecondary})` }}
            >
              <Sparkles className="h-4 w-4 text-[#06100d]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-white truncate">
                  Opsidian Client
                </h2>
                <span className="rounded border border-white/15 bg-white/8 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  RShift
                </span>
              </div>
              <p className="text-[11px] text-[#8ea3a8] truncate">
                MC {activeInstance.mcVersion} · {enabledCount}/{modules.length} module đang bật
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'modules', label: 'Modules', icon: Sparkles },
                { id: 'layout', label: 'Kéo thả HUD', icon: Move },
                { id: 'settings', label: 'Opsidian Settings', icon: Settings2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'text-[#06100d]'
                      : 'bg-white/6 text-[#b9cccf] hover:bg-white/12 hover:text-white'
                  }`}
                  style={
                    active
                      ? { background: `linear-gradient(90deg, ${theme.accent}, ${theme.accentSecondary})` }
                      : undefined
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onClose}
              className="ml-1 rounded-lg p-1.5 text-[#8ea3a8] hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Đóng bảng RShift"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'modules' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {OVERLAY_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-emerald-500 text-[#061510]'
                          : 'border border-white/10 bg-white/5 text-[#b5c7ca] hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{cat.label}</span>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          active ? 'text-[#061510]/75' : 'text-[#7c9297]'
                        }`}
                      >
                        {categoryCounts[cat.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#70858b]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm nhanh module (FPS, CPS, Keystrokes, Ping, Armor...)"
                  className="w-full rounded-xl border border-white/12 bg-black/40 pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-[#667c82] focus:border-emerald-400 focus:outline-none"
                />
              </div>

              {filteredModules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-white/3 p-8 text-center text-xs text-[#8fa4a9]">
                  Không tìm thấy module nào phù hợp.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredModules.map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => onToggleModule(mod.id)}
                      className={`text-left rounded-xl border p-3.5 transition-all hover:scale-[1.01] ${
                        mod.enabled
                          ? 'border-emerald-500/50 bg-emerald-500/12'
                          : 'border-white/10 bg-white/4 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-sm font-semibold text-white truncate">
                            {mod.name}
                          </div>
                          <div className="text-[10px] font-medium text-[#7f959a] mt-0.5">
                            {CATEGORY_LABELS[mod.category]}
                          </div>
                        </div>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                            mod.enabled
                              ? 'bg-emerald-500 text-[#061510]'
                              : 'bg-white/10 text-[#9db1b5]'
                          }`}
                        >
                          {mod.enabled ? 'BẬT' : 'TẮT'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#8fa4a9] line-clamp-2 leading-relaxed">
                        {mod.description}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'layout' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9cb0b4]">
                <span>Kéo thả trực tiếp từng module HUD để chỉnh vị trí — tự đồng bộ vào Minecraft khi bấm PLAY.</span>
                <span className="font-mono text-emerald-300">MC {activeInstance.mcVersion}</span>
              </div>
              <HudDragCanvas
                mcVersion={activeInstance.mcVersion}
                modules={modules}
                crosshair={crosshair}
                editMode={true}
                selectedId={selectedId}
                onSelectModule={setSelectedId}
                onUpdateModule={onUpdateModule}
                onResetPositions={onResetPositions}
                minHeightClass="min-h-[380px] sm:min-h-[430px]"
                accentColor={theme.accent}
              />
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-5">
              {/* Theme Picker */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Palette className="h-4 w-4" style={{ color: theme.accent }} />
                  <span>Chủ đề giao diện Sảnh & Minecraft</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {(Object.keys(MC_UI_THEMES) as McUiTheme[]).map((key) => {
                    const opt = MC_UI_THEMES[key];
                    const active = uiTheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onChangeUiTheme(key)}
                        className="rounded-xl border p-3.5 text-left transition-all hover:brightness-115"
                        style={{
                          borderColor: active ? opt.accent : 'rgba(255,255,255,0.1)',
                          background: active ? opt.buttonBg : 'rgba(255,255,255,0.03)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="h-4 w-4 rounded-full"
                            style={{ background: `linear-gradient(135deg, ${opt.accent}, ${opt.accentSecondary})` }}
                          />
                          {active && <Check className="h-4 w-4 text-emerald-400" />}
                        </div>
                        <div className="mt-2 text-xs font-bold text-white">{opt.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onToggleAutoCleanMods(!autoCleanMods)}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/4 p-4 text-left hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ShieldCheck className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white">Tự động chống crash</div>
                      <div className="text-[11px] text-[#8ca1a6]">Lọc mod lệch phiên bản khi vào game</div>
                    </div>
                  </div>
                  <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${autoCleanMods ? 'bg-emerald-500 text-[#061510]' : 'bg-white/10 text-[#9db1b5]'}`}>
                    {autoCleanMods ? 'BẬT' : 'TẮT'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleInGameNotifications(!inGameNotifications)}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/4 p-4 text-left hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Keyboard className="h-4.5 w-4.5 text-violet-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white">Thông báo trong game</div>
                      <div className="text-[11px] text-[#8ca1a6]">Hiển thị trạng thái HUD & mẹo tối ưu</div>
                    </div>
                  </div>
                  <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${inGameNotifications ? 'bg-emerald-500 text-[#061510]' : 'bg-white/10 text-[#9db1b5]'}`}>
                    {inGameNotifications ? 'BẬT' : 'TẮT'}
                  </span>
                </button>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/35 p-4">
                <div className="text-xs text-[#9cb0b4]">
                  Phím tắt: <span className="font-mono text-emerald-300 font-semibold">Right Shift</span> mở nhanh bảng Module &amp; Kéo thả HUD · <span className="font-mono text-white">Ctrl + K</span> tìm kiếm nhanh.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('fps');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/8 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                  >
                    <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Tối ưu FPS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('java');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-[#061510] transition-colors"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    <span>Cài đặt Java</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
