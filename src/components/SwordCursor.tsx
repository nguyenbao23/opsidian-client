import { useEffect, useRef, useState } from 'react';
import type { SwordSkin } from '../types';
import { SWORD_SKINS } from '../lib/constants';

interface SlashEffect {
  id: number;
  x: number;
  y: number;
  flip: boolean;
}

interface SwordCursorProps {
  enabled: boolean;
  soundEnabled: boolean;
  skin: SwordSkin;
}

function playSwordSlashSound(comboStep: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const pitchBoost = 1 + Math.min(comboStep, 4) * 0.08;

    const bufferSize = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400 * pitchBoost, now);
    filter.frequency.exponentialRampToValueAtTime(560, now + 0.11);
    filter.Q.value = 1.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(860 * pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.028, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    setTimeout(() => ctx.close().catch(() => {}), 200);
  } catch {
    // audio unavailable
  }
}

export function SwordCursor({ enabled, soundEnabled, skin }: SwordCursorProps) {
  const palette = SWORD_SKINS[skin] || SWORD_SKINS.opsidian;
  const cursorRef = useRef<HTMLDivElement>(null);
  const bladeRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [slashes, setSlashes] = useState<SlashEffect[]>([]);
  const slashIdRef = useRef(0);
  const comboRef = useRef({ count: 0, lastAt: 0 });
  const posRef = useRef({ x: -120, y: -120 });

  useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || !isFinePointer) {
      document.documentElement.classList.remove('sword-cursor-active');
      setVisible(false);
      return;
    }

    document.documentElement.classList.add('sword-cursor-active');
    let rafId = 0;

    const updatePosition = () => {
      if (cursorRef.current) {
        const { x, y } = posRef.current;
        cursorRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
      rafId = 0;
    };

    const onMove = (e: PointerEvent) => {
      posRef.current.x = e.clientX;
      posRef.current.y = e.clientY;
      setVisible(true);
      if (!rafId) rafId = window.requestAnimationFrame(updatePosition);
    };

    const onLeave = () => setVisible(false);

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      posRef.current.x = e.clientX;
      posRef.current.y = e.clientY;

      const now = performance.now();
      if (now - comboRef.current.lastAt < 600) {
        comboRef.current.count += 1;
      } else {
        comboRef.current.count = 0;
      }
      comboRef.current.lastAt = now;
      const flip = comboRef.current.count % 2 === 1;

      if (bladeRef.current && !reducedMotion) {
        bladeRef.current.classList.remove('sword-slashing');
        void bladeRef.current.offsetWidth;
        bladeRef.current.classList.add('sword-slashing');
      }
      if (soundEnabled) {
        playSwordSlashSound(comboRef.current.count);
      }
      if (!reducedMotion) {
        const id = ++slashIdRef.current;
        setSlashes((prev) => [
          ...prev.slice(-3),
          { id, x: e.clientX, y: e.clientY, flip },
        ]);
        setTimeout(() => {
          setSlashes((prev) => prev.filter((s) => s.id !== id));
        }, 300);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown, { passive: true });

    return () => {
      document.documentElement.classList.remove('sword-cursor-active');
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [enabled, soundEnabled]);

  if (!enabled) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      aria-hidden="true"
    >
      {/* Forward-directed slash crescent positioned cleanly ahead of the blade tip */}
      {slashes.map((slash) => (
        <div
          key={slash.id}
          className="fixed"
          style={{ left: `${slash.x}px`, top: `${slash.y}px` }}
        >
          <svg
            width="92"
            height="92"
            viewBox="0 0 92 92"
            className="slash-arc-fx absolute"
            style={{
              left: '-38px',
              top: '-38px',
              filter: `drop-shadow(0 0 8px ${palette.mid})`,
            }}
          >
            <defs>
              <linearGradient
                id={`slash-grad-${slash.id}`}
                x1="85%"
                y1="15%"
                x2="15%"
                y2="85%"
              >
                <stop offset="0%" stopColor={palette.tip} stopOpacity="0.98" />
                <stop offset="55%" stopColor={palette.mid} stopOpacity="0.88" />
                <stop offset="100%" stopColor={palette.base} stopOpacity="0.1" />
              </linearGradient>
            </defs>
            <path
              d="M 18 70 Q 10 22 66 12 Q 26 28 18 70 Z"
              fill={`url(#slash-grad-${slash.id})`}
              transform={slash.flip ? 'translate(92,0) scale(-1,1) rotate(90 46 46)' : undefined}
            />
          </svg>

          {/* Tight forward energy streaks aligned along the strike direction (no random scattering) */}
          {[
            { x: '-26px', y: '-26px', c: palette.tip },
            { x: '-34px', y: '-12px', c: palette.mid },
            { x: '-12px', y: '-34px', c: palette.guard },
          ].map((spark, i) => (
            <span
              key={i}
              className="spark-particle-fx absolute h-1 w-3 rounded-full"
              style={
                {
                  backgroundColor: spark.c,
                  left: '-22px',
                  top: '-22px',
                  transform: 'rotate(45deg)',
                  '--spark-x': spark.x,
                  '--spark-y': spark.y,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ))}

      {/* Sword anchored right at the HANDLE grip (30,30) so pointer holds the hilt and blade points forward */}
      <div
        ref={cursorRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-150 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ transform: 'translate3d(-120px, -120px, 0)' }}
      >
        <div
          ref={bladeRef}
          className="relative -translate-x-[30px] -translate-y-[30px]"
          style={{
            transformOrigin: '30px 30px',
            filter: `drop-shadow(0 2px 6px ${palette.mid}80)`,
          }}
        >
          <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
            <defs>
              <linearGradient
                id={`ops-blade-${skin}`}
                x1="24"
                y1="24"
                x2="4"
                y2="4"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={palette.base} />
                <stop offset="48%" stopColor={palette.mid} />
                <stop offset="100%" stopColor={palette.tip} />
              </linearGradient>
            </defs>
            {/* Blade pointing forward up-left */}
            <path
              d="M3.5 3.5 L13.5 6.5 L26.5 19.5 L19.5 26.5 L6.5 13.5 Z"
              fill={`url(#ops-blade-${skin})`}
              stroke="#07120e"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M7 7 L21.5 21.5"
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeOpacity="0.82"
            />
            {/* Crossguard */}
            <path
              d="M17.5 29 L29 17.5 L31.8 20.3 L20.3 31.8 Z"
              fill={palette.guard}
              stroke="#140e1f"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Handle grip anchored at (30,30) */}
            <path
              d="M26 26 L34 34"
              stroke="#475569"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Subtle grip highlight right where user holds it */}
            <circle cx="30" cy="30" r="1.4" fill="#cbd5e1" fillOpacity="0.65" />
            {/* Pommel */}
            <circle
              cx="35.5"
              cy="35.5"
              r="2.8"
              fill={palette.pommel}
              stroke="#0b1512"
              strokeWidth="1"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
