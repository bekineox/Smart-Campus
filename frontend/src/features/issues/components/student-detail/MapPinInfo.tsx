'use client';

import { ExternalLink, MapPin } from 'lucide-react';
import { CampusMapPicker } from '@/features/issues/components/CampusMapPicker';
import {
  buildGoogleMapsUrl,
  isValidCoordinatePair,
} from '@/features/issues/utils/campus-map';

interface MapPinInfoProps {
  latitude?: number | string | null;
  longitude?: number | string | null;
  location?: string | null;
}

export function MapPinInfo({ latitude, longitude, location }: MapPinInfoProps) {
  if (!isValidCoordinatePair(latitude, longitude)) {
    return null;
  }

  const latNum = Number(latitude);
  const lngNum = Number(longitude);

  return (
    <section
      aria-label="Issue map pin"
      className="rounded-lg border border-border bg-card p-5 shadow-[inset_0_1px_0_var(--specular-edge)] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <h3 className="text-[15px] font-bold text-foreground">Map Pin</h3>
        </div>
        <a
          href={buildGoogleMapsUrl(latNum, lngNum)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
        >
          Open in Google Maps
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <CampusMapPicker
        latitude={latNum}
        longitude={lngNum}
        interactive={false}
      />

      <div className="rounded-lg border border-border/70 bg-secondary/25 px-3 py-2.5 text-[12px]">
        <p className="font-semibold tabular-nums text-foreground">
          {latNum.toFixed(5)}, {lngNum.toFixed(5)}
        </p>
        {location && (
          <p className="mt-0.5 text-muted-foreground">
            Location note: {location}
          </p>
        )}
      </div>
    </section>
  );
}
