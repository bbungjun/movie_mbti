import { describe, expect, it } from 'vitest';
import { LEGACY_RESULT_COPY, RESULT_COPY } from '../data/resultCopy';
import { analyzeTasteMbti } from './analyzeTasteMbti';

const SAMPLE_RATINGS = [
  { contentId: 'squid-game', rating: 5 },
  { contentId: 'kingdom', rating: 5 },
  { contentId: 'forest-of-secrets', rating: 4 },
  { contentId: 'when-life-gives-you-tangerines', rating: 2 },
  { contentId: 'reply-1988', rating: 1 },
];

describe('analyzeTasteMbti', () => {
  it('builds a four-axis profile result for a fixed ratings fixture', () => {
    const result = analyzeTasteMbti(
      SAMPLE_RATINGS,
      'session-1',
      'result-1',
      ['dp']
    );

    expect(result.id).toBe('result-1');
    expect(result.sessionId).toBe('session-1');
    expect(result.code).toBe('CHASER');
    expect(result.topTraits).toEqual([
      'dopamine',
      'concept',
      'plotDriven',
      'novelty',
    ]);
    expect(result.axisResults.map((axis) => axis.axis)).toEqual([
      'pace',
      'drive',
      'focus',
      'texture',
    ]);
    expect(result.axisResults.map((axis) => axis.selectedCode)).toEqual([
      'D',
      'C',
      'P',
      'N',
    ]);
    expect(result.axisResults.map((axis) => axis.confidence)).toEqual([
      'high',
      'high',
      'medium',
      'medium',
    ]);
    expect(result.skippedContentIds).toEqual(['dp']);
  });

  it('keeps recommendations to unrated and unskipped contents', () => {
    const result = analyzeTasteMbti(
      SAMPLE_RATINGS,
      'session-1',
      'result-1',
      ['dp']
    );
    const excludedIds = new Set([
      ...SAMPLE_RATINGS.map((rating) => rating.contentId),
      'dp',
    ]);

    expect(result.recommendedContentIds).toHaveLength(4);
    expect(
      result.recommendedContentIds.every((contentId) => !excludedIds.has(contentId))
    ).toBe(true);
  });

  it('contains result copy for the six public result clusters', () => {
    const expectedCodes = [
      'CHASER',
      'WORLDBUILDER',
      'EMPATH',
      'OBSERVER',
      'CLOSER',
      'MOODIST',
    ];

    expect(Object.keys(RESULT_COPY).sort()).toEqual(expectedCodes.sort());
    expectedCodes.forEach((code) => {
      expect(RESULT_COPY[code].code).toBe(code);
      expect(RESULT_COPY[code].title.length).toBeGreaterThan(0);
    });
  });

  it('keeps legacy three-letter copy available for old stored results', () => {
    expect(LEGACY_RESULT_COPY.DCP.code).toBe('DCP');
    expect(LEGACY_RESULT_COPY.AER.code).toBe('AER');
    expect(LEGACY_RESULT_COPY.DCPN.code).toBe('DCPN');
  });

  it('treats low ratings as the opposite taste signal', () => {
    const liked = analyzeTasteMbti(
      [{ contentId: 'squid-game', rating: 5 }],
      'session-liked',
      'liked'
    );
    const disliked = analyzeTasteMbti(
      [{ contentId: 'squid-game', rating: 1 }],
      'session-disliked',
      'disliked'
    );

    expect(liked.code).toBe('CHASER');
    expect(disliked.code).toBe('EMPATH');
  });

  it('marks sparse or flat evidence as mixed confidence', () => {
    const result = analyzeTasteMbti(
      [
        { contentId: 'squid-game', rating: 3 },
        { contentId: 'kingdom', rating: 3 },
      ],
      'session-flat',
      'flat'
    );

    expect(result.axisResults.every((axis) => axis.confidence === 'mixed')).toBe(
      true
    );
  });
});
