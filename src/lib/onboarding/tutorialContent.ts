export interface QuickTourStep {
  id: string;
  stepNumber: number;
  windowName: string;
  title: string;
  summary: string;
  actions: string[];
  targetSelector: string;
  fallbackSelector: string;
  route: string;
  routeLabel: string;
}

export interface GuideChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  paragraphs: string[];
  bullets: string[];
  note?: string;
  cta?: { label: string; href: string };
}

export const QUICK_TOUR_STEPS: QuickTourStep[] = [
  {
    id: 'public-catalog',
    stepNumber: 1,
    windowName: 'Public Catalog',
    title: 'Discover & Install Your First Book',
    summary:
      'You are in the Public Catalog. Browse released Books, role-based Packs, and upcoming subjects—everything here is portable and account-free.',
    actions: [
      'Pick a released Book below (such as Python Fundamentals or Linux Engineering Fundamentals).',
      'Click Install directly to add it to your local Bookshelf in one click.',
      'Open any Book or Pack card to preview its chapters and learning outcomes first.',
    ],
    targetSelector: '[data-tour-id="catalog-featured-books"]',
    fallbackSelector: '[data-tour-id="nav-catalog"]',
    route: '/catalog',
    routeLabel: 'Open Public Catalog',
  },
  {
    id: 'bookshelf',
    stepNumber: 2,
    windowName: 'Bookshelf',
    title: 'Manage Installed Books & Imports',
    summary:
      'Your Bookshelf shows which Books are installed on this device versus still available to install.',
    actions: [
      'Click Open on any installed Book to jump straight into its chapters.',
      'Scroll to Available Books to install more subjects, or use the ZIP importer for external archives.',
      'Remove a Book anytime to free storage—your saved progress and notes remain intact.',
    ],
    targetSelector: '[data-tour-id="library-bookshelf-section"]',
    fallbackSelector: '[data-tour-id="nav-library"]',
    route: '/library',
    routeLabel: 'Open Bookshelf',
  },
  {
    id: 'learning-paths',
    stepNumber: 3,
    windowName: 'Learning Paths',
    title: 'Follow Your Dynamic Study Sequence',
    summary:
      'Your Learning Path builds automatically from the Books you have installed—starting empty until you install your first Book.',
    actions: [
      'Review modules in recommended order along with prerequisite readiness badges.',
      'Spot which chapters are Ready now versus waiting on earlier concepts.',
      'Click any unlocked chapter to start studying right away.',
    ],
    targetSelector: '[data-tour-id="learning-paths-content"]',
    fallbackSelector: '[data-tour-id="nav-learning-paths"]',
    route: '/learning-paths',
    routeLabel: 'Open Learning Paths',
  },
  {
    id: 'learning-interface',
    stepNumber: 4,
    windowName: 'Dashboard & Lessons',
    title: 'Study, Run Code & Track Mastery',
    summary:
      'The Dashboard tracks your mastery, active learning time, and next recommended chapter.',
    actions: [
      'Click Continue (or Browse Books) to open a chapter.',
      'Inside a chapter, run Python code in the browser (Pyodide), take notes, and complete exercises.',
      'Chapters advance to mastered only after passing required exercises and mastery checks.',
    ],
    targetSelector: '[data-tour-id="dashboard-primary-action"]',
    fallbackSelector: '[data-tour-id="nav-dashboard"]',
    route: '/dashboard',
    routeLabel: 'Open Dashboard',
  },
  {
    id: 'projects',
    stepNumber: 5,
    windowName: 'Projects',
    title: 'Build Capstones & Submit ZIPs',
    summary:
      'Apply what you learned in practical, multi-file engineering projects tied to your installed Books.',
    actions: [
      'Select a capstone milestone to work through guided tasks in the browser.',
      'Download the Starter ZIP to build locally in VS Code or your own IDE.',
      'Upload your completed project ZIP to validate deliverables and save an immutable attempt.',
    ],
    targetSelector: '[data-tour-id="projects-workspace"]',
    fallbackSelector: '[data-tour-id="nav-projects"]',
    route: '/projects',
    routeLabel: 'Open Projects',
  },
  {
    id: 'settings-data',
    stepNumber: 6,
    windowName: 'Settings & Data',
    title: 'Protect Your Local Work & Themes',
    summary:
      'Engineering Lab autosaves everything locally in this browser profile—no account or cloud sync.',
    actions: [
      'Check Local Autosave status and export a JSON Backup regularly to keep your progress safe.',
      'Switch between Light/Dark mode and color themes, or browse FAQs.',
      'Use Getting Started here anytime to restart this tour or open the Full Guide.',
    ],
    targetSelector: '[data-tour-id="settings-data-management"]',
    fallbackSelector: '[data-tour-id="nav-settings"]',
    route: '/settings',
    routeLabel: 'Open Settings & Data',
  },
];

