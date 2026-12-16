'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';
import { StudioVideoField } from '@/features/union-cms/components/StudioVideoField';
import { StudioSwitch } from '@/features/union-cms/components/StudioUiPrimitives';
import type { LiveBlockMeta, LiveBlockMetaItem } from '@/features/landing/useUnionContent';

interface SectionMetaEditorProps {
  defaultMeta?: LiveBlockMeta;
  posterImageUrl?: string;
  value: LiveBlockMeta;
  onChange: (next: LiveBlockMeta) => void;
}

export function SectionMetaEditor({
  defaultMeta,
  posterImageUrl,
  value,
  onChange,
}: SectionMetaEditorProps) {
  const [expandedItemId, setExpandedItemId] = useState<string | null>(
    () => (value.items && value.items[0]?.id) || null
  );

  if (!defaultMeta) return null;

  const hasHeroVideo = 'videoUrl' in defaultMeta;
  const hasBanner = typeof defaultMeta.bannerEnabled === 'boolean';
  const hasSecondaryPhoto = Boolean(defaultMeta.secondaryImageUrl);
  const hasCaptionsOrExtras = Boolean(
    defaultMeta.caption ||
      defaultMeta.missionText ||
      defaultMeta.visionText ||
      defaultMeta.secondaryBody ||
      defaultMeta.calloutTitle ||
      defaultMeta.calloutDescription ||
      defaultMeta.primaryImageCaption ||
      defaultMeta.secondaryImageCaption ||
      defaultMeta.tag ||
      defaultMeta.subtitle
  );
  const defaultItems = defaultMeta.items ?? [];
  const items = value.items ?? [];
  const hasItems = defaultItems.length > 0 || items.length > 0;

  if (!hasHeroVideo && !hasBanner && !hasSecondaryPhoto && !hasCaptionsOrExtras && !hasItems) {
    return null;
  }

  const defaultSample = defaultItems[0];
  const usesPhotoInItems = Boolean(defaultItems.some((item) => item.imageUrl));
  const usesDescriptionInItems = Boolean(
    defaultItems.some((item) => item.description !== undefined)
  );
  const usesHrefInItems = Boolean(defaultItems.some((item) => item.href !== undefined));
  const usesTagInItems = Boolean(defaultItems.some((item) => item.tag !== undefined));
  const usesSubtitleInItems = Boolean(defaultItems.some((item) => item.subtitle !== undefined));

  const updateField = <K extends keyof LiveBlockMeta>(key: K, fieldVal: LiveBlockMeta[K]) => {
    onChange({ ...value, [key]: fieldVal });
  };

  const updateItem = (idx: number, patch: Partial<LiveBlockMetaItem>) => {
    const next = items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    updateField('items', next);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    updateField('items', next);
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    updateField(
      'items',
      items.filter((_, i) => i !== idx)
    );
  };

  const addItem = () => {
    const id = `item-${Date.now()}`;
    const newItem: LiveBlockMetaItem = {
      id,
      title: 'New Card Item',
      ...(usesSubtitleInItems ? { subtitle: defaultSample?.subtitle || 'Subtitle' } : {}),
      ...(usesTagInItems ? { tag: defaultSample?.tag || 'Tag' } : {}),
      ...(usesDescriptionInItems ? { description: 'Describe this item cleanly.' } : {}),
      ...(usesHrefInItems ? { href: defaultSample?.href || '/' } : {}),
      ...(usesPhotoInItems
        ? {
            imageUrl: defaultSample?.imageUrl || '/images/union/about-courtyard.jpg',
            imageAlt: 'Campus feature image',
          }
        : {}),
    };
    updateField('items', [...items, newItem]);
    setExpandedItemId(id);
  };

  return (
    <div className="space-y-5">
      {hasHeroVideo && (
        <StudioVideoField
          idPrefix="block-hero-video"
          videoUrl={value.videoUrl ?? ''}
          videoPublicId={value.videoPublicId ?? null}
          posterUrl={posterImageUrl}
          onChange={(next) =>
            onChange({
              ...value,
              videoUrl: next.videoUrl,
              videoPublicId: next.videoPublicId,
            })
          }
        />
      )}

      {hasBanner && (
        <div className="space-y-4 rounded-lg border border-border bg-muted/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Top Campus Announcement Bar
              </h2>
              <p className="text-xs text-muted-foreground">
                Displays a clickable gold alert banner above the site header on all public pages.
              </p>
            </div>
            <StudioSwitch
              id="meta-banner-enabled"
              checked={Boolean(value.bannerEnabled)}
              onChange={(checked) => updateField('bannerEnabled', checked)}
              label={value.bannerEnabled ? 'Banner Visible' : 'Banner Hidden'}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="meta-banner-text">Announcement Message</Label>
              <Input
                id="meta-banner-text"
                value={value.bannerText ?? ''}
                onChange={(e) => updateField('bannerText', e.target.value)}
                className="mt-1.5 bg-background"
              />
            </div>
            <div>
              <Label htmlFor="meta-banner-href">Banner Click Link</Label>
              <Input
                id="meta-banner-href"
                value={value.bannerHref ?? ''}
                onChange={(e) => updateField('bannerHref', e.target.value)}
                className="mt-1.5 bg-background font-mono text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {hasSecondaryPhoto && (
        <div className="space-y-4 rounded-lg border border-border bg-muted/10 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Secondary Section Photo
          </h2>
          <StudioPhotoField
            idPrefix="block-secondary-photo"
            label="Second Photo in Section"
            aspectHint="4:5 Side Photo"
            imageUrl={value.secondaryImageUrl ?? ''}
            imageAlt={value.secondaryImageAlt ?? ''}
            onChange={(next) =>
              onChange({
                ...value,
                secondaryImageUrl: next.imageUrl,
                secondaryImageAlt: next.imageAlt ?? value.secondaryImageAlt,
              })
            }
          />
          {(defaultMeta.tag || defaultMeta.secondaryImageCaption) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {defaultMeta.tag && (
                <div>
                  <Label htmlFor="meta-sec-tag">Second Photo Label</Label>
                  <Input
                    id="meta-sec-tag"
                    value={value.tag ?? ''}
                    onChange={(e) => updateField('tag', e.target.value)}
                    className="mt-1.5 bg-background"
                  />
                </div>
              )}
              {defaultMeta.secondaryImageCaption && (
                <div>
                  <Label htmlFor="meta-sec-cap">Second Photo Caption</Label>
                  <Input
                    id="meta-sec-cap"
                    value={value.secondaryImageCaption ?? ''}
                    onChange={(e) => updateField('secondaryImageCaption', e.target.value)}
                    className="mt-1.5 bg-background"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {hasCaptionsOrExtras && (
        <div className="space-y-4 rounded-lg border border-border bg-muted/10 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Section Highlights, Captions &amp; Tabs
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {defaultMeta.tag && !hasSecondaryPhoto && (
              <div>
                <Label htmlFor="meta-tag">Feature Badge / Tag</Label>
                <Input
                  id="meta-tag"
                  value={value.tag ?? ''}
                  onChange={(e) => updateField('tag', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.subtitle && (
              <div>
                <Label htmlFor="meta-subtitle">Feature Date / Location Line</Label>
                <Input
                  id="meta-subtitle"
                  value={value.subtitle ?? ''}
                  onChange={(e) => updateField('subtitle', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.calloutTitle && (
              <div className="sm:col-span-2">
                <Label htmlFor="meta-callout-title">Featured Card / Callout Heading</Label>
                <Input
                  id="meta-callout-title"
                  value={value.calloutTitle ?? ''}
                  onChange={(e) => updateField('calloutTitle', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.calloutDescription && (
              <div className="sm:col-span-2">
                <Label htmlFor="meta-callout-desc">Featured Card / Callout Description</Label>
                <Textarea
                  id="meta-callout-desc"
                  rows={2}
                  value={value.calloutDescription ?? ''}
                  onChange={(e) => updateField('calloutDescription', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.primaryImageCaption && (
              <div className="sm:col-span-2">
                <Label htmlFor="meta-primary-cap">Photo Overlay Caption</Label>
                <Input
                  id="meta-primary-cap"
                  value={value.primaryImageCaption ?? ''}
                  onChange={(e) => updateField('primaryImageCaption', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.caption && (
              <div className="sm:col-span-2">
                <Label htmlFor="meta-caption">Figure Caption / Copyright Line</Label>
                <Input
                  id="meta-caption"
                  value={value.caption ?? ''}
                  onChange={(e) => updateField('caption', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.secondaryBody && (
              <div className="sm:col-span-2">
                <Label htmlFor="meta-secondary-body">Second Paragraph Copy</Label>
                <Textarea
                  id="meta-secondary-body"
                  rows={2}
                  value={value.secondaryBody ?? ''}
                  onChange={(e) => updateField('secondaryBody', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.missionText && (
              <div>
                <Label htmlFor="meta-mission">Mission Statement Tab Text</Label>
                <Textarea
                  id="meta-mission"
                  rows={3}
                  value={value.missionText ?? ''}
                  onChange={(e) => updateField('missionText', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
            {defaultMeta.visionText && (
              <div>
                <Label htmlFor="meta-vision">Vision Statement Tab Text</Label>
                <Textarea
                  id="meta-vision"
                  rows={3}
                  value={value.visionText ?? ''}
                  onChange={(e) => updateField('visionText', e.target.value)}
                  className="mt-1.5 bg-background"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {hasItems && (
        <div className="space-y-3 rounded-lg border border-border bg-muted/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Cards, Grid Photos &amp; List Items ({items.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Edit individual tiles, steps, gallery photos, or links rendered inside this section.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Add Card / Item
            </Button>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => {
              const isOpen = expandedItemId === item.id;
              return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-lg border border-border bg-background"
                >
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setExpandedItemId(isOpen ? null : item.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-sm font-medium text-foreground cursor-pointer"
                    >
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-8 w-10 shrink-0 rounded object-cover border border-border"
                        />
                      )}
                      <span className="truncate">
                        {idx + 1}. {item.title || 'Untitled item'}
                      </span>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === 0}
                        aria-label={`Move ${item.title} up`}
                        onClick={() => moveItem(idx, -1)}
                      >
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={idx === items.length - 1}
                        aria-label={`Move ${item.title} down`}
                        onClick={() => moveItem(idx, 1)}
                      >
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        disabled={items.length <= 1}
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removeItem(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="space-y-3 border-t border-border bg-muted/10 p-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <Label htmlFor={`meta-item-title-${idx}`}>Card Title / Caption</Label>
                          <Input
                            id={`meta-item-title-${idx}`}
                            value={item.title}
                            onChange={(e) => updateItem(idx, { title: e.target.value })}
                            className="mt-1 bg-background"
                          />
                        </div>
                        {(usesSubtitleInItems || item.subtitle !== undefined) && (
                          <div>
                            <Label htmlFor={`meta-item-sub-${idx}`}>Subtitle / Date / Hours</Label>
                            <Input
                              id={`meta-item-sub-${idx}`}
                              value={item.subtitle ?? ''}
                              onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                              className="mt-1 bg-background"
                            />
                          </div>
                        )}
                        {(usesTagInItems || item.tag !== undefined) && (
                          <div>
                            <Label htmlFor={`meta-item-tag-${idx}`}>Badge / Group / Step</Label>
                            <Input
                              id={`meta-item-tag-${idx}`}
                              value={item.tag ?? ''}
                              onChange={(e) => updateItem(idx, { tag: e.target.value })}
                              className="mt-1 bg-background"
                            />
                          </div>
                        )}
                        {(usesHrefInItems || item.href !== undefined) && (
                          <div>
                            <Label htmlFor={`meta-item-href-${idx}`}>Destination Link</Label>
                            <Input
                              id={`meta-item-href-${idx}`}
                              value={item.href ?? ''}
                              onChange={(e) => updateItem(idx, { href: e.target.value })}
                              className="mt-1 bg-background font-mono text-xs"
                            />
                          </div>
                        )}
                      </div>

                      {(usesDescriptionInItems || item.description !== undefined) && (
                        <div>
                          <Label htmlFor={`meta-item-desc-${idx}`}>Card Description</Label>
                          <Textarea
                            id={`meta-item-desc-${idx}`}
                            rows={2}
                            value={item.description ?? ''}
                            onChange={(e) => updateItem(idx, { description: e.target.value })}
                            className="mt-1 bg-background"
                          />
                        </div>
                      )}

                      {(usesPhotoInItems || item.imageUrl) && (
                        <StudioPhotoField
                          idPrefix={`meta-item-photo-${idx}`}
                          label="Card Thumbnail Photo"
                          aspectHint="Card Media"
                          imageUrl={item.imageUrl ?? ''}
                          imageAlt={item.imageAlt ?? ''}
                          onChange={(next) =>
                            updateItem(idx, {
                              imageUrl: next.imageUrl,
                              imageAlt: next.imageAlt ?? item.imageAlt,
                            })
                          }
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
