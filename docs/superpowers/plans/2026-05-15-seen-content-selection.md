# Seen Content Selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the random-first rating flow with a watched-content selection step, then rate only selected content and show result confidence based on rating quality.

**Architecture:** Keep the existing analysis engine and submission API unchanged. Add a small selection/confidence domain helper, extend `useTasteTestSession` with `selecting` and `rating` phases, add a poster-grid selection component, then wire the flow into `TasteTestFlow` and result UI.

**Tech Stack:** Next.js 14 App Router, React 18 client components, TypeScript, Tailwind CSS, Vitest.

---

## File Structure

- Create `src/features/taste/lib/tasteTestSelection.ts`: pure helpers for selected watched content IDs, minimum count, rating queue, and confidence labels.
- Create `src/features/taste/lib/tasteTestSelection.test.ts`: TDD coverage for helper behavior.
- Create `src/features/taste/components/TasteContentSelection.tsx`: poster grid for selecting watched titles.
- Modify `src/features/taste/hooks/useTasteTestSession.ts`: replace random-first test setup with phase-aware selected-content state.
- Modify `src/features/taste/hooks/useTasteTestPersistence.ts`: persist phase and selected watched content IDs.
- Modify `src/features/taste/storage/localTasteResultStorage.ts`: version in-progress storage and add persisted fields.
- Modify `src/features/taste/hooks/useTasteTestViewModel.ts`: build previews from selected/rated content.
- Modify `src/features/taste/components/TasteTestFlow.tsx`: show selection first, rating second, analysis third.
- Modify `src/features/taste/components/TasteHomePoster.tsx`: clarify first-screen promise and CTA.
- Modify `src/features/taste/components/result/TasteResultContentSection.tsx`: show rating-count confidence copy near result content.
- Modify `src/features/taste/components/TasteTestFooter.tsx`: update copy for selected watched titles.

---

### Task 1: Add Selection And Confidence Helpers

**Files:**
- Create: `src/features/taste/lib/tasteTestSelection.ts`
- Create: `src/features/taste/lib/tasteTestSelection.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/features/taste/lib/tasteTestSelection.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  MIN_WATCHED_SELECTION_COUNT,
  getTasteResultConfidence,
  getWatchedSelectionStatus,
  orderSelectedContents,
} from './tasteTestSelection';
import { StreamingContent } from '../types';

const contents = [
  { id: 'signal', genres: ['crime', 'mystery'] },
  { id: 'reply-1988', genres: ['drama', 'family'] },
  { id: 'kingdom', genres: ['thriller', 'zombie'] },
] as StreamingContent[];

describe('tasteTestSelection', () => {
  it('requires at least three watched titles before rating can start', () => {
    expect(MIN_WATCHED_SELECTION_COUNT).toBe(3);
    expect(getWatchedSelectionStatus(['signal', 'kingdom'])).toEqual({
      selectedCount: 2,
      canContinue: false,
      remainingCount: 1,
    });
    expect(getWatchedSelectionStatus(['signal', 'kingdom', 'reply-1988'])).toEqual({
      selectedCount: 3,
      canContinue: true,
      remainingCount: 0,
    });
  });

  it('orders selected contents by catalog order and ignores unknown ids', () => {
    expect(orderSelectedContents(contents, ['kingdom', 'missing', 'signal']).map((item) => item.id)).toEqual([
      'signal',
      'kingdom',
    ]);
  });

  it('labels confidence from rating count and genre diversity', () => {
    expect(getTasteResultConfidence([], contents)).toMatchObject({
      level: 'light',
      label: 'Light estimate',
    });
    expect(
      getTasteResultConfidence(
        [
          { contentId: 'signal', rating: 5 },
          { contentId: 'reply-1988', rating: 4 },
          { contentId: 'kingdom', rating: 2 },
          { contentId: 'missing', rating: 5 },
        ],
        contents
      )
    ).toMatchObject({
      level: 'moderate',
      label: 'Moderate analysis',
    });
    expect(
      getTasteResultConfidence(
        [
          { contentId: 'signal', rating: 5 },
          { contentId: 'reply-1988', rating: 4 },
          { contentId: 'kingdom', rating: 2 },
          { contentId: 'extra-1', rating: 5 },
          { contentId: 'extra-2', rating: 4 },
          { contentId: 'extra-3', rating: 2 },
          { contentId: 'extra-4', rating: 5 },
        ],
        contents
      )
    ).toMatchObject({
      level: 'stable',
      label: 'Stable analysis',
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/taste/lib/tasteTestSelection.test.ts`

