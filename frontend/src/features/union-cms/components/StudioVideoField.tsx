'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Film, Link2, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { uploadStudioVideo } from '../client-api';

const MAX_VIDEO_MB = 25;
const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024;

interface StudioVideoFieldProps {
  idPrefix: string;
  label?: string;
  videoUrl: string;
  videoPublicId?: string | null;
  posterUrl?: string;
  onChange: (next: { videoUrl: string; videoPublicId: string | null }) => void;
}

export function StudioVideoField({
  idPrefix,
  label = 'Hero Background Video (Optional)',
  videoUrl,
  videoPublicId = null,
  posterUrl,
  onChange,
}: StudioVideoFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [urlOpen, setUrlOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const processFile = async (file: File) => {
    if (file.type !== 'video/mp4' && file.type !== 'video/webm') {
      setUploadError('Please choose an MP4 or WebM video file.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setUploadError(
        `Video file must be ${MAX_VIDEO_MB}MB or smaller for direct Studio upload (or paste a Cloudinary URL).`
      );
      return;
    }
    setUploadError(null);
    const previewUrl = URL.createObjectURL(file);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return previewUrl;
    });
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadStudioVideo(file, (pct) => setUploadProgress(pct));
      onChange({
        videoUrl: uploaded.url,
        videoPublicId: uploaded.publicId,
      });
      setLocalPreview(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload hero video');
      setLocalPreview(null);
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const displaySrc = localPreview || videoUrl;

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/10 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={`${idPrefix}-url`} className="text-sm font-semibold text-foreground">
            {label}
          </Label>
          <span className="rounded-md border border-border bg-card px-2 py-0.5 text-[12px] font-medium text-muted-foreground">
            MP4 / WebM · Max {MAX_VIDEO_MB}MB
          </span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => setUrlOpen((p) => !p)}
        >
          <Link2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          {urlOpen ? 'Hide URL' : 'Paste Cloudinary URL'}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Uploads your original video cleanly to Cloudinary. The public Hero renders your Section Photo immediately on first load, then streams across 3 quality divisions (Medium, Normal, Original) selectable by visitors.
      </p>

      <input
        ref={fileInputRef}
        id={`${idPrefix}-file`}
        type="file"
        accept="video/mp4,video/webm"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'relative overflow-hidden rounded-lg border-2 border-dashed transition-all',
          isDragging
            ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
            : displaySrc
              ? 'border-border bg-background'
              : 'border-border/80 bg-card hover:border-primary/50'
        )}
      >
        {displaySrc ? (
          <div className="relative">
            <video
              key={displaySrc}
              src={displaySrc}
              poster={posterUrl}
              controls
              muted
              loop
              playsInline
              className="h-48 w-full bg-black object-cover"
            />
            {isUploading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 backdrop-blur-xs">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
                <span className="text-xs font-medium text-foreground">
                  Uploading hero video to Cloudinary
                  {uploadProgress !== null ? ` (${uploadProgress}%)` : '...'}
                </span>
                {uploadProgress !== null && (
                  <div className="h-1.5 w-44 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            )}
            {!isUploading && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card/95 px-3 py-2">
                <span className="truncate text-[12px] text-muted-foreground max-w-[220px] sm:max-w-xs">
                  {videoUrl.startsWith('https://') ? 'Cloudinary Video' : 'Video Asset'} ·{' '}
                  <span className="font-mono">{videoUrl.split('/').pop() || 'preview'}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Film className="mr-1.5 h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Replace Video
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                    onClick={() => onChange({ videoUrl: '', videoPublicId: null })}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Remove Video
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 px-4 py-7 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {isUploading ? 'Uploading hero video...' : 'Drop an MP4 or WebM video here, or click to browse'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Muted loop · Best at 1080p under {MAX_VIDEO_MB}MB
              </p>
            </div>
          </button>
        )}
      </div>

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {uploadError}
        </p>
      )}

      {urlOpen && (
        <div>
          <Label htmlFor={`${idPrefix}-url`} className="text-xs">
            Direct Cloudinary Video URL (https://...)
          </Label>
          <Input
            id={`${idPrefix}-url`}
            type="url"
            value={videoUrl}
            placeholder="https://res.cloudinary.com/.../video/upload/..."
            onChange={(e) =>
              onChange({
                videoUrl: e.target.value,
                videoPublicId:
                  e.target.value === videoUrl ? (videoPublicId ?? null) : null,
              })
            }
            className="mt-1 bg-background font-mono text-xs"
          />
        </div>
      )}
    </div>
  );
}
