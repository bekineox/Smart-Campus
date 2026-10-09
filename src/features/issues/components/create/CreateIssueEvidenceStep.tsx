import { Label } from '@/components/ui/label';
import { Upload, Play, FileImage, FileVideo, Trash2 } from 'lucide-react';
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
