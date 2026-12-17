import { Label } from '@/components/ui/label';
import { Camera, Upload, Play, FileImage, FileVideo, Trash2 } from 'lucide-react';
import type { UploadedFile } from '../../hooks/useCreateIssue';

interface CreateIssueEvidenceStepProps {
  selectedFiles: UploadedFile[];
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
}

export function CreateIssueEvidenceStep({
  selectedFiles, handleFileChange, removeFile
}: CreateIssueEvidenceStepProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <div>
          <Label className="text-[13px] font-medium">Add Photos as Evidence</Label>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Snap a photo on your phone or choose from your gallery · JPEG, PNG, WebP, or GIF · up to 5 images · 5MB each
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="touch-target flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-primary/35 bg-primary/5 p-5 text-center transition-colors hover:bg-primary/10 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Camera className="h-6 w-6 text-primary" aria-hidden="true" />
            </span>
            <span className="text-[14px] font-semibold text-foreground">Take Photo</span>
            <span className="text-[12px] text-muted-foreground">Opens your camera</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              capture="environment"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <label className="touch-target flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border bg-secondary/10 p-5 text-center transition-colors hover:bg-secondary/20 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
              <Upload className="h-6 w-6 text-foreground" aria-hidden="true" />
            </span>
            <span className="text-[14px] font-semibold text-foreground">Upload Photos</span>
            <span className="text-[12px] text-muted-foreground">Choose from gallery</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {selectedFiles.length > 0 && (
        <div className="space-y-3">
          <Label className="text-[13px] font-medium">Selected Files Preview</Label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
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

                <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-[12px] text-white flex items-center gap-1">
                  {fileObj.type === 'image' ? <FileImage className="w-3 h-3" /> : <FileVideo className="w-3 h-3" />}
                  <span className="capitalize">{fileObj.type}</span>
                </div>

                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="touch-icon absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm transition-opacity hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                  aria-label={`Remove file ${idx + 1}`}
                  title="Remove file"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
