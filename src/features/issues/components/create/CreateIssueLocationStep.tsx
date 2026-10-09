import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MapPinned, Navigation, ExternalLink, Loader2 } from 'lucide-react';

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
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
  location, setLocation,
  latitude, setLatitude,
  longitude, setLongitude,
  priority, setPriority,
  useCurrentLocation, isLocating
}: CreateIssueLocationStepProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label className="text-[13px] font-medium">Location</Label>
        <Input
          placeholder="e.g. Dorm A, Block B, Room 203"
          className="h-10"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          required
        />
      </div>

      <div className="rounded-xl border border-border bg-secondary/10 p-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Label className="text-[13px] font-medium flex items-center gap-2">
              <MapPinned className="w-4 h-4 text-primary" /> Optional Map Pin
            </Label>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Add a GPS pin so staff can locate outdoor, road, security, or building-zone issues faster.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-9 shrink-0 text-[12px]"
            onClick={useCurrentLocation}
            disabled={isLocating}
          >
            {isLocating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Navigation className="mr-1.5 h-3.5 w-3.5" />}
            Use My Location
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">Latitude</Label>
            <Input
              inputMode="decimal"
              placeholder="e.g. 9.030127"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">Longitude</Label>
            <Input
              inputMode="decimal"
              placeholder="e.g. 38.765214"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="h-9"
            />
          </div>
        </div>

        {latitude && longitude && !Number.isNaN(Number(latitude)) && !Number.isNaN(Number(longitude)) && (
          <div className="relative overflow-hidden rounded-lg border border-primary/20 bg-[linear-gradient(135deg,rgba(27,79,216,0.12)_25%,transparent_25%),linear-gradient(225deg,rgba(27,79,216,0.12)_25%,transparent_25%),linear-gradient(45deg,rgba(27,79,216,0.12)_25%,transparent_25%),linear-gradient(315deg,rgba(27,79,216,0.12)_25%,#fff_25%)] bg-[length:24px_24px] p-4">
            <div className="flex items-center justify-between gap-3 rounded-lg bg-background/90 p-3 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <MapPinned className="h-4 w-4 text-primary" /> Pin set at {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}
              </div>
              <a
                href={`https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
              >
                Open map <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label className="text-[13px] font-medium">Priority</Label>
        <select
          className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