Expected: FAIL because `./tasteTestSelection` does not exist.

- [ ] **Step 3: Implement the helper**

Create `src/features/taste/lib/tasteTestSelection.ts`:

```ts
import { ContentRating, StreamingContent } from '../types';

export const MIN_WATCHED_SELECTION_COUNT = 3;
export const STABLE_ANALYSIS_RATING_COUNT = 7;
export const MODERATE_ANALYSIS_RATING_COUNT = 4;

export type TasteResultConfidenceLevel = 'light' | 'moderate' | 'stable';

export interface TasteResultConfidence {
  level: TasteResultConfidenceLevel;
  label: string;
  body: string;
}

export function getWatchedSelectionStatus(selectedContentIds: string[]) {
  const selectedCount = selectedContentIds.length;
  return {
    selectedCount,
    canContinue: selectedCount >= MIN_WATCHED_SELECTION_COUNT,
    remainingCount: Math.max(0, MIN_WATCHED_SELECTION_COUNT - selectedCount),
  };
}

export function orderSelectedContents(
  contents: StreamingContent[],
  selectedContentIds: string[]
) {
  const selectedIds = new Set(selectedContentIds);
  return contents.filter((content) => selectedIds.has(content.id));
}

export function getTasteResultConfidence(
  ratings: ContentRating[],
  contents: StreamingContent[]
): TasteResultConfidence {
  const ratedIds = new Set(ratings.map((rating) => rating.contentId));
  const ratedGenres = new Set(
    contents
      .filter((content) => ratedIds.has(content.id))
      .flatMap((content) => content.genres.slice(0, 2))
  );
  const ratingCount = ratings.length;
  const hasUsefulVariety = ratedGenres.size >= 3;

  if (ratingCount >= STABLE_ANALYSIS_RATING_COUNT && hasUsefulVariety) {
    return {
      level: 'stable',
      label: 'Stable analysis',
      body: 'Your ratings show this taste pattern consistently.',
    };
  }

  if (ratingCount >= MODERATE_ANALYSIS_RATING_COUNT) {
    return {
      level: 'moderate',
      label: 'Moderate analysis',
      body: 'Your watched-title ratings give enough signal for a useful taste map.',
    };
  }

  return {
    level: 'light',
    label: 'Light estimate',
    body: 'Based on your current ratings, these taste signals are starting to appear.',
  };
}
```

- [ ] **Step 4: Run the helper test to verify it passes**

Run: `npm test -- src/features/taste/lib/tasteTestSelection.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/taste/lib/tasteTestSelection.ts src/features/taste/lib/tasteTestSelection.test.ts
git commit -m "feat: add watched content selection helpers"
```

---

### Task 2: Extend Session State For Selection Phase

**Files:**
- Modify: `src/features/taste/hooks/useTasteTestSession.ts`
- Modify: `src/features/taste/storage/localTasteResultStorage.ts`
- Modify: `src/features/taste/hooks/useTasteTestPersistence.ts`
- Test: `src/features/taste/lib/tasteTestSelection.test.ts`

- [ ] **Step 1: Add a failing persistence compatibility test**

Append to `src/features/taste/lib/tasteTestSelection.test.ts`:

