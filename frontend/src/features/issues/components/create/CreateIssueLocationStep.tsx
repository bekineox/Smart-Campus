import { Building2, ExternalLink, Loader2, MapPinned, Navigation } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';
import { CampusMapPicker } from '@/features/issues/components/CampusMapPicker';
import {
  buildGoogleMapsUrl,
  isValidCoordinatePair,
} from '@/features/issues/utils/campus-map';

const PRIORITIES = [
  { value: 'LOW', label: 'Low', hint: 'Minor inconvenience' },
  { value: 'MEDIUM', label: 'Medium', hint: 'Standard disruption' },
  { value: 'HIGH', label: 'High', hint: 'Major impact' },
  { value: 'CRITICAL', label: 'Critical', hint: 'Urgent / safety hazard' },
];

interface CreateIssueLocationStepProps {
  location: string;
  setLocation: (val: string) => void;
  latitude: string;
  setLatitude: (val: string) => void;
  longitude: string;
  setLongitude: (val: string) => void;
  priority: string;
  setPriority: (val: string) => void;
  useCurrentLocation: () => void;
  isLocating: boolean;
}

export function CreateIssueLocationStep({
  location,
  setLocation,
  latitude,
  setLatitude,
  longitude,
  setLongitude,
  priority,
  setPriority,
  useCurrentLocation,
  isLocating,
}: CreateIssueLocationStepProps) {
  const { buildings: campusBuildings } = useCampusAssets();

  const handleSelectBuilding = (building: string) => {
    const trimmed = location.trim();
    if (!trimmed) {
      setLocation(`${building}, `);
      return;
    }

    const matchedPrefix = campusBuildings.find((b) =>
      trimmed.toLowerCase().startsWith(b.toLowerCase())
    );
    if (matchedPrefix) {
      const rest = trimmed.slice(matchedPrefix.length).replace(/^[,\s-]+/, '');
      setLocation(rest ? `${building}, ${rest}` : `${building}, `);
      return;
    }

    setLocation(`${building}, ${trimmed}`);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="issue-location-input" className="text-[13px] font-medium">
            Building &amp; Exact Location
          </Label>
          <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
            <Building2 className="h-3 w-3" />
            Pick a campus zone or type below
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick campus buildings">
          {campusBuildings.map((building) => {
            const isSelected = location.toLowerCase().startsWith(building.toLowerCase());
            return (
              <button
                key={building}
                type="button"
                onClick={() => handleSelectBuilding(building)}
                className={cn(
                  'touch-target rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors',
                  isSelected
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-secondary/35 text-muted-foreground hover:border-border hover:bg-secondary/70 hover:text-foreground'
                )}
              >
                {building}
              </button>
            );
          })}
        </div>

        <Input
          id="issue-location-input"
          placeholder="e.g. Science Building, 2nd Floor, Lab 204"
          className="h-10"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label className="text-[13px] font-medium">Urgency / Priority</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Issue priority">
          {PRIORITIES.map((p) => {
            const selected = priority === p.value;
            return (
              <button
                key={p.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setPriority(p.value)}
                className={cn(
                  'rounded-lg border px-3 py-2.5 text-left transition-colors',
                  selected
                    ? 'border-primary bg-primary/[0.06] text-foreground ring-1 ring-primary/30'
                    : 'border-border bg-card text-muted-foreground hover:bg-secondary/40 hover:text-foreground'
                )}
              >
                <p className={cn('text-[13px] font-semibold', selected && 'text-primary')}>
                  {p.label}
                </p>
                <p className="mt-0.5 text-[12px] text-muted-foreground">{p.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3.5 rounded-lg border border-border bg-secondary/15 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Label className="flex items-center gap-1.5 text-[13px] font-medium">
              <MapPinned className="h-4 w-4 text-primary" /> Optional GPS Coordinates
            </Label>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Useful for outdoor walkways, streetlights, or perimeter gates.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 text-[12px]"
            onClick={useCurrentLocation}
            disabled={isLocating}
          >
            {isLocating ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Navigation className="mr-1.5 h-3.5 w-3.5" />
            )}
            Use Current Location
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="issue-latitude" className="text-[12px] text-muted-foreground">
              Latitude
            </Label>
            <Input
              id="issue-latitude"
              inputMode="decimal"
              placeholder="e.g. 9.030127"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="issue-longitude" className="text-[12px] text-muted-foreground">
              Longitude
            </Label>
            <Input
              id="issue-longitude"
              inputMode="decimal"
              placeholder="e.g. 38.765214"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="h-9"
            />
          </div>
        </div>

        <CampusMapPicker
          latitude={latitude}
          longitude={longitude}
          onSelectCoordinates={({ latitude: nextLat, longitude: nextLng, landmarkLabel }) => {
            setLatitude(nextLat);
            setLongitude(nextLng);
            if (landmarkLabel && !location.trim()) {
              setLocation(`${landmarkLabel}, `);
            }
          }}
          onClear={() => {
            setLatitude('');
            setLongitude('');
          }}
        />

        {isValidCoordinatePair(latitude, longitude) && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-primary/20 bg-primary/[0.04] px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground tabular-nums">
              <MapPinned className="h-3.5 w-3.5 text-primary" />
              Pin set at {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}
            </span>
            <a
              href={buildGoogleMapsUrl(latitude, longitude)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
            >
              Open map <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
