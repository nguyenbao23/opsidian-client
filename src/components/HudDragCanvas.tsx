import React, { useMemo, useRef, useState } from 'react';
import { Move, RotateCcw } from 'lucide-react';
import type { ClientModule } from '../types';
import { getVersionArtwork } from '../lib/constants';
import { CrosshairGraphic, type CrosshairConfig } from './CrosshairDesigner';
import { SafeImage } from './SafeImage';

export type ArmorMaterial = 'netherite' | 'diamond' | 'iron' | 'gold';
type ArmorSlot = 'helmet' | 'chestplate' | 'leggings' | 'boots';

export const ARMOR_PALETTES: Record<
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

export function ArmorPieceIcon({ slot, material }: { slot: ArmorSlot; material: ArmorMaterial }) {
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

const DEFAULT_HUD_COORDS: Record<string, { xPct: number; yPct: number }> = {
  fps: { xPct: 2.2, yPct: 3.5 },
  cps: { xPct: 2.2, yPct: 12.5 },
  coords: { xPct: 2.2, yPct: 21.5 },
  biome_display: { xPct: 2.2, yPct: 30.5 },
  keystrokes: { xPct: 2.2, yPct: 43.0 },
  direction: { xPct: 50, yPct: 3.5 },
  ping: { xPct: 86.5, yPct: 3.5 },
  clock: { xPct: 76.0, yPct: 3.5 },
  memory: { xPct: 65.5, yPct: 3.5 },
  combo: { xPct: 81.5, yPct: 13.0 },
  reach: { xPct: 81.5, yPct: 21.5 },
  server_address: { xPct: 78.5, yPct: 30.0 },
  playtime: { xPct: 83.5, yPct: 38.5 },
  scoreboard: { xPct: 79.0, yPct: 48.0 },
  potions: { xPct: 2.2, yPct: 78.0 },
  shield_status: { xPct: 2.2, yPct: 69.0 },
  togglesprint: { xPct: 2.2, yPct: 90.0 },
  pearl_cooldown: { xPct: 83.0, yPct: 68.5 },
  items: { xPct: 67.0, yPct: 77.0 },
  armor: { xPct: 74.0, yPct: 85.0 },
};

const DRAGGABLE_HUD_IDS = Object.keys(DEFAULT_HUD_COORDS);

function getFallbackCoords(mod: ClientModule): { xPct: number; yPct: number } {
  if (typeof mod.xPct === 'number' && typeof mod.yPct === 'number') {
    return { xPct: mod.xPct, yPct: mod.yPct };
  }
  if (DEFAULT_HUD_COORDS[mod.id]) return DEFAULT_HUD_COORDS[mod.id];
  switch (mod.position) {
    case 'top-right':
      return { xPct: 82, yPct: 6 };
    case 'bottom-left':
      return { xPct: 3, yPct: 82 };
    case 'bottom-right':
      return { xPct: 78, yPct: 82 };
    case 'center':
      return { xPct: 46, yPct: 46 };
    default:
      return { xPct: 3, yPct: 6 };
  }
}

interface HudDragCanvasProps {
  mcVersion: string;
  modules: ClientModule[];
  crosshair: CrosshairConfig;
  armorMaterial?: ArmorMaterial;
  pressedKeys?: Record<string, boolean>;
  liveCps?: number;
  rmbClicks?: number;
  clockText?: string;
  editMode: boolean;
  selectedId?: string | null;
  onSelectModule?: (id: string) => void;
  onUpdateModule: (id: string, patch: Partial<ClientModule>) => void;
  onToggleEditMode?: () => void;
  onResetPositions?: () => void;
  onMouseDownCanvas?: (e: React.MouseEvent) => void;
  minHeightClass?: string;
  accentColor?: string;
}

export function HudDragCanvas({
  mcVersion,
  modules,
  crosshair,
  armorMaterial = 'netherite',
  pressedKeys = {},
  liveCps = 0,
  rmbClicks = 0,
  clockText = '12:00',
  editMode,
  selectedId,
  onSelectModule,
  onUpdateModule,
  onToggleEditMode,
  onResetPositions,
  onMouseDownCanvas,
  minHeightClass = 'min-h-[370px] sm:min-h-[420px]',
  accentColor = '#10b981',
}: HudDragCanvasProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [snapGuide, setSnapGuide] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const bgImage = useMemo(() => getVersionArtwork(mcVersion), [mcVersion]);
  const enabledMap = useMemo(() => new Map(modules.map((m) => [m.id, m])), [modules]);
  const isOn = (id: string) => Boolean(enabledMap.get(id)?.enabled);

  const visibleWidgets = useMemo(
    () =>
      DRAGGABLE_HUD_IDS.map((id) => enabledMap.get(id)).filter(
        (m): m is ClientModule => Boolean(m && m.enabled)
      ),
    [enabledMap]
  );

  const handlePointerDownWidget = (e: React.PointerEvent<HTMLDivElement>, mod: ClientModule) => {
    if (!editMode) return;
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const widgetRect = e.currentTarget.getBoundingClientRect();
    setDraggingId(mod.id);
    setDragOffset({
      dx: e.clientX - widgetRect.left,
      dy: e.clientY - widgetRect.top,
    });
    onSelectModule?.(mod.id);
    e.currentTarget.setPointerCapture(e.pointerId);

    // Ensure it stays anchored in current rect immediately
    if (rect.width > 0 && rect.height > 0 && typeof mod.xPct !== 'number') {
      const xPct = Math.max(0, Math.min(92, ((widgetRect.left - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(90, ((widgetRect.top - rect.top) / rect.height) * 100));
      onUpdateModule(mod.id, { xPct: Number(xPct.toFixed(1)), yPct: Number(yPct.toFixed(1)) });
    }
  };

  const handlePointerMoveWidget = (e: React.PointerEvent<HTMLDivElement>, mod: ClientModule) => {
    if (!editMode || draggingId !== mod.id) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const widgetW = e.currentTarget.offsetWidth || 80;
    const widgetH = e.currentTarget.offsetHeight || 28;
    const maxX = Math.max(1, ((rect.width - widgetW) / rect.width) * 100);
    const maxY = Math.max(1, ((rect.height - widgetH) / rect.height) * 100);

    let nextX = ((e.clientX - rect.left - dragOffset.dx) / rect.width) * 100;
    let nextY = ((e.clientY - rect.top - dragOffset.dy) / rect.height) * 100;

    // Snap smoothly to canvas center lines
    const centerX = ((rect.width - widgetW) / 2 / rect.width) * 100;
    const centerY = ((rect.height - widgetH) / 2 / rect.height) * 100;
    let snapX = false;
    let snapY = false;
    if (Math.abs(nextX - centerX) < 2.2) {
      nextX = centerX;
      snapX = true;
    }
    if (Math.abs(nextY - centerY) < 2.5) {
      nextY = centerY;
      snapY = true;
    }
    setSnapGuide({ x: snapX, y: snapY });

    nextX = Math.max(0.5, Math.min(maxX - 0.5, nextX));
    nextY = Math.max(0.5, Math.min(maxY - 0.5, nextY));

    const posBucket: ClientModule['position'] =
      nextX < 38
        ? nextY < 50
          ? 'top-left'
          : 'bottom-left'
        : nextX > 56
        ? nextY < 50
          ? 'top-right'
          : 'bottom-right'
        : 'center';

    onUpdateModule(mod.id, {
      xPct: Number(nextX.toFixed(1)),
      yPct: Number(nextY.toFixed(1)),
      position: posBucket,
    });
  };

  const handlePointerUpWidget = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    setDraggingId(null);
    setSnapGuide({ x: false, y: false });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 4, ry: nx * 5 });
  };

  const renderWidgetContent = (mod: ClientModule) => {
    switch (mod.id) {
      case 'fps':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-xs font-semibold tabular-nums shadow-lg"
            style={{ color: mod.accentColor }}
          >
            284 FPS
          </div>
        );
      case 'cps':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-xs font-semibold tabular-nums shadow-lg"
            style={{ color: mod.accentColor }}
          >
            {liveCps} | {rmbClicks % 10} CPS
          </div>
        );
      case 'coords':
        return (
          <div className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] text-[#e5efef] tabular-nums shadow-lg whitespace-nowrap">
            X: 124 · Y: 68 · Z: -412
          </div>
        );
      case 'biome_display':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] shadow-lg whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            Biome: Trial Chambers
          </div>
        );
      case 'keystrokes':
        return (
          <div className="space-y-1 w-[112px]">
            <div className="flex justify-center">
              <div
                className={`h-8 w-8 rounded-md border flex items-center justify-center font-mono text-xs font-bold transition-colors backdrop-blur-md ${
                  pressedKeys.w
                    ? 'bg-emerald-500 text-[#061510] border-emerald-400'
                    : 'bg-black/60 text-white border-white/15'
                }`}
              >
                W
              </div>
            </div>
            <div className="flex justify-center gap-1">
              {(['a', 's', 'd'] as const).map((k) => (
                <div
                  key={k}
                  className={`h-8 w-8 rounded-md border flex items-center justify-center font-mono text-xs font-bold uppercase transition-colors backdrop-blur-md ${
                    pressedKeys[k]
                      ? 'bg-emerald-500 text-[#061510] border-emerald-400'
                      : 'bg-black/60 text-white border-white/15'
                  }`}
                >
                  {k}
                </div>
              ))}
            </div>
            <div className="flex gap-1">
              <div
                className={`flex-1 h-7 rounded-md border flex items-center justify-center font-mono text-[10px] font-bold backdrop-blur-md ${
                  pressedKeys.lmb
                    ? 'bg-emerald-500 text-[#061510] border-emerald-400'
                    : 'bg-black/60 text-white border-white/15'
                }`}
              >
                LMB
              </div>
              <div
                className={`flex-1 h-7 rounded-md border flex items-center justify-center font-mono text-[10px] font-bold backdrop-blur-md ${
                  pressedKeys.rmb
                    ? 'bg-violet-500 text-white border-violet-400'
                    : 'bg-black/60 text-white border-white/15'
                }`}
              >
                RMB
              </div>
            </div>
          </div>
        );
      case 'direction':
        return (
          <div className="px-4 py-1 rounded-md bg-black/60 backdrop-blur-md border border-white/12 font-mono text-xs tracking-widest text-[#d6edf0] whitespace-nowrap">
            NW · <span style={{ color: mod.accentColor }}>N</span> · NE
          </div>
        );
      case 'ping':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-xs font-semibold tabular-nums whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            28 ms
          </div>
        );
      case 'clock':
        return (
          <div className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-xs text-white tabular-nums whitespace-nowrap">
            {clockText}
          </div>
        );
      case 'memory':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-xs tabular-nums whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            RAM 42%
          </div>
        );
      case 'combo':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-xs font-bold whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            5 Hits Combo
          </div>
        );
      case 'reach':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            2.94 Blocks
          </div>
        );
      case 'server_address':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            play.opsidian.vn
          </div>
        );
      case 'playtime':
        return (
          <div className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] text-[#d3e2e4] tabular-nums whitespace-nowrap">
            01:24:18
          </div>
        );
      case 'scoreboard':
        return (
          <div className="rounded-lg bg-black/60 backdrop-blur-md border border-white/12 px-3 py-2 text-[11px] font-mono text-[#e8f1f0] min-w-[138px]">
            <div className="text-center font-bold text-emerald-400 mb-1">OPSIDIAN PVP</div>
            <div className="flex justify-between gap-4"><span>Kills</span><span className="text-emerald-300">12</span></div>
            <div className="flex justify-between gap-4"><span>Streak</span><span className="text-violet-300">5</span></div>
            <div className="flex justify-between gap-4"><span>Coins</span><span className="text-amber-300">1,450</span></div>
          </div>
        );
      case 'potions':
        return (
          <div className="flex flex-col gap-1 text-[11px] font-mono bg-black/60 backdrop-blur-md border border-white/12 rounded-md px-2.5 py-1.5 text-violet-200 whitespace-nowrap">
            <span>Speed II · 01:42</span>
            <span>Strength · 00:54</span>
          </div>
        );
      case 'shield_status':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] font-semibold whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            Shield: Ready
          </div>
        );
      case 'togglesprint':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] font-semibold whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            [Sprinting (Toggled)]
          </div>
        );
      case 'pearl_cooldown':
        return (
          <div
            className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap"
            style={{ color: mod.accentColor }}
          >
            Pearl: 0.0s
          </div>
        );
      case 'items':
        return (
          <div className="rounded-md px-2.5 py-1 bg-black/60 backdrop-blur-md border border-white/12 font-mono text-[11px] text-amber-200 whitespace-nowrap">
            Ender Pearl ×12 · GApple ×6
          </div>
        );
      case 'armor':
        return (
          <div className="rounded-lg px-2.5 py-2 bg-black/65 backdrop-blur-md border border-white/15 flex items-center gap-2.5 sm:gap-3">
            {ARMOR_PREVIEW_ITEMS.map(({ slot, durability, title }) => {
              const barColor =
                durability > 70 ? 'bg-emerald-400' : durability > 35 ? 'bg-amber-400' : 'bg-rose-500';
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
        );
      default:
        return null;
    }
  };

  return (
    <div
      ref={canvasRef}
      onMouseDown={editMode ? undefined : onMouseDownCanvas}
      onPointerMove={handleCanvasPointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative overflow-hidden rounded-2xl border bg-[#070a0f] ${minHeightClass} select-none ${
        editMode ? 'border-emerald-400/70 ring-1 ring-emerald-400/30' : 'border-[#253241]'
      }`}
    >
      {/* Version-Matched 3D Background with Smooth Parallax */}
      <div
        className="absolute -inset-3 transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.05)`,
        }}
      >
        <SafeImage
          src={bgImage}
          alt={`Không gian 3D Minecraft ${mcVersion}`}
          className={`h-full w-full object-cover transition-all duration-500 ${
            isOn('fullbright') ? 'brightness-105' : 'brightness-85'
          } ${isOn('motionblur') ? 'saturate-125' : ''}`}
          fallbackClassName="h-full w-full"
        />
      </div>

      {/* Smooth Cinematic Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05080c]/75 via-[#070b10]/15 to-[#05080c]/55"
      />

      {/* Snap Grid Overlay in Edit Mode */}
      {editMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '10% 10%',
          }}
        >
          <div
            className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed transition-opacity ${
              snapGuide.x ? 'border-emerald-400 opacity-100' : 'border-white/25 opacity-60'
            }`}
          />
          <div
            className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t border-dashed transition-opacity ${
              snapGuide.y ? 'border-emerald-400 opacity-100' : 'border-white/25 opacity-60'
            }`}
          />
        </div>
      )}

      {/* Draggable HUD Modules */}
      {visibleWidgets.map((mod) => {
        const coords = getFallbackCoords(mod);
        const isDragging = draggingId === mod.id;
        const isSelected = selectedId === mod.id;
        const isCenteredDefault = mod.id === 'direction' && typeof mod.xPct !== 'number';
        return (
          <div
            key={mod.id}
            onPointerDown={(e) => handlePointerDownWidget(e, mod)}
            onPointerMove={(e) => handlePointerMoveWidget(e, mod)}
            onPointerUp={handlePointerUpWidget}
            onPointerCancel={handlePointerUpWidget}
            style={{
              left: `${coords.xPct}%`,
              top: `${coords.yPct}%`,
              transform: `${isCenteredDefault ? 'translateX(-50%) ' : ''}scale(${Math.max(0.7, Math.min(1.4, mod.scale || 1))})`,
              transformOrigin: isCenteredDefault ? 'top center' : 'top left',
              borderColor: editMode && (isDragging || isSelected) ? accentColor : 'transparent',
            }}
            className={`absolute z-10 rounded-lg border transition-shadow ${
              editMode
                ? 'cursor-grab active:cursor-grabbing touch-none hover:ring-1 hover:ring-emerald-400/70'
                : 'pointer-events-none'
            } ${isDragging ? 'z-30 shadow-2xl ring-2 ring-emerald-400' : ''}`}
            title={editMode ? `Kéo để đổi vị trí ${mod.name}` : undefined}
          >
            {editMode && (isDragging || isSelected) && (
              <div className="absolute -top-5 left-0 rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-[#05140e] whitespace-nowrap shadow">
                {mod.name} ({Math.round(coords.xPct)}%, {Math.round(coords.yPct)}%)
              </div>
            )}
            {renderWidgetContent(mod)}
          </div>
        );
      })}

      {/* Center Custom Crosshair & Attack Indicator */}
      {(isOn('crosshair') || isOn('attack_indicator')) && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2 z-0">
          {isOn('crosshair') && (
            <CrosshairGraphic config={crosshair} hitPreview={Boolean(pressedKeys.lmb)} />
          )}
          {isOn('attack_indicator') && (
            <div className="w-8 h-1 rounded-full bg-black/70 border border-white/15 overflow-hidden">
              <div
                className="h-full w-full"
                style={{ background: enabledMap.get('attack_indicator')?.accentColor || accentColor }}
              />
            </div>
          )}
        </div>
      )}

      {/* Subtle Floating Controls inside Canvas */}
      {(onToggleEditMode || onResetPositions) && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-xl border border-white/15 bg-black/65 backdrop-blur-md px-2.5 py-1.5 shadow-xl">
          {onToggleEditMode && (
            <button
              type="button"
              onClick={onToggleEditMode}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                editMode
                  ? 'bg-emerald-500 text-[#061510]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Move className="h-3 w-3" />
              <span>{editMode ? 'Đang kéo thả (Xong)' : 'Kéo thả vị trí HUD'}</span>
            </button>
          )}
          {editMode && onResetPositions && (
            <button
              type="button"
              onClick={onResetPositions}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-[11px] font-medium text-[#dce8e8] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      )}

      {/* Version Badge */}
      <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-0 hidden sm:flex items-center gap-1.5 rounded-md border border-white/10 bg-black/40 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-mono text-white/75">
        <span>MC {mcVersion}</span>
        <span>·</span>
        <span>RShift: Module</span>
      </div>
    </div>
  );
}
