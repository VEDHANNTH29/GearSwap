import { useState } from 'react';

export default function BrandLogo({ className = 'h-9 w-auto' }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-[#29236F] px-2.5 py-1 text-xs font-bold tracking-tight text-white ${className}`}
        aria-label="GearSwap"
      >
        GearSwap
      </span>
    );
  }

  return (
    <img
      src="/gearswap-logo.png"
      alt="GearSwap"
      onError={() => setImgError(true)}
      className={`${className} shrink-0 object-contain`}
    />
  );
}
