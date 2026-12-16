import React from 'react';

export interface SettingsCardProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
}

export const SettingsCard = ({
  title,
  description,
  children,
  footer,
  onSubmit,
}: SettingsCardProps) => (
  <form
    onSubmit={onSubmit}
    className="border border-border/60 rounded-lg overflow-hidden shadow-[inset_0_1px_0_var(--specular-edge)] bg-card mb-8"
  >
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h3>

        {description && (
          <p className="text-[14px] text-muted-foreground mt-1">
            {description}
          </p>
        )}
      </div>

      {children}
    </div>

    {footer && (
      <div className="px-6 md:px-8 py-3 bg-secondary/30 border-t border-border/60 flex items-center justify-between gap-4">
        <p className="text-[13px] text-muted-foreground">
          Please use 32 characters at maximum.
        </p>

        {footer}
      </div>
    )}
  </form>
);
