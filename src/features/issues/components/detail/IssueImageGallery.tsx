import { CheckCircle2, Image as ImageIcon, Loader2, Upload, Video } from 'lucide-react';
import type { IssueDetailData, EvidenceMedia, IssueDetailPermissions } from './types';

function EvidenceCard({ media, index }: { media: EvidenceMedia; index: number }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-secondary/15">
      <div className="flex aspect-video items-center justify-center bg-black/5">
        {media.type === 'video' ? (
          <video src={media.url} controls className="h-full w-full object-contain" />
        ) : (
          <img
            src={media.url}
            alt={`Before evidence photo ${index + 1}`}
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
          {media.type === 'video' ? `Video ${index + 1}` : `Photo ${index + 1}`}
        </span>
        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Before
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

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[14px] font-semibold text-foreground">
            Before &amp; After Evidence
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Compare the student&apos;s initial report evidence with department completion proof.
          </p>
        </div>
        {issue.afterImageUrl && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Completion proof verified
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Before: Reported Evidence */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Before (Reported)
            </span>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {evidence.length} file{evidence.length === 1 ? '' : 's'}
            </span>
          </div>

          {evidence.length > 0 ? (
            <div className="grid gap-3">
              {evidence.map((media, index) => (
                <EvidenceCard key={`${media.url}-${index}`} media={media} index={index} />
              ))}
            </div>
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center rounded-lg border border-dashed border-border bg-secondary/25 px-4 text-center">
              <ImageIcon className="mb-1.5 h-5 w-5 text-muted-foreground/70" />
              <p className="text-[12px] font-medium text-muted-foreground">
                No initial photo attached
              </p>
            </div>
          )}
        </div>

        {/* After: Completion Proof */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              After (Completion Proof)
            </span>
            {canUpload && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-primary/25 bg-primary/5 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/10 focus-within:ring-2 focus-within:ring-ring">
                {isUploadingAfterPhoto ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Upload className="h-3 w-3" />
                )}
                {isUploadingAfterPhoto ? 'Uploading...' : 'Upload Proof'}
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

          {issue.afterImageUrl ? (
            <figure className="overflow-hidden rounded-lg border border-emerald-500/30 bg-emerald-500/[0.03]">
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
                  Resolution photo
                </span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                  After
                </span>
              </figcaption>
            </figure>
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center rounded-lg border border-dashed border-border bg-secondary/25 px-4 text-center">
              <Upload className="mb-1.5 h-5 w-5 text-muted-foreground/70" />
              <p className="text-[12px] font-medium text-foreground">
                {canUpload ? 'Completion photo required before verification' : 'Awaiting completion photo'}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {canUpload
                  ? 'Upload an after-repair photo to submit for student verification.'
                  : 'Staff will attach resolution proof once work is completed.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
