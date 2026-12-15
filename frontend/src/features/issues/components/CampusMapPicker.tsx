'use client';

import { useMemo } from 'react';
import { MapPin, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';
import {
  buildCampusLandmarks,
  computeCampusMapBounds,
  isValidCoordinatePair,
  parseCoordinateNumber,
  projectCoordsToPercent,
  unprojectPercentToCoords,
} from '@/features/issues/utils/campus-map';

interface CampusMapPickerProps {
  latitude?: number | string | null;
  longitude?: number | string | null;
  interactive?: boolean;
  onSelectCoordinates?: (coords: { latitude: string; longitude: string; landmarkLabel?: string }) => void;
  onClear?: () => void;
  className?: string;
}

export function CampusMapPicker({
  latitude,
  longitude,
  interactive = true,
  onSelectCoordinates,
  onClear,
  className,
}: CampusMapPickerProps) {
  const { assets } = useCampusAssets();

  const landmarks = useMemo(() => buildCampusLandmarks(assets), [assets]);

  const parsedPin = useMemo(() => {
    if (!isValidCoordinatePair(latitude, longitude)) return null;
    const lat = parseCoordinateNumber(latitude);
    const lng = parseCoordinateNumber(longitude);
    if (lat === null || lng === null) return null;
    return { latitude: lat, longitude: lng };
  }, [latitude, longitude]);

  const bounds = useMemo(
    () => computeCampusMapBounds(landmarks, parsedPin),
    [landmarks, parsedPin]
  );

  const pinPos = useMemo(() => {
    if (!parsedPin) return null;
    return projectCoordsToPercent(parsedPin.latitude, parsedPin.longitude, bounds);
  }, [parsedPin, bounds]);

  const handleSurfaceClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive || !onSelectCoordinates) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const next = unprojectPercentToCoords(xPct, yPct, bounds);

    onSelectCoordinates({
      latitude: next.latitude.toFixed(6),
      longitude: next.longitude.toFixed(6),
    });
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
        <span>
          {interactive
            ? 'Click anywhere on the campus map or tap a building marker to place the pin.'
            : 'Campus coordinate preview'}
        </span>
        {interactive && parsedPin && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="h-3 w-3" />
            Clear pin
          </button>
        )}
      </div>

      <div
        className={cn(
          'relative h-56 w-full overflow-hidden rounded-lg border border-border bg-emerald-50/50 dark:bg-emerald-950/20 select-none'
        )}
      >
        {/* Decorative campus grid and walkways */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        >
          <defs>
            <pattern id="campus-grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path
                d="M 10 0 L 0 0 0 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.25"
                className="text-emerald-700/20 dark:text-emerald-300/20"
              />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#campus-grid)" />
          <path
            d="M 8 52 Q 48 44 92 56"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeDasharray="2 1.5"
            className="text-emerald-700/30 dark:text-emerald-300/25"
          />
          <path
            d="M 48 10 L 52 90"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeDasharray="2 1.5"
            className="text-emerald-700/25 dark:text-emerald-300/20"
          />
        </svg>

        {interactive && (
          <button
            type="button"
            data-testid="campus-map-surface"
            aria-label="Campus map — click to place GPS pin"
            onClick={handleSurfaceClick}
            className="absolute inset-0 z-0 h-full w-full cursor-crosshair bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          />
        )}

        {/* Campus building landmarks */}
        {landmarks.map((lm) => {
          const pos = projectCoordsToPercent(lm.latitude, lm.longitude, bounds);
          const isPinnedHere =
            parsedPin !== null &&
            Math.abs(parsedPin.latitude - lm.latitude) < 0.00005 &&
            Math.abs(parsedPin.longitude - lm.longitude) < 0.00005;

          const baseStyle = {
            left: `${pos.xPct.toFixed(2)}%`,
            top: `${pos.yPct.toFixed(2)}%`,
          };

          if (!interactive) {
            return (
              <div
                key={lm.id}
                style={baseStyle}
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
              >
                <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-background/90 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground shadow-xs backdrop-blur-xs whitespace-nowrap">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600/70" />
                  {lm.label}
                </span>
              </div>
            );
          }

          return (
            <button
              key={lm.id}
              type="button"
              style={baseStyle}
              aria-label={`Set GPS pin at ${lm.label}`}
              onClick={() =>
                onSelectCoordinates?.({
                  latitude: lm.latitude.toFixed(6),
                  longitude: lm.longitude.toFixed(6),
                  landmarkLabel: lm.label,
                })
              }
              className={cn(
                'absolute z-10 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium shadow-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isPinnedHere
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background/95 text-foreground hover:border-primary/50 hover:bg-primary/10'
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isPinnedHere ? 'bg-primary-foreground' : 'bg-emerald-600'
                )}
              />
              {lm.label}
            </button>
          );
        })}

        {/* Selected GPS Pin Marker */}
        {pinPos && parsedPin && (
          <div
            data-testid="campus-map-active-pin"
            style={{
              left: `${pinPos.xPct.toFixed(2)}%`,
              top: `${pinPos.yPct.toFixed(2)}%`,
            }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full"
          >
            <div className="flex flex-col items-center">
              <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-md dark:border-background">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-primary/60" />
            </div>
          </div>
        )}

        {/* Compass / Coordinate corner badge */}
        <div className="pointer-events-none absolute bottom-2 right-2 z-10 rounded bg-background/85 px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground shadow-xs backdrop-blur-xs">
          {parsedPin
            ? `${parsedPin.latitude.toFixed(5)}, ${parsedPin.longitude.toFixed(5)}`
            : 'No pin selected'}
        </div>
      </div>
    </div>
  );
}
