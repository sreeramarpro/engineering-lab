'use client';

import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import {
  isRenderableImageMime,
  resolveSafeRenderableImageMime,
} from '@/lib/packages/assetSecurity';
import type { AssetReference } from '@/types/package';

export function ChapterAssetsSection({
  bookId,
  assets,
}: {
  bookId: string;
  assets?: AssetReference[];
}) {
  const { getBookAsset } = useLibrary();
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!assets || assets.length === 0) return;
    let cancelled = false;
    const createdUrls: string[] = [];

    const load = async () => {
      const next: Record<string, string> = {};
      for (const asset of assets) {
        if (!isRenderableImageMime(asset.mimeType)) continue;
        const res = await getBookAsset(bookId, asset.relativePath);
        if (cancelled) return;
        if (res.ok && res.data) {
          const safeMime = resolveSafeRenderableImageMime(res.data.mimeType, res.data.relativePath);
          if (!safeMime) continue;
          const copy = new Uint8Array(res.data.data);
          const blob = new Blob([copy], { type: safeMime });
          const url = URL.createObjectURL(blob);
          createdUrls.push(url);
          next[asset.id] = url;
        }
      }
      if (!cancelled) {
        setResolvedUrls(next);
      }
    };

    void load();
    return () => {
      cancelled = true;
      for (const u of createdUrls) {
        URL.revokeObjectURL(u);
      }
    };
  }, [assets, bookId, getBookAsset]);

  if (!assets || assets.length === 0) return null;

  return (
    <div className="space-y-3 pt-2">
      <h3
        className="font-mono text-xs font-semibold uppercase tracking-wider"
        style={{ color: 'var(--text-secondary)' }}
      >
        Offline Package Diagrams &amp; Assets
      </h3>
      <div className="grid gap-4">
        {assets.map((asset) => {
          const blobUrl = resolvedUrls[asset.id];
          return (
            <figure
              key={asset.id}
              className="space-y-2 rounded-lg border p-4"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  {asset.title}
                </span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  {asset.relativePath}
                </span>
              </div>
              {blobUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={blobUrl}
                  alt={asset.altText ?? asset.title}
                  className="max-h-72 w-full rounded border object-contain p-2"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                />
              ) : (
                <div
                  className="rounded border px-3 py-2 font-mono text-[11px]"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  Declared relative asset ({asset.mimeType}) — bundled offline asset metadata ready.
                </div>
              )}
              {asset.caption && (
                <figcaption className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {asset.caption}
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>
    </div>
  );
}
