'use client';

import { useEffect, useState } from 'react';
import { Building2, Check, Loader2, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MAX_SAVED_CAMPUS_ZONES } from '@/shared';
import {
  CAMPUS_ZONE_PRESETS,
  dedupeSavedZones,
} from '@/features/issues/utils/building-watch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SavedCampusZonesPickerProps {
  savedZones: string[];
  availableZones?: string[];
  isSaving?: boolean;
  onChangeZones: (nextZones: string[]) => void;
  submitLabel?: string;
}

export function SavedCampusZonesPicker({
  savedZones,
  availableZones = CAMPUS_ZONE_PRESETS,
  isSaving = false,
  onChangeZones,
  submitLabel,
}: SavedCampusZonesPickerProps) {
  const [draftZones, setDraftZones] = useState<string[]>(() =>
    dedupeSavedZones(savedZones)
  );
  const [customZone, setCustomZone] = useState('');

  const normalizedSavedZones = dedupeSavedZones(savedZones);
  const savedZonesKey = normalizedSavedZones.join('\u0000');
  useEffect(() => {
    setDraftZones(savedZonesKey ? savedZonesKey.split('\u0000') : []);
  }, [savedZonesKey]);

  const effectiveZones = submitLabel ? draftZones : savedZones;
  const optionList = dedupeSavedZones(
    [...availableZones, ...CAMPUS_ZONE_PRESETS, ...effectiveZones],
    20
  );

  const commit = (next: string[]) => {
    const clean = dedupeSavedZones(next, MAX_SAVED_CAMPUS_ZONES);
    if (submitLabel) {
      setDraftZones(clean);
    } else {
      onChangeZones(clean);
    }
  };

  const toggleZone = (zone: string) => {
    const exists = effectiveZones.some(
      (z) => z.toLowerCase() === zone.toLowerCase()
    );
    if (exists) {
      commit(effectiveZones.filter((z) => z.toLowerCase() !== zone.toLowerCase()));
    } else if (effectiveZones.length < MAX_SAVED_CAMPUS_ZONES) {
      commit([...effectiveZones, zone]);
    }
  };

  const handleAddCustom = () => {
    const clean = customZone.trim();
    if (clean.length < 2 || effectiveZones.length >= MAX_SAVED_CAMPUS_ZONES) return;
    commit([...effectiveZones, clean]);
    setCustomZone('');
  };

  const atLimit = effectiveZones.length >= MAX_SAVED_CAMPUS_ZONES;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <span className="font-medium text-muted-foreground">
          Pinned {effectiveZones.length}/{MAX_SAVED_CAMPUS_ZONES} buildings
        </span>
        {effectiveZones.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {effectiveZones.map((zone) => (
              <span
                key={zone}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-primary"
              >
                <Building2 className="h-3 w-3" aria-hidden="true" />
                {zone}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => toggleZone(zone)}
                  aria-label={`Unpin ${zone}`}
                  className="ml-0.5 rounded-full p-0.5 hover:bg-primary/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label="Campus building presets"
      >
        {optionList.map((zone) => {
          const isSelected = effectiveZones.some(
            (z) => z.toLowerCase() === zone.toLowerCase()
          );
          return (
            <button
              key={zone}
              type="button"
              disabled={isSaving || (!isSelected && atLimit)}
              aria-pressed={isSelected}
              onClick={() => toggleZone(zone)}
              className={cn(
                'inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors disabled:opacity-45',
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
              )}
            >
              {isSelected ? (
                <Check className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Plus className="h-3 w-3" aria-hidden="true" />
              )}
              {zone}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 max-w-md">
        <Input
          value={customZone}
          onChange={(e) => setCustomZone(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustom();
            }
          }}
          disabled={isSaving || atLimit}
          maxLength={80}
          placeholder={
            atLimit
              ? 'Unpin a building to add another'
              : 'Or type custom building (e.g. Engineering Annex)'
          }
          className="h-8 text-[12.5px]"
          aria-label="Custom campus building name"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSaving || atLimit || customZone.trim().length < 2}
          onClick={handleAddCustom}
          className="h-8 shrink-0 text-[12px]"
        >
          Add
        </Button>
      </div>

      {submitLabel && (
        <div className="pt-1">
          <Button
            type="button"
            size="sm"
            disabled={isSaving}
            onClick={() => onChangeZones(effectiveZones)}
            className="gap-1.5"
          >
            {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {submitLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
