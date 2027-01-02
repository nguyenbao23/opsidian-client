import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  Eye,
  Gauge,
  Loader2,
  Move,
  RotateCcw,
  Search,
  Settings2,
  Sliders,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type {
  ClientModule,
  InstalledMod,
  MinecraftInstance,
  ModLoader,
  ModuleCategory,
} from '../types';
import { DEFAULT_MODULES, MODULE_PRESETS } from '../lib/constants';
import { installHudModulesForInstance } from '../lib/hudModules';
import {
  CrosshairDesigner,
  loadCrosshairConfig,
  saveCrosshairConfig,
  type CrosshairConfig,
} from './CrosshairDesigner';
import { ARMOR_PALETTES, HudDragCanvas, type ArmorMaterial } from './HudDragCanvas';

interface ModulesViewProps {
  modules: ClientModule[];
  activeInstance: MinecraftInstance;
  onToggleModule: (id: string) => void;
  onUpdateModule: (id: string, patch: Partial<ClientModule>) => void;
  onApplyPreset: (enabledIds: string[]) => void;
  onResetModules: () => void;
  onSwitchLoader: (instanceId: string, nextLoader: Exclude<ModLoader, 'vanilla'>) => void;
  onInstallMod: (instanceId: string, mod: InstalledMod) => void;
  onShowToast?: (message: string) => void;
  onResetPositions?: () => void;
  onOpenOverlay?: (tab?: 'modules' | 'layout' | 'settings') => void;
}

const CATEGORIES: Array<{ id: 'all' | ModuleCategory; label: string; icon: typeof Swords }> = [
  { id: 'all', label: 'Tất cả', icon: Sparkles },
  { id: 'pvp', label: 'PvP', icon: Swords },
  { id: 'hud', label: 'HUD', icon: Eye },
  { id: 'visual', label: 'Hiển thị', icon: Crosshair },
  { id: 'performance', label: 'Hiệu năng', icon: Gauge },
  { id: 'utility', label: 'Tiện ích', icon: Zap },
];

const ACCENT_SWATCHES = ['#10b981', '#a855f7', '#22d3ee', '#f43f5e', '#fb923c', '#facc15'];