```ts
import { normalizeSelectedContentIds } from './tasteTestSelection';

it('normalizes selected ids to known unique catalog ids', () => {
  expect(
    normalizeSelectedContentIds(contents, ['signal', 'signal', 'missing', 'kingdom'])
  ).toEqual(['signal', 'kingdom']);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/taste/lib/tasteTestSelection.test.ts`

Expected: FAIL because `normalizeSelectedContentIds` is not exported.

- [ ] **Step 3: Add the helper used by session hydration**

Append to `src/features/taste/lib/tasteTestSelection.ts`:

```ts
export function normalizeSelectedContentIds(
  contents: StreamingContent[],
  selectedContentIds: string[]
) {
  const knownIds = new Set(contents.map((content) => content.id));
  const seenIds = new Set<string>();

  return selectedContentIds.filter((contentId) => {
    if (!knownIds.has(contentId) || seenIds.has(contentId)) {
      return false;
    }

    seenIds.add(contentId);
    return true;
  });
}
```

- [ ] **Step 4: Update local storage shape**

Modify `src/features/taste/storage/localTasteResultStorage.ts`:

```ts
const STORAGE_KEYS = {
  RESULTS: 'tasteProfileResultsV2',
  IN_PROGRESS: 'tasteTestInProgressV4',
} as const;

export type TasteTestPhase = 'selecting' | 'rating';

export interface InProgressTasteTest {
  ratings: ContentRating[];
  skippedContentIds: string[];
  isTestStarted: boolean;
  currentIndex: number;
  testContentIds: string[];
  selectedContentIds: string[];
  phase: TasteTestPhase;
}
```

Keep the existing functions below the interface unchanged.

- [ ] **Step 5: Update session state**

Modify `src/features/taste/hooks/useTasteTestSession.ts` so the returned session includes:

```ts
import {
  MIN_WATCHED_SELECTION_COUNT,
  getWatchedSelectionStatus,
  normalizeSelectedContentIds,
  orderSelectedContents,
} from '../lib/tasteTestSelection';
import { TasteTestPhase } from '../storage/localTasteResultStorage';
```

Replace random test setup with phase and selected IDs:

```ts
const [selectedContentIds, setSelectedContentIds] = useState<string[]>([]);
const [phase, setPhase] = useState<TasteTestPhase>('selecting');
```

In `hydrateFromSaved`, set:

```ts
const selectedIds = normalizeSelectedContentIds(
  STREAMING_CONTENTS,
  saved?.selectedContentIds ?? saved?.testContentIds ?? []
);
setSelectedContentIds(selectedIds);
setTestContents(orderSelectedContents(STREAMING_CONTENTS, selectedIds));
setPhase(saved?.phase ?? (saved?.isTestStarted ? 'rating' : 'selecting'));
```

Replace `startTest` with:

```ts
const startTest = useCallback(() => {
  setIsTestStarted(true);
  setPhase('selecting');
}, []);
```

Add selection actions:

```ts
const selectionStatus = getWatchedSelectionStatus(selectedContentIds);

const toggleWatchedContent = useCallback((contentId: string) => {
  setSelectedContentIds((current) =>
    current.includes(contentId)
      ? current.filter((id) => id !== contentId)
      : [...current, contentId]
  );
}, []);

const startRatingSelectedContents = useCallback(() => {
  const selectedContents = orderSelectedContents(STREAMING_CONTENTS, selectedContentIds);
  if (selectedContents.length < MIN_WATCHED_SELECTION_COUNT) {
    return;
  }

  setTestContents(selectedContents);
  setCurrentIndex(0);
  setPhase('rating');
  setRatings((current) =>
    Object.fromEntries(
      Object.entries(current).filter(([contentId]) =>
        selectedContentIds.includes(contentId)
      )
    )
  );
  setSkippedIds(new Set());
}, [selectedContentIds]);
```

Return these fields:

```ts
phase,
selectedContentIds,
selectionStatus,
toggleWatchedContent,
startRatingSelectedContents,
```

