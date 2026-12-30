interface StoreItemArtProps {
  kind: string;
  accent: string;
  secondary: string;
  className?: string;
}

export function StoreItemArt({
  kind,
  accent,
  secondary,
  className = 'h-20 w-20',
}: StoreItemArtProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      style={{ filter: `drop-shadow(0 6px 14px ${accent}55)` }}
    >
      {/* Emotes */}
      {kind === 'wave' && (
        <>
          <rect x="20" y="24" width="24" height="24" rx="6" fill={accent} stroke="#07120e" strokeWidth="2.5" />
          <rect x="17" y="16" width="6" height="16" rx="3" fill={secondary} stroke="#07120e" strokeWidth="2" />
          <rect x="24" y="11" width="6" height="18" rx="3" fill={secondary} stroke="#07120e" strokeWidth="2" />
          <rect x="31" y="12" width="6" height="17" rx="3" fill={secondary} stroke="#07120e" strokeWidth="2" />
          <rect x="38" y="17" width="6" height="15" rx="3" fill={secondary} stroke="#07120e" strokeWidth="2" />
          <path d="M10 18c-2 4-2 8 0 12M54 18c2 4 2 8 0 12" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'clap' && (
        <>
          <path d="M14 34l11-16 8 6-11 16z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M50 34L39 18l-8 6 11 16z" fill={secondary} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 10v8M21 13l4 6M43 13l-4 6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="18" y="42" width="28" height="8" rx="4" fill="#1e293b" stroke={accent} strokeWidth="2" />
        </>
      )}
      {kind === 'bow' && (
        <>
          <circle cx="32" cy="18" r="9" fill={secondary} stroke="#07120e" strokeWidth="2.5" />
          <path d="M18 48l6-18h16l6 18z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M24 34l8 6 8-6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 50h32" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'victory' && (
        <>
          <path d="M20 14h24v12c0 8-5 14-12 14s-12-6-12-14V14z" fill={accent} stroke="#07120e" strokeWidth="2.5" />
          <path d="M20 18h-6c0 8 4 10 6 10M44 18h6c0 8-4 10-6 10" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          <rect x="28" y="40" width="8" height="8" fill={secondary} />
          <rect x="20" y="47" width="24" height="6" rx="2" fill={accent} stroke="#07120e" strokeWidth="2" />
          <path d="M32 20l2.2 4.5 5 .7-3.6 3.5.9 5L32 31.3 27.5 33.7l.9-5-3.6-3.5 5-.7z" fill="#fff" />
        </>
      )}
      {kind === 'sword_dance' && (
        <>
          <circle cx="32" cy="32" r="21" stroke={secondary} strokeWidth="2.5" strokeDasharray="7 5" opacity="0.85" />
          <path d="M16 48L46 18l-2-6-6-2L12 36l4 12z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M16 32l16 16" stroke={secondary} strokeWidth="4" strokeLinecap="round" />
          <path d="M12 52l8-8" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {kind === 'fireworks' && (
        <>
          <circle cx="32" cy="24" r="5" fill="#fff" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="32"
              y1="24"
              x2="32"
              y2="9"
              stroke={deg % 90 === 0 ? accent : secondary}
              strokeWidth="3.2"
              strokeLinecap="round"
              transform={`rotate(${deg} 32 24)`}
            />
          ))}
          <rect x="28" y="40" width="8" height="16" rx="2" fill={accent} stroke="#07120e" strokeWidth="2" />
        </>
      )}

      {/* Cosmetics */}
      {(kind === 'cloak_void' || kind === 'cloak_nether') && (
        <>
          <path d="M18 10h28l6 44-20-6-20 6 6-44z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M24 14h16l3 32-11-4-11 4 3-32z" fill={secondary} opacity="0.45" />
          <path d="M32 20l6 10-6 10-6-10 6-10z" fill="#fff" opacity="0.9" />
        </>
      )}
      {kind === 'backpack' && (
        <>
          <rect x="16" y="16" width="32" height="36" rx="8" fill={accent} stroke="#07120e" strokeWidth="2.5" />
          <path d="M24 16v-3a8 8 0 0 1 16 0v3" stroke={secondary} strokeWidth="4" strokeLinecap="round" />
          <rect x="20" y="30" width="24" height="14" rx="4" fill={secondary} stroke="#07120e" strokeWidth="2" />
          <rect x="29" y="27" width="6" height="6" rx="1" fill="#fff" />
        </>
      )}
      {kind === 'crown' && (
        <>
          <path d="M10 44L14 18l11 11 7-15 7 15 11-11 4 26H10z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="12" y="42" width="40" height="8" rx="2" fill={accent} stroke="#07120e" strokeWidth="2.5" />
          <circle cx="32" cy="36" r="4" fill={secondary} stroke="#07120e" strokeWidth="1.5" />
          <circle cx="20" cy="38" r="2.5" fill={secondary} />
          <circle cx="44" cy="38" r="2.5" fill={secondary} />
        </>
      )}
      {kind === 'aura' && (
        <>
          <ellipse cx="32" cy="40" rx="22" ry="9" stroke={accent} strokeWidth="3.5" />
          <ellipse cx="32" cy="30" rx="16" ry="6.5" stroke={secondary} strokeWidth="2.5" strokeDasharray="5 4" />
          <path d="M32 10l6 12-6 12-6-12 6-12z" fill={secondary} stroke="#07120e" strokeWidth="2" />
          <circle cx="16" cy="24" r="3" fill="#fff" />
          <circle cx="48" cy="22" r="2.5" fill="#fff" />
        </>
      )}
      {kind === 'wings' && (
        <>
          <path d="M32 28L6 14l4 24 14 6 8-12z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 28l26-14-4 24-14 6-8-12z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M27 28L12 20l2 14 10 3M37 28l15-8-2 14-10 3" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="30" r="5" fill="#0f172a" stroke={secondary} strokeWidth="2.5" />
        </>
      )}

      {/* Pets */}
      {kind === 'slime' && (
        <>
          <rect x="14" y="18" width="36" height="32" rx="7" fill={accent} fillOpacity="0.88" stroke="#07120e" strokeWidth="2.5" />
          <rect x="20" y="24" width="24" height="20" rx="4" fill={secondary} opacity="0.65" />
          <rect x="22" y="28" width="6" height="6" rx="1" fill="#0f172a" />
          <rect x="36" y="28" width="6" height="6" rx="1" fill="#0f172a" />
          <rect x="29" y="38" width="6" height="4" rx="1" fill="#0f172a" />
        </>
      )}
      {kind === 'fox' && (
        <>
          <path d="M16 14l10 10H16V14zM48 14L38 24h10V14z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="14" y="22" width="36" height="26" rx="8" fill={accent} stroke="#07120e" strokeWidth="2.5" />
          <rect x="22" y="38" width="20" height="10" rx="3" fill={secondary} />
          <rect x="21" y="30" width="5" height="5" rx="1" fill="#0f172a" />
          <rect x="38" y="30" width="5" height="5" rx="1" fill="#0f172a" />
          <rect x="29" y="36" width="6" height="4" rx="1.5" fill="#0f172a" />
        </>
      )}
      {kind === 'axolotl' && (
        <>
          <path d="M10 24h8M8 32h10M10 40h8M46 24h8M46 32h10M46 40h8" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <rect x="16" y="20" width="32" height="24" rx="9" fill={secondary} stroke="#07120e" strokeWidth="2.5" />
          <circle cx="24" cy="31" r="3" fill="#0f172a" />
          <circle cx="40" cy="31" r="3" fill="#0f172a" />
          <path d="M27 38h10" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'phantom' && (
        <>
          <path d="M6 34l16-10h20l16 10-16 8H22L6 34z" fill={accent} stroke="#07120e" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="23" y="26" width="18" height="12" rx="3" fill="#1e1b4b" stroke={secondary} strokeWidth="1.5" />
          <rect x="26" y="30" width="4" height="3" fill="#4ade80" />
          <rect x="34" y="30" width="4" height="3" fill="#4ade80" />
        </>
      )}
      {kind === 'golem' && (
        <>
          <rect x="20" y="14" width="24" height="22" rx="4" fill={accent} stroke="#07120e" strokeWidth="2.5" />
          <rect x="16" y="36" width="32" height="16" rx="4" fill={accent} stroke="#07120e" strokeWidth="2.5" />
          <rect x="24" y="21" width="5" height="4" fill="#1e293b" />
          <rect x="35" y="21" width="5" height="4" fill="#1e293b" />
          <rect x="30" y="25" width="4" height="9" fill="#94a3b8" />
          <circle cx="44" cy="44" r="4" fill={secondary} />
        </>
      )}
      {kind === 'dragon' && (
        <>
          <path d="M20 26L4 16l4 18 14 2zM44 26l16-10-4 18-14 2z" fill="#1e1b4b" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <rect x="19" y="18" width="26" height="26" rx="6" fill="#0f172a" stroke={accent} strokeWidth="2.5" />
          <rect x="23" y="12" width="5" height="8" rx="1" fill={secondary} />
          <rect x="36" y="12" width="5" height="8" rx="1" fill={secondary} />
          <rect x="24" y="28" width="6" height="4" fill={accent} />
          <rect x="34" y="28" width="6" height="4" fill={accent} />
          <path d="M26 37h12" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
