import { z } from 'zod';
import { isSafeBookRelativePath } from '@/lib/packages/pathSafety';

export function isSafeContentHref(href: string): boolean {
  if (!href || typeof href !== 'string') return false;
  const trimmed = href.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

export const InlineRunSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('bold'), text: z.string().min(1) }),
  z.object({ type: z.literal('italic'), text: z.string().min(1) }),
  z.object({ type: z.literal('code'), text: z.string().min(1) }),
  z.object({ type: z.literal('math'), tex: z.string().min(1) }),
  z.object({
    type: z.literal('link'),
    text: z.string().min(1),
    href: z.string().min(1).refine(isSafeContentHref, {
      message: 'Link href must be an internal /path or http(s):// URL (no javascript: or data:)',
    }),
  }),
]);

export const ContentSectionKeySchema = z.enum(['B', 'C', 'D', 'G']);

export const SafeDiagramRelativePathSchema = z
  .string()
  .min(1)
  .refine(isSafeBookRelativePath, {
    message: 'Diagram relativePath must be a safe POSIX path inside the book directory',
  });

export const ContentBlockSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('heading'),
    level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    text: z.string().min(1),
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('paragraph'),
    runs: z.array(InlineRunSchema).min(1),
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('list'),
    ordered: z.boolean(),
    items: z.array(z.array(InlineRunSchema).min(1)).min(1),
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('code'),
    language: z.enum(['python', 'bash', 'json', 'yaml', 'text', 'ini']),
    code: z.string().min(1),
    title: z.string().optional(),
    caption: z.string().optional(),
    expectedOutput: z.string().optional(),
    highlightLines: z.array(z.number().int().positive()).optional(),
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('table'),
    headers: z.array(z.string().min(1)).min(1),
    rows: z.array(z.array(z.array(InlineRunSchema)).min(1)).min(1),
    caption: z.string().optional(),
  }).refine((tbl) => tbl.rows.every((r) => r.length === tbl.headers.length), {
    message: 'Every table row must have the same number of cells as headers',
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('callout'),
    variant: z.enum(['note', 'warning', 'important-concept', 'tip']),
    title: z.string().min(1),
    runs: z.array(InlineRunSchema).min(1),
    items: z.array(z.string().min(1)).optional(),
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('diagram'),
    assetId: z.string().min(1).optional(),
    relativePath: SafeDiagramRelativePathSchema.optional(),
    title: z.string().min(1),
    altText: z.string().min(1),
    caption: z.string().optional(),
    textFallback: z.string().optional(),
  }).refine((d) => Boolean(d.assetId || d.relativePath || d.textFallback), {
    message: 'Diagram block must specify assetId, relativePath, or textFallback',
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('visualization'),
    visualizationId: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1),
    whatYouAreSeeing: z.string().min(1),
  }),
  z.object({
    id: z.string().min(1).optional(),
    section: ContentSectionKeySchema.optional(),
    type: z.literal('math'),
    tex: z.string().min(1),
    display: z.boolean().optional(),
    caption: z.string().optional(),
  }),
]);
