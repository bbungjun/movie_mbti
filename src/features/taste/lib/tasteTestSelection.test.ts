import { describe, expect, it } from 'vitest';
import {
  MIN_WATCHED_SELECTION_COUNT,
  getTasteResultConfidence,
  getWatchedSelectionStatus,
  normalizeSelectedContentIds,
  orderSelectedContents,
  orderSelectionCatalogContents,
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
    expect(
      orderSelectedContents(contents, ['kingdom', 'missing', 'signal']).map(
        (item) => item.id
      )
    ).toEqual(['signal', 'kingdom']);
  });

  it('normalizes selected ids to known unique catalog ids', () => {
    expect(
      normalizeSelectedContentIds(contents, [
        'signal',
        'signal',
        'missing',
        'kingdom',
      ])
    ).toEqual(['signal', 'kingdom']);
  });

  it('moves recognizable featured titles to the front of the selection catalog', () => {
    const catalog = [
      { id: 'unknown-a' },
      { id: 'signal' },
      { id: 'unknown-b' },
      { id: 'squid-game' },
    ] as StreamingContent[];

    expect(orderSelectionCatalogContents(catalog).map((item) => item.id)).toEqual([
      'squid-game',
      'signal',
      'unknown-a',
      'unknown-b',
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
