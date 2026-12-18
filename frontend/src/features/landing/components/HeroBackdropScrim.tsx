import React from 'react';

interface HeroBackdropScrimProps {
  /** Emphasize bottom anchor when the hero ends directly into a dark telemetry bar or content band. */
  bottomStrength?: 'standard' | 'deep';
}

/**
 * Targeted directional scrim layers for hero photography and video.
 * Protects top navbar links and bottom-left headline typography without
 * veiling the center/right campus imagery behind a flat cloudy wash.
 */
export function HeroBackdropScrim({ bottomStrength = 'standard' }: HeroBackdropScrimProps) {
  const bottomGradientClass =
    bottomStrength === 'deep'
      ? 'from-[#071322]/90 via-[#071322]/32 via-42% to-transparent'
      : 'from-[#071322]/85 via-[#071322]/28 via-40% to-transparent';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* Subtle top edge protection solely for the transparent fixed navbar */}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#071322]/55 via-[#071322]/20 to-transparent" />

      {/* Focused radial scrim behind bottom-left hero copy & CTAs */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_18%_76%,rgba(7,19,34,0.68)_0%,rgba(7,19,34,0.26)_52%,transparent_100%)]" />

      {/* Bottom anchor gradient into the lower viewport / next section */}
      <div className={`absolute inset-0 bg-gradient-to-t ${bottomGradientClass}`} />
    </div>
  );
}
