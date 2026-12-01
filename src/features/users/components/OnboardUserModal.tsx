'use client';

import { useEffect, useState } from 'react';
import { Copy, KeyRound, Loader2, UserPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface OnboardUserPayload {
  name: string;
  email: string;
  password: string;
  role: 'STUDENT' | 'STAFF' | 'ADMIN';
  departmentId: string | null;
  isManager: boolean;
  specialty: string | null;
}

interface OnboardUserModalProps {
  open: boolean;
  departments: Array<{ id: string; name: string }>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (payload: OnboardUserPayload) => void | Promise<unknown>;
}

function generateStrongPassword(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export function OnboardUserModal({
  open,
  departments,
  isSubmitting = false,
  errorMessage = null,
  onClose,
  onSubmit,
}: OnboardUserModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(() => generateStrongPassword());
  const [role, setRole] = useState<'STUDENT' | 'STAFF' | 'ADMIN'>('STAFF');
  const [departmentId, setDepartmentId] = useState('');
  const [isManager, setIsManager] = useState(false);
  const [specialty, setSpecialty] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName('');
    setEmail('');
    setPassword(generateStrongPassword());
    setRole('STAFF');
    setDepartmentId('');
    setIsManager(false);
    setSpecialty('');
    setCopied(false);
  }, [open]);

  if (!open) return null;

  const handleCopyCredentials = async () => {
    const text = `Smart Campus Account\nName: ${name || '(Pending)'}\nEmail: ${email || '(Pending)'}\nTemporary Password: ${password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({
      name: name.trim(),
      email: email.trim(),
      password,
      role,
      departmentId: role === 'STAFF' && departmentId ? departmentId : null,
      isManager: role === 'STAFF' ? isManager : false,
      specialty: role === 'STAFF' && specialty.trim() ? specialty.trim() : null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboard-user-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary dark:bg-primary/15 dark:text-[#7FE0C7]">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2 id="onboard-user-title" className="text-[15px] font-semibold text-foreground">
                Onboard Staff or Platform User
              </h2>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                Provision credentials, department assignment, manager authority, and specialty immediately.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-[12.5px] font-medium text-destructive"
            >
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="onboard-name" className="text-[12.5px]">
                Full Name
              </Label>
              <Input
                id="onboard-name"
                placeholder="e.g. Dawit Tadesse"
                value={name}
                required
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="onboard-email" className="text-[12.5px]">
                University Email
              </Label>
              <Input
                id="onboard-email"
                type="email"
                placeholder="dawit@campus.edu"
                value={email}
                required
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="onboard-password" className="text-[12.5px]">
                Initial Password
              </Label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPassword(generateStrongPassword())}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  <KeyRound className="h-3 w-3" />
                  Generate
                </button>
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  <Copy className="h-3 w-3" />
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <Input
              id="onboard-password"
              value={password}
              minLength={8}
              required
              onChange={(e) => setPassword(e.target.value)}
              className="font-mono text-[12.5px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="onboard-role" className="text-[12.5px]">
                Account Role
              </Label>
              <select
                id="onboard-role"
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as 'STUDENT' | 'STAFF' | 'ADMIN';
                  setRole(nextRole);
                  if (nextRole !== 'STAFF') setIsManager(false);
                }}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary"
              >
                <option value="STAFF">Staff / Technician</option>
                <option value="STUDENT">Student</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>

            {role === 'STAFF' && (
              <div className="space-y-1.5">
                <Label htmlFor="onboard-dept" className="text-[12.5px]">
                  Assigned Department
                </Label>
                <select
                  id="onboard-dept"
                  value={departmentId}
                  required
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary"
                >
                  <option value="">Select department...</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {role === 'STAFF' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onboard-specialty" className="text-[12.5px]">
                  Trade Specialty (Optional)
                </Label>
                <Input
                  id="onboard-specialty"
                  placeholder="e.g. High Voltage / HVAC"
                  maxLength={80}
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={isManager}
                    onChange={(e) => setIsManager(e.target.checked)}
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                  <span>Department Manager privileges</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UserPlus className="h-3.5 w-3.5" />
              )}
              Create Account
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