export const FULL_GUIDE_CHAPTERS: GuideChapter[] = [
  {
    id: 'discovering-books-packs',
    number: 1,
    title: 'Discovering Books and Packs',
    subtitle: 'How Books, Packs, and direct installation work in the Public Catalog.',
    paragraphs: [
      'A Book is an independent, self-contained course (such as Python Fundamentals or Linux Engineering Fundamentals) with its own chapters, exercises, and capstones.',
      'A Pack (such as Programming Foundations) organizes a broader role-oriented learning path across multiple Books—combining released Books you can install today with upcoming Books on the roadmap.',
    ],
    bullets: [
      'Released Books in the Public Catalog install directly into your browser Bookshelf with a single click—no manual ZIP download or import step is required.',
      'Upcoming (proposed) Books are clearly marked so you can see where a Pack is heading, and they cannot be installed until they are released.',
      'Inspecting or following a Pack does not automatically install every Book in it; you choose which released Books to install.',
    ],
    cta: { label: 'Browse Public Catalog', href: '/catalog' },
  },
  {
    id: 'your-bookshelf',
    number: 2,
    title: 'Your Bookshelf',
    subtitle: 'Available vs. installed Books and local library management.',
    paragraphs: [
      'Your Bookshelf separates Books that are available in the catalog from Books currently installed in this browser profile.',
      'Removing a Book from your Bookshelf frees local library storage while preserving your saved learner progress and notes.',
    ],
    bullets: [
      'Install any released Book from Available Books or directly from the Public Catalog.',
      'Open an installed Book to jump straight to its modules and chapters.',
      'A separate drag-and-drop ZIP importer remains available on the Bookshelf for importing external or custom curriculum archives.',
    ],
    cta: { label: 'Open Bookshelf', href: '/library' },
  },
  {
    id: 'learning-paths',
    number: 3,
    title: 'Learning Paths',
    subtitle: 'Dynamic progression built from your installed Books.',
    paragraphs: [
      'Unlike static roadmaps, your active Learning Path reflects only the Books you have actually installed in this browser.',
      'When you install zero Books, the Learning Path shows a clean empty state. Installing one or multiple Books combines their modules, prerequisite readiness, and Pack progression without duplicating shared content.',
    ],
    bullets: [
      'Adding another Book immediately expands your Learning Path with its chapters and prerequisites.',
      'Removing a Book hides its unavailable chapters without deleting your saved progress.',
      'Publicly upcoming Books never appear as actionable installed chapters until they are released and installed.',
    ],
    cta: { label: 'View Learning Path', href: '/learning-paths' },
  },
  {
    id: 'learning-experience',
    number: 4,
    title: 'Learning Experience',
    subtitle: 'Chapters, exercises, in-browser Python execution, notes, and learning time.',
    paragraphs: [
      'Every chapter follows a structured sequence: concept introduction, internal mechanisms, visual exploration, hands-on experiment, practice exercises, troubleshooting, real-world application, and completion assessment.',
      'Python code runs locally inside your browser using Pyodide, while your notes, bookmarks, and difficult-topic flags autosave as you study.',
    ],
    bullets: [
      'Chapter mastery advances only after completing required exercises and mastery challenges—not from simply opening a page.',
      'Active learning time tracks genuine study on eligible learning routes and pauses automatically during inactivity or tab switching.',
      'Dashboard browsing, catalog browsing, and settings pages are excluded from learning time totals.',
    ],
    cta: { label: 'Go to Dashboard', href: '/dashboard' },
  },
  {
    id: 'projects',
    number: 5,
    title: 'Projects',
    subtitle: 'Starter files, local IDE development, and ZIP submissions.',
    paragraphs: [
      'Projects let you build practical engineering deliverables alongside your coursework. You can work through guided milestones in the browser and develop complete multi-file projects locally in your preferred IDE.',
      'When you upload a completed project ZIP, Engineering Lab validates archive security, file structure, and required deliverables, then stores an immutable snapshot of each submission attempt.',
    ],
    bullets: [
      '1. Open an available project in Projects.',
      '2. Review its milestones, acceptance criteria, and required deliverables.',
      '3. Download the starter ZIP containing only that project’s starter files.',
      '4. Develop locally using VS Code, PyCharm, WSL2, or any suitable editor.',
      '5. Package your completed project directory as a .zip file (without .venv or caches).',
      '6. Submit the ZIP through Engineering Lab to validate the archive and record an immutable attempt.',
      '7. Inspect your submission history and file snapshots across reloads.',
    ],
    note: 'Important: ZIP submission currently validates archive integrity, safety, and required deliverables—it does not run automated grading, execute submitted code, or award competency mastery automatically. Validated submissions are recorded as Pending Review.',
    cta: { label: 'Open Projects', href: '/projects' },
  },
  {
    id: 'data-autosave-privacy',
    number: 6,
    title: 'Data, Autosave and Privacy',
    subtitle: 'How local browser storage works and how to protect your work.',
    paragraphs: [
      'Engineering Lab is 100% local-first. There are no user accounts, no cloud database, and no automatic cross-device synchronization.',
      'Your installed Books live in browser IndexedDB, your progress, notes, and bookmarks autosave in localStorage, and your workspace files, drafts, and project submissions persist in local workspace IndexedDB.',
    ],
    bullets: [
      'Discrete actions save immediately; code and note edits debounce (~350ms) and flush automatically on navigation.',
      'You can inspect live autosave status, schema version, and storage footprint in Settings & Data.',
      'Clearing browser site data, using incognito/private windows, or switching devices starts with a separate local state.',
      'Export a JSON backup periodically from Settings & Data—and restore it anytime with validated import.',
    ],
    note: 'Recommendation: Export a JSON backup before clearing browser data or switching computers.',
    cta: { label: 'Open Settings & Data', href: '/settings' },
  },
  {
    id: 'settings-customization',
    number: 7,
    title: 'Settings and Customization',
    subtitle: 'Backups, themes, FAQs, Developer Corner, and Reset Progress.',
    paragraphs: [
      'Settings & Data brings together your Data Management controls (JSON export/import and local autosave diagnostics), Light/Dark/System appearance controls, 18 color palette themes, FAQs, and the Developer Corner.',
      'If you ever encounter a bug or want to suggest an improvement, use the Report a Bug banner or the Developer Corner links.',
    ],
    bullets: [
      'Use Data Management to export or restore verified JSON backups.',
      'Switch between Light, Dark, or System appearance and preview color palettes under Themes.',
      'Reset Learner Progress permanently erases all local progress in this browser—only use it when you intentionally want a clean slate after exporting a backup.',
    ],
    cta: { label: 'Open Settings & Data', href: '/settings' },
  },
];
