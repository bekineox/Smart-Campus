'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  CheckSquare,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Printer,
  QrCode,
  ShieldAlert,
  Square,
  Trash2,
} from 'lucide-react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { fetchWithAuth } from '@/lib/api';
import {
  buildQrReportPath,
  type CampusAssetPreset,
  type IssueCategoryValue,
} from '@/features/issues/utils/qr-location';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';

function QrSvgImage({ url, label }: { url: string; label: string }) {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    void QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#051F20', light: '#ffffff' },
    })
      .then((svg) => {
        if (!cancelled) {
          setSrc(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
        }
      })
      .catch(() => {
        if (!cancelled) setSrc('');
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!src) {
    return (
      <div className="flex h-28 w-28 items-center justify-center rounded border border-border bg-secondary">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`QR code sticker for ${label}`}
      className="h-28 w-28 shrink-0 rounded border border-[#D7E7DE] bg-white p-1"
    />
  );
}

export function QrStickerStudio({ portal }: { portal: 'admin' | 'department' }) {
  const [canManageStickers, setCanManageStickers] = useState(portal === 'admin');
  const [checkingAccess, setCheckingAccess] = useState(portal === 'department');
  const { reportableCategories } = useIssueCategories();
  const { assets: persistedAssets, setAssets: setPersistedAssets } = useCampusAssets();

  useEffect(() => {
    if (portal === 'admin') {
      setCanManageStickers(true);
      setCheckingAccess(false);
      return;
    }

    let cancelled = false;
    fetchWithAuth('/api/auth/profile')
      .then((res) => (res.ok ? res.json() : null))
      .then((profile) => {
        if (cancelled) return;
        setCanManageStickers(Boolean(profile?.isManager));
      })
      .catch(() => {
        if (!cancelled) setCanManageStickers(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingAccess(false);
      });

    return () => {
      cancelled = true;
    };
  }, [portal]);
  const [origin, setOrigin] = useState('https://smart-campus.app');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hasInitializedSelection, setHasInitializedSelection] = useState(false);

  // Custom sticker builder state
  const [building, setBuilding] = useState('');
  const [room, setRoom] = useState('');
  const [assetId, setAssetId] = useState('');
  const [assetLabel, setAssetLabel] = useState('');
  const [category, setCategory] = useState<IssueCategoryValue>('CLASSROOM');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const stickers = persistedAssets;

  useEffect(() => {
    if (!hasInitializedSelection && stickers.length > 0) {
      setSelectedIds(new Set(stickers.slice(0, 4).map((p) => p.assetId)));
      setHasInitializedSelection(true);
    }
  }, [hasInitializedSelection, stickers]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const visibleStickers = useMemo(
    () => stickers.filter((s) => selectedIds.has(s.assetId)),
    [stickers, selectedIds]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setIsLocating(false);
      },
      () => setIsLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleAddCustomSticker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!building.trim() || !room.trim() || isSaving) return;

    setSaveError(null);
    setSaveMessage(null);
    setIsSaving(true);

    try {
      const res = await fetchWithAuth('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: assetId.trim() || undefined,
          building: building.trim(),
          room: room.trim(),
          assetLabel: assetLabel.trim() || `${room.trim()} Facility`,
          category,
          latitude: latitude.trim() ? Number(latitude) : null,
          longitude: longitude.trim() ? Number(longitude) : null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to save QR sticker');
      }
      const created = (await res.json()) as CampusAssetPreset;
      setPersistedAssets((prev) => [
        created,
        ...prev.filter((p) => p.assetId !== created.assetId),
      ]);
      setSelectedIds((prev) => new Set(prev).add(created.assetId));
      setSaveMessage(`Saved sticker ${created.assetId} to campus directory.`);
      setBuilding('');
      setRoom('');
      setAssetId('');
      setAssetLabel('');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save QR sticker');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveSticker = async (id: string) => {
    if (deletingAssetId) return;
    setSaveError(null);
    setSaveMessage(null);
    setDeletingAssetId(id);

    try {
      const res = await fetchWithAuth(`/api/assets/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete sticker');
      }
      setPersistedAssets((prev) => prev.filter((p) => p.assetId !== id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to remove sticker');
    } finally {
      setDeletingAssetId(null);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <div className="print:hidden">
        <Topbar
          title="QR Room Stickers"
          subtitle="Generate printable scan-to-report stickers for campus locations"
        />
      </div>

      <PageContainer className="space-y-6 print:max-w-none print:p-0">
        <div className="print:hidden space-y-6">
          <PageHeader variant="banner">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
                {portal === 'admin' ? 'Campus Operations' : 'Department Field Tools'}
              </p>
              <PageHeaderHeading className="mt-1">
                Printable QR Room &amp; Asset Stickers
              </PageHeaderHeading>
              <PageHeaderDescription>
                Place QR stickers in classrooms, labs, dormitories, and generators so students scan to report with location, GPS pin, and existing open tickets pre-loaded.
              </PageHeaderDescription>
            </div>
            <PageHeaderActions>
              {canManageStickers && (
                <Button
                  type="button"
                  size="sm"
                  disabled={visibleStickers.length === 0}
                  onClick={handlePrint}
                  className="h-9 gap-1.5"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Selected Stickers ({visibleStickers.length})
                </Button>
              )}
            </PageHeaderActions>
          </PageHeader>

          {checkingAccess ? (
            <div className="flex items-center justify-center rounded-xl border border-border bg-card py-16 text-[13px] font-medium text-muted-foreground shadow-xs">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Checking department permissions...
            </div>
          ) : !canManageStickers ? (
            <EmptyState
              icon={ShieldAlert}
              title="Manager access required"
              description="QR room sticker management is restricted to department managers and campus administrators."
              action={
                <Link href="/department/issues">
                  <Button size="sm">Back to Work Queue</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
            {/* Custom Room Sticker Creator */}
            <Card className="h-fit py-0 shadow-xs">
              <div className="border-b border-border px-5 py-3.5">
                <h2 className="text-[14px] font-semibold text-foreground">
                  Create Room / Asset Sticker
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Add any campus room, hallway, or equipment asset tag.
                </p>
              </div>
              <CardContent className="p-5">
                <form onSubmit={handleAddCustomSticker} className="space-y-3.5">
                  <div className="space-y-1">
                    <Label htmlFor="qr-building" className="text-[12px]">
                      Building / Zone
                    </Label>
                    <Input
                      id="qr-building"
                      placeholder="e.g. Engineering Block C"
                      value={building}
                      onChange={(e) => setBuilding(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="qr-room" className="text-[12px]">
                      Room / Floor / Area
                    </Label>
                    <Input
                      id="qr-room"
                      placeholder="e.g. Room 302 or West Stairs"
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label htmlFor="qr-asset-id" className="text-[12px]">
                        Asset ID
                      </Label>
                      <Input
                        id="qr-asset-id"
                        placeholder="Auto if blank"
                        value={assetId}
                        onChange={(e) => setAssetId(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="qr-category" className="text-[12px]">
                        Category
                      </Label>
                      <select
                        id="qr-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as IssueCategoryValue)}
                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-[12.5px] text-foreground outline-none focus:border-primary"
                      >
                        {reportableCategories.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="qr-asset-label" className="text-[12px]">
                      Asset Focus (Optional)
                    </Label>
                    <Input
                      id="qr-asset-label"
                      placeholder="e.g. Smart Projector / AC Unit"
                      value={assetLabel}
                      onChange={(e) => setAssetLabel(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-[12px]">GPS Pin (Optional)</Label>
                      <button
                        type="button"
                        onClick={handleCaptureGps}
                        disabled={isLocating}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-50"
                      >
                        {isLocating ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Navigation className="h-3 w-3" />
                        )}
                        Use Current GPS
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="Latitude"
                        value={latitude}
                        onChange={(e) => setLatitude(e.target.value)}
                      />
                      <Input
                        placeholder="Longitude"
                        value={longitude}
                        onChange={(e) => setLongitude(e.target.value)}
                      />
                    </div>
                  </div>

                  {saveError && (
                    <p role="alert" className="rounded-md bg-destructive/10 px-2.5 py-1.5 text-[12px] font-medium text-destructive">
                      {saveError}
                    </p>
                  )}
                  {saveMessage && (
                    <p role="status" className="rounded-md bg-[var(--surface-mint)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--color-status-open-fg)]">
                      {saveMessage}
                    </p>
                  )}

                  <Button type="submit" size="sm" disabled={isSaving} className="w-full gap-1.5">
                    {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                    {isSaving ? 'Saving Sticker...' : 'Save & Add to Print Sheet'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Available Stickers Selection Roster */}
            <Card className="py-0 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                <div>
                  <h2 className="text-[14px] font-semibold text-foreground">
                    Campus Sticker Catalog ({stickers.length})
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    Select stickers to include on your printable sheet or test their scan links.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedIds(new Set(stickers.map((s) => s.assetId)))}
                    className="h-7 text-[11.5px]"
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedIds(new Set())}
                    className="h-7 text-[11.5px]"
                  >
                    Clear
                  </Button>
                </div>
              </div>
              <CardContent className="divide-y divide-border/60 p-0">
                {stickers.map((item) => {
                  const isChecked = selectedIds.has(item.assetId);
                  const qrReportPath = buildQrReportPath(item);
                  const qs = qrReportPath.split('?')[1] ?? '';
                  const previewHref = `/${portal}/qr-stickers/preview${qs ? `?${qs}` : ''}`;
                  return (
                    <div
                      key={item.assetId}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-secondary/20"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSelect(item.assetId)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        {isChecked ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13px] font-semibold text-foreground">
                              {item.building} · {item.room}
                            </span>
                            <span className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-foreground">
                              {item.assetId}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                            {item.assetLabel} · {item.category}
                            {item.latitude !== undefined && item.longitude !== undefined
                              ? ` · GPS (${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)})`
                              : ''}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Link
                          href={previewHref}
                          target="_blank"
                          className="inline-flex h-7 items-center gap-1 rounded border border-border bg-background px-2 text-[11.5px] font-medium text-foreground hover:border-primary/40 hover:text-primary"
                        >
                          Test Scan
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRemoveSticker(item.assetId)}
                          aria-label={`Remove ${item.assetId}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
          )}
        </div>

        {/* Printable Cut-Out Sticker Grid (Visible on screen as live preview AND in @media print) */}
        {!checkingAccess && canManageStickers && (
        <section aria-label="Printable QR sticker sheet" className="space-y-3">
          <div className="flex items-center justify-between print:hidden">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
              <QrCode className="h-4 w-4 text-primary" />
              Print Sheet Preview ({visibleStickers.length} sticker{visibleStickers.length === 1 ? '' : 's'})
            </h2>
            <span className="text-[12px] text-muted-foreground">
              Dashed borders mark cut lines when printed
            </span>
          </div>

          {visibleStickers.length === 0 ? (
            <Card className="py-8 text-center print:hidden">
              <CardContent className="text-[13px] text-muted-foreground">
                Select one or more rooms from the catalog above to preview and print stickers.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 print:grid-cols-2 print:gap-4">
              {visibleStickers.map((sticker) => {
                const fullUrl = `${origin.replace(/\/$/, '')}${buildQrReportPath(sticker)}`;
                return (
                  <article
                    key={sticker.assetId}
                    className="flex items-center gap-4 rounded-xl border-2 border-dashed border-[#8EB69B] bg-white p-4 text-[#051F20] shadow-xs print:break-inside-avoid print:shadow-none"
                  >
                    <QrSvgImage url={fullUrl} label={`${sticker.building} ${sticker.room}`} />

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#3E5C50]">
                          Smart Campus Fix-It
                        </span>
                        <span className="rounded bg-[#0F6B5B] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white">
                          {sticker.category}
                        </span>
                      </div>

                      <h3 className="text-[14px] font-bold leading-snug text-[#051F20]">
                        {sticker.building}
                      </h3>
                      <p className="flex items-center gap-1 text-[12px] font-medium text-[#235347]">
                        <MapPin className="h-3 w-3 shrink-0 text-[#3E5C50]" />
                        <span className="truncate">{sticker.room}</span>
                      </p>
                      <p className="font-mono text-[10.5px] font-semibold text-[#3E5C50]">
                        {sticker.assetId} · {sticker.assetLabel}
                      </p>
                      <p className="border-t border-[#D7E7DE] pt-1.5 text-[10.5px] leading-tight text-[#3E5C50]">
                        Scan QR to report an issue or support open repairs in 1 tap.
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        )}
      </PageContainer>
    </div>
  );
}
