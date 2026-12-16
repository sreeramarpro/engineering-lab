export interface StorageRow {
  where: string;
  what: string;
  backup: string;
}

export interface BrowserActionRow {
  action: string;
  impact: 'Safe' | 'Caution' | 'Destructive' | 'Separate' | 'Temporary';
  explanation: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const CORE_PILLARS = [
  {
    title: 'First-principles depth',
    detail: 'Structured chapters covering why concepts exist, internal mechanics, and real failure modes.',
  },
  {
    title: 'In-browser Python & labs',
    detail: 'Run Python 3.12.7 (Pyodide) and automated tests in your browser alongside local VS Code guides.',
  },
  {
    title: 'Selective Bookshelf',
    detail: 'Browse /catalog for released and upcoming books; install only what you study in /library.',
  },
  {
    title: 'Local-first workspace',
    detail: 'No account or cloud lock-in. Progress, notes, drafts, and multi-file projects live in your browser.',
  },
];

export const STORAGE_ROWS: StorageRow[] = [
  {
    where: 'localStorage',
    what: 'Progress, mastery, notes, bookmarks, learning time, preferences.',
    backup: 'Export / restore JSON in /settings.',
  },
  {
    where: 'IndexedDB (Workspace)',
    what: 'Multi-file projects, code drafts (350ms autosave), submissions, outputs.',
    backup: 'Not in /settings JSON—copy project files separately.',
  },
  {
    where: 'IndexedDB (Library)',
    what: 'Installed books, chapters, and SVG diagrams.',
    backup: 'Re-install from /catalog or re-import .zip.',
  },
  {
    where: 'Cache Storage (SW)',
    what: 'Static app assets and Pyodide 0.27.3 runtime.',
    backup: 'Re-downloads automatically online.',
  },
];

export const BROWSER_ACTION_ROWS: BrowserActionRow[] = [
  {
    action: 'Close browser / refresh',
    impact: 'Safe',
    explanation: 'Saved localStorage and IndexedDB data stay intact.',
  },
  {
    action: 'Clear cached images & files',
    impact: 'Caution',
    explanation: 'Usually clears HTTP/SW caches only—check that site data is unchecked.',
  },
  {
    action: 'Clear site data / IndexedDB',
    impact: 'Destructive',
    explanation: 'Erases progress, notes, drafts, installed books, and workspace files.',
  },
  {
    action: 'Another browser or device',
    impact: 'Separate',
    explanation: 'Starts empty (no cloud sync). Export JSON in /settings to transfer progress.',
  },
  {
    action: 'Private / incognito mode',
    impact: 'Temporary',
    explanation: 'Wiped when the window closes. Do not use for ongoing study.',
  },
];

export const LANDING_FAQ: FaqItem[] = [
  {
    id: 'account',
    question: 'Do I need an account?',
    answer: 'No. Open the lab, install a book, and start immediately with no login.',
  },
  {
    id: 'persistence',
    question: 'Does my work survive closing the browser?',
    answer:
      'Yes, in a normal browser profile. Wait for "Saved locally" in the header before closing.',
  },
  {
    id: 'clear-data',
    question: 'What happens if I clear browsing data?',
    answer:
      'Clearing site data or IndexedDB permanently deletes local progress, notes, drafts, and project files.',
  },
  {
    id: 'devices',
    question: 'Can I sync across devices?',
    answer:
      'There is no cloud sync. Export your progress JSON in /settings, and copy multi-file project code separately.',
  },
  {
    id: 'catalog',
    question: 'Does browsing the catalog install every book?',
    answer:
      'No. You inspect books in /catalog and install only what you want in /library.',
  },
  {
    id: 'recovery',
    question: 'Can I recover deleted local data?',
    answer:
      'Only if you exported a JSON backup in /settings (and saved project files separately).',
  },
];
