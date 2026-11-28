'use client';

import { MapPin } from 'lucide-react';

interface MapPinInfoProps {
  latitude?: number | string | null;
  longitude?: number | string | null;
  location?: string | null;
}

export function MapPinInfo({ latitude, longitude, location }: MapPinInfoProps) {
  if (latitude == null || longitude == null) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="mb-4 flex items-center gap-2">
        <MapPin className="h-4 w-4 text-primary" />
        <h3 className="text-[16px] font-bold text-foreground">Map Pin</h3>
      </div>
      <div className="relative overflow-hidden rounded-lg border border-primary/20 bg-[var(--surface-mint)]/25 bg-[radial-gradient(circle_at_center,rgba(15,107,91,0.18)_0,rgba(15,107,91,0.18)_2px,transparent_2px)] bg-[length:20px_20px] p-4">
        <div className="rounded-lg bg-background/90 p-3 backdrop-blur-sm">
          <p className="text-[13px] font-semibold text-foreground">
            {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Use this pin with the written location: {location}
          </p>
          <a
            href={`https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center text-[12px] font-semibold text-primary hover:underline"
          >
            Open in Google Maps
          </a>
        </div>
      </div>
    </div>
  );
}
