'use client';

import { useState } from 'react';
import { Bell, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SettingsCard } from '@/features/users/components/profile/SettingsCard';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferences,
} from '@/shared';

interface NotificationPreferencesCardProps {
  initialPreferences?: Partial<NotificationPreferences> | null;
  isSaving: boolean;
  onSave: (prefs: NotificationPreferences) => void;
}

const PREFERENCE_OPTIONS: Array<{
  key: keyof NotificationPreferences;
  label: string;
  description: string;
}> = [
  {
    key: 'issueStatusUpdates',
    label: 'Issue Status & Triage Updates',
    description: 'Receive alerts when a report is assigned, in progress, or rejected.',
  },
  {
    key: 'commentAndMentionAlerts',
    label: 'Comments & @mention Alerts',
    description: 'Get notified when staff reply or someone mentions you in a thread.',
  },
  {
    key: 'buildingWatchAlerts',
    label: 'Saved Building & Outage Watch Alerts',
    description: 'Receive notifications about advisories and incidents in your pinned buildings.',
  },
  {
    key: 'verificationReminders',
    label: 'Fix Verification Reminders',
    description: 'Be prompted when maintenance marks your issue fixed and awaits your confirmation.',
  },
  {
    key: 'emailDigestAlerts',
    label: 'Email Alert Summaries',
    description: 'Opt in to email copies when critical updates or password alerts are sent.',
  },
];

export function NotificationPreferencesCard({
  initialPreferences,
  isSaving,
  onSave,
}: NotificationPreferencesCardProps) {
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => ({
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...(initialPreferences ?? {}),
  }));

  const handleToggle = (key: keyof NotificationPreferences) => {
    setPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <SettingsCard
        title="Notification Preferences"
        description="Choose which alerts appear in your notification inbox and reminders."
        onSubmit={(e) => {
          e.preventDefault();
          onSave(prefs);
        }}
        footer={
          <div className="flex w-full items-center justify-between gap-4">
            <p className="text-[12.5px] text-muted-foreground">
              Changes take effect immediately for future campus updates.
            </p>
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Preferences
            </Button>
          </div>
        }
      >
        <div className="divide-y divide-border/60">
          {PREFERENCE_OPTIONS.map((option) => {
            const enabled = prefs[option.key];
            return (
              <div
                key={option.key}
                className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Bell className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span className="text-[13.5px] font-semibold text-foreground">
                      {option.label}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-muted-foreground">{option.description}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={option.label}
                  onClick={() => handleToggle(option.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    enabled ? 'bg-primary' : 'bg-input'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-sm transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </SettingsCard>
    </div>
  );
}
