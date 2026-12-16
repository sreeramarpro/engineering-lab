# Public Pack Discovery & Expanding Pack Details — Implementation Report

## 1. Why Packs Were Not Previously Discoverable

- `content/packs/programming-foundations/pack.json` remains in `lifecycleStatus: "draft"` (`pedagogicalVerification: "pending_human_review"`), and its pack archive (`programming-foundations-1.0.0.zip`) currently bundles only `python` (`draft`).
- `src/lib/catalog/catalogService.ts` previously exposed packs only via `getPublishedPacks()`, which strictly filters for `isVerifiedPublishedEntry(p)` (`publicationStatus === 'published' && pedagogicalVerification === 'verified'`).
- As a result, `/catalog` showed `"No curriculum packs are marked published yet"`, `/catalog/packs` listed `0` packs, and `/catalog/packs/programming-foundations` returned `404`.

---

## 2. Changes to Public Pack Discovery

- **`src/lib/catalog/catalogService.ts`**:
  - Retained `getPublishedPacks()` and `getPublishedPackById()` with full strict `isVerifiedPublishedEntry` safeguards (`getPublishedPacks()` still returns `[]` while `programming-foundations` is `draft`).
  - Added `getDiscoverablePacks()`, `getDiscoverablePackById()`, and `getPackMembershipByLifecycle(packId)` to expose packs that are either published OR expanding learning paths containing at least one `published` or `proposed` book.
  - Updated `searchCatalog()` so discoverable packs appear in search results labeled `Expanding Learning Path · N subjects`.
- **`scripts/build-catalog.ts`**:
  - Associated all 5 Phase 1 catalog books (`python`, `linux`, `git`, `networking`, `cs`) with `programming-foundations` in `content/catalog/packs/programming-foundations.json` and `includedInPackIds`, while keeping `programming-foundations` in `draft` with `packageArtifact.downloadAvailable: false` and leaving `content/packs/programming-foundations/pack.json`, `python`, and `linux` lifecycle states untouched.
- **`src/app/catalog/page.tsx` & `src/components/catalog/PackCatalogBrowser.tsx`**:
  - Switched pack discovery to `getDiscoverablePacks()` so `Programming Foundations Pack` appears on `/catalog` and `/catalog/packs` with an `Expanding Learning Path` badge, intended learner summary, released/upcoming counts, and `Explore Learning Path` CTA.
- **`src/components/landing/LandingPage.tsx`**:
  - Added a `Packs` link (`/catalog/packs`) to the landing page footer.

---

## 3. Programming Foundations Detail Page (`/catalog/packs/programming-foundations`)

Updated `src/app/catalog/packs/[packId]/page.tsx`:
- Uses `getDiscoverablePackById()` and includes discoverable packs in `generateStaticParams()`.
- Displays pack identity (`Programming Foundations Pack`, `Actively Expanding Path`, `v1.0.0`, `foundational`, `1 Released · 3 Upcoming`) and an **"This learning path is actively expanding"** notice explaining that released books are usable today while planned subjects will become installable as they are completed and released (with no invented dates or completion percentages).
- Derives the **Included Learning Path** directly from canonical book lifecycle metadata via `getPackMembershipByLifecycle('programming-foundations')`:
  - **Available Now**:
    - `Linux Engineering Fundamentals` (`linux`) — `Released` badge, links to `/catalog/books/linux`.
    - `Python Fundamentals: Engineering Edition` (`python`) — `Local Study (draft)` badge, links to `/library` (not exposed as a public ZIP download).
  - **Upcoming Extensions**:
    - `Git & GitHub` (`git`) — `Upcoming` badge, links to `/catalog/books/git`.
    - `Networking Fundamentals` (`networking`) — `Upcoming` badge, links to `/catalog/books/networking`.
    - `Computer Science Fundamentals` (`cs`) — `Upcoming` badge, links to `/catalog/books/cs`.
    - None have download or install actions.

---

## 4. Pack Download & Installation Behavior

- Because `programming-foundations-1.0.0.zip` does not represent the expanding 5-book path (`downloadAvailable: false`), `/catalog/packs/programming-foundations` does **not** render a misleading complete-pack ZIP download button.
- Instead, the sidebar renders **"Expanding Pack — Install Released Books Individually"** with direct links to released books (`/catalog/books/linux`) and `/library`.

---

## 5. Validation, Test & Browser Verification Results

### Automated Checks
- `npm run build:packages`: Passed (`python-programming-1.0.0.zip`, `programming-foundations-1.0.0.zip`, `linux-fundamentals-1.0.0.zip`).
- `npm run build:catalog`: Passed (`5` catalog books: `1` published `linux`, `1` draft `python`, `3` proposed `git`/`networking`/`cs`; `1` discoverable draft pack `programming-foundations`).
- `npm run validate:curriculum`: Passed (`Books audited: 4`, `4/4` technical validation passing, `Diagnostics: 0 error(s), 0 warning(s)`).
- `npm run typecheck`: Passed (exit 0).
- `npm run lint`: Passed (0 errors, 0 warnings).
- `npm test`: Passed (`tests 74`, `pass 74`, `fail 0`, `skipped 0`), including `Public pack discovery: Programming Foundations is discoverable as expanding path with lifecycle-derived membership` in `tests/public-catalog.test.ts`.
- `npm run build`: Passed (`41/41` static pages generated, including `/catalog/packs/programming-foundations`).

### Browser Verification (`http://localhost:3001`, production `next start`)
- `/catalog`: Displays `Programming Foundations Pack` with `Expanding Learning Path` badge (`1 released · 1 local study draft · 3 upcoming`) and link to `/catalog/packs/programming-foundations`.
- `/catalog/packs`: Displays `Programming Foundations Pack` with `Expanding Learning Path` status and `Explore Learning Path` CTA.
- `/catalog/packs/programming-foundations`: Displays `Actively Expanding Path` notice, `Linux Engineering Fundamentals` (`Released`), `Python Fundamentals: Engineering Edition` (`Local Study (draft)` -> `/library`), `Git & GitHub` / `Networking Fundamentals` / `Computer Science Fundamentals` (`Upcoming`), and the `Install Released Books Individually` sidebar with no complete-pack ZIP download button.
- `/catalog/books/linux` & `/catalog/books/git`: Verified Linux ZIP downloads cleanly (`150,290` bytes) and Git displays `Upcoming` / `Planned Roadmap Entry — Not Yet Available` with no download/install actions.
- Zero console errors and zero failed network requests across all tested pages.

---

## 6. Remaining Limitations & Manual Deployment

- No other canonical packs exist under `content/packs/`.
- The pack-level ZIP (`public/downloads/programming-foundations-1.0.0.zip`) remains gated (`downloadAvailable: false`) until all included books are released and verified.
- No Git operations were executed. To commit and push manually:

```powershell
git status
git add src/lib/catalog/catalogService.ts scripts/build-catalog.ts src/app/catalog/page.tsx src/components/catalog/PackCatalogBrowser.tsx src/app/catalog/packs/[packId]/page.tsx src/components/landing/LandingPage.tsx content/catalog tests/public-catalog.test.ts docs/audit/PUBLIC_PACK_DISCOVERY_IMPLEMENTATION.md
git commit -m "feat: expose expanding Programming Foundations pack in public catalog"
git push
```
