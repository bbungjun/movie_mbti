import { ContentRating, StreamingContent } from '../types';

export const MIN_WATCHED_SELECTION_COUNT = 3;
export const STABLE_ANALYSIS_RATING_COUNT = 7;
export const MODERATE_ANALYSIS_RATING_COUNT = 4;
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

export function orderSelectionCatalogContents(contents: StreamingContent[]) {
  const featuredRank = new Map(
    FEATURED_SELECTION_IDS.map((contentId, index) => [contentId, index])
  );

  return [...contents].sort((left, right) => {
    const leftRank = featuredRank.get(left.id);
    const rightRank = featuredRank.get(right.id);

    if (leftRank !== undefined && rightRank !== undefined) {
      return leftRank - rightRank;
    }

    if (leftRank !== undefined) return -1;
    if (rightRank !== undefined) return 1;

    return contents.indexOf(left) - contents.indexOf(right);
  });
}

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
  const hasUsefulVariety = ratedGenres.size >= 3;

  if (ratings.length >= STABLE_ANALYSIS_RATING_COUNT && hasUsefulVariety) {
    return {
      level: 'stable',
      label: '안정적인 분석',
      body: '평가한 작품들에서 취향 패턴이 비교적 안정적으로 나타났어요.',
    };
  }

  if (ratings.length >= MODERATE_ANALYSIS_RATING_COUNT) {
    return {
      level: 'moderate',
      label: '보통 신뢰도',
      body: '시청한 작품 평점에서 취향을 해석할 만한 신호가 보이고 있어요.',
    };
  }

  return {
    level: 'light',
    label: '가벼운 추정',
    body: '현재 평가한 작품 기준으로는 취향 신호가 조금씩 보이는 단계예요.',
  };
}
