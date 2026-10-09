import { Label } from '@/components/ui/label';
import { Upload, Trash2, FileImage, FileVideo, Play, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { UploadedFile, DuplicateCandidate } from './constants';

type ReportIssueEvidenceProps = {
  duplicateCandidates: DuplicateCandidate[];
  isCheckingDuplicates: boolean;
  selectedFiles: UploadedFile[];
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
};

export function ReportIssueEvidence({
  duplicateCandidates,
  isCheckingDuplicates,
  selectedFiles,
  handleFileChange,
  removeFile,
}: ReportIssueEvidenceProps) {
  return (
    <div className="space-y-5">
      {isCheckingDuplicates && (
        <div className="rounded-lg border border-border bg-secondary/20 p-3 text-[13px] text-muted-foreground">
          Checking for similar active reports...
        </div>
      )}

      {duplicateCandidates.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600" />
            <div>
              <p className="text-[13px] font-bold text-foreground">Possible duplicate reports found</p>
              <p className="text-[12px] text-muted-foreground">
                If one of these is the same issue, open it and support/mark affected instead of creating another report.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {duplicateCandidates.map((candidate) => (
              <Link
                key={candidate.id}
                href={`/student/issues/${candidate.id}`}
                className="block rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-foreground">{candidate.title}</p>
                    <p className="mt-1 text-[12px] text-muted-foreground">{candidate.location}</p>
                    <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                      {(candidate.duplicateReasons ?? []).join(' • ')}
                      {candidate.distanceMeters != null ? ` • ${candidate.distanceMeters}m away` : ''}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                    {candidate.duplicateScore}% match
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Not the same issue? Continue and submit your new report below.
          </p>
        </div>
      )}

      <div className="space-y-2">
        <Label className="text-[13px] font-medium">Select Media Files</Label>

        <div className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center bg-secondary/10 hover:bg-secondary/20 transition-colors cursor-pointer relative group">
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Upload className="w-6 h-6 text-primary" />
          </div>
          <p className="text-[14px] font-semibold text-foreground">Click to upload photos</p>
          <p className="text-[12px] text-muted-foreground mt-1">JPEG, PNG, WebP, or GIF · max 5 images · 5MB each</p>
        </div>
      </div>

      {selectedFiles.length > 0 && (
        <div className="space-y-3">
          <Label className="text-[13px] font-medium">Selected Files Preview</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {selectedFiles.map((fileObj, idx) => (
              <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-border group bg-secondary/30 flex items-center justify-center">
                {fileObj.type === 'image' ? (
                  <img
                    src={fileObj.previewUrl}
                    alt="evidence preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full relative flex items-center justify-center bg-black">
                    <video
                      src={fileObj.previewUrl}
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
                        <Play className="w-5 h-5 text-white fill-white" />
                      </div>
                    </div>
                  </div>
                )}

                <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] text-white flex items-center gap-1">
                  {fileObj.type === 'image' ? <FileImage className="w-3 h-3" /> : <FileVideo className="w-3 h-3" />}
                  <span className="capitalize">{fileObj.type}</span>
                </div>

                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="absolute top-2 right-2 bg-destructive text-destructive-foreground p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:scale-105 shadow-sm focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2" aria-label={`Remove file ${idx + 1}`} title="Remove file"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
