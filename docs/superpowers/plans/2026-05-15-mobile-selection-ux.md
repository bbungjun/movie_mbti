# Mobile Watched-Content Selection UX Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the watched-content selection screen for Galaxy S25-class mobile users by making selection fast, poster-driven, and thumb-friendly without adding search or genre filters in this iteration.

**Architecture:** Keep the existing watched-content selection flow. Refine the mobile layout, sticky guidance, CTA behavior, selected-card states, and default content ordering. Defer search and genre filters until the catalog is large enough or beta feedback shows users cannot find watched titles.

**Tech Stack:** Next.js 14 App Router, React 18 client components, TypeScript, Tailwind CSS, Vitest, manual mobile browser QA.

---

## Product Decision

Do not add search or genre filters in this iteration.

Reasoning:

- The current task is not content discovery. It is quick recall: users need to identify titles they have watched.
- Search can make the experience feel like data entry instead of a lightweight taste test.
- Genre filters add another decision layer before users have even started selecting.
- With the current catalog size, strong default ordering and a compact poster picker are more valuable than extra controls.

Search or filters should be reconsidered only when:

- The catalog grows to roughly 80-100+ titles.
- Beta users say they cannot find watched titles.
- Scroll fatigue becomes a repeated mobile complaint.

---

## Mobile UX Principles

- Prioritize recognition over browsing.
- Keep the selection screen visually simple.
- Make selected state unmistakable.
- Keep the next action reachable by thumb.
- Avoid implying that 3 selections are enough for a deep analysis.
- Tell users that more selected titles improve accuracy, but do not show changing warning messages by selected count.

---

## Task 1: Mobile Selection Layout

**Files:**
- Modify: `src/features/taste/components/TasteContentSelection.tsx`

### Requirements

- Use a 4-column poster grid on Galaxy S25-class mobile screens.
- Move to 5+ columns only for larger breakpoints.
- Treat cards as poster pickers, not detailed content cards.
- Keep only a tiny one-line title on mobile.
- Hide year/genre metadata on the smallest mobile layout.

### Implementation Notes

Change the grid classes from:

```tsx
grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6
```

to:

```tsx
grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6
```

### Verification

- On a Galaxy S25-sized viewport, cards should appear in 4 columns.
- The first screen should expose more recognizable posters before the user scrolls.
- Title text should not dominate the card.
- Touch targets should still feel comfortable enough for quick selection.

---

## Task 2: Sticky Guidance Copy

**Files:**
- Modify: `src/features/taste/components/TasteContentSelection.tsx`

### Requirements

The sticky top guidance should explain the full action clearly:

> Select titles you have watched. Next, you will rate them so we can analyze your taste.
> Selecting more titles makes the result more accurate.

The Korean production copy should preserve these exact ideas:

- The user is selecting watched titles.
- The selected titles will be rated next.
- More selections improve result accuracy.

Do not add changing messages for different selected-count ranges.

### Suggested Korean Copy

```text
시청한 작품을 선택하면, 이어서 별점을 매겨 취향을 분석합니다.
많이 선택할수록 결과가 더 정확해져요.
```

### Verification

- The first visible guidance should answer what the user is doing and why.
- The copy should not suggest that 3 titles are enough for deep analysis.

---

## Task 3: CTA State And Placement

**Files:**
- Modify: `src/features/taste/components/TasteContentSelection.tsx`

### Requirements

- Keep the CTA sticky and thumb-friendly on mobile.
- Show selected count.
- Use simple CTA states only:
  - Fewer than 3 selected: disabled button text `3개 이상 선택 필요`
  - 3 or more selected: enabled button text `선택한 작품 별점 매기기`
- Do not add selected-count-specific guidance messages.

### Implementation Notes

The component can derive button label from `canContinue`:

```tsx
const ctaLabel = canContinue
  ? '선택한 작품 별점 매기기'
  : '3개 이상 선택 필요';
```

### Verification

- With 0-2 selected titles, CTA is disabled and clear.
- With 3+ selected titles, CTA is enabled and starts rating.
- The selected count remains visible.

---

## Task 4: Strong Selected Card State

**Files:**
- Modify: `src/features/taste/components/TasteContentSelection.tsx`

### Requirements

Selected cards should be unmistakable on mobile.

Use:

- Red border.
- Red check badge.
- Slight overlay or background tint.
- `aria-pressed={selected}` remains present.

### Implementation Notes

Replace the `Seen` badge with a clearer selected badge:

```tsx
<span className="absolute right-2 top-2 rounded-full bg-netflix-red px-2 py-1 text-[10px] font-black">
  선택됨
</span>
```

Optionally add a check icon or text if the badge remains readable.

### Verification

- Tapping a card gives immediate visible feedback.
- Selected and unselected states are distinguishable at a glance.

---

## Task 5: Default Ordering

**Files:**
- Modify: `src/features/taste/components/TasteContentSelection.tsx` or create a focused helper if ordering becomes non-trivial.
- Optional Test: `src/features/taste/lib/tasteTestSelection.test.ts`

### Requirements

Search and filters are deferred, so default ordering matters.

The first screenful should prioritize recognizable/high-awareness titles. For now, use the existing catalog order if it already places widely recognized titles first. If not, introduce a simple featured ID list and sort those titles first.

Example featured IDs:

```ts
const FEATURED_SELECTION_IDS = [
  'squid-game',
  'the-glory',
  'kingdom',
  'reply-1988',
  'signal',
  'extraordinary-attorney-woo',
  'queen-of-tears',
  'dp',
];
```

### Verification

- A first-time mobile user should see recognizable titles in the first 1-2 screenfuls.
- No search/filter is required for the first version.

---

## Task 6: Mobile QA

**Files:**
- All files modified by this plan.

### Automatic Verification

Run:

```bash
npm test
npm run build
```

Expected:

- All tests pass.
- Production build completes.

### Manual QA

Run:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:3000
```

Verify on a Galaxy S25-sized viewport:

- Selection screen uses 4 columns.
- Guidance explains watched-title selection and rating.
- Copy says more selections improve accuracy.
- CTA is visible and thumb-friendly.
- 0-2 selected titles keep the CTA disabled.
- 3+ selected titles enable the CTA.
- Selected cards are obvious.
- Rating step contains only selected titles.

---

## Out Of Scope

- Search.
- Genre filters.
- Selected-count-specific guidance messages.
- Catalog expansion.
- Recommendation engine changes.
- Result-page confidence changes beyond what already exists.

---

## Self-Review

- The plan addresses the Galaxy S25 mobile concern directly.
- It intentionally removes search and genre filters from the current scope.
- It keeps the top guidance stable instead of changing messages by selected count.
- It treats 3 selected titles as a minimum threshold, not a promise of deep accuracy.
