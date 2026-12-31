import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Coins,
  Crown,
  History,
  PackageOpen,
  Sparkles,
  X,
} from 'lucide-react';
import type { SpinHistoryEntry, StoreItem, StoreRarity, WalletState } from '../types';
import {
  LUCKY_DUPE_REFUND,
  LUCKY_SPIN_PRICE_1,
  LUCKY_SPIN_PRICE_10,
  LUCKY_WHEEL_RATES,
  STORE_ITEMS,
} from '../lib/constants';
import { StoreItem3D } from './StoreItem3D';

export interface SpinRollResult {
  item: StoreItem;
  rarity: StoreRarity;
  isDuplicate: boolean;
  refundCoins: number;
}

interface LuckyWheelModalProps {
  wallet: WalletState;
  onClose: () => void;
  onCommitSpins: (results: SpinRollResult[], spinCost: number) => void;
  onEquipItem: (item: StoreItem) => void;
}

type ChestPhase = 'idle' | 'shaking' | 'opening' | 'done';

const RARITY_ORDER: Record<StoreRarity, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
};

const RARITY_THEME: Record<
  StoreRarity,
  {
    label: string;
    text: string;
    border: string;
    bg: string;
    glow: string;
    rayColor: string;
    raySecondary: string;
  }
> = {
  common: {
    label: 'Phổ thông',
    text: 'text-slate-200',
    border: 'border-slate-500/45',
    bg: 'bg-slate-800/70',
    glow: 'rgba(148,163,184,0.65)',
    rayColor: '#cbd5e1',
    raySecondary: '#64748b',
  },
  rare: {
    label: 'Hiếm',
    text: 'text-sky-300',
    border: 'border-sky-400/50',
    bg: 'bg-sky-950/75',
    glow: 'rgba(56,189,248,0.75)',
    rayColor: '#38bdf8',
    raySecondary: '#818cf8',
  },
  epic: {
    label: 'Sử thi',
    text: 'text-violet-300',
    border: 'border-violet-400/60',
    bg: 'bg-violet-950/80',
    glow: 'rgba(192,132,252,0.85)',
    rayColor: '#c084fc',
    raySecondary: '#ec4899',
  },
  legendary: {
    label: 'Huyền thoại',
    text: 'text-amber-300',
    border: 'border-amber-400/75',
    bg: 'bg-amber-950/85',
    glow: 'rgba(250,204,21,0.95)',
    rayColor: '#facc15',
    raySecondary: '#fb923c',
  },
};

function rollSingleRarity(): StoreRarity {
  const r = Math.random() * 100;
  const cEnd = LUCKY_WHEEL_RATES.common;
  const rEnd = cEnd + LUCKY_WHEEL_RATES.rare;
  const eEnd = rEnd + LUCKY_WHEEL_RATES.epic;
  if (r < cEnd) return 'common';      // 0..71
  if (r < rEnd) return 'rare';        // 71..91
  if (r < eEnd) return 'epic';        // 91..98
  return 'legendary';                 // 98..100
}

function getHighestRarity(list: Array<{ rarity: StoreRarity }>): StoreRarity {
  let best: StoreRarity = 'common';
  for (const entry of list) {
    if (RARITY_ORDER[entry.rarity] > RARITY_ORDER[best]) {
      best = entry.rarity;
    }
  }
  return best;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
}

// Minecraft Opsidian pixel plank CSS texture background
const OBSIDIAN_PLANK_STYLE = {
  backgroundImage: `
    repeating-linear-gradient(
      0deg,
      rgba(255,255,255,0.03) 0px,
      rgba(255,255,255,0.03) 2px,
      transparent 2px,
      transparent 10px
    ),
    repeating-linear-gradient(
      90deg,
      rgba(139,92,246,0.12) 0px,
      rgba(139,92,246,0.12) 4px,
      transparent 4px,
      transparent 28px
    ),
    linear-gradient(180deg, #271a42 0%, #170f29 48%, #0f0a1d 100%)
  `,
};

