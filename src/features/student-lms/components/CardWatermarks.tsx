import React from 'react';

export function PillsWatermark({ className = 'text-white/40' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <rect x="20" y="10" width="30" height="60" rx="15" />
      <rect x="20" y="80" width="30" height="60" rx="15" />
      <rect x="65" y="25" width="30" height="60" rx="15" />
      <rect x="65" y="95" width="30" height="60" rx="15" />
      <rect x="110" y="10" width="30" height="60" rx="15" />
      <rect x="110" y="80" width="30" height="60" rx="15" />
    </svg>
  );
}

export function CloverWatermark({ className = 'text-white/45' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M80 80 C60 40, 20 40, 20 70 C20 100, 60 90, 80 80 Z" />
      <path d="M80 80 C100 40, 140 40, 140 70 C140 100, 100 90, 80 80 Z" />
      <path d="M80 80 C40 100, 40 140, 70 140 C100 140, 90 100, 80 80 Z" />
      <path d="M80 80 C120 100, 120 140, 90 140 C60 140, 70 100, 80 80 Z" />
      <circle cx="80" cy="80" r="16" />
    </svg>
  );
}

export function WavesWatermark({ className = 'text-white/40' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="14"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 40 Q 50 10, 90 40 T 170 40" />
      <path d="M20 75 Q 60 45, 100 75 T 180 75" />
      <path d="M10 110 Q 50 80, 90 110 T 170 110" />
      <path d="M20 145 Q 60 115, 100 145 T 180 145" />
    </svg>
  );
}

export function StarWatermark({ className = 'text-white/45' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <g transform="translate(80, 80)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle})`}
            d="M -12 0 C -12 -35, 0 -65, 0 -65 C 0 -65, 12 -35, 12 0 Z"
          />
        ))}
        <circle cx="0" cy="0" r="18" fill="currentColor" />
      </g>
    </svg>
  );
}

export function FloralWatermark({ className = 'text-white/40' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="28" />
      <circle cx="90" cy="50" r="28" />
      <circle cx="50" cy="90" r="28" />
      <circle cx="90" cy="90" r="28" />
      <circle cx="70" cy="70" r="20" fill="white" fillOpacity="0.4" />
    </svg>
  );
}

export function CirclesWatermark({ className = 'text-white/40' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <circle cx="100" cy="30" r="32" opacity="0.6" />
      <circle cx="45" cy="85" r="24" opacity="0.4" />
      <circle cx="105" cy="105" r="18" opacity="0.5" />
    </svg>
  );
}

export function FluidWatermark({ className = 'text-white/40' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M30,30 C60,10 110,20 120,60 C130,100 90,130 50,120 C10,110 0,50 30,30 Z" />
    </svg>
  );
}
