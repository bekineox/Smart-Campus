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
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-[13px] font-medium text-destructive"
        >
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="issue-title" className="text-[13px] font-medium">
          Title
        </Label>
        <Input
          id="issue-title"
          placeholder="Short summary of the problem"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="issue-description" className="text-[13px] font-medium">
          Description
        </Label>
        <textarea
          id="issue-description"
          className="min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          placeholder="Describe what happened, where, and since when"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="issue-category" className="text-[13px] font-medium">
            Category
          </Label>
          <select
            id="issue-category"
            className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0) + c.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="issue-location" className="text-[13px] font-medium">
            Location
          </Label>
          <Input
            id="issue-location"
            placeholder="e.g. Block B, Room 204"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={handleImagesChange}
          aria-label="Issue images"
        />
        <Button
          type="button"
          variant="outline"
          className="h-10"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="mr-2 h-4 w-4" /> Upload photos ({images.length}/{MAX_IMAGE_COUNT})
        </Button>
      </div>

      <Button
        type="submit"
        className="h-10 w-full rounded-lg text-[14px] font-semibold"
        disabled={isPending}
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
          </>
        ) : (
          'Submit report'
        )}
      </Button>
    </form>
  );
}
