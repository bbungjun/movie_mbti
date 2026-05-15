# Seen Content Selection Taste Test Design

## Context

The current service asks users to rate a random set of content, then produces a taste type and recommendations. Beta feedback showed a trust problem: users often see titles they have not watched, feel awkward skipping or rating too few items, and then doubt the accuracy of the result page.

The product goal is not only to recommend content. The stronger positioning is: help users understand their own viewing taste deeply. For that to feel credible, the first screen and test flow must make the promise clear:

1. Pick content you have actually watched.
2. Rate those watched items.
3. Receive a deeper analysis of your taste.

## Product Principle

The service should feel like a personal taste diagnosis based on real viewing memory, not a generic MBTI quiz. Every major screen should reinforce that the analysis comes from the user's own watched content.

## Recommended Approach

Use the flow:

`Landing / value proposition -> Seen content selection -> Rating selected content -> Analysis -> Result`

This directly addresses the beta issue while preserving the existing analysis engine. The main improvement is input quality: the algorithm receives ratings only for content the user recognizes, so users are more likely to trust both the process and the result.

## First Screen UX

The first viewport should clearly answer three questions:

- What is this site?
- What will I do here?
- What will I get at the end?

Recommended first-screen message:

> Pick the shows and movies you have watched. Rate them. Get a detailed map of your viewing taste.

The Korean production copy can be warmer, but it should keep those three ideas explicit. Avoid vague phrases like "find your type" alone, because that undersells the deeper taste-analysis purpose.

The primary CTA should communicate the first concrete action, such as "Start by choosing watched titles" rather than a generic "Start". Supporting copy should mention that the result is based on watched content and becomes more accurate as the user rates more items.

## Seen Content Selection Step

Users see a poster grid of available content and select titles they have watched. This step comes before any rating controls.

Required behavior:

- Show content as poster cards with title, year, and compact genre/provider cues.
- Allow multi-select by clicking/tapping a card.
- Keep selected cards visually distinct.
- Show a selected count.
- Require a minimum number of selected items before continuing.
- Provide a clear empty/help state if the user does not recognize enough titles.

Initial minimum:

- Minimum to continue: 3 watched items.
- Recommended accuracy message: 7 or more watched items.

The app should not block users who have only watched a few items, but it should label the result as less confident later.

## Rating Step

After selection, users rate only the titles they selected. The existing 1-5 rating control can stay, but the surrounding copy should remind users that ratings power the taste analysis.

Required behavior:

- Preserve previous/next navigation.
- Do not include "not watched" as the primary action in this step, because the user already selected watched content.
- Provide a way to remove a mistakenly selected item or mark it as not watched.
- Require at least one valid rating to analyze, while encouraging more ratings for accuracy.

## Result Accuracy And Confidence

The result page should be honest about confidence. This makes the service feel more analytical and less like a random quiz.

Confidence signals:

- Number of rated items.
- Genre/content diversity.
- Whether ratings are polarized enough to reveal taste.
- Whether too many ratings cluster around 3.

Suggested labels:

- Light estimate: 1-3 rated items.
- Moderate analysis: 4-6 rated items.
- Stable analysis: 7 or more rated items with reasonable variety.

The result copy should avoid overclaiming when confidence is low. For example:

- Low confidence: "Based on your current ratings, these taste signals are starting to appear."
- Higher confidence: "Your ratings show this taste pattern consistently."

## Recommendation Role

Recommendations should support the taste analysis rather than dominate it. The main result should explain the user's taste profile first, then recommend content as evidence-based next steps.

Future same-type analytics can strengthen this:

- Show titles that the same taste type gave the most 5-star ratings.
- Explain when a recommendation is personal, same-type validated, or both.
- Avoid recommending content the user already rated or removed.

## Data Flow

Current implementation points:

- `useTasteTestSession` currently selects random test content.
- `RatingControls` already supports 1-5 ratings.
- `/api/taste-results/analyze` already receives ratings and skipped IDs.
- `analyzeTasteMbti` can continue using the same `ContentRating[]` input.

Needed state additions:

- A test phase such as `selecting` and `rating`.
- A list of selected watched content IDs.
- Rating queue derived from selected watched content IDs.
- Optional count/diversity metadata for result confidence.

The analysis algorithm does not need to be rewritten for the first version. The main behavioral change is replacing random forced exposure with user-selected watched content.

## Error And Edge Cases

- If the user selects fewer than 3 items, show a friendly prompt to select more.
- If the catalog is too small for a user, provide a path to continue with low confidence or restart after more catalog expansion.
- If a selected item is removed during rating, remove its rating and update progress.
- If all selected items are removed, return to selection.
- If server analysis fails, the existing client fallback should still work.

## Testing Strategy

Unit and component-level tests should cover:

- Selected watched content IDs become the rating queue.
- Minimum selected count controls whether the user can continue.
- Removing a selected item updates the queue and ratings.
- Existing analysis still receives valid `ContentRating[]`.
- Result confidence label is calculated from rating count and diversity.

Manual QA should verify:

- A new user understands the service from the first screen.
- Users can select watched content on mobile without accidental taps.
- The rating step contains only selected watched content.
- Result copy clearly states that analysis is based on the user's ratings.

## Out Of Scope For This Iteration

- Free-text content search.
- User-created content entries.
- Full external watch-history import.
- A complete recommendation engine rewrite.
- Expanding the catalog itself, though the new flow will make catalog gaps easier to notice.

## Open Product Question

The main remaining product question is catalog breadth. Even with a better selection flow, users need enough recognizable titles. If beta users still cannot find enough watched content, the next high-impact step is expanding the content catalog by popular Korean and global movies/series across major platforms.
