'use client';

import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { uploadStudioPhoto } from '../client-api';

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
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadStudioPhoto(file);
      onChange({
        imageUrl: uploaded.url,
        imagePublicId: uploaded.publicId,
        imageAlt,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={`${idPrefix}-url`} className="text-sm font-medium text-foreground">
          {label}
        </Label>
        <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {aspectHint}
        </span>
      </div>

      {imageUrl && (
        <div className="relative overflow-hidden rounded-md border border-border bg-background">
          <img
            src={imageUrl}
            alt={imageAlt || label}
            className="h-44 w-full object-cover"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          id={`${idPrefix}-file`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
              Uploading to Cloudinary...
            </>
          ) : (
            <>
              <ImagePlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Upload Replacement Photo
            </>
          )}
        </Button>

        {imageUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              onChange({ imageUrl: '', imagePublicId: null, imageAlt })
            }
          >
            <Trash2 className="mr-1 h-4 w-4 text-destructive" aria-hidden="true" />
            Clear Photo
          </Button>
        )}
      </div>

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {uploadError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
            placeholder="/images/union/hero-campus.jpg"
            className="mt-1 text-xs"
          />
        </div>
        {showAltInput && (
          <div>
            <Label htmlFor={`${idPrefix}-alt`} className="text-xs text-muted-foreground">
              Accessible Photo Description (Alt Text)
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
              className="mt-1 text-xs"
            />
          </div>
        )}
      </div>
    </div>
  );
}
