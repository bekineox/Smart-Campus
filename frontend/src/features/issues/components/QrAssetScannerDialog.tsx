'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  MapPin,
  QrCode,
  Search,
  X,
} from 'lucide-react';
import jsQR from 'jsqr';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  resolveQrInputToReportParams,
  searchAssetPresets,
  type CampusAssetPreset,
  type ResolvedQrScanResult,
} from '@/features/issues/utils/qr-location';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';

interface QrAssetScannerDialogProps {
  open: boolean;
  onClose: () => void;
  onScanSuccess: (result: ResolvedQrScanResult) => void;
}

type BarcodeDetectorLike = {
  detect: (source: HTMLVideoElement | HTMLCanvasElement) => Promise<Array<{ rawValue?: string }>>;
};

export function QrAssetScannerDialog({
  open,
  onClose,
  onScanSuccess,
}: QrAssetScannerDialogProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'unavailable'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [detectedText, setDetectedText] = useState<string | null>(null);

  const { assets } = useCampusAssets();

  const matchingPresets = useMemo(
    () => searchAssetPresets(manualInput, assets).slice(0, 6),
    [manualInput, assets]
  );

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDecodedValue = useCallback(
    (rawValue: string) => {
      const resolved = resolveQrInputToReportParams(rawValue, assets);
      if (resolved.ok) {
        stopCamera();
        setLookupError(null);
        setDetectedText(
          resolved.context.assetId || resolved.context.location || 'QR sticker matched'
        );
        onScanSuccess(resolved);
        return true;
      }
      setLookupError(resolved.error);
      return false;
    },
    [assets, onScanSuccess, stopCamera]
  );

  const startCamera = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraState('unavailable');
      setCameraError(
        'Camera access is unavailable in this browser. Enter an asset code below instead.'
      );
      return;
    }

    stopCamera();
    setCameraState('starting');
    setCameraError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => {});
      }
      setCameraState('active');

      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;
      const nativeDetector =
        typeof BarcodeDetectorCtor === 'function'
          ? new BarcodeDetectorCtor({ formats: ['qr_code'] })
          : null;

      let scanningFrame = false;
      scanTimerRef.current = window.setInterval(async () => {
        if (scanningFrame) return;
        const currentVideo = videoRef.current;
        if (!currentVideo || currentVideo.readyState < 2) return;
        const width = currentVideo.videoWidth;
        const height = currentVideo.videoHeight;
        if (!width || !height) return;

        scanningFrame = true;
        try {
          if (nativeDetector) {
            const barcodes = await nativeDetector.detect(currentVideo).catch(() => []);
            const firstValue = barcodes.find((b) => typeof b.rawValue === 'string')?.rawValue;
            if (firstValue && handleDecodedValue(firstValue)) {
              return;
            }
          }

          let canvas = canvasRef.current;
          if (!canvas) {
            canvas = document.createElement('canvas');
            canvasRef.current = canvas;
          }
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;

          ctx.drawImage(currentVideo, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const decoded = jsQR(imageData.data, width, height, {
            inversionAttempts: 'dontInvert',
          });
          if (decoded?.data) {
            handleDecodedValue(decoded.data);
          }
        } finally {
          scanningFrame = false;
        }
      }, 220);
    } catch (err) {
      stopCamera();
      setCameraState('unavailable');
      const errorName = err instanceof Error ? err.name : '';
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Enable camera access or enter the sticker code manually below.'
        );
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setCameraError(
          'No camera detected on this device. Enter the asset code or pick a room below.'
        );
      } else {
        setCameraError(
          'Could not start camera preview. Use the asset code lookup below instead.'
        );
      }
    }
  }, [handleDecodedValue, stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCameraState('idle');
      setCameraError(null);
      setLookupError(null);
      setDetectedText(null);
      return;
    }

    void startCamera();
    return () => {
      stopCamera();
    };
  }, [open, startCamera, stopCamera]);

  if (!open) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleDecodedValue(manualInput);
  };

  const handlePresetPick = (preset: CampusAssetPreset) => {
    handleDecodedValue(preset.assetId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-border bg-card shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <QrCode className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="qr-scanner-dialog-title" className="text-[15px] font-semibold text-foreground">
                Scan Room / Asset QR Sticker
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Point your camera at a Smart Campus sticker or type the code printed below it.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close QR scanner"
            className="touch-icon h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-4 p-5">
          {/* Camera Viewfinder */}
          <div className="relative overflow-hidden rounded-lg border border-border bg-[#09090D] aspect-[16/10] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={cn(
                'h-full w-full object-cover',
                cameraState !== 'active' && 'hidden'
              )}
            />

            {cameraState === 'active' && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="h-36 w-36 rounded-lg border-2 border-primary/80 shadow-[0_0_0_9999px_rgba(5,31,32,0.45)]" />
                </div>
                <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[12px] font-medium text-white">
                  <Camera className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  Align QR sticker inside the frame
                </span>
              </>
            )}

            {cameraState === 'starting' && (
              <div className="flex flex-col items-center gap-2 text-zinc-300">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
                <p className="text-[13px]">Starting camera scanner...</p>
              </div>
            )}

            {cameraState === 'unavailable' && (
              <div className="flex flex-col items-center gap-2 px-6 text-center text-zinc-300">
                <CameraOff className="h-7 w-7 text-amber-400" aria-hidden="true" />
                <p className="text-[13px] font-medium text-white">Camera preview unavailable</p>
                <p className="text-[12px] text-zinc-300">{cameraError}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => void startCamera()}
                  className="mt-1 h-9 text-[12px] sm:h-8"
                >
                  Retry Camera
                </Button>
              </div>
            )}

            {detectedText && (
              <div className="absolute inset-0 flex items-center justify-center bg-emerald-950/85 text-white">
                <div className="flex items-center gap-2 text-[13px] font-semibold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                  Matched: {detectedText}
                </div>
              </div>
            )}
          </div>

          {/* Manual Asset Code Lookup */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label
              htmlFor="manual-asset-code-input"
              className="block text-[12px] font-semibold text-foreground"
            >
              Or enter asset code manually
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="manual-asset-code-input"
                  value={manualInput}
                  onChange={(e) => {
                    setManualInput(e.target.value);
                    if (lookupError) setLookupError(null);
                  }}
                  placeholder="e.g. ASSET-SCI-204 or paste sticker URL"
                  className="h-9 pl-8 text-[13px]"
                />
              </div>
              <Button type="submit" size="sm" className="h-9 px-4 text-[13px] font-semibold">
                Look Up
              </Button>
            </div>
            {lookupError && (
              <p role="alert" className="text-[12px] font-medium text-destructive">
                {lookupError}
              </p>
            )}
          </form>

          {/* Quick Campus Sticker Presets */}
          <div className="space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
              Campus Asset Stickers
            </p>
            <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {matchingPresets.map((preset) => (
                <button
                  key={preset.assetId}
                  type="button"
                  onClick={() => handlePresetPick(preset)}
                  className="touch-target flex flex-col items-start gap-0.5 rounded-lg border border-border bg-secondary/25 px-3 py-2 text-left transition-colors hover:border-primary/40 hover:bg-primary/5 cursor-pointer"
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <span className="font-mono text-[12px] font-semibold text-primary">
                      {preset.assetId}
                    </span>
                    <span className="rounded bg-background px-1.5 py-0.2 text-[12px] font-medium text-muted-foreground">
                      {preset.category}
                    </span>
                  </div>
                  <p className="truncate w-full text-[12px] font-medium text-foreground">
                    {preset.building}
                  </p>
                  <p className="flex items-center gap-1 truncate w-full text-[12px] text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{preset.room}</span>
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
