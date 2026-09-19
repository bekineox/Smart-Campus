import { Image as ImageIcon, Upload, Video } from 'lucide-react';
import type { IssueDetailData, EvidenceMedia, IssueDetailPermissions } from './types';

function EvidenceCard({ media, index }: { media: EvidenceMedia; index: number }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-secondary/20">
      <div className="flex aspect-video items-center justify-center bg-black/5">
        {media.type === 'video' ? (
          <video src={media.url} controls className="h-full w-full object-contain" />
        ) : (
          <img
            src={media.url}
            alt={`Student evidence photo ${index + 1}`}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <figcaption className="flex items-center gap-2 px-3 py-2 text-[12px] font-semibold text-muted-foreground">
        {media.type === 'video' ? <Video className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
        {media.type === 'video' ? `Video ${index + 1}` : `Photo ${index + 1}`}
      </figcaption>
    </figure>
  );
}

interface IssueImageGalleryProps {
  issue: Pick<IssueDetailData, 'images' | 'afterImageUrl' | 'status'>;
  permissions: Pick<IssueDetailPermissions, 'canUploadAfterPhoto'>;
  isUploadingAfterPhoto?: boolean;
  onUploadAfterPhoto?: (file: File) => void;
}

export function IssueImageGallery({
  issue,
  permissions,
  isUploadingAfterPhoto = false,
  onUploadAfterPhoto,
}: IssueImageGalleryProps) {
  const evidence: EvidenceMedia[] =
    issue.images?.map((img) => ({ url: img.secure_url, type: 'image' as const })) ?? [];

  return (
    <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">Student Evidence</h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Uploaded photos and videos from the student report.
          </p>
        </div>
        {issue.afterImageUrl ? (
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            Completion photo uploaded
          </span>
        ) : null}
      </div>

      {evidence.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {evidence.map((media, index) => (
            <EvidenceCard key={`${media.url}-${index}`} media={media} index={index} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-10 text-center">
          <ImageIcon className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
          <p className="text-[13px] font-semibold text-foreground">No student evidence uploaded</p>
        </div>
      )}

      <div className="mt-5 border-t border-border pt-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-[13px] font-semibold text-foreground">Completion Photo</h3>
          {!issue.afterImageUrl && issue.status !== 'RESOLVED' && permissions.canUploadAfterPhoto ? (
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
              <Upload className="h-3.5 w-3.5" />
              {isUploadingAfterPhoto ? 'Uploading...' : 'Upload'}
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
          ) : null}
        </div>

        {issue.afterImageUrl ? (
          <div className="max-w-md overflow-hidden rounded-lg border border-border bg-secondary/20">
            <img
              src={issue.afterImageUrl}
              alt="Completion photo"
              className="aspect-video h-full w-full object-cover"
            />
          </div>
        ) : (
          <p className="text-[12px] text-muted-foreground">No completion photo uploaded yet.</p>
        )}
      </div>
    </section>
  );
}
