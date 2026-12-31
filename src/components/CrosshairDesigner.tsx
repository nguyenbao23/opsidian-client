import { useState } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';

export type CrosshairStyle = 'cross' | 'dot' | 't_shape' | 'circle' | 'square' | 'cross_dot';

export interface CrosshairConfig {
  style: CrosshairStyle;
  size: number;
  thickness: number;
  gap: number;
  color: string;
  outline: boolean;
  dynamicHit: boolean;
}

export const DEFAULT_CROSSHAIR_CONFIG: CrosshairConfig = {
  style: 'cross',
  size: 8,
  thickness: 2,
  gap: 2,
  color: '#10b981',
  outline: true,
  dynamicHit: false,
};

const STORAGE_KEY = 'opsidian_crosshair_v1';

export function loadCrosshairConfig(): CrosshairConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CROSSHAIR_CONFIG;
    const parsed = JSON.parse(raw) as Partial<CrosshairConfig>;
    return {
      ...DEFAULT_CROSSHAIR_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_CROSSHAIR_CONFIG;
  }
}

export function saveCrosshairConfig(config: CrosshairConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

const STYLES: Array<{ id: CrosshairStyle; label: string }> = [
  { id: 'cross', label: 'Chữ thập' },
  { id: 'cross_dot', label: 'Thập + Chấm' },
  { id: 't_shape', label: 'Chữ T' },
  { id: 'dot', label: 'Chấm' },
  { id: 'circle', label: 'Tròn' },
  { id: 'square', label: 'Vuông' },
];

const COLORS = [
  '#10b981',
  '#ffffff',
  '#22d3ee',
  '#a855f7',
  '#facc15',
  '#f43f5e',
  '#84cc16',
];

const BACKGROUNDS: Array<{ id: 'dark' | 'sky' | 'nether'; label: string; className: string }> = [
  { id: 'dark', label: 'Hang tối', className: 'bg-gradient-to-br from-[#0e141b] via-[#17212b] to-[#0b0f14]' },
  { id: 'sky', label: 'Bầu trời', className: 'bg-gradient-to-b from-[#3b82f6] via-[#60a5fa] to-[#bae6fd]' },
  { id: 'nether', label: 'Nether', className: 'bg-gradient-to-br from-[#3b0a14] via-[#6b1420] to-[#1e060b]' },
];

export function CrosshairGraphic({
  config,
  scale = 1,
  hitPreview = false,
}: {
  config: CrosshairConfig;
  scale?: number;
  hitPreview?: boolean;
}) {
  const c = hitPreview && config.dynamicHit ? '#f43f5e' : config.color;
  const s = config.size;
  const t = config.thickness;
  const g = config.gap;
  const outlineStyle = config.outline ? '0 0 0 1px rgba(0,0,0,0.85)' : 'none';
  const dim = Math.max(40, (s + g) * 2 + t + 10);

  return (
    <div
      className="relative flex items-center justify-center pointer-events-none"
      style={{ width: dim * scale, height: dim * scale, transform: `scale(${scale})` }}
    >
      {(config.style === 'cross' || config.style === 'cross_dot' || config.style === 't_shape') && (
        <>
          {/* Left arm */}
          <span
            className="absolute"
            style={{
              width: s,
              height: t,
              background: c,
              right: `calc(50% + ${g}px)`,
              boxShadow: outlineStyle,
            }}
          />
          {/* Right arm */}
          <span
            className="absolute"
            style={{
              width: s,
              height: t,
              background: c,
              left: `calc(50% + ${g}px)`,
              boxShadow: outlineStyle,
            }}
          />
          {/* Bottom arm */}
          <span
            className="absolute"
            style={{
              width: t,
              height: s,
              background: c,
              top: `calc(50% + ${g}px)`,
              boxShadow: outlineStyle,
            }}
          />
          {/* Top arm (hidden in T-shape) */}
          {config.style !== 't_shape' && (
            <span
              className="absolute"
              style={{
                width: t,
                height: s,
                background: c,
                bottom: `calc(50% + ${g}px)`,
                boxShadow: outlineStyle,
              }}
            />
          )}
        </>
      )}

      {(config.style === 'dot' || config.style === 'cross_dot') && (
        <span
          className="absolute rounded-full"
          style={{
            width: Math.max(2, t + 1),
            height: Math.max(2, t + 1),
            background: c,
            boxShadow: outlineStyle,
          }}
        />
      )}

      {config.style === 'circle' && (
        <span
          className="absolute rounded-full"
          style={{
            width: s * 2 + g,
            height: s * 2 + g,
            border: `${t}px solid ${c}`,
            boxShadow: outlineStyle,
          }}
        />
      )}

      {config.style === 'square' && (
        <span
          className="absolute"
          style={{
            width: s * 2 + g,
            height: s * 2 + g,
            border: `${t}px solid ${c}`,
            boxShadow: outlineStyle,
          }}
        />
      )}
    </div>
  );
}

interface CrosshairDesignerProps {
  config: CrosshairConfig;
  onChange: (next: CrosshairConfig) => void;
}

export function CrosshairDesigner({ config, onChange }: CrosshairDesignerProps) {
  const [bg, setBg] = useState<'dark' | 'sky' | 'nether'>('dark');
  const [hitPreview, setHitPreview] = useState(false);

  const bgClass = BACKGROUNDS.find((b) => b.id === bg)?.className || BACKGROUNDS[0].className;

  return (
    <section className="rounded-2xl border border-[#202831] bg-[#0f1317] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Crosshair className="h-4 w-4 text-emerald-400" />
          <div>
            <h2 className="font-display text-base font-semibold text-[#f0f4f3]">
              Thiết kế Tâm ngắm PvP (Custom Crosshair)
            </h2>
            <p className="text-xs text-[#85999e]">
              Tùy chỉnh kiểu dáng, độ dày, khe hở giống Lunar &amp; Badlion Client — đồng bộ trực tiếp lên khung HUD phía trên.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CROSSHAIR_CONFIG)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#24303c] bg-[#141a22] hover:bg-[#1c2530] text-xs font-medium text-[#c5d4d6] transition-colors whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Đặt lại tâm</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
        {/* Live Preview Box */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => setHitPreview((v) => !v)}
            title="Nhấn để thử hiệu ứng đổi màu khi đánh trúng mục tiêu"
            className={`w-full aspect-square rounded-xl border border-[#283645] flex items-center justify-center overflow-hidden transition-all ${bgClass}`}
          >
            <CrosshairGraphic config={config} scale={1.55} hitPreview={hitPreview} />
          </button>
          <div className="flex items-center gap-1">
            {BACKGROUNDS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBg(b.id)}
                className={`flex-1 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                  bg === b.id
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-[#141a22] text-[#8ea2a7] border border-transparent hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#9cb0b4]">Kiểu tâm ngắm</span>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChange({ ...config, style: st.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    config.style === st.id
                      ? 'bg-emerald-500 text-[#061510]'
                      : 'bg-[#141a22] border border-[#24303c] text-[#b7c7ca] hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs text-[#9cb0b4]">
              <div className="flex justify-between">
                <span>Kích thước</span>
                <span className="font-mono text-[#e5efef] tabular-nums">{config.size}px</span>
              </div>
              <input
                type="range"
                min={3}
                max={16}
                value={config.size}
                onChange={(e) => onChange({ ...config, size: Number(e.target.value) })}
                className="w-full emerald-slider"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#9cb0b4]">
              <div className="flex justify-between">
                <span>Độ dày</span>
                <span className="font-mono text-[#e5efef] tabular-nums">{config.thickness}px</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                value={config.thickness}
                onChange={(e) => onChange({ ...config, thickness: Number(e.target.value) })}
                className="w-full emerald-slider"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[#9cb0b4]">
              <div className="flex justify-between">
                <span>Khe hở</span>
                <span className="font-mono text-[#e5efef] tabular-nums">{config.gap}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                value={config.gap}
                onChange={(e) => onChange({ ...config, gap: Number(e.target.value) })}
                className="w-full emerald-slider"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#1c242e]">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#9cb0b4] mr-1">Màu tâm:</span>
              {COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange({ ...config, color: hex })}
                  aria-label={`Màu tâm ${hex}`}
                  className={`h-6 w-6 rounded-full border-2 transition-transform ${
                    config.color === hex ? 'border-white scale-110' : 'border-black/40'
                  }`}
                  style={{ background: hex }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#c5d4d6]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.outline}
                  onChange={(e) => onChange({ ...config, outline: e.target.checked })}
                  className="accent-emerald-500 h-3.5 w-3.5"
                />
                <span>Viền đen tương phản</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.dynamicHit}
                  onChange={(e) => onChange({ ...config, dynamicHit: e.target.checked })}
                  className="accent-emerald-500 h-3.5 w-3.5"
                />
                <span>Đổi đỏ khi đánh trúng</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
