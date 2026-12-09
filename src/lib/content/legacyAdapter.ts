import type { ContentBlock, ContentSectionKey } from '@/types/contentBlocks';
import type { Lesson } from '@/types/curriculum';

export function getBlocksForSection(
  lesson: Lesson,
  section: ContentSectionKey
): ContentBlock[] {
  if (!lesson.contentBlocks || lesson.contentBlocks.length === 0) {
    return [];
  }
  return lesson.contentBlocks.filter((block) => (block.section ?? 'B') === section);
}

/**
 * Converts a legacy Phase 1 Lesson's Section B fields into declarative `ContentBlock[]`
 * when a chapter has not yet migrated to explicit `contentBlocks`. Ensures unified
 * testable compatibility between legacy JSON and the structured content block renderer.
 */
export function adaptLegacyExplanationToContentBlocks(lesson: Lesson): ContentBlock[] {
  if (lesson.contentBlocks && lesson.contentBlocks.length > 0) {
    return lesson.contentBlocks;
  }

  const blocks: ContentBlock[] = [];

  for (const para of lesson.explanation.overview) {
    blocks.push({
      section: 'B',
      type: 'paragraph',
      runs: [{ type: 'text', text: para }],
    });
  }

  blocks.push({
    section: 'B',
    type: 'callout',
    variant: 'note',
    title: 'Why Does It Exist?',
    runs: [{ type: 'text', text: lesson.explanation.whyItExists }],
  });

  blocks.push({
    section: 'B',
    type: 'callout',
    variant: 'important-concept',
    title: 'What Problem Does It Solve?',
    runs: [{ type: 'text', text: lesson.explanation.problemItSolves }],
  });

  if (lesson.explanation.definitions.length > 0) {
    blocks.push({
      section: 'B',
      type: 'table',
      caption: 'Key Concepts & Definitions',
      headers: ['Term', 'Definition'],
      rows: lesson.explanation.definitions.map((d) => [
        [{ type: 'code', text: d.term }],
        [
          { type: 'text', text: d.definition },
          ...(d.analogy ? [{ type: 'italic' as const, text: ` (Analogy: ${d.analogy})` }] : []),
        ],
      ]),
    });
  }

  for (const code of lesson.explanation.codeExamples) {
    blocks.push({
      section: 'B',
      type: 'code',
      language: code.language,
      code: code.code,
      title: code.title,
      caption: code.caption,
    });
  }

  for (const misc of lesson.explanation.misconceptions) {
    blocks.push({
      section: 'B',
      type: 'callout',
      variant: 'warning',
      title: `Misconception: ${misc.myth}`,
      runs: [{ type: 'bold', text: 'Reality: ' }, { type: 'text', text: misc.reality }],
    });
  }

  return blocks;
}
