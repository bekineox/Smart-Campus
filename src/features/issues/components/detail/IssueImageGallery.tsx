import { CheckCircle2, Image as ImageIcon, Loader2, Upload, Video } from 'lucide-react';
import type { IssueDetailData, EvidenceMedia, IssueDetailPermissions } from './types';

function EvidenceCard({
  media,
  index,
}: {
  media: EvidenceMedia;
  index: number;
}) {
  return (
    <figure className="overflow-hidden rounded-md border border-border bg-secondary/15">
      <div className="flex aspect-video items-center justify-center bg-black/5">
        {media.type === 'video' ? (
          <video src={media.url} controls className="h-full w-full object-contain" />
        ) : (
          <img
            src={media.url}
            alt={`Reported evidence photo ${index + 1}`}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <figcaption className="flex items-center justify-between px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          {media.type === 'video' ? (
            <Video className="h-3.5 w-3.5" />
          ) : (
            <ImageIcon className="h-3.5 w-3.5" />
          )}
          {media.type === 'video' ? `Video ${index + 1}` : `Before · Photo ${index + 1}`}
        </span>
      </figcaption>
    </figure>
  );
}

interface IssueImageGalleryProps {
  issue: Pick<IssueDetailData, 'images' | 'afterImageUrl' | 'status'>;
  permissions: Pick<IssueDetailPermissions, 'canUploadAfterPhoto'>;
  isUploadingAfterPhoto?: boolean;
  uploadAfterPhotoError?: string | null;
  onUploadAfterPhoto?: (file: File) => void;
}

export function IssueImageGallery({
  issue,
  permissions,
  isUploadingAfterPhoto = false,
  uploadAfterPhotoError = null,
  onUploadAfterPhoto,
}: IssueImageGalleryProps) {
  const evidence: EvidenceMedia[] =
    issue.images?.map((img) => ({ url: img.secure_url, type: 'image' as const })) ?? [];

  const canUpload =
    !issue.afterImageUrl &&
    issue.status !== 'RESOLVED' &&
    issue.status !== 'REJECTED' &&
    permissions.canUploadAfterPhoto;

  // Hide the entire media section when there is nothing to view or upload.
  if (evidence.length === 0 && !issue.afterImageUrl && !canUpload) {
    return null;
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold text-foreground">
          Photos &amp; Evidence
        </h2>
        {issue.afterImageUrl && (
          <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Completion proof attached
          </span>
        )}
      </div>

      {uploadAfterPhotoError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-[12px] font-medium text-destructive"
        >
          {uploadAfterPhotoError}
        </div>
      )}

      {(evidence.length > 0 || issue.afterImageUrl) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {evidence.map((media, index) => (
            <EvidenceCard key={`${media.url}-${index}`} media={media} index={index} />
          ))}

          {issue.afterImageUrl && (
            <figure className="overflow-hidden rounded-md border border-border bg-secondary/15">
              <div className="flex aspect-video items-center justify-center bg-black/5">
                <img
                  src={issue.afterImageUrl}
                  alt="Completion proof photo"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="flex items-center justify-between px-3 py-1.5 text-[11px] font-medium text-emerald-700">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  After · Completion Proof
                </span>
              </figcaption>
            </figure>
          )}
        </div>
      )}

      {canUpload && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-border bg-secondary/20 px-4 py-3">
          <div>
            <p className="text-[12.5px] font-medium text-foreground">
              Completion Proof Photo
            </p>
            <p className="text-[11.5px] text-muted-foreground">
              Required before moving this ticket to Verification.
            </p>
          </div>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:border-primary/40 hover:text-primary focus-within:ring-2 focus-within:ring-ring">
            {isUploadingAfterPhoto ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {isUploadingAfterPhoto ? 'Uploading...' : 'Upload Photo'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={isUploadingAfterPhoto}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file && onUploadAfterPhoto) {
                  onUploadAfterPhoto(file);
                }
                event.currentTarget.value = '';
              }}
            />
          </label>
        </div>
      )}
    </section>
  );
}
