import { useState } from 'react';
import { Package } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackClassName = '',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#1b2422] to-[#101615] text-[#6d827e] ${fallbackClassName || className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackLabel ? (
          <span className="font-display font-semibold text-sm text-[#9bb0ac]">
            {fallbackLabel.slice(0, 2).toUpperCase()}
          </span>
        ) : (
          <Package className="w-5 h-5" />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
