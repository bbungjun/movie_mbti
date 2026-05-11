import { STREAMING_CONTENTS } from '../data/streamingContents';
import {
  ContentRating,
  StreamingContent,
  TasteAxisResult,
  TasteProfileAxes,
} from '../types';

const PROFILE_KEYS: Array<keyof TasteProfileAxes> = [
  'dopamine',
  'afterglow',
  'concept',
  'emotionDriven',
  'plotDriven',
  'relationshipDriven',
];

const RECOMMENDATION_LIMIT = 4;
const MAX_L2_DISTANCE = 100 * Math.sqrt(PROFILE_KEYS.length);
const BAYESIAN_PRIOR_AVERAGE = 3.7;
const BAYESIAN_PRIOR_WEIGHT = 6;

interface ScoredContent {
  content: StreamingContent;
  dominantGenre: string | null;
  dominantTrait: keyof TasteProfileAxes;
  score: number;
}

export interface RecommendationAnalytics {
  contentId: string;
  averageRating: number;
  adjustedAverageRating?: number;
  votes: number;
}

function buildTasteProfile(ratings: ContentRating[]) {
  const ratedContents = ratings
    .map((rating) => ({
      rating,
      content: STREAMING_CONTENTS.find((item) => item.id === rating.contentId),
    }))
    .filter(
      (item): item is { rating: ContentRating; content: StreamingContent } =>
        Boolean(item.content)
    );

  if (ratedContents.length === 0) {
    return null;
  }

  const weightedTotals = ratedContents.reduce(
    (acc, item) => {
      const weight = Math.max(0.1, item.rating.rating);
      const { profileAxes } = item.content;

      PROFILE_KEYS.forEach((key) => {
        acc[key] += profileAxes[key] * weight;
      });
      acc.totalWeight += weight;
      return acc;
    },
    {
      dopamine: 0,
      afterglow: 0,
      concept: 0,
      emotionDriven: 0,
      plotDriven: 0,
      relationshipDriven: 0,
      totalWeight: 0,
    }
  );

  const totalWeight = weightedTotals.totalWeight || 1;

  return {
    dopamine: weightedTotals.dopamine / totalWeight,
    afterglow: weightedTotals.afterglow / totalWeight,
    concept: weightedTotals.concept / totalWeight,
    emotionDriven: weightedTotals.emotionDriven / totalWeight,
    plotDriven: weightedTotals.plotDriven / totalWeight,
    relationshipDriven: weightedTotals.relationshipDriven / totalWeight,
  };
}

function getAxisScore(content: StreamingContent, axes: TasteAxisResult[]) {
  return axes.reduce((score, axis) => {
    if (axis.selectedCode === 'D') return score + content.profileAxes.dopamine;
    if (axis.selectedCode === 'A') return score + content.profileAxes.afterglow;
    if (axis.selectedCode === 'C') return score + content.profileAxes.concept;
    if (axis.selectedCode === 'E') return score + content.profileAxes.emotionDriven;
    if (axis.selectedCode === 'P') return score + content.profileAxes.plotDriven;
    if (axis.selectedCode === 'R') return score + content.profileAxes.relationshipDriven;
    if (axis.selectedCode === 'N') return score + content.traits.novelty;
    if (axis.selectedCode === 'S') return score + content.traits.closure;
    return score;
  }, 0);
}

function getGenreSimilarity(content: StreamingContent, reference: StreamingContent) {
  const referenceGenres = new Set(reference.genres);
  const sharedCount = content.genres.filter((genre) =>
    referenceGenres.has(genre)
  ).length;
  return sharedCount / Math.max(content.genres.length, reference.genres.length, 1);
}

function getProfileSimilarity(
  content: StreamingContent,
  profile: TasteProfileAxes | null
) {
  if (!profile) return 0;

  const { profileAxes: contentProfile } = content;
  const squaredDistance = PROFILE_KEYS.reduce(
    (sum, key) => sum + Math.pow(contentProfile[key] - profile[key], 2),
    0
  );

  return 1 - Math.sqrt(squaredDistance) / MAX_L2_DISTANCE;
}

function getPreferenceReferences(ratings: ContentRating[]) {
  const ratedContents = ratings
    .map((rating) => ({
      rating,
      content: STREAMING_CONTENTS.find((item) => item.id === rating.contentId),
    }))
    .filter(
      (item): item is { rating: ContentRating; content: StreamingContent } =>
        Boolean(item.content)
    );

  const highRatedContents = ratedContents.filter((item) => item.rating.rating >= 4);
  if (highRatedContents.length > 0) return highRatedContents;

  return ratedContents.filter((item) => item.rating.rating >= 3);
}

