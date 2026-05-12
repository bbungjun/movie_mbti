import { describe, expect, it } from 'vitest';
import { TasteAxisResult, TmdbContentMetadata } from '../types';
import { recommendContents } from './recommendContents';

const SAMPLE_RATINGS = [
  { contentId: 'squid-game', rating: 5 },
  { contentId: 'kingdom', rating: 5 },
  { contentId: 'forest-of-secrets', rating: 4 },
  { contentId: 'when-life-gives-you-tangerines', rating: 2 },
  { contentId: 'reply-1988', rating: 1 },
];

const SAMPLE_AXES: TasteAxisResult[] = [
  {
    axis: 'pace',
    leftCode: 'D',
    rightCode: 'A',
    selectedCode: 'D',
    label: '반응 리듬',
    leftLabel: '도파민',
    rightLabel: '여운',
    confidence: 'high',
    leftScore: 0.91,
    rightScore: 0.09,
  },
  {
    axis: 'drive',
    leftCode: 'C',
    rightCode: 'E',
    selectedCode: 'C',
    label: '작품 구동축',
    leftLabel: '설정 주도',
    rightLabel: '정서 주도',
    confidence: 'high',
    leftScore: 0.87,
    rightScore: 0.13,
  },
  {
    axis: 'focus',
    leftCode: 'P',
    rightCode: 'R',
    selectedCode: 'P',
    label: '몰입 포인트',
    leftLabel: '이야기 전개',
    rightLabel: '관계 주도',
    confidence: 'medium',
    leftScore: 0.69,
    rightScore: 0.31,
  },
  {
    axis: 'texture',
    leftCode: 'N',
    rightCode: 'S',
    selectedCode: 'N',
    label: '감상 질감',
    leftLabel: '새로움',
    rightLabel: '완성감',
    confidence: 'medium',
    leftScore: 0.62,
    rightScore: 0.38,
  },
];

describe('recommendContents', () => {
  it('returns stable recommendations aligned to the selected axes', () => {
    const recommendations = recommendContents(SAMPLE_RATINGS, SAMPLE_AXES, ['dp']);

    expect(recommendations).toEqual([
      'the-8-show',
      'a-killer-paradox',
      'mask-girl',
      'gyeongseong-creature',
    ]);
  });

  it('never recommends already rated or skipped contents', () => {
    const recommendations = recommendContents(SAMPLE_RATINGS, SAMPLE_AXES, ['dp']);
    const excludedIds = new Set([
      ...SAMPLE_RATINGS.map((rating) => rating.contentId),
      'dp',
    ]);

    expect(recommendations.every((contentId) => !excludedIds.has(contentId))).toBe(
      true
    );
    expect(new Set(recommendations).size).toBe(recommendations.length);
  });

  it('keeps exclusion rules when TMDB metadata is available', () => {
    const tmdbMetadata: TmdbContentMetadata[] = [
      ...SAMPLE_RATINGS.map((rating) => rating.contentId),
      'the-8-show',
      'a-killer-paradox',
      'dp',
    ].map((contentId, index) => ({
      contentId,
      tmdbId: 2000 + index,
      mediaType: 'tv',
      voteAverage: 8,
      voteCount: 1200,
      popularity: 80,
      runtime: 55,
      keywords: ['survival', 'mystery', 'crime'],
      cast: [],
      directors: [],
      creators: [],
    }));
    const recommendations = recommendContents(
      SAMPLE_RATINGS,
      SAMPLE_AXES,
      ['dp'],
      [],
      tmdbMetadata
    );
    const excludedIds = new Set([
      ...SAMPLE_RATINGS.map((rating) => rating.contentId),
      'dp',
    ]);

    expect(recommendations).toHaveLength(4);
    expect(recommendations.every((contentId) => !excludedIds.has(contentId))).toBe(
      true
    );
  });

  it('uses analytics as a Bayesian boost when enough same-type ratings exist', () => {
    const recommendations = recommendContents(SAMPLE_RATINGS, SAMPLE_AXES, ['dp'], [
      {
        contentId: 'signal',
        averageRating: 5,
        adjustedAverageRating: 5,
        votes: 100,
      },
    ]);

    expect(recommendations[0]).toBe('signal');
  });
});
