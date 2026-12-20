'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Images,
  Link2,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { deleteStudioMedia, uploadStudioPhoto } from '../client-api';

interface StudioPhotoFieldProps {
  idPrefix: string;
  label?: string;
  aspectHint?: string;
  imageUrl: string;
  imagePublicId?: string | null;
  imageAlt?: string;
  onChange: (next: {
    imageUrl: string;
    imagePublicId: string | null;
    imageAlt?: string;
  }) => void;
  showAltInput?: boolean;
}

const RECENT_UPLOADS_KEY = 'amu-union-recent-uploads';

interface RecentUploadItem {
  url: string;
  publicId: string | null;
  label: string;
}

function readRecentUploads(): RecentUploadItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_UPLOADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is RecentUploadItem =>
            Boolean(item && typeof item.url === 'string' && item.url.startsWith('https://'))
        )
      : [];
  } catch {
    return [];
  }
}

function recordRecentUpload(url: string, publicId: string | null, fileName: string) {
  if (typeof window === 'undefined' || !url.startsWith('https://')) return;
  try {
    const existing = readRecentUploads().filter((item) => item.url !== url);
    const next: RecentUploadItem[] = [
      { url, publicId, label: fileName.replace(/\.[^.]+$/, '') || 'Uploaded Photo' },
      ...existing,
    ].slice(0, 16);
    window.localStorage.setItem(RECENT_UPLOADS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

const CAMPUS_MEDIA_PRESETS = [
  {
    url: '/images/union/about-courtyard.jpg',
    label: 'Main Campus Courtyard',
    tag: 'Hero',
  },
  {
    url: '/images/union/about-hero.jpg',
    label: 'Union Assembly Hall',
    tag: 'About',
  },
  {
    url: '/images/union/about-courtyard.jpg',
    label: 'Campus Collaboration',
    tag: 'Community',
  },
  {
    url: '/images/union/news-library.jpg',
    label: 'Library Plaza',
    tag: 'News',
  },
  {
    url: '/images/union/acad-cs.jpg',
    label: 'Computing & Innovation Lab',
    tag: 'Tech',
  },
  {
    url: '/images/union/acad-engineering.jpg',
    label: 'Engineering & Robotics',
    tag: 'Tech',
  },
  {
    url: '/images/union/clubs-hero.jpg',
    label: 'Student Clubs Fair',
    tag: 'Clubs',
  },
  {
    url: '/images/union/clubs-debate.jpg',
    label: 'Debate & Civic Forum',
    tag: 'Academic',
  },
  {
    url: '/images/union/clubs-cultural-cover.jpg',
    label: 'Cultural Heritage Ensemble',
    tag: 'Culture',
  },
  {
    url: '/images/union/clubs-athletics-cover.jpg',
    label: 'Campus Athletics Field',
    tag: 'Sports',
  },
  {
    url: '/images/union/activities-featured-festival.jpg',
    label: 'Annual Campus Festival',
    tag: 'Events',
  },
  {
    url: '/images/union/representation-assembly.jpg',
    label: 'Student Senate Portrait',
    tag: 'Leadership',
  },
] as const;

export function StudioPhotoField({
  idPrefix,
  label = 'Section / Cover Photo',
  aspectHint = '16:9 Recommended',
  imageUrl,
  imagePublicId,
  imageAlt = '',
  onChange,
  showAltInput = true,
}: StudioPhotoFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sessionUploadsRef = useRef<Set<string>>(new Set());
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [recentUploads, setRecentUploads] = useState<RecentUploadItem[]>(() => readRecentUploads());

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a valid image file (JPG, PNG, or WEBP).');
      return;
    }
    setUploadError(null);
    const previewUrl = URL.createObjectURL(file);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return previewUrl;
    });
    setIsUploading(true);
    try {
      const uploaded = await uploadStudioPhoto(file);
      if (imagePublicId && sessionUploadsRef.current.has(imagePublicId) && imagePublicId !== uploaded.publicId) {
        sessionUploadsRef.current.delete(imagePublicId);
        void deleteStudioMedia({ publicId: imagePublicId });
      }
      if (uploaded.publicId) {
        sessionUploadsRef.current.add(uploaded.publicId);
      }
      recordRecentUpload(uploaded.url, uploaded.publicId, file.name);
      setRecentUploads(readRecentUploads());
      onChange({
        imageUrl: uploaded.url,
        imagePublicId: uploaded.publicId,
        imageAlt,
      });
      setLocalPreview(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo');
      setLocalPreview(null);
    } finally {
      setIsUploading(false);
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

  const displaySrc = localPreview || imageUrl;
  const isPortrait = aspectHint.toLowerCase().includes('4:5') || aspectHint.toLowerCase().includes('portrait');

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={`${idPrefix}-url`} className="text-sm font-semibold text-foreground">
            {label}
          </Label>
          <span className="rounded-md bg-card px-2 py-0.5 text-[12px] font-medium text-muted-foreground border border-border">
            {aspectHint}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setGalleryOpen((p) => !p)}
          >
            <Images className="mr-1 h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {galleryOpen ? 'Hide Campus Library' : 'Campus Library'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setUrlOpen((p) => !p)}
          >
            <Link2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            {urlOpen ? 'Hide URL' : 'Paste URL'}
          </Button>
        </div>
      </div>

      {/* Interactive Drag-and-Drop Media Zone */}
      <input
        ref={fileInputRef}
        id={`${idPrefix}-file`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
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
          'group relative overflow-hidden rounded-lg border-2 border-dashed transition-all',
          isDragging
            ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
            : displaySrc
              ? 'border-border bg-background'
              : 'border-border/80 bg-card hover:border-primary/50'
        )}
      >
        {displaySrc ? (
          <div className="relative">
            <img
              src={displaySrc}
              alt={imageAlt || label}
              className={cn(
                'w-full object-cover transition-transform duration-300',
                isPortrait ? 'mx-auto h-56 max-w-xs rounded-md my-2' : 'h-48'
              )}
            />

            {/* Uploading Overlay */}
            {isUploading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 backdrop-blur-xs">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
                <span className="text-xs font-medium text-foreground">
                  Uploading high-res image to Cloudinary...
                </span>
              </div>
            )}

            {/* Hover / Focus Action Bar */}
            {!isUploading && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card/95 px-3 py-2">
                <span className="truncate text-[12px] text-muted-foreground max-w-[220px] sm:max-w-xs">
                  {imageUrl.startsWith('https://') ? 'Cloudinary CDN' : 'Campus Asset'} ·{' '}
                  <span className="font-mono">{imageUrl.split('/').pop()}</span>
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
                    <ImagePlus className="mr-1.5 h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Replace Photo
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                    onClick={() => {
                      if (imagePublicId && sessionUploadsRef.current.has(imagePublicId)) {
                        sessionUploadsRef.current.delete(imagePublicId);
                        void deleteStudioMedia({ publicId: imagePublicId });
                      }
                      onChange({ imageUrl: '', imagePublicId: null, imageAlt });
                    }}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Clear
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
            className="flex w-full flex-col items-center justify-center gap-2 px-4 py-8 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {isUploading ? 'Uploading photo...' : 'Drop an image here, or click to browse'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                JPG, PNG, or WEBP · Recommended {aspectHint}
              </p>
            </div>
          </button>
        )}
      </div>

      {/* Built-in Campus Media Library Picker */}
      {galleryOpen && (
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Choose from Campus Media Library
            </span>
            <button
              type="button"
              onClick={() => setGalleryOpen(false)}
              aria-label="Close media library"
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {recentUploads.length > 0 && (
            <div className="mb-3 border-b border-border pb-3">
              <span className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-primary">
                Recent Studio Uploads ({recentUploads.length})
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {recentUploads.map((item) => {
                  const isSelected = imageUrl === item.url;
                  return (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => {
                        onChange({
                          imageUrl: item.url,
                          imagePublicId: item.publicId,
                          imageAlt: imageAlt || item.label,
                        });
                        setGalleryOpen(false);
                      }}
                      className={cn(
                        'group relative overflow-hidden rounded-md border text-left transition-all cursor-pointer',
                        isSelected
                          ? 'border-primary ring-2 ring-primary/30'
                          : 'border-border hover:border-primary/60'
                      )}
                    >
                      <img
                        src={item.url}
                        alt={item.label}
                        className="h-16 w-full object-cover transition-transform group-hover:scale-105"
                      />
                      <span className="block truncate bg-background px-1.5 py-1 text-[12px] font-medium text-foreground">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {CAMPUS_MEDIA_PRESETS.map((preset) => {
              const isSelected = imageUrl === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => {
                    onChange({
                      imageUrl: preset.url,
                      imagePublicId: null,
                      imageAlt: imageAlt || preset.label,
                    });
                    setGalleryOpen(false);
                  }}
                  className={cn(
                    'group relative overflow-hidden rounded-md border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'border-primary ring-2 ring-primary/30'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="h-16 w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  {isSelected && (
                    <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                  <div className="bg-card px-2 py-1">
                    <p className="truncate text-[12px] font-medium text-foreground">
                      {preset.label}
                    </p>
                    <p className="text-[12px] text-muted-foreground">{preset.tag}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {uploadError}
        </p>
      )}

      {/* Alt Text + Direct URL Inputs */}
      <div className={cn('grid grid-cols-1 gap-2.5', showAltInput && urlOpen ? 'sm:grid-cols-2' : '')}>
        {urlOpen && (
          <div>
            <Label htmlFor={`${idPrefix}-url`} className="text-xs text-muted-foreground">
              Image URL (/images/... or Cloudinary HTTPS)
            </Label>
            <Input
              id={`${idPrefix}-url`}
              value={imageUrl}
              onChange={(e) =>
                onChange({
                  imageUrl: e.target.value,
                  imagePublicId: imagePublicId ?? null,
                  imageAlt,
                })
              }
              placeholder="/images/union/about-hero.jpg"
              className="mt-1 h-8 text-xs font-mono"
            />
          </div>
        )}
        {!urlOpen && (
          <input
            id={`${idPrefix}-url`}
            type="hidden"
            value={imageUrl}
            readOnly
          />
        )}
        {showAltInput && (
          <div>
            <Label htmlFor={`${idPrefix}-alt`} className="text-xs text-muted-foreground">
              Photo Description (Alt Text for Accessibility)
            </Label>
            <Input
              id={`${idPrefix}-alt`}
              value={imageAlt}
              onChange={(e) =>
                onChange({
                  imageUrl,
                  imagePublicId: imagePublicId ?? null,
                  imageAlt: e.target.value,
                })
              }
              placeholder="Describe what is shown in the photo"
              className="mt-1 h-8 text-xs"
            />
          </div>
        )}
      </div>
    </div>
  );
}
