import { useId, type CSSProperties } from 'react';

interface OpsidianLogoProps {
  className?: string;
  style?: CSSProperties;
}

export function OpsidianLogo({ className = 'h-9 w-9', style }: OpsidianLogoProps) {
  const uid = useId().replace(/:/g, '');
  const shellTopId = `ops-st-${uid}`;
  const shellLeftId = `ops-sl-${uid}`;
  const shellRightId = `ops-sr-${uid}`;
  const inTopId = `ops-it-${uid}`;
  const inLeftId = `ops-il-${uid}`;
  const inRightId = `ops-ir-${uid}`;
  const edgeId = `ops-ed-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <defs>
        <linearGradient id={shellTopId} x1="57" y1="26" x2="455" y2="256" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#2dd4bf" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id={shellLeftId} x1="57" y1="141" x2="256" y2="486" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0d3b38" stopOpacity="0.94" />
          <stop offset="55%" stopColor="#0b4f4a" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#134e5e" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id={shellRightId} x1="256" y1="141" x2="455" y2="486" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2e1d54" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#3b1f6e" stopOpacity="0.93" />
          <stop offset="100%" stopColor="#1e1538" stopOpacity="0.97" />
        </linearGradient>

        <linearGradient id={inTopId} x1="149" y1="132" x2="363" y2="256" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="100%" stopColor="#67e8f9" />
        </linearGradient>
        <linearGradient id={inLeftId} x1="149" y1="194" x2="256" y2="380" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient id={inRightId} x1="256" y1="194" x2="363" y2="380" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#d946ef" />
        </linearGradient>

        <linearGradient id={edgeId} x1="57" y1="26" x2="455" y2="486" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="50%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>

      <polygon points="256,26 455,141 256,256 57,141" fill={`url(#${shellTopId})`} />
      <polygon points="57,141 256,256 256,486 57,371" fill={`url(#${shellLeftId})`} />
      <polygon points="455,141 256,256 256,486 455,371" fill={`url(#${shellRightId})`} />

      <path
        d="M256 26V132M57 371L149 318M455 371L363 318"
        stroke="#67e8f9"
        strokeOpacity="0.34"
        strokeWidth="8"
        strokeLinecap="round"
      />

      <polygon points="256,132 363,194 256,256 149,194" fill={`url(#${inTopId})`} fillOpacity="0.96" />
      <polygon points="149,194 256,256 256,380 149,318" fill={`url(#${inLeftId})`} fillOpacity="0.94" />
      <polygon points="363,194 256,256 256,380 363,318" fill={`url(#${inRightId})`} fillOpacity="0.94" />

      <polygon
        points="256,26 455,141 455,371 256,486 57,371 57,141"
        stroke={`url(#${edgeId})`}
        strokeWidth="16"
        strokeLinejoin="round"
      />
      <path
        d="M57 141L256 256L455 141M256 256V486"
        stroke="#ecfdf5"
        strokeOpacity="0.82"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="256" cy="256" r="14" fill="#ffffff" fillOpacity="0.95" />
    </svg>
  );
}
