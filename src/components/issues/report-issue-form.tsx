'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { CreateIssueSchema } from '@/shared';
import {
  MAX_IMAGE_COUNT,
  validateImageCount,
  validateImageFileResult,
} from '@/lib/upload-validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const CATEGORIES = [
  'DORMITORY',
  'WATER',
  'ELECTRICITY',
  'CLASSROOM',
  'CAFETERIA',
  'ENVIRONMENT',
  'SECURITY',
] as const;

export type ReportIssueFormProps = {
  onSuccess?: (issue: { id: string; [key: string]: unknown }) => void;
};

/**
 * Self-contained "report an issue" form.
 *
 * Performs the same client-side pre-validation the server enforces
 * (image type/size/count) so students get immediate feedback, then posts
 * a multipart payload to `/api/issues`.
 */
export function ReportIssueForm({ onSuccess }: ReportIssueFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('DORMITORY');
  const [location, setLocation] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImagesChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const selected = Array.from(event.target.files ?? []);

    const countCheck = validateImageCount(selected);
    if (!countCheck.valid) {
      setError(countCheck.error ?? `Too many images. Max: ${MAX_IMAGE_COUNT}`);
      event.target.value = '';
      return;
    }

    for (const file of selected) {
      const fileCheck = validateImageFileResult(file);
      if (!fileCheck.valid) {
        setError(fileCheck.error ?? 'Invalid image file');
        event.target.value = '';
        return;
      }
    }

    setImages(selected);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const parsed = CreateIssueSchema.safeParse({ title, description, category, location });
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      return;
    }

    setIsPending(true);
    try {
      const formData = new FormData();
      formData.set('title', parsed.data.title);
      formData.set('description', parsed.data.description);
      formData.set('category', parsed.data.category);
      formData.set('location', parsed.data.location);
      if (parsed.data.priority) formData.set('priority', parsed.data.priority);
      for (let i = 0, len = images.length; i < len; i++) {
        formData.append('images', images[i]);
      }

      const response = await fetch('/api/issues', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to submit the report');
      }

      const issue = await response.json();
      setTitle('');
      setDescription('');
      setLocation('');
      setImages([]);
      onSuccess?.(issue);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit the report');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-[13px] font-medium text-destructive"
        >
          {error}
        </div>
      )}

      <div className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
        <div className="space-y-2">
          <Label htmlFor="issue-title" className="text-[14px] font-semibold text-foreground">
            Issue Title <span className="text-destructive">*</span>
          </Label>
          <p className="text-[12px] text-muted-foreground">Provide a short, descriptive summary of the problem.</p>
          <Input
            id="issue-title"
            placeholder="e.g., Leaking pipe in the main hallway"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="mt-1.5"
            disabled={isPending}
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="issue-category" className="text-[14px] font-semibold text-foreground">
              Category <span className="text-destructive">*</span>
            </Label>
            <p className="text-[12px] text-muted-foreground">Select the type of issue.</p>
            <select
              id="issue-category"
              className="mt-1.5 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isPending}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0) + c.slice(1).toLowerCase().replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="issue-location" className="text-[14px] font-semibold text-foreground">
              Location <span className="text-destructive">*</span>
            </Label>
            <p className="text-[12px] text-muted-foreground">Where did this happen?</p>
            <Input
              id="issue-location"
              placeholder="e.g. Block B, Room 204"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              className="mt-1.5"
              disabled={isPending}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="issue-description" className="text-[14px] font-semibold text-foreground">
            Description <span className="text-destructive">*</span>
          </Label>
          <p className="text-[12px] text-muted-foreground">Provide enough detail for staff to understand the problem fully.</p>
          <textarea
            id="issue-description"
            className="mt-1.5 min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Describe what happened, the current state, and since when it occurred..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            disabled={isPending}
          />
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground">Evidence & Photos</h3>
          <p className="text-[12px] text-muted-foreground mt-1">
            Help staff diagnose the issue quickly. You can upload up to {MAX_IMAGE_COUNT} images.
          </p>
        </div>
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="hidden"
            onChange={handleImagesChange}
            aria-label="Issue images"
            disabled={isPending}
          />
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="h-9 shrink-0 shadow-sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isPending || images.length >= MAX_IMAGE_COUNT}
            >
              <ImagePlus className="mr-2 h-4 w-4" /> Upload Photos
            </Button>
            <span className="text-[13px] font-medium text-muted-foreground">
              {images.length} of {MAX_IMAGE_COUNT} selected
            </span>
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {images.map((img, i) => (
                <div key={i} className="group relative aspect-square overflow-hidden rounded-md border border-border bg-secondary/50">
                  <img
                    src={URL.createObjectURL(img)}
                    alt={`Preview ${i + 1}`}
                    className="h-full w-full object-cover transition-opacity group-hover:opacity-75"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const newImages = [...images];
                      newImages.splice(i, 1);
                      setImages(newImages);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/70 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2" aria-label={`Remove image ${i + 1}`} title="Remove image"
                    disabled={isPending}
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button
          type="submit"
          className="h-10 w-full sm:w-auto px-8 shadow-sm"
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
            </>
          ) : (
            'Submit Report'
          )}
        </Button>
      </div>
    </form>
  );
}
