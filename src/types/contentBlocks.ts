export const CURRENT_CONTENT_BLOCK_SCHEMA_VERSION = '1.0.0' as const;

export type ContentSectionKey = 'B' | 'C' | 'D' | 'G';

export type InlineRun =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'code'; text: string }
  | { type: 'math'; tex: string }
  | { type: 'link'; text: string; href: string };

export type CalloutVariant = 'note' | 'warning' | 'important-concept' | 'tip';

export type SupportedCodeLanguage = 'python' | 'bash' | 'json' | 'yaml' | 'text' | 'ini';

export type ContentBlock =
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'heading';
      level: 2 | 3 | 4;
      text: string;
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'paragraph';
      runs: InlineRun[];
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'list';
      ordered: boolean;
      items: InlineRun[][];
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'code';
      language: SupportedCodeLanguage;
      code: string;
      title?: string;
      caption?: string;
      expectedOutput?: string;
      highlightLines?: number[];
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'table';
      headers: string[];
      rows: InlineRun[][][];
      caption?: string;
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'callout';
      variant: CalloutVariant;
      title: string;
      runs: InlineRun[];
      items?: string[];
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'diagram';
      assetId?: string;
      relativePath?: string;
      title: string;
      altText: string;
      caption?: string;
      textFallback?: string;
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'visualization';
      visualizationId: string;
      title: string;
      description: string;
      whatYouAreSeeing: string;
    }
  | {
      id?: string;
      section?: ContentSectionKey;
      type: 'math';
      tex: string;
      display?: boolean;
      caption?: string;
    };