export function LuckyWheelModal({
  wallet,
  onClose,
  onCommitSpins,
  onEquipItem,
}: LuckyWheelModalProps) {
  const history: SpinHistoryEntry[] = wallet.spinHistory ?? [];

  const [phase, setPhase] = useState<ChestPhase>('idle');
  const [openingCount, setOpeningCount] = useState<1 | 10>(1);
  const [activeRarity, setActiveRarity] = useState<StoreRarity>('epic');
  const [resultsModal, setResultsModal] = useState<SpinRollResult[] | null>(null);

  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const confettiRafRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const isBusy = phase === 'shaking' || phase === 'opening';

  const poolByRarity = useMemo<Record<StoreRarity, StoreItem[]>>(() => {
    return {
      common: STORE_ITEMS.filter((i) => i.rarity === 'common'),
      rare: STORE_ITEMS.filter((i) => i.rarity === 'rare'),
      epic: STORE_ITEMS.filter((i) => i.rarity === 'epic'),
      legendary: STORE_ITEMS.filter((i) => i.rarity === 'legendary'),
    };
  }, []);

  // Lock page scrolling behind modal while open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Clean up timers & confetti loop on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      if (confettiRafRef.current) cancelAnimationFrame(confettiRafRef.current);
    };
  }, []);

  const launchConfetti = (highestRarity: StoreRarity) => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const count =
      highestRarity === 'legendary'
        ? 160
        : highestRarity === 'epic'
        ? 115
        : highestRarity === 'rare'
        ? 80
        : 50;
    const palette =
      highestRarity === 'legendary'
        ? ['#facc15', '#fb923c', '#fde047', '#c084fc', '#10b981', '#ffffff']
        : highestRarity === 'epic'
        ? ['#c084fc', '#a855f7', '#facc15', '#38bdf8', '#ffffff']
        : highestRarity === 'rare'
        ? ['#38bdf8', '#818cf8', '#10b981', '#fef08a', '#ffffff']
        : ['#10b981', '#34d399', '#cbd5e1', '#facc15'];

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const particles: ConfettiParticle[] = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed =
        3.5 +
        Math.random() *
          (highestRarity === 'legendary' ? 13 : highestRarity === 'epic' ? 10 : 7.5);
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.5,
        size: 5 + Math.random() * 6,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.35,
        life: 0,
        maxLife: 55 + Math.random() * 55,
      };
    });

    if (confettiRafRef.current) cancelAnimationFrame(confettiRafRef.current);

    const step = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.life++;
        if (p.life >= p.maxLife) continue;
        alive = true;
        p.vy += 0.22;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.alpha = 1 - p.life / p.maxLife;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
      if (alive) {
        confettiRafRef.current = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    step();
  };

  const rollBatch = (count: 1 | 10): SpinRollResult[] => {
    const ownedSet = new Set(wallet.ownedItemIds);
    const out: SpinRollResult[] = [];
    for (let i = 0; i < count; i++) {
      const rarity = rollSingleRarity();
      const candidates = poolByRarity[rarity];
      const unowned = candidates.filter((c) => !ownedSet.has(c.id));
      const pickPool = unowned.length > 0 && Math.random() < 0.72 ? unowned : candidates;
      const item = pickPool[Math.floor(Math.random() * pickPool.length)];
      const isDuplicate = ownedSet.has(item.id);
      if (!isDuplicate) ownedSet.add(item.id);
      out.push({
        item,
        rarity,
        isDuplicate,
        refundCoins: isDuplicate ? LUCKY_DUPE_REFUND[rarity] : 0,
      });
    }
    return out;
  };

  const handleOpenChest = (count: 1 | 10) => {
    const cost = count === 10 ? LUCKY_SPIN_PRICE_10 : LUCKY_SPIN_PRICE_1;
    if (isBusy || wallet.coins < cost) return;

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setResultsModal(null);
    setOpeningCount(count);

    const rolled = rollBatch(count);
    const highestRarity = getHighestRarity(rolled);
    setActiveRarity(highestRarity);
    setPhase('shaking');

    const shakeDuration = count === 10 ? 1550 : 1200;
    const t1 = window.setTimeout(() => {
      setPhase('opening');
      launchConfetti(highestRarity);
    }, shakeDuration);

    const t2 = window.setTimeout(() => {
      setPhase('done');
      onCommitSpins(rolled, cost);
      setResultsModal(rolled);
    }, shakeDuration + 950);

    timersRef.current.push(t1, t2);
  };

  const closeResults = () => {
    setResultsModal(null);
    setPhase('idle');
  };

  const singleResult = resultsModal && resultsModal.length === 1 ? resultsModal[0] : null;
  const highestResultRarity: StoreRarity = resultsModal ? getHighestRarity(resultsModal) : activeRarity;
  const beamTheme = RARITY_THEME[phase === 'idle' ? 'epic' : activeRarity];

  const canOpen1 = !isBusy && wallet.coins >= LUCKY_SPIN_PRICE_1;
  const canOpen10 = !isBusy && wallet.coins >= LUCKY_SPIN_PRICE_10;
  const lidOpen = phase === 'opening' || phase === 'done';

  // Chest 3D dimensions
  const W = 164;
  const D = 144;
  const Hb = 80;
  const Hl = 44;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-black/85 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Rương May mắn Opsidian"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      {/* Confetti burst layer */}
      <canvas
        ref={confettiCanvasRef}
        className="pointer-events-none fixed inset-0 z-[140] w-full h-full"
      />

      <div
        className="relative w-full max-w-4xl rounded-2xl border border-violet-500/40 bg-[#0b0e14] overflow-hidden shadow-2xl my-auto animate-ops-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#1d2332] bg-gradient-to-r from-[#140e24] via-[#0f131c] to-[#0b161a]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 flex items-center justify-center text-[#090612] shadow-lg">
              <PackageOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight">
                Rương May mắn Opsidian
              </h2>
              <p className="text-xs text-[#9cb0b8]">
                Mở rương hắc diện bằng Xu để nhận Emote, Cosmetic &amp; Pet 3D hiếm và Huyền thoại
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#141007] px-3 py-1.5 text-xs font-mono font-bold text-amber-300 tabular-nums">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span>{wallet.coins.toLocaleString('vi-VN')} Xu</span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className="p-2 rounded-lg text-[#94a3b8] hover:text-white hover:bg-[#1e2633] disabled:opacity-40"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-center">
          {/* LEFT: Interactive 3D Minecraft Opsidian Chest Stage */}
          <div className="relative flex flex-col items-center gap-5">
            <div
              onClick={() => {
                if (canOpen1) handleOpenChest(1);
              }}
              className={`relative w-full h-[300px] sm:h-[330px] rounded-2xl border border-[#241e38] bg-[#08070e] overflow-hidden flex items-center justify-center select-none ${
                canOpen1 ? 'cursor-pointer' : ''
              }`}
            >
              {/* Spinning God-Ray Light Burst behind chest */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-500"
                style={{
                  opacity: phase === 'opening' || phase === 'done' ? 0.92 : phase === 'shaking' ? 0.45 : 0.18,
                }}
              >
                <div
                  className="ops-beam-spin w-[520px] h-[520px] rounded-full"
                  style={{
                    background: `repeating-conic-gradient(
                      from 0deg,
                      ${beamTheme.rayColor}66 0deg 14deg,
                      transparent 14deg 36deg
                    )`,
                    maskImage: 'radial-gradient(circle, black 12%, transparent 66%)',
                    WebkitMaskImage: 'radial-gradient(circle, black 12%, transparent 66%)',
                  }}
                />
              </div>

              {/* Ambient Floor Glow Pedestal */}
              <div
                className="pointer-events-none absolute bottom-10 w-60 h-14 rounded-full transition-all duration-300"
                style={{
                  background: `radial-gradient(ellipse, ${beamTheme.glow} 0%, transparent 72%)`,
                  opacity: phase === 'opening' ? 0.95 : phase === 'shaking' ? 0.65 : 0.32,
                  transform: phase === 'opening' ? 'scale(1.35)' : 'scale(1)',
                }}
              />

              {/* Flash Surge on Lid Pop */}
              {phase === 'opening' && (
                <div
                  className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                  style={{
                    background: `radial-gradient(circle at 50% 48%, ${beamTheme.rayColor}88 0%, ${beamTheme.raySecondary}33 38%, transparent 70%)`,
                  }}
                />
              )}

              {/* 3D CSS Voxel Minecraft Opsidian Chest */}
              <div
                className="relative z-10 flex items-center justify-center"
                style={{ perspective: '920px', width: W, height: Hb + Hl + 24 }}
              >
                <div
                  className={
                    phase === 'shaking'
                      ? 'ops-chest-shaking'
                      : phase === 'opening' || phase === 'done'
                      ? 'ops-chest-burst'
                      : 'ops-chest-idle'
                  }
                  style={{
                    position: 'relative',
                    width: W,
                    height: Hb + Hl,
                    transformStyle: 'preserve-3d',
                    marginTop: 22,
                  }}
                >
                  {/* ===== CHEST BASE ===== */}
                  {/* Front Base Face */}
                  <div
                    className="absolute border-[3px] border-[#0b0714]"
                    style={{
                      ...OBSIDIAN_PLANK_STYLE,
                      width: W,
                      height: Hb,
                      top: Hl,
                      left: 0,
                      transform: `translateZ(${D / 2}px)`,
                      boxShadow: 'inset 0 0 0 3px #4c1d95, inset 0 -10px 24px rgba(0,0,0,0.55)',
                    }}
                  >
                    {/* Corner gold/obsidian brackets */}
                    <span className="absolute top-1 left-1 w-3 h-3 bg-amber-400/80 border border-[#0b0714]" />
                    <span className="absolute top-1 right-1 w-3 h-3 bg-amber-400/80 border border-[#0b0714]" />
                    <span className="absolute bottom-1 left-1 w-3 h-3 bg-amber-400/80 border border-[#0b0714]" />
                    <span className="absolute bottom-1 right-1 w-3 h-3 bg-amber-400/80 border border-[#0b0714]" />
                    {/* Glowing center rune diamond */}
                    <div
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rotate-45 border-2 border-[#f3e8ff]/60 transition-all duration-300"
                      style={{
                        backgroundColor: phase === 'idle' ? '#7c3aed' : beamTheme.rayColor,
                        boxShadow: `0 0 18px ${beamTheme.glow}`,
                      }}
                    />
                  </div>

                  {/* Back Base Face */}
                  <div
                    className="absolute border-[3px] border-[#0b0714]"
                    style={{
                      ...OBSIDIAN_PLANK_STYLE,
                      width: W,
                      height: Hb,
                      top: Hl,
                      left: 0,
                      transform: `rotateY(180deg) translateZ(${D / 2}px)`,
                      boxShadow: 'inset 0 0 0 3px #3b0764',
                    }}
                  />

                  {/* Right Base Face */}
                  <div
                    className="absolute border-[3px] border-[#0b0714]"
                    style={{
                      ...OBSIDIAN_PLANK_STYLE,
                      width: D,
                      height: Hb,
                      top: Hl,
                      left: (W - D) / 2,
                      transform: `rotateY(90deg) translateZ(${W / 2}px)`,
                      boxShadow: 'inset 0 0 0 3px #4c1d95',
                    }}
                  >
                    <span className="absolute top-1 left-1 w-3 h-3 bg-amber-400/70 border border-[#0b0714]" />
                    <span className="absolute top-1 right-1 w-3 h-3 bg-amber-400/70 border border-[#0b0714]" />
                  </div>

                  {/* Left Base Face */}
                  <div
                    className="absolute border-[3px] border-[#0b0714]"
                    style={{
                      ...OBSIDIAN_PLANK_STYLE,
                      width: D,
                      height: Hb,
                      top: Hl,
                      left: (W - D) / 2,
                      transform: `rotateY(-90deg) translateZ(${W / 2}px)`,
                      boxShadow: 'inset 0 0 0 3px #4c1d95',
                    }}
                  />

                  {/* Inner Glowing Chest Cavity (top of base) */}
                  <div
                    className="absolute border-[4px] border-[#2e1065]"
                    style={{
                      width: W,
                      height: D,
                      top: Hl - D / 2,
                      left: 0,
                      transform: 'rotateX(90deg)',
                      background: lidOpen
                        ? `radial-gradient(circle, #ffffff 0%, ${beamTheme.rayColor} 45%, ${beamTheme.raySecondary} 100%)`
                        : 'radial-gradient(circle, #7c3aed 0%, #1e1036 65%, #090510 100%)',
                      boxShadow: lidOpen ? `0 0 55px ${beamTheme.glow}` : 'none',
                    }}
                  />

                  {/* Bottom Base Face */}
                  <div
                    className="absolute"
                    style={{
                      width: W,
                      height: D,
                      top: Hl + Hb - D / 2,
                      left: 0,
                      background: '#090511',
                      transform: 'rotateX(-90deg)',
                    }}
                  />

                  {/* ===== HINGED 3D LID (pivots backward at rear top seam!) ===== */}
                  <div
                    className={phase === 'shaking' ? 'ops-lid-peek' : ''}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: W,
                      height: Hl,
                      transformStyle: 'preserve-3d',
                      transformOrigin: `center ${Hl}px -${D / 2}px`,
                      transform: lidOpen ? 'rotateX(108deg)' : undefined,
                      transition: 'transform 0.55s cubic-bezier(0.22, 1.32, 0.36, 1)',
                    }}
                  >
                    {/* Front Lid Face + Chunky Latch */}
                    <div
                      className="absolute border-[3px] border-[#0b0714]"
                      style={{
                        ...OBSIDIAN_PLANK_STYLE,
                        width: W,
                        height: Hl,
                        top: 0,
                        left: 0,
                        transform: `translateZ(${D / 2}px)`,
                        boxShadow: 'inset 0 0 0 3px #6d28d9',
                      }}
                    >
                      {/* Glowing seam trim */}
                      <div
                        className="absolute inset-x-0 bottom-0 h-1.5 transition-all"
                        style={{
                          backgroundColor: phase === 'idle' ? '#a855f7' : beamTheme.rayColor,
                          boxShadow: phase === 'idle' ? 'none' : `0 0 16px ${beamTheme.glow}`,
                        }}
                      />
                      {/* Classic overhanging Minecraft gold latch */}
                      <div
                        className="absolute left-1/2 -translate-x-1/2 -bottom-4 w-7 h-9 rounded-[3px] border-[2.5px] border-[#1c1204]"
                        style={{
                          background: 'linear-gradient(180deg, #fde047 0%, #f59e0b 60%, #b45309 100%)',
                          boxShadow: `0 0 14px ${phase === 'idle' ? 'rgba(250,204,21,0.5)' : beamTheme.glow}`,
                        }}
                      >
                        <div className="mx-auto mt-2.5 w-2 h-3 rounded-sm bg-[#2b1704]" />
                      </div>
                    </div>

                    {/* Back Lid Face */}
                    <div
                      className="absolute border-[3px] border-[#0b0714]"
                      style={{
                        ...OBSIDIAN_PLANK_STYLE,
                        width: W,
                        height: Hl,
                        top: 0,
                        left: 0,
                        transform: `rotateY(180deg) translateZ(${D / 2}px)`,
                        boxShadow: 'inset 0 0 0 3px #3b0764',
                      }}
                    />

                    {/* Right Lid Face */}
                    <div
                      className="absolute border-[3px] border-[#0b0714]"
                      style={{
                        ...OBSIDIAN_PLANK_STYLE,
                        width: D,
                        height: Hl,
                        top: 0,
                        left: (W - D) / 2,
                        transform: `rotateY(90deg) translateZ(${W / 2}px)`,
                        boxShadow: 'inset 0 0 0 3px #6d28d9',
                      }}
                    />

                    {/* Left Lid Face */}
                    <div
                      className="absolute border-[3px] border-[#0b0714]"
                      style={{
                        ...OBSIDIAN_PLANK_STYLE,
                        width: D,
                        height: Hl,
                        top: 0,
                        left: (W - D) / 2,
                        transform: `rotateY(-90deg) translateZ(${W / 2}px)`,
                        boxShadow: 'inset 0 0 0 3px #6d28d9',
                      }}
                    />

                    {/* Top Lid Face */}
                    <div
                      className="absolute border-[3px] border-[#0b0714]"
                      style={{
                        ...OBSIDIAN_PLANK_STYLE,
                        width: W,
                        height: D,
                        top: -D / 2,
                        left: 0,
                        transform: 'rotateX(90deg)',
                        boxShadow: 'inset 0 0 0 4px #7c3aed',
                      }}
                    >
                      {/* Glowing top emblem stripe */}
                      <div className="absolute inset-4 border-2 border-amber-400/55 flex items-center justify-center">
                        <div
                          className="w-9 h-9 rotate-45 border-2 border-[#f3e8ff]/70"
                          style={{
                            background: 'linear-gradient(135deg, #c084fc 0%, #10b981 100%)',
                            boxShadow: `0 0 18px ${beamTheme.glow}`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Subtle status line at bottom of stage */}
              <div className="pointer-events-none absolute bottom-3 inset-x-0 text-center text-[11px] font-bold tracking-wide text-[#c4b5fd]">
                {phase === 'idle' &&
                  (canOpen1
                    ? 'Bấm vào rương hoặc chọn nút bên dưới để mở'
                    : 'Không đủ Xu để mở rương')}
                {phase === 'shaking' &&
                  (openingCount === 10 ? 'Đang nạp năng lượng x10 rương...' : 'Đang mở khóa rương Opsidian...')}
                {phase === 'opening' && `Bùng nổ ánh sáng ${RARITY_THEME[activeRarity].label}!`}
              </div>
            </div>

            {/* 2 Direct Coin Chest Opening Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 w-full">
              <button
                type="button"
                disabled={!canOpen1}
                onClick={() => handleOpenChest(1)}
                className={`flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-extrabold transition-all tabular-nums ${
                  canOpen1
                    ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-400 hover:to-fuchsia-400 text-white shadow-lg shadow-violet-900/40'
                    : 'bg-[#1b222e] text-[#64748b] cursor-not-allowed'
                }`}
              >
                <PackageOpen className={`h-4 w-4 ${isBusy ? 'animate-pulse' : ''}`} />
                <span>{isBusy ? 'Đang mở...' : `Mở 1 rương (${LUCKY_SPIN_PRICE_1} Xu)`}</span>
              </button>

              <button
                type="button"
                disabled={!canOpen10}
                onClick={() => handleOpenChest(10)}
                className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-extrabold transition-all tabular-nums ${
                  canOpen10
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 hover:brightness-105 text-[#140e02] shadow-lg shadow-amber-900/35'
                    : 'bg-[#1b222e] text-[#64748b] cursor-not-allowed'
                }`}
              >
                <Crown className="h-4 w-4" />
                <span>{isBusy ? 'Đang mở...' : `Mở 10 rương (${LUCKY_SPIN_PRICE_10} Xu)`}</span>
              </button>
            </div>
            {!canOpen1 && !isBusy && (
              <p className="text-[11px] text-amber-300/85">
                Bạn cần ít nhất {LUCKY_SPIN_PRICE_1} Xu để mở rương. Vào game cày thêm Xu hoặc điểm danh hàng ngày!
              </p>
            )}
          </div>

          {/* RIGHT: Drop Rates & Open History */}
          <div className="space-y-4">
            {/* Drop Rates Card (Same exact rates: 71% / 20% / 7% / 2%) */}
            <div className="rounded-xl border border-[#222c38] bg-[#0f131a] p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#cbd5e1]">
                Tỉ lệ mở rương
              </div>
              {(
                [
                  { rarity: 'common', label: 'Phổ thông', rate: LUCKY_WHEEL_RATES.common, bar: 'bg-slate-400', note: 'Cao nhất' },
                  { rarity: 'rare', label: 'Hiếm', rate: LUCKY_WHEEL_RATES.rare, bar: 'bg-sky-400', note: 'Cao nhì' },
                  { rarity: 'epic', label: 'Sử thi', rate: LUCKY_WHEEL_RATES.epic, bar: 'bg-violet-400', note: 'Khó' },
                  { rarity: 'legendary', label: 'Huyền thoại', rate: LUCKY_WHEEL_RATES.legendary, bar: 'bg-amber-400', note: 'Cực hiếm' },
                ] as const
              ).map((row) => (
                <div key={row.rarity} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-semibold ${RARITY_THEME[row.rarity].text}`}>
                      {row.label} <span className="text-[#64748b] font-normal">({row.note})</span>
                    </span>
                    <span className="font-mono font-bold text-white tabular-nums">{row.rate}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1d2532] overflow-hidden">
                    <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${row.rate}%` }} />
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-[#7c9099] pt-1 leading-relaxed">
                Mở 10 rương tiết kiệm <strong>10 Xu</strong>. Vật phẩm trùng tự hoàn Xu: Phổ thông +{LUCKY_DUPE_REFUND.common}, Hiếm +{LUCKY_DUPE_REFUND.rare}, Sử thi +{LUCKY_DUPE_REFUND.epic}, Huyền thoại +{LUCKY_DUPE_REFUND.legendary}.
              </p>
            </div>

            {/* Recent History */}
            <div className="rounded-xl border border-[#222c38] bg-[#0f131a] p-4 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                <History className="h-3.5 w-3.5" />
                <span>Lịch sử mở rương</span>
              </div>
              {history.length === 0 ? (
                <p className="text-xs text-[#64748b]">
                  Chưa có lượt mở rương nào. Bấm Mở 1 rương hoặc Mở 10 rương để thử vận may!
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {history.slice(0, 12).map((entry) => {
                    const it = STORE_ITEMS.find((s) => s.id === entry.itemId);
                    const b = RARITY_THEME[entry.rarity];
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#141a24] px-2.5 py-1.5"
                      >
                        <span className="truncate text-[#e2e8f0] font-medium">
                          {it ? it.name : entry.itemId}
                        </span>
                        <span className={`shrink-0 text-[10px] font-bold ${b.text}`}>
                          {entry.isDuplicate ? `Trùng (+${entry.refundCoins})` : b.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Loot Reveal Showcase Overlay (No backdrop-blur over WebGL!) */}
      {resultsModal && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#07090e]/92"
          onClick={(e) => {
            e.stopPropagation();
            closeResults();
          }}
        >
          <div
            className={`w-full ${
              singleResult ? 'max-w-md' : 'max-w-3xl'
            } rounded-2xl border ${RARITY_THEME[highestResultRarity].border} bg-[#0e121a] overflow-hidden shadow-2xl animate-ops-modal`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1d2633]">
              <div>
                <div className={`text-[10px] font-bold uppercase tracking-widest ${RARITY_THEME[highestResultRarity].text}`}>
                  {singleResult ? 'Chúc mừng mở trúng!' : `Kết quả mở ${resultsModal.length} rương`}
                </div>
                <h3 className="font-display text-lg font-extrabold text-white">
                  {singleResult ? singleResult.item.name : 'Kho báu nhận được'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeResults}
                className="p-1.5 rounded-lg text-[#94a3b8] hover:text-white hover:bg-[#1d2532]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {singleResult ? (
              <div className="p-5 flex flex-col items-center gap-4">
                <div className={`w-full h-56 rounded-xl border ${RARITY_THEME[singleResult.rarity].border} bg-[#090c12] overflow-hidden`}>
                  <StoreItem3D
                    category={singleResult.item.category}
                    kind={singleResult.item.iconKind}
                    accent={singleResult.item.accent}
                    secondary={singleResult.item.secondary}
                    className="w-full h-full"
                  />
                </div>
                <div className="text-center space-y-1">
                  <div className={`text-xs font-bold ${RARITY_THEME[singleResult.rarity].text}`}>
                    {RARITY_THEME[singleResult.rarity].label}
                    {singleResult.isDuplicate && ` · Trùng lặp, hoàn +${singleResult.refundCoins} Xu`}
                  </div>
                  <p className="text-xs text-[#9cb0b8]">{singleResult.item.description}</p>
                </div>
                <div className="flex items-center gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      onEquipItem(singleResult.item);
                      closeResults();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#05140f] text-xs font-extrabold"
                  >
                    <Check className="h-4 w-4" />
                    <span>Trang bị ngay</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeResults}
                    className="px-4 py-2.5 rounded-lg bg-[#1d2431] hover:bg-[#273142] text-xs font-bold text-white"
                  >
                    Mở tiếp
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 max-h-[340px] overflow-y-auto">
                  {resultsModal.map((res, idx) => {
                    const badge = RARITY_THEME[res.rarity];
                    return (
                      <div
                        key={`${res.item.id}-${idx}`}
                        className={`rounded-xl border ${badge.border} ${badge.bg} p-2 flex flex-col items-center gap-1.5 text-center`}
                      >
                        <div className="w-full h-20 rounded-lg bg-[#090c12] overflow-hidden">
                          <StoreItem3D
                            category={res.item.category}
                            kind={res.item.iconKind}
                            accent={res.item.accent}
                            secondary={res.item.secondary}
                            className="w-full h-full"
                            interactive={false}
                          />
                        </div>
                        <div className="text-[11px] font-bold text-white line-clamp-1 w-full">
                          {res.item.name}
                        </div>
                        <div className={`text-[10px] font-semibold ${badge.text}`}>
                          {res.isDuplicate ? `Trùng +${res.refundCoins} Xu` : badge.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeResults}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-gradient-to-r from-violet-500 to-emerald-500 text-white text-xs font-extrabold"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Đóng &amp; Mở tiếp</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