- [ ] **Step 6: Update persistence**

Modify `src/features/taste/hooks/useTasteTestPersistence.ts` destructuring:

```ts
phase,
selectedContentIds,
```

Add these to `saveInProgressTest`:

```ts
selectedContentIds,
phase,
```

Add both to the dependency array.

- [ ] **Step 7: Run tests**

Run: `npm test -- src/features/taste/lib/tasteTestSelection.test.ts`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/features/taste/hooks/useTasteTestSession.ts src/features/taste/hooks/useTasteTestPersistence.ts src/features/taste/storage/localTasteResultStorage.ts src/features/taste/lib/tasteTestSelection.ts src/features/taste/lib/tasteTestSelection.test.ts
git commit -m "feat: track watched content selection phase"
```

---

### Task 3: Build Watched Content Selection UI

**Files:**
- Create: `src/features/taste/components/TasteContentSelection.tsx`
- Modify: `src/features/taste/components/TasteTestFlow.tsx`

- [ ] **Step 1: Create the component**

Create `src/features/taste/components/TasteContentSelection.tsx`:

```tsx
'use client';

import { getTMDBImageUrl, getTMDBPosterSrcSet } from '@/lib/utils';
import { StreamingContent } from '../types';

interface TasteContentSelectionProps {
  contents: StreamingContent[];
  selectedContentIds: string[];
  selectedCount: number;
  remainingCount: number;
  canContinue: boolean;
  onToggle: (contentId: string) => void;
  onContinue: () => void;
}