function getDislikePenalty(content: StreamingContent, ratings: ContentRating[]) {
  const dislikedContents = ratings
    .filter((rating) => rating.rating <= 2)
    .map((rating) =>
      STREAMING_CONTENTS.find((item) => item.id === rating.contentId)
    )
    .filter((item): item is StreamingContent => Boolean(item));

  if (dislikedContents.length === 0) return 0;

  const strongestSimilarity = Math.max(
    ...dislikedContents.map((reference) =>
      getProfileSimilarity(content, reference.profileAxes)
    )
  );

  return strongestSimilarity * 18;
}

function getAnalyticsScore(
  content: StreamingContent,
  analyticsByContentId: Map<string, RecommendationAnalytics>
) {
  const analytics = analyticsByContentId.get(content.id);
  if (!analytics) return 0;

  const adjustedAverageRating =
    analytics.adjustedAverageRating ??
    (analytics.averageRating * analytics.votes +
      BAYESIAN_PRIOR_AVERAGE * BAYESIAN_PRIOR_WEIGHT) /
      (analytics.votes + BAYESIAN_PRIOR_WEIGHT);
  const confidence = Math.min(1, analytics.votes / 12);

  return ((adjustedAverageRating - BAYESIAN_PRIOR_AVERAGE) / 1.3) * 18 * confidence;
}

function getDominantTrait(content: StreamingContent) {
  return PROFILE_KEYS.reduce((bestKey, key) =>
    content.profileAxes[key] > content.profileAxes[bestKey] ? key : bestKey
  );
}

function selectDiverseRecommendations(scoredContents: ScoredContent[]) {
  const selected: ScoredContent[] = [];
  const genreCounts = new Map<string, number>();
  const traitCounts = new Map<string, number>();

  for (const item of scoredContents) {
    const genreCount = item.dominantGenre
      ? genreCounts.get(item.dominantGenre) ?? 0
      : 0;
    const traitCount = traitCounts.get(item.dominantTrait) ?? 0;

    if (
      selected.length < RECOMMENDATION_LIMIT - 1 &&
      (genreCount >= 2 || traitCount >= 2)
    ) {
      continue;
    }

    selected.push(item);

    if (item.dominantGenre) {
      genreCounts.set(item.dominantGenre, genreCount + 1);
    }
    traitCounts.set(item.dominantTrait, traitCount + 1);

    if (selected.length >= RECOMMENDATION_LIMIT) {
      break;
    }
  }

  if (selected.length < RECOMMENDATION_LIMIT) {
    scoredContents.forEach((item) => {
      if (
        selected.length < RECOMMENDATION_LIMIT &&
        !selected.some((selectedItem) => selectedItem.content.id === item.content.id)
      ) {
        selected.push(item);
      }
    });
  }

  return selected;
}

export function recommendContents(
  ratings: ContentRating[],
  axes: TasteAxisResult[],
  skippedContentIds: string[] = [],
  analytics: RecommendationAnalytics[] = []
): string[] {
  const ratedIds = new Set(ratings.map((rating) => rating.contentId));
  const skippedIds = new Set(skippedContentIds);
  const preferenceReferences = getPreferenceReferences(ratings);
  const tasteProfile = buildTasteProfile(ratings);
  const analyticsByContentId = new Map(
    analytics.map((item) => [item.contentId, item])
  );

  const scoredContents = STREAMING_CONTENTS
    .filter((content) => !ratedIds.has(content.id) && !skippedIds.has(content.id))
    .map<ScoredContent>((content) => {
      const referenceScore = preferenceReferences.reduce((sum, reference) => {
        const genreScore = getGenreSimilarity(content, reference.content) * 24;
        const profileScore =
          getProfileSimilarity(content, reference.content.profileAxes) * 22;
        const ratingWeight = Math.max(0, reference.rating.rating - 2) / 3;
        return sum + (genreScore + profileScore) * ratingWeight;
      }, 0);
      const averageReferenceScore =
        preferenceReferences.length > 0
          ? referenceScore / preferenceReferences.length
          : 0;
      const personalProfileScore = getProfileSimilarity(content, tasteProfile) * 34;
      const axisScore = getAxisScore(content, axes) * 0.055;
      const analyticsScore = getAnalyticsScore(content, analyticsByContentId);
      const dislikePenalty = getDislikePenalty(content, ratings);
      const score =
        averageReferenceScore +
        personalProfileScore +
        axisScore +
        analyticsScore -
        dislikePenalty;

      return {
        content,
        dominantGenre: content.genres[0] ?? null,
        dominantTrait: getDominantTrait(content),
        score,
      };
    })
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return left.content.id.localeCompare(right.content.id);
    });

  return selectDiverseRecommendations(scoredContents).map(
    (item) => item.content.id
  );
}
