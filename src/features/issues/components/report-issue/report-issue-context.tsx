import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { MapPinned, ExternalLink, Navigation, Loader2 } from 'lucide-react';
import { PRIORITIES } from './constants';
import { useState } from 'react';

type ReportIssueContextProps = {
  location: string;
  setLocation: (val: string) => void;
  latitude: string;
  setLatitude: (val: string) => void;
  longitude: string;
  setLongitude: (val: string) => void;
  priority: string;
  setPriority: (val: string) => void;
};

export function ReportIssueContext({
  location,
  setLocation,
  latitude,
  setLatitude,
  longitude,
  setLongitude,
  priority,
  setPriority,
}: ReportIssueContextProps) {
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');

  const getLocation = () => {
    setIsGettingLocation(true);
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError('Your browser does not support location capture. You can enter coordinates manually.');
      setIsGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setIsGettingLocation(false);
      },
      () => {
        setLocationError('Could not access your location. Please allow location access or enter the pin manually.');
        setIsGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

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
            {locationError && <p className="text-[11px] text-destructive mt-1">{locationError}</p>}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={getLocation}
            disabled={isGettingLocation}
            className="shrink-0 h-8 text-[11px]"
          >
            {isGettingLocation ? (
              <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
            ) : (
              <Navigation className="w-3 h-3 mr-1.5" />
            )}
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
