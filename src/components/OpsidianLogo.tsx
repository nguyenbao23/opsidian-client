import { useId } from 'react';

interface OpsidianLogoProps {
  className?: string;
}

export function OpsidianLogo({ className = 'h-9 w-9' }: OpsidianLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `ops-bg-${uid}`;
  const glowLId = `ops-gl-${uid}`;
  const glowRId = `ops-gr-${uid}`;
  const borderId = `ops-bd-${uid}`;
  const inTopId = `ops-it-${uid}`;
  const inLeftId = `ops-il-${uid}`;
  const inRightId = `ops-ir-${uid}`;
  const outTopId = `ops-ot-${uid}`;
  const outLeftId = `ops-ol-${uid}`;
  const outRightId = `ops-or-${uid}`;
  const edgeId = `ops-ed-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={bgId} cx="50%" cy="46%" r="62%">
          <stop offset="0%" stopColor="#1b232e" />
          <stop offset="68%" stopColor="#11161e" />
          <stop offset="100%" stopColor="#0b0f14" />
        </radialGradient>
        <radialGradient id={glowLId} cx="30%" cy="34%" r="48%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={glowRId} cx="72%" cy="66%" r="48%">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={borderId} x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#64748b" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0.6" />
        </linearGradient>

        <linearGradient id={inTopId} x1="173" y1="160" x2="339" y2="256" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#67e8f9" />
        </linearGradient>
        <linearGradient id={inLeftId} x1="173" y1="208" x2="256" y2="352" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id={inRightId} x1="256" y1="208" x2="339" y2="352" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>

        <linearGradient id={outTopId} x1="102" y1="78" x2="410" y2="256" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={outLeftId} x1="102" y1="167" x2="256" y2="434" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={outRightId} x1="256" y1="167" x2="410" y2="434" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#c084fc" stopOpacity="0.24" />
        </linearGradient>

        <linearGradient id={edgeId} x1="102" y1="78" x2="410" y2="434" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="50%" stopColor="#67e8f9" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>

      <rect width="512" height="512" rx="116" fill={`url(#${bgId})`} />
      <rect width="512" height="512" rx="116" fill={`url(#${glowLId})`} />
      <rect width="512" height="512" rx="116" fill={`url(#${glowRId})`} />
      <rect x="6" y="6" width="500" height="500" rx="110" stroke={`url(#${borderId})`} strokeWidth="12" />

      <path
        d="M256 78V160M102 345L173 304M410 345L339 304"
        stroke="#67e8f9"
        strokeOpacity="0.26"
        strokeWidth="6"
        strokeLinecap="round"
      />

      <polygon points="256,160 339,208 256,256 173,208" fill={`url(#${inTopId})`} fillOpacity="0.92" />
      <polygon points="173,208 256,256 256,352 173,304" fill={`url(#${inLeftId})`} fillOpacity="0.92" />
      <polygon points="339,208 256,256 256,352 339,304" fill={`url(#${inRightId})`} fillOpacity="0.92" />

      <polygon points="256,78 410,167 256,256 102,167" fill={`url(#${outTopId})`} />
      <polygon points="102,167 256,256 256,434 102,345" fill={`url(#${outLeftId})`} />
      <polygon points="410,167 256,256 256,434 410,345" fill={`url(#${outRightId})`} />

      <polygon
        points="256,78 410,167 410,345 256,434 102,345 102,167"
        stroke={`url(#${edgeId})`}
        strokeWidth="12"
        strokeLinejoin="round"
      />
      <path
        d="M102 167L256 256L410 167M256 256V434"
        stroke="#e6fff7"
        strokeOpacity="0.72"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="256" cy="256" r="10" fill="#ecfdf5" fillOpacity="0.9" />
    </svg>
  );
}