export function TasteContentSelection({
  contents,
  selectedContentIds,
  selectedCount,
  remainingCount,
  canContinue,
  onToggle,
  onContinue,
}: TasteContentSelectionProps) {
  const selectedIds = new Set(selectedContentIds);

  return (
    <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col bg-netflix-black px-4 py-6 text-white md:py-10">
      <header className="shrink-0">
        <p className="text-xs font-bold uppercase text-netflix-red">Step 1</p>
        <h2 className="mt-2 text-2xl font-black md:text-4xl">
          Pick what you have watched
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-400 md:text-base">
          Choose the titles you actually remember watching. Your taste analysis will be based only on these ratings.
        </p>
      </header>

      <div className="sticky top-0 z-20 -mx-4 mt-5 border-y border-white/10 bg-netflix-black/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:rounded-xl md:border md:bg-white/[0.04]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold">{selectedCount} selected</p>
            <p className="text-xs text-neutral-500">
              {canContinue
                ? 'Ready to rate your watched titles.'
                : `Select ${remainingCount} more to continue.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
            className="btn-netflix h-11 rounded-lg px-5 text-sm disabled:bg-neutral-800 disabled:text-neutral-500 disabled:shadow-none"
          >
            Rate selected titles
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {contents.map((content) => {
          const selected = selectedIds.has(content.id);

          return (
            <button
              key={content.id}
              type="button"
              onClick={() => onToggle(content.id)}
              aria-pressed={selected}
              className={`group overflow-hidden rounded-lg border text-left transition ${
                selected
                  ? 'border-netflix-red bg-netflix-red/10 shadow-card'
                  : 'border-white/10 bg-white/[0.04] hover:border-white/30'
              }`}
            >
              <div className="relative aspect-[2/3] overflow-hidden bg-neutral-900">
                <img
                  src={getTMDBImageUrl(content.posterPath, 'w185')}
                  srcSet={getTMDBPosterSrcSet(content.posterPath)}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.src = '/placeholder-poster.svg';
                    event.currentTarget.srcset = '';
                  }}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                {selected ? (
                  <span className="absolute right-2 top-2 rounded-full bg-netflix-red px-2 py-1 text-[10px] font-black">
                    Seen
                  </span>
                ) : null}
              </div>
              <div className="p-2">
                <p className="truncate text-xs font-bold md:text-sm">{content.title}</p>
                <p className="mt-0.5 truncate text-[10px] text-neutral-500">
                  {content.year} · {content.genres.slice(0, 2).join(', ')}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Wire it into the test flow**

Modify `src/features/taste/components/TasteTestFlow.tsx`:

```tsx
import { STREAMING_CONTENTS } from '../data/streamingContents';
import { TasteContentSelection } from './TasteContentSelection';
```

Before the rating screen return:

```tsx
if (test.phase === 'selecting') {
  return (
    <TasteContentSelection
      contents={STREAMING_CONTENTS}
      selectedContentIds={test.selectedContentIds}
      selectedCount={test.selectionStatus.selectedCount}
      remainingCount={test.selectionStatus.remainingCount}
      canContinue={test.selectionStatus.canContinue}
      onToggle={test.toggleWatchedContent}
      onContinue={test.startRatingSelectedContents}
    />
  );
}
```

- [ ] **Step 3: Run typecheck/build**

Run: `npm run build`

Expected: Build completes without TypeScript or Next.js errors.

- [ ] **Step 4: Commit**

```bash
git add src/features/taste/components/TasteContentSelection.tsx src/features/taste/components/TasteTestFlow.tsx
git commit -m "feat: add watched content selection screen"
```

---

### Task 4: Update First Screen Positioning

**Files:**
- Modify: `src/features/taste/components/TasteHomePoster.tsx`

- [ ] **Step 1: Update the first-screen copy**

Modify the visible copy in `TasteHomePoster.tsx` to communicate the three-step promise. Use these English strings first if Korean copy in the file is currently corrupted:

```tsx
<div className="mm-eyebrow">
  <span className="mm-eyebrow-dot">
    <span />
    <span />
  </span>
  Personal taste analysis
</div>

<div className="home-tags">
  <span className="home-tag home-tag--red">Pick watched titles</span>
  <span className="home-tag">Rate them</span>
  <span className="home-tag">Get your taste map</span>
</div>

<h1 className="home-title">
  Map your
  <em>content taste</em>
</h1>

<p className="home-lede">
  Choose shows and movies you have actually watched, rate them, and get a deeper analysis of what your viewing taste is built from.
</p>

<button onClick={onStart} className="mm-cta mm-cta--glow w-full sm:w-auto">
  Start with watched titles <span className="mm-cta-arrow">→</span>
</button>
<div className="mm-note">Free · no login · based on your ratings</div>
```

- [ ] **Step 2: Run build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/taste/components/TasteHomePoster.tsx
git commit -m "copy: clarify watched-title taste analysis"
```

---

### Task 5: Add Remove-From-Rating Behavior

**Files:**
- Modify: `src/features/taste/hooks/useTasteTestSession.ts`
- Modify: `src/features/taste/components/TasteContentCard.tsx` or `src/features/taste/components/TasteTestFooter.tsx`

- [ ] **Step 1: Add session action**

In `useTasteTestSession.ts`, add:

```ts
const removeCurrentContentFromSelection = useCallback(() => {
  if (!currentContent) {
    return;
  }

  setRatings((current) => {
    const next = { ...current };
    delete next[currentContent.id];
    return next;
  });

  setSelectedContentIds((current) =>
    current.filter((contentId) => contentId !== currentContent.id)
  );

  setTestContents((current) => {
    const nextContents = current.filter((content) => content.id !== currentContent.id);
    setCurrentIndex((index) => Math.min(index, Math.max(0, nextContents.length - 1)));

    if (nextContents.length === 0) {
      setPhase('selecting');
    }

    return nextContents;
  });
}, [currentContent]);
```

Return it:

```ts
removeCurrentContentFromSelection,
```

- [ ] **Step 2: Add a secondary UI action**

In `TasteContentCard.tsx`, add a small secondary button near the existing skip/rating controls:

```tsx
interface TasteContentCardProps {
  // existing props
  onRemoveFromSelection?: () => void;
}
```

Render:

```tsx
{onRemoveFromSelection ? (
  <button
    type="button"
    onClick={onRemoveFromSelection}
    className="mt-3 text-xs font-semibold text-neutral-500 underline-offset-4 hover:text-white hover:underline"
  >
    I did not watch this after all
  </button>
) : null}
```

Pass the prop from `TasteTestFlow.tsx`:

```tsx
onRemoveFromSelection={test.removeCurrentContentFromSelection}
```

- [ ] **Step 3: Run build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/features/taste/hooks/useTasteTestSession.ts src/features/taste/components/TasteContentCard.tsx src/features/taste/components/TasteTestFlow.tsx
git commit -m "feat: allow removing selected title while rating"
```

---

### Task 6: Show Result Confidence

**Files:**
- Modify: `src/features/taste/components/result/TasteResultContentSection.tsx`
- Modify: `src/features/taste/types.ts` only if a shared exported type is needed
- Test: `src/features/taste/lib/tasteTestSelection.test.ts`

- [ ] **Step 1: Reuse helper in result UI**

In `TasteResultContentSection.tsx`, import:

```ts
import { getTasteResultConfidence } from '../../lib/tasteTestSelection';
```

Inside the component, before return:

```ts
const resultConfidence = getTasteResultConfidence(
  result.ratings,
  ratedContents.map((item) => item.content)
);
```

Add a small confidence panel near the top of the left column:

```tsx
<div className={`rounded-xl border border-white/10 bg-white/[0.04] ${compact ? 'p-3' : 'p-4 md:p-5'}`}>
  <p className="text-xs font-bold uppercase text-netflix-red">Analysis confidence</p>
  <h3 className={`mt-1 font-black text-white ${compact ? 'text-sm' : 'text-lg'}`}>
    {resultConfidence.label}
  </h3>
  <p className={`mt-1 leading-relaxed text-neutral-400 ${compact ? 'text-[11px]' : 'text-sm'}`}>
    {resultConfidence.body}
  </p>
</div>
```

- [ ] **Step 2: Run helper tests and build**

Run:

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
npm run build
```

Expected: Both pass.

- [ ] **Step 3: Commit**

```bash
git add src/features/taste/components/result/TasteResultContentSection.tsx
git commit -m "feat: show taste analysis confidence"
```

---

### Task 7: Final Verification

**Files:**
- All modified files from Tasks 1-6

- [ ] **Step 1: Run the targeted tests**

Run:

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
npm test -- src/features/taste/lib/recommendContents.test.ts
npm test -- src/features/taste/lib/tasteResultsAnalyzeRoute.test.ts
```

Expected: PASS.

- [ ] **Step 2: Run full test suite**

Run: `npm test`

Expected: PASS.

- [ ] **Step 3: Run production build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 4: Manual browser QA**

Run: `npm run dev`

Open: `http://127.0.0.1:3000`

Verify:

- First screen explains watched titles, rating, and taste map.
- CTA opens the watched-title selection grid.
- Continue is disabled with fewer than 3 selected titles.
- Selecting 3 titles enables rating.
- Rating screen contains only selected titles.
- Removing a mistaken title updates the queue.
- Result page renders after submission.
- Result page shows analysis confidence.

- [ ] **Step 5: Commit final fixes**

If verification required any fixes:

```bash
git add src docs
git commit -m "fix: polish watched content test flow"
```

If no fixes were required, do not create an empty commit.

---

## Self-Review

- Spec coverage: The plan covers first-screen clarity, watched-content selection, selected-only rating, confidence display, persistence, fallback compatibility, and manual QA.
- Placeholder scan: No incomplete placeholder markers are present.
- Type consistency: `TasteTestPhase`, `selectedContentIds`, `phase`, `selectionStatus`, and helper names are introduced before later tasks use them.
- Scope: Catalog expansion and free-text search remain out of scope, matching the design document.
