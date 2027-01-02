import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  Eye,
  Gauge,
  Loader2,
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
import { ASSETS, DEFAULT_MODULES, MODULE_PRESETS } from '../lib/constants';
import { installHudModulesForInstance } from '../lib/hudModules';
import {
  CrosshairDesigner,
  CrosshairGraphic,
  loadCrosshairConfig,
  saveCrosshairConfig,
  type CrosshairConfig,
} from './CrosshairDesigner';
import { SafeImage } from './SafeImage';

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

type ArmorMaterial = 'netherite' | 'diamond' | 'iron' | 'gold';
type ArmorSlot = 'helmet' | 'chestplate' | 'leggings' | 'boots';

const ARMOR_PALETTES: Record<
  ArmorMaterial,
  { label: string; main: string; light: string; dark: string; outline: string; swatch: string }
> = {
  netherite: {
    label: 'Netherite',
    main: '#4b4146',
    light: '#76666d',
    dark: '#31292d',
    outline: '#161114',
    swatch: '#574a50',
  },
  diamond: {
    label: 'Diamond',
    main: '#2dd4c8',
    light: '#a5f3fc',
    dark: '#0e7490',
    outline: '#083344',
    swatch: '#22d3ee',
  },
  iron: {
    label: 'Iron',
    main: '#cbd5e1',
    light: '#f8fafc',
    dark: '#64748b',
    outline: '#1e293b',
    swatch: '#cbd5e1',
  },
  gold: {
    label: 'Gold',
    main: '#facc15',
    light: '#fef08a',
    dark: '#ca8a04',
    outline: '#422006',
    swatch: '#facc15',
  },
};

const ARMOR_PREVIEW_ITEMS: Array<{ slot: ArmorSlot; durability: number; title: string }> = [
  { slot: 'helmet', durability: 94, title: 'Mũ' },
  { slot: 'chestplate', durability: 88, title: 'Giáp' },
  { slot: 'leggings', durability: 91, title: 'Quần' },
  { slot: 'boots', durability: 96, title: 'Giày' },
];