export function ModulesView({
  modules,
  activeInstance,
  onToggleModule,
  onUpdateModule,
  onApplyPreset,
  onResetModules,
  onSwitchLoader,
  onInstallMod,
  onShowToast,
  onResetPositions,
  onOpenOverlay,
}: ModulesViewProps) {
  const [category, setCategory] = useState<'all' | ModuleCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCrosshairEditor, setShowCrosshairEditor] = useState(false);
  const [editHudMode, setEditHudMode] = useState(false);
  const [capturingKeybind, setCapturingKeybind] = useState(false);
  const [installingHud, setInstallingHud] = useState(false);
  const [hudInstallText, setHudInstallText] = useState('');
  const [crosshair, setCrosshair] = useState<CrosshairConfig>(() => loadCrosshairConfig());
  const [armorMaterial, setArmorMaterial] = useState<ArmorMaterial>('netherite');

  const handleInstallHudMods = async () => {
    if (installingHud) return;
    setInstallingHud(true);
    setHudInstallText(`Đang tìm mod HUD cho MC ${activeInstance.mcVersion}...`);
    try {
      const res = await installHudModulesForInstance(activeInstance, modules, {
        onSwitchLoader,
        onInstallMod,
        onProgress: (cur, total, title) => {
          setHudInstallText(`(${cur}/${total}) ${title}...`);
        },
      });
      const ready = res.added.length + res.skippedExisting.length;
      const msg =
        res.added.length > 0
          ? `Đã cài ${res.added.length} mod HUD thật vào ${activeInstance.name} (MC ${res.mcVersion}) · tổng ${ready} sẵn sàng${res.switchedFromVanilla ? ' · đã chuyển Vanilla → Fabric' : ''}.`
          : ready > 0
            ? `Các mod HUD tương thích MC ${res.mcVersion} (${ready}) đều đã có trong hồ sơ.`
            : `Chưa tìm thấy mod HUD nào khớp đúng MC ${res.mcVersion} trên Modrinth.`;
      setHudInstallText(msg);
      onShowToast?.(msg);
    } catch {
      setHudInstallText('Không thể kết nối Modrinth để cài mod HUD lúc này.');
    } finally {
      setInstallingHud(false);
    }
  };
  const [pressedKeys, setPressedKeys] = useState<Record<string, boolean>>({});
  const clickTimesRef = useRef<number[]>([]);
  const [liveCps, setLiveCps] = useState(0);
  const [rmbClicks, setRmbClicks] = useState(0);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  );

  const handleUpdateCrosshair = (next: CrosshairConfig) => {
    setCrosshair(next);
    saveCrosshairConfig(next);
  };

  useEffect(() => {
    if (!capturingKeybind || !selectedId) return;
    const onCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setCapturingKeybind(false);
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete') {
        onUpdateModule(selectedId, { keybind: undefined });
        setCapturingKeybind(false);
        return;
      }
      const label =
        e.key === ' '
          ? 'SPACE'
          : e.key.length === 1
          ? e.key.toUpperCase()
          : e.key;
      onUpdateModule(selectedId, { keybind: label });
      setCapturingKeybind(false);
    };
    window.addEventListener('keydown', onCapture, true);
    return () => window.removeEventListener('keydown', onCapture, true);
  }, [capturingKeybind, selectedId, onUpdateModule]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', ' '].includes(k)) {
        setPressedKeys((prev) => ({ ...prev, [k]: true }));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', ' '].includes(k)) {
        setPressedKeys((prev) => ({ ...prev, [k]: false }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const timer = setInterval(() => {
      const now = Date.now();
      clickTimesRef.current = clickTimesRef.current.filter((t) => now - t <= 1000);
      setLiveCps(clickTimesRef.current.length);
      setClockText(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
    }, 200);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      clearInterval(timer);
    };
  }, []);

  const enabledMap = useMemo(
    () => new Map(modules.map((m) => [m.id, m])),
    [modules]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return modules.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    });
  }, [modules, category, query]);

  const enabledCount = modules.filter((m) => m.enabled).length;
  const selectedMod = selectedId ? enabledMap.get(selectedId) || null : null;

  const handlePreviewMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      clickTimesRef.current.push(Date.now());
      setLiveCps(clickTimesRef.current.length);
      setPressedKeys((prev) => ({ ...prev, lmb: true }));
      setTimeout(() => setPressedKeys((prev) => ({ ...prev, lmb: false })), 120);
    } else if (e.button === 2) {
      setRmbClicks((c) => c + 1);
      setPressedKeys((prev) => ({ ...prev, rmb: true }));
      setTimeout(() => setPressedKeys((prev) => ({ ...prev, rmb: false })), 120);
    }
  };

  return (
    <div className="space-y-6 animate-ops-enter">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f0f4f3] tracking-tight">
            Module Trong Game (HUD)
          </h1>
          <p className="mt-1 text-sm text-[#8da2a5]">
            Bật/tắt và tùy biến {modules.length} module PvP, HUD và tối ưu hiển thị dành riêng cho Opsidian Client ({enabledCount}/{modules.length} đang bật).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setEditHudMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              editHudMode
                ? 'border-emerald-400 bg-emerald-500 text-[#061510]'
                : 'border-[#24303c] bg-[#0f1317] hover:border-emerald-500/45 text-[#dce7e6]'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            <span>{editHudMode ? 'Xong vị trí HUD' : 'Chỉnh vị trí HUD'}</span>
          </button>

          {onOpenOverlay && (
            <button
              type="button"
              onClick={() => onOpenOverlay('modules')}
              title="Nhấn Right Shift để mở nhanh bảng module"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-violet-500/40 bg-violet-500/12 hover:bg-violet-500/22 text-xs font-semibold text-violet-200 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="font-mono">RShift</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCrosshairEditor((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              showCrosshairEditor
                ? 'border-emerald-400 bg-emerald-500 text-[#061510]'
                : 'border-[#24303c] bg-[#0f1317] hover:border-emerald-500/45 text-[#dce7e6]'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>Thiết kế Tâm ngắm</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const perfIds = modules
                .filter((m) => m.enabled || m.category === 'performance')
                .map((m) => m.id);
              onApplyPreset(perfIds);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/22 text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap"
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>Bật hết Hiệu năng</span>
          </button>

          <button
            type="button"
            disabled={installingHud}
            onClick={() => void handleInstallHudMods()}
            title={`Tự động cài mod HUD thật tương thích MC ${activeInstance.mcVersion} từ Modrinth`}
            className="ops-cta-sheen inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-xs font-semibold text-[#061510] transition-colors whitespace-nowrap"
          >
            {installingHud ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>{installingHud ? 'Đang cài HUD...' : `Cài HUD (${activeInstance.mcVersion})`}</span>
          </button>

          <button
            type="button"
            onClick={onResetModules}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#24303c] bg-[#0f1317] hover:bg-[#192029] text-xs font-medium text-[#c5d4d6] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Mặc định</span>
          </button>
        </div>
      </div>

      {hudInstallText && (
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {hudInstallText}
        </div>
      )}

      {/* Live Interactive Drag-and-Drop HUD Canvas Preview */}
      <div className="space-y-2.5">
        <HudDragCanvas
          mcVersion={activeInstance.mcVersion}
          modules={modules}
          crosshair={crosshair}
          armorMaterial={armorMaterial}
          pressedKeys={pressedKeys}
          liveCps={liveCps}
          rmbClicks={rmbClicks}
          clockText={clockText}
          editMode={editHudMode}
          selectedId={selectedId}
          onSelectModule={setSelectedId}
          onUpdateModule={onUpdateModule}
          onToggleEditMode={() => setEditHudMode((v) => !v)}
          onResetPositions={onResetPositions}
          onMouseDownCanvas={handlePreviewMouseDown}
        />

        {/* Clean non-overlapping bar below preview: interaction hint + equipped armor tier switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-1 text-xs">
          <p className="text-[#82979c]">
            Nhấn <span className="font-mono text-emerald-300">RShift</span> mở nhanh bảng Module, bật{' '}
            <span className="font-mono text-[#d0e0e2]">Kéo thả vị trí HUD</span> để di chuyển tự do, hoặc nhấn{' '}
            <span className="font-mono text-[#d0e0e2]">W/A/S/D</span> &amp; click để thử CPS.
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[#788f94] mr-1">Bộ giáp:</span>
            {(Object.keys(ARMOR_PALETTES) as ArmorMaterial[]).map((mat) => {
              const active = armorMaterial === mat;
              return (
                <button
                  key={mat}
                  type="button"
                  onClick={() => setArmorMaterial(mat)}
                  title={ARMOR_PALETTES[mat].label}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                    active
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#202831] bg-[#0f1317] text-[#9eb2b7] hover:text-white'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0 border border-black/40"
                    style={{ background: ARMOR_PALETTES[mat].swatch }}
                  />
                  <span>{ARMOR_PALETTES[mat].label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Custom Crosshair Designer (Lunar / Badlion style) */}
      {showCrosshairEditor && (
        <CrosshairDesigner config={crosshair} onChange={handleUpdateCrosshair} />
      )}

      {/* Quick Presets */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {MODULE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onApplyPreset(preset.enabledIds)}
            className="ops-card-hover text-left rounded-xl border border-[#202831] bg-[#0f1317] hover:border-emerald-500/50 p-4 space-y-1 transition-colors"
          >
            <div className="font-display text-sm font-semibold text-[#f0f4f3]">
              {preset.label}
            </div>
            <div className="text-xs text-[#879ba0] leading-relaxed">
              {preset.description}
            </div>
          </button>
        ))}
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500 text-[#061510]'
                    : 'bg-[#0f1317] border border-[#202831] text-[#9eb2b7] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#70858b]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm module (FPS, CPS, Zoom...)"
            className="w-full rounded-lg border border-[#202831] bg-[#0f1317] pl-9 pr-3 py-2 text-xs text-[#f0f4f3] placeholder:text-[#5c6f75] focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Selected Module Quick Customizer */}
      {selectedMod && (
        <section className="rounded-xl border border-emerald-500/35 bg-[#101819] p-5 space-y-4 animate-ops-enter">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-emerald-400" />
                <h3 className="font-display text-base font-semibold text-white">
                  Tùy chỉnh: {selectedMod.name}
                </h3>
              </div>
              <p className="text-xs text-[#8fa4a9]">{selectedMod.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdateModule(selectedMod.id, { accentColor: hex })}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      selectedMod.accentColor === hex
                        ? 'border-white scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ background: hex }}
                    aria-label={`Chọn màu ${hex}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs text-[#b7c7ca]">
                <span>Cỡ chữ</span>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.05}
                  value={selectedMod.scale}
                  onChange={(e) =>
                    onUpdateModule(selectedMod.id, { scale: Number(e.target.value) })
                  }
                  className="w-24 emerald-slider"
                />
                <span className="font-mono w-9 text-right tabular-nums">
                  {selectedMod.scale.toFixed(2)}x
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-emerald-500/20">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#9cb0b4]">Vị trí HUD:</span>
              {(
                [
                  { id: 'top-left', label: 'Trên trái' },
                  { id: 'top-right', label: 'Trên phải' },
                  { id: 'bottom-left', label: 'Dưới trái' },
                  { id: 'bottom-right', label: 'Dưới phải' },
                  { id: 'center', label: 'Giữa' },
                ] as const
              ).map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => onUpdateModule(selectedMod.id, { position: pos.id })}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    selectedMod.position === pos.id
                      ? 'bg-emerald-500 text-[#061510]'
                      : 'bg-[#0b1212] border border-[#24323b] text-[#b4c6c9] hover:text-white'
                  }`}
                >
                  {pos.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#9cb0b4]">Phím tắt:</span>
              <button
                type="button"
                onClick={() => setCapturingKeybind((v) => !v)}
                className={`px-3 py-1 rounded-md font-mono font-semibold border transition-colors whitespace-nowrap ${
                  capturingKeybind
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-[#2b3c46] bg-[#0b1212] text-[#e8f2f2] hover:border-emerald-400'
                }`}
              >
                {capturingKeybind
                  ? 'Nhấn phím bất kỳ... (Esc hủy)'
                  : selectedMod.keybind || 'Chưa gán'}
              </button>
              {selectedMod.keybind && !capturingKeybind && (
                <button
                  type="button"
                  onClick={() => onUpdateModule(selectedMod.id, { keybind: undefined })}
                  className="text-[#7c9297] hover:text-rose-400 transition-colors"
                >
                  Xóa
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Module Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filtered.map((mod) => (
          <div
            key={mod.id}
            className={`ops-card-hover flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
              mod.enabled
                ? 'border-emerald-500/45 bg-[#101918]'
                : 'border-[#202831] bg-[#0f1317]'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-semibold text-[#f0f4f3] truncate">
                    {mod.name}
                  </h3>
                  <div className="text-[11px] text-[#7c9297] flex items-center gap-1.5">
                    <span className="uppercase">{mod.category}</span>
                    {mod.keybind && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#a7bcc0]">{mod.keybind}</span>
                      </>
                    )}
                  </div>
                </div>
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 mt-1"
                  style={{ background: mod.enabled ? mod.accentColor : '#334155' }}
                />
              </div>
              <p className="text-xs text-[#889ea3] leading-relaxed line-clamp-2">
                {mod.description}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#1b232c]">
              <button
                type="button"
                onClick={() => setSelectedId(selectedId === mod.id ? null : mod.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9eb2b7] hover:text-white"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Tùy chỉnh</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleModule(mod.id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  mod.enabled
                    ? 'bg-emerald-500 text-[#061510]'
                    : 'bg-[#1a222c] text-[#9eb2b7] hover:text-white'
                }`}
              >
                {mod.enabled ? 'ĐANG BẬT' : 'ĐANG TẮT'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Note for reference consistency */}
      <p className="text-xs text-[#6f8389]">
        Cấu hình {DEFAULT_MODULES.length} module được lưu tự động và đồng bộ trực tiếp vào màn hình Vanilla UI của Opsidian Client.
      </p>
    </div>
  );
}
