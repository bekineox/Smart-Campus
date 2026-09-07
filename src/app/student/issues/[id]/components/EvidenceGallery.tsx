'use client';

import { Image as ImageIcon } from 'lucide-react';

interface EvidenceGalleryProps {
  mediaList: { url: string; type: 'image' }[];
  afterImageUrl?: string | null;
  beforeImage?: string | null;
}

export function EvidenceGallery({ mediaList, afterImageUrl, beforeImage }: EvidenceGalleryProps) {
  return (
    <>
      {/* Evidence Gallery */}
      {mediaList.length > 0 && (
        <div className="p-6 pt-0 border-t border-border mt-6">
          <h3 className="text-[15px] font-semibold text-foreground mb-4 pt-6">Evidence Gallery</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {mediaList.map((media, index) => (
              <div key={index} className="rounded-lg overflow-hidden border border-border bg-black/5 relative flex items-center justify-center min-h-[250px] max-h-[400px]">
                <img
                  src={media.url}
                  alt={`Evidence ${index + 1}`}
                  className="w-full h-full max-h-[400px] object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    if (target.nextElementSibling) {
                      target.nextElementSibling.classList.remove('hidden');
                    }
                  }}
                />
                <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/50">
                  <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                  <p className="text-[12px] font-medium">Failed to load media</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Before & After Comparison */}
      {afterImageUrl && (
        <div className="p-6 pt-0 border-t border-border mt-6">
          <h3 className="text-[15px] font-semibold text-foreground mb-4 pt-6 flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-primary" /> Before & After Photos
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Before */}
            <div className="group relative rounded-xl overflow-hidden border border-border bg-card shadow-sm transition-all duration-300 hover:shadow-md">
              <div className="aspect-video relative overflow-hidden bg-black/5 flex items-center justify-center">
                {beforeImage ? (
                  <img
                    src={beforeImage}
                    alt="Before"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      if (target.nextElementSibling) {
                        target.nextElementSibling.classList.remove('hidden');
                      }
                    }}
                  />
                ) : null}
                <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/50">
                  <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                  <p className="text-[12px] font-medium">Failed to load media</p>
                </div>
                {!beforeImage && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/30">
                    <ImageIcon className="w-8 h-8 mb-1 opacity-30" />
                    <p className="text-[12px] font-medium">No before image reported</p>
                  </div>
                )}
                <div className="absolute top-3 left-3 bg-rose-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm uppercase tracking-wider">
                  Before
                </div>
              </div>
              <div className="p-4 border-t border-border/50 bg-secondary/5">
                <p className="text-[13px] font-medium text-secondary-foreground font-semibold">Reported issue condition</p>
              </div>
            </div>

            {/* After */}
            <div className="group relative rounded-xl overflow-hidden border border-emerald-500/30 bg-card shadow-sm transition-all duration-300 hover:shadow-md hover:border-emerald-500/50">
              <div className="aspect-video relative overflow-hidden bg-black/5 flex items-center justify-center">
                <img
                  src={afterImageUrl}
                  alt="After"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    if (target.nextElementSibling) {
                      target.nextElementSibling.classList.remove('hidden');
                    }
                  }}
                />
                <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/50">
                  <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                  <p className="text-[12px] font-medium">Failed to load media</p>
                </div>
                <div className="absolute top-3 left-3 bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm uppercase tracking-wider">
                  After
                </div>
              </div>
              <div className="p-4 border-t border-emerald-500/20 bg-emerald-500/5">
                <p className="text-[13px] font-medium text-emerald-700 dark:text-emerald-400 font-semibold">Resolved & repaired condition</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