function ArmorPieceIcon({ slot, material }: { slot: ArmorSlot; material: ArmorMaterial }) {
  const p = ARMOR_PALETTES[material];
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-6 w-6 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {slot === 'helmet' && (
        <>
          <path d="M3 4h10v1h1v7h-3V9H5v3H2V5h1V4z" fill={p.outline} />
          <path d="M4 5h8v1h1v5h-1V8H4v3H3V6h1V5z" fill={p.main} />
          <path d="M4 5h5v1H4v2H3V6h1V5z" fill={p.light} />
          <path d="M11 6h2v5h-1V8h-1V6zM3 10h2v1H3v-1z" fill={p.dark} />
        </>
      )}
      {slot === 'chestplate' && (
        <>
          <path d="M1 3h5v2h4V3h5v4h-2v6H3V7H1V3z" fill={p.outline} />
          <path d="M2 4h3v2h6V4h3v2h-2v6H4V6H2V4z" fill={p.main} />
          <path d="M2 4h3v1H2V4zm2 2h4v1H4V6zm0 1h2v3H4V7z" fill={p.light} />
          <path d="M12 4h2v2h-2V4zm-2 4h2v4h-2V8zm-6 3h8v1H4v-1z" fill={p.dark} />
        </>
      )}
      {slot === 'leggings' && (
        <>
          <path d="M3 2h10v12H9V8H7v6H3V2z" fill={p.outline} />
          <path d="M4 3h8v10h-2V7H6v6H4V3z" fill={p.main} />
          <path d="M4 3h5v1H4V3zm0 1h2v7H4V4z" fill={p.light} />
          <path d="M10 4h2v9h-2V4zm-2 2h2v1H8V6zM4 11h2v2H4v-2z" fill={p.dark} />
        </>
      )}
      {slot === 'boots' && (
        <>
          <path d="M2 6h4v4h1v4H1v-4h1V6zm8 0h4v4h1v4H9v-4h1V6z" fill={p.outline} />
          <path d="M3 7h2v4h1v2H2v-2h1V7zm8 0h2v4h1v2h-4v-2h1V7z" fill={p.main} />
          <path d="M3 7h1v4H3V7zm8 0h1v4h-1V7z" fill={p.light} />
          <path d="M2 12h4v1H2v-1zm8 0h4v1h-4v-1z" fill={p.dark} />
        </>
      )}
    </svg>
  );
}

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
}: ModulesViewProps) {
  const [category, setCategory] = useState<'all' | ModuleCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCrosshairEditor, setShowCrosshairEditor] = useState(false);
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

  const isOn = (id: string) => Boolean(enabledMap.get(id)?.enabled);
  const getMod = (id: string) => enabledMap.get(id);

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

      {/* Live Interactive HUD Canvas Preview */}
      <div className="space-y-2.5">
        <section
          onMouseDown={handlePreviewMouseDown}
          onContextMenu={(e) => e.preventDefault()}
          className="relative overflow-hidden rounded-2xl border border-[#253241] bg-[#0a0e13] min-h-[340px] sm:min-h-[390px] select-none"
        >
        <SafeImage
          src={ASSETS.heroLandscape}
          alt="Xem trước HUD trong game"
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-300 ${
            isOn('fullbright') ? 'brightness-110' : 'brightness-75'
          } ${isOn('motionblur') ? 'saturate-125' : ''}`}
          fallbackClassName="absolute inset-0 h-full w-full"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#07090b]/70 via-transparent to-[#07090b]/45"
        />

        {/* Top-Left HUD Stack */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {isOn('fps') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-xs font-semibold tabular-nums"
              style={{ color: getMod('fps')?.accentColor }}
            >
              284 FPS
            </div>
          )}
          {isOn('cps') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-xs font-semibold tabular-nums"
              style={{ color: getMod('cps')?.accentColor }}
            >
              {liveCps} | {rmbClicks % 10} CPS
            </div>
          )}
          {isOn('coords') && (
            <div className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] text-[#e5efef] tabular-nums">
              X: 124 · Y: 68 · Z: -412
            </div>
          )}
          {isOn('biome_display') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px]"
              style={{ color: getMod('biome_display')?.accentColor }}
            >
              Biome: Deep Dark
            </div>
          )}
          {isOn('keystrokes') && (
            <div className="mt-1 space-y-1 w-[112px]">
              <div className="flex justify-center">
                <div
                  className={`h-8 w-8 rounded border flex items-center justify-center font-mono text-xs font-bold transition-colors ${
                    pressedKeys.w
                      ? 'bg-emerald-500 text-[#061510] border-emerald-400'
                      : 'bg-black/55 text-white border-white/15'
                  }`}
                >
                  W
                </div>
              </div>
              <div className="flex justify-center gap-1">
                {(['a', 's', 'd'] as const).map((k) => (
                  <div
                    key={k}
                    className={`h-8 w-8 rounded border flex items-center justify-center font-mono text-xs font-bold uppercase transition-colors ${
                      pressedKeys[k]
                        ? 'bg-emerald-500 text-[#061510] border-emerald-400'
                        : 'bg-black/55 text-white border-white/15'
                    }`}
                  >
                    {k}
                  </div>
                ))}
              </div>
              <div className="flex gap-1">
                <div
                  className={`flex-1 h-7 rounded border flex items-center justify-center font-mono text-[10px] font-bold ${
                    pressedKeys.lmb
                      ? 'bg-emerald-500 text-[#061510] border-emerald-400'
                      : 'bg-black/55 text-white border-white/15'
                  }`}
                >
                  LMB
                </div>
                <div
                  className={`flex-1 h-7 rounded border flex items-center justify-center font-mono text-[10px] font-bold ${
                    pressedKeys.rmb
                      ? 'bg-violet-500 text-white border-violet-400'
                      : 'bg-black/55 text-white border-white/15'
                  }`}
                >
                  RMB
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Center Direction HUD */}
        {isOn('direction') && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-xs tracking-widest text-[#d6edf0] pointer-events-none">
            NW · <span style={{ color: getMod('direction')?.accentColor }}>N</span> · NE
          </div>
        )}

        {/* Top-Right HUD Stack */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5 pointer-events-none">
          <div className="flex items-center gap-1.5">
            {isOn('ping') && (
              <div
                className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-xs font-semibold tabular-nums"
                style={{ color: getMod('ping')?.accentColor }}
              >
                28 ms
              </div>
            )}
            {isOn('clock') && (
              <div className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-xs text-white tabular-nums">
                {clockText}
              </div>
            )}
            {isOn('memory') && (
              <div
                className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-xs tabular-nums"
                style={{ color: getMod('memory')?.accentColor }}
              >
                RAM 42%
              </div>
            )}
          </div>
          {isOn('combo') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-xs font-bold"
              style={{ color: getMod('combo')?.accentColor }}
            >
              5 Hits Combo
            </div>
          )}
          {isOn('reach') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px]"
              style={{ color: getMod('reach')?.accentColor }}
            >
              2.94 Blocks
            </div>
          )}
          {isOn('server_address') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px]"
              style={{ color: getMod('server_address')?.accentColor }}
            >
              play.opsidian.vn
            </div>
          )}
          {isOn('playtime') && (
            <div className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] text-[#d3e2e4] tabular-nums">
              01:24:18
            </div>
          )}
          {isOn('scoreboard') && (
            <div className="mt-1 rounded-lg bg-black/55 backdrop-blur-sm border border-white/10 px-3 py-2 text-[11px] font-mono text-[#e8f1f0] min-w-[140px]">
              <div className="text-center font-bold text-emerald-400 mb-1">OPSIDIAN PVP</div>
              <div className="flex justify-between gap-4"><span>Kills</span><span className="text-emerald-300">12</span></div>
              <div className="flex justify-between gap-4"><span>Streak</span><span className="text-violet-300">5</span></div>
              <div className="flex justify-between gap-4"><span>Coins</span><span className="text-amber-300">1,450</span></div>
            </div>
          )}
        </div>

        {/* Center Custom Crosshair & Attack Cooldown */}
        {(isOn('crosshair') || isOn('attack_indicator')) && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
            {isOn('crosshair') && (
              <CrosshairGraphic
                config={crosshair}
                hitPreview={Boolean(pressedKeys.lmb)}
              />
            )}
            {isOn('attack_indicator') && (
              <div className="w-8 h-1 rounded-full bg-black/70 border border-white/15 overflow-hidden">
                <div
                  className="h-full w-full"
                  style={{ background: getMod('attack_indicator')?.accentColor }}
                />
              </div>
            )}
          </div>
        )}

        {/* Bottom-Left HUD Stack */}
        <div className="absolute bottom-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {isOn('potions') && (
            <div className="flex flex-col gap-1 text-[11px] font-mono bg-black/55 backdrop-blur-sm border border-white/10 rounded px-2.5 py-1.5 text-violet-200">
              <span>Speed II · 01:42</span>
              <span>Strength · 00:54</span>
            </div>
          )}
          {isOn('shield_status') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] font-semibold"
              style={{ color: getMod('shield_status')?.accentColor }}
            >
              Shield: Ready
            </div>
          )}
          {isOn('togglesprint') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] font-semibold"
              style={{ color: getMod('togglesprint')?.accentColor }}
            >
              [Sprinting (Toggled)]
            </div>
          )}
        </div>

        {/* Bottom-Right HUD Stack */}
        <div className="absolute bottom-3 right-3 flex flex-col items-end gap-1.5 pointer-events-none">
          {isOn('pearl_cooldown') && (
            <div
              className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] font-semibold tabular-nums"
              style={{ color: getMod('pearl_cooldown')?.accentColor }}
            >
              Pearl: 0.0s
            </div>
          )}
          {isOn('items') && (
            <div className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] text-amber-200">
              Ender Pearl ×12 · GApple ×6
            </div>
          )}
          {isOn('armor') && (
            <div className="rounded-lg px-2.5 py-2 bg-black/60 backdrop-blur-sm border border-white/12 flex items-center gap-2.5 sm:gap-3">
              {ARMOR_PREVIEW_ITEMS.map(({ slot, durability, title }) => {
                const barColor =
                  durability > 70
                    ? 'bg-emerald-400'
                    : durability > 35
                    ? 'bg-amber-400'
                    : 'bg-rose-500';
                return (
                  <div
                    key={slot}
                    title={`${title} ${durability}% (${ARMOR_PALETTES[armorMaterial].label})`}
                    className="flex flex-col items-center gap-1"
                  >
                    <ArmorPieceIcon slot={slot} material={armorMaterial} />
                    <div className="w-7 h-1 rounded-full bg-black/80 overflow-hidden">
                      <div className={`h-full ${barColor}`} style={{ width: `${durability}%` }} />
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-[#e9f2f2] leading-none tabular-nums">
                      {durability}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </section>

        {/* Clean non-overlapping bar below preview: interaction hint + equipped armor tier switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-1 text-xs">
          <p className="text-[#82979c]">
            Nhấn phím <span className="font-mono text-[#d0e0e2]">W/A/S/D</span> hoặc click chuột lên màn hình trên để thử Keystrokes &amp; CPS trực tiếp.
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
