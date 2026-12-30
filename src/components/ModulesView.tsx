import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  Gauge,
  RotateCcw,
  Search,
  Settings2,
  Sliders,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type { ClientModule, ModuleCategory } from '../types';
import { ASSETS, DEFAULT_MODULES, MODULE_PRESETS } from '../lib/constants';
import { SafeImage } from './SafeImage';

interface ModulesViewProps {
  modules: ClientModule[];
  onToggleModule: (id: string) => void;
  onUpdateModule: (id: string, patch: Partial<ClientModule>) => void;
  onApplyPreset: (enabledIds: string[]) => void;
  onResetModules: () => void;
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
  onToggleModule,
  onUpdateModule,
  onApplyPreset,
  onResetModules,
}: ModulesViewProps) {
  const [category, setCategory] = useState<'all' | ModuleCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pressedKeys, setPressedKeys] = useState<Record<string, boolean>>({});
  const clickTimesRef = useRef<number[]>([]);
  const [liveCps, setLiveCps] = useState(0);
  const [rmbClicks, setRmbClicks] = useState(0);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  );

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

        <button
          type="button"
          onClick={onResetModules}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#24303c] bg-[#0f1317] hover:bg-[#192029] text-xs font-medium text-[#c5d4d6] transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Mặc định</span>
        </button>
      </div>

      {/* Live Interactive HUD Canvas Preview */}
      <section
        onMouseDown={handlePreviewMouseDown}
        onContextMenu={(e) => e.preventDefault()}
        className="relative overflow-hidden rounded-2xl border border-[#253241] bg-[#0a0e13] aspect-[16/7] min-h-[260px] select-none"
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
          {isOn('scoreboard') && (
            <div className="mt-1 rounded-lg bg-black/55 backdrop-blur-sm border border-white/10 px-3 py-2 text-[11px] font-mono text-[#e8f1f0] min-w-[140px]">
              <div className="text-center font-bold text-emerald-400 mb-1">OPSIDIAN PVP</div>
              <div className="flex justify-between gap-4"><span>Kills</span><span className="text-emerald-300">12</span></div>
              <div className="flex justify-between gap-4"><span>Streak</span><span className="text-violet-300">5</span></div>
              <div className="flex justify-between gap-4"><span>Coins</span><span className="text-amber-300">1,450</span></div>
            </div>
          )}
        </div>

        {/* Center Custom Crosshair */}
        {isOn('crosshair') && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="relative h-5 w-5 flex items-center justify-center">
              <div className="absolute h-4 w-[2px]" style={{ background: getMod('crosshair')?.accentColor }} />
              <div className="absolute w-4 h-[2px]" style={{ background: getMod('crosshair')?.accentColor }} />
            </div>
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
          {isOn('items') && (
            <div className="rounded px-2.5 py-1 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] text-amber-200">
              Ender Pearl ×12 · GApple ×6
            </div>
          )}
          {isOn('armor') && (
            <div className="rounded px-2.5 py-1.5 bg-black/55 backdrop-blur-sm border border-white/10 font-mono text-[11px] text-[#e4eef0] flex items-center gap-2.5 tabular-nums">
              <span>Mũ 94%</span>
              <span>Giáp 88%</span>
              <span>Quần 91%</span>
              <span>Giày 96%</span>
            </div>
          )}
        </div>

        {/* Hint pill-free caption */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 text-[11px] text-white/75 pointer-events-none hidden sm:block">
          Nhấn phím W/A/S/D hoặc click chuột tại đây để thử Keystrokes &amp; CPS trực tiếp
        </div>
      </section>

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
        <section className="rounded-xl border border-emerald-500/35 bg-[#101819] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-ops-enter">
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
