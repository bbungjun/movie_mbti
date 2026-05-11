import { FALLBACK_RESULT_COPY, RESULT_COPY } from '../data/resultCopy';
import { STREAMING_CONTENTS } from '../data/streamingContents';
import {
  ContentRating,
  StreamingContent,
  TasteAxisResult,
  TasteMbtiResult,
  TastePreferenceKey,
} from '../types';
import { recommendContents } from './recommendContents';

type AxisName = TasteAxisResult['axis'];
type AxisSignalMap = Record<AxisName, number>;
type AxisEvidenceMap = Record<AxisName, number>;

const RESULT_CLUSTER_CODES = [
  'CHASER',
  'WORLDBUILDER',
  'EMPATH',
  'OBSERVER',
  'CLOSER',
  'MOODIST',
] as const;

type ResultClusterCode = (typeof RESULT_CLUSTER_CODES)[number];

const AXIS_CONFIG = [
  {
    axis: 'pace',
    leftCode: 'D',
    rightCode: 'A',
    leftKey: 'dopamine',
    rightKey: 'afterglow',
    label: '반응 리듬',
    leftLabel: '도파민',
    rightLabel: '여운',
  },
  {
    axis: 'drive',
    leftCode: 'C',
    rightCode: 'E',
    leftKey: 'concept',
    rightKey: 'emotionDriven',
    label: '작품 구동력',
    leftLabel: '설정 주도',
    rightLabel: '정서 주도',
  },
  {
    axis: 'focus',
    leftCode: 'P',
    rightCode: 'R',
    leftKey: 'plotDriven',
    rightKey: 'relationshipDriven',
    label: '몰입 포인트',
    leftLabel: '이야기 전개',
    rightLabel: '관계 주도',
  },
  {
    axis: 'texture',
    leftCode: 'N',
    rightCode: 'S',
    leftKey: 'novelty',
    rightKey: 'closure',
    label: '감상 질감',
    leftLabel: '새로움',
    rightLabel: '완성감',
  },
] as const;

const AXIS_WEIGHT_FLOOR = 0.15;
const AXIS_WEIGHT_POWER = 3;
const CONTENT_WEIGHT_BASE = 0.45;
const CONTENT_WEIGHT_RANGE = 0.55;
const RELATIVE_BLEND = 0.15;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getRatingWeight(rating: number) {
  return clamp((rating - 3) / 2, -1, 1);
}

function getRelativeWeight(rating: number, averageRating: number) {
  return clamp((rating - averageRating) / 2, -1, 1);
}

function createEmptyAxisMap(): AxisSignalMap {
  return {
    pace: 0,
    drive: 0,
    focus: 0,
    texture: 0,
  };
}

function getContentAxisSignals(content: StreamingContent): AxisSignalMap {
  const { profileAxes, traits } = content;

  return {
    pace: (profileAxes.dopamine - profileAxes.afterglow) / 100,
    drive: (profileAxes.concept - profileAxes.emotionDriven) / 100,
    focus: (profileAxes.plotDriven - profileAxes.relationshipDriven) / 100,
    texture: (traits.novelty - traits.closure) / 100,
  };
}

function getAxisProminenceWeights(signals: AxisSignalMap): AxisSignalMap {
  const maxSignal = Math.max(
    ...Object.values(signals).map((value) => Math.abs(value)),
    0
  );

  if (maxSignal < 0.0001) {
    return {
      pace: AXIS_WEIGHT_FLOOR,
      drive: AXIS_WEIGHT_FLOOR,
      focus: AXIS_WEIGHT_FLOOR,
      texture: AXIS_WEIGHT_FLOOR,
    };
  }

  return Object.fromEntries(
    Object.entries(signals).map(([axis, value]) => {
      const ratio = Math.abs(value) / maxSignal;
      const weight =
        AXIS_WEIGHT_FLOOR +
        (1 - AXIS_WEIGHT_FLOOR) * Math.pow(ratio, AXIS_WEIGHT_POWER);
      return [axis, weight];
    })
  ) as AxisSignalMap;
}

function getContentWeight(content: StreamingContent) {
  const { profileAxes, traits } = content;
  const pairGaps = [
    Math.abs(profileAxes.dopamine - profileAxes.afterglow),
    Math.abs(profileAxes.concept - profileAxes.emotionDriven),
    Math.abs(profileAxes.plotDriven - profileAxes.relationshipDriven),
    Math.abs(traits.novelty - traits.closure),
  ];
  const strongestGap = Math.max(...pairGaps, 0) / 100;
  return CONTENT_WEIGHT_BASE + strongestGap * CONTENT_WEIGHT_RANGE;
}

function getRatingVariance(ratings: ContentRating[]) {
  if (ratings.length < 2) return 0;

  const average =
    ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length;
  return (
    ratings.reduce(
      (sum, rating) => sum + Math.pow(rating.rating - average, 2),
      0
    ) / ratings.length
  );
}

function getAxisScores(
  ratedContents: Array<{ rating: ContentRating; content: StreamingContent }>
) {
  if (ratedContents.length === 0) {
    return {
      scores: createEmptyAxisMap(),
      evidence: createEmptyAxisMap(),
      ratingVariance: 0,
      sampleSize: 0,
    };
  }

  const averageRating =
    ratedContents.reduce((sum, item) => sum + item.rating.rating, 0) /
    ratedContents.length;

  const baseNumerator = createEmptyAxisMap();
  const baseDenominator = createEmptyAxisMap();
  const relativeNumerator = createEmptyAxisMap();
  const relativeDenominator = createEmptyAxisMap();
  const evidence = createEmptyAxisMap();

  ratedContents.forEach((item) => {
    const signals = getContentAxisSignals(item.content);
    const prominenceWeights = getAxisProminenceWeights(signals);
    const contentWeight = getContentWeight(item.content);
    const ratingWeight = getRatingWeight(item.rating.rating);
    const relativeWeight = getRelativeWeight(item.rating.rating, averageRating);

    AXIS_CONFIG.forEach(({ axis }) => {
      const effectiveWeight = prominenceWeights[axis] * contentWeight;
      const signal = signals[axis];

      baseNumerator[axis] += ratingWeight * signal * effectiveWeight;
      baseDenominator[axis] += Math.abs(ratingWeight) * effectiveWeight;

      relativeNumerator[axis] += relativeWeight * signal * effectiveWeight;
      relativeDenominator[axis] += Math.abs(relativeWeight) * effectiveWeight;

      evidence[axis] += Math.abs(signal) * Math.abs(ratingWeight) * effectiveWeight;
    });
  });

  const scores = AXIS_CONFIG.reduce((acc, { axis }) => {
    const baseScore =
      baseDenominator[axis] > 0
        ? baseNumerator[axis] / baseDenominator[axis]
        : 0;
    const relativeScore =
      relativeDenominator[axis] > 0
        ? relativeNumerator[axis] / relativeDenominator[axis]
        : 0;

    acc[axis] = clamp(
      baseScore * (1 - RELATIVE_BLEND) + relativeScore * RELATIVE_BLEND,
      -1,
      1
    );

    return acc;
  }, createEmptyAxisMap());

  return {
    scores,
    evidence,
    ratingVariance: getRatingVariance(ratedContents.map((item) => item.rating)),
    sampleSize: ratedContents.length,
  };
}

function getConfidence(
  axisScore: number,
  axisEvidence: number,
  sampleSize: number,
  ratingVariance: number
): TasteAxisResult['confidence'] {
  const sampleFactor = clamp(sampleSize / 6, 0.2, 1);
  const varianceFactor = clamp(ratingVariance / 2, 0.35, 1);
  const evidenceFactor = clamp(axisEvidence / Math.max(sampleSize, 1), 0, 1);
  const confidenceScore =
    Math.abs(axisScore) * 0.58 +
    sampleFactor * 0.18 +
    varianceFactor * 0.12 +
    evidenceFactor * 0.12;

  if (Math.abs(axisScore) < 0.12 || sampleSize < 2) return 'mixed';
  if (confidenceScore >= 0.52) return 'high';
  if (confidenceScore >= 0.32) return 'medium';
  return 'mixed';
}

function pickTieBreaker(seed: string, leftCode: string, rightCode: string) {
  const hash = Array.from(seed).reduce(
    (acc, character) => acc + character.charCodeAt(0),
    0
  );
  return hash % 2 === 0 ? leftCode : rightCode;
}

function buildAxisResult(
  config: (typeof AXIS_CONFIG)[number],
  axisScore: number,
  axisEvidence: number,
  sampleSize: number,
  ratingVariance: number,
  sessionId: string
): TasteAxisResult {
  const leftScore = clamp(0.5 + axisScore / 2, 0, 1);
  const rightScore = clamp(0.5 - axisScore / 2, 0, 1);
  const confidence = getConfidence(
    axisScore,
    axisEvidence,
    sampleSize,
    ratingVariance
  );
  const selectedCode =
    Math.abs(axisScore) < 0.08
      ? pickTieBreaker(
          `${sessionId}:${config.axis}`,
          config.leftCode,
          config.rightCode
        )
      : axisScore >= 0
        ? config.leftCode
        : config.rightCode;

  return {
    axis: config.axis,
    leftCode: config.leftCode,
    rightCode: config.rightCode,
    selectedCode,
    label: config.label,
    leftLabel: config.leftLabel,
    rightLabel: config.rightLabel,
    confidence,
    leftScore,
    rightScore,
  };
}

function getTopTraits(
  axisScores: AxisSignalMap,
  axisResults: TasteAxisResult[]
): TastePreferenceKey[] {
  const selectedKeys = AXIS_CONFIG.map((config) => {
    const axisResult = axisResults.find((item) => item.axis === config.axis);
    const selectedCode = axisResult?.selectedCode ?? config.leftCode;

    return {
      key:
        selectedCode === config.leftCode ? config.leftKey : config.rightKey,
      weight: Math.abs(axisScores[config.axis]),
    };
  });

  return selectedKeys
    .sort((a, b) => b.weight - a.weight)
    .map((item) => item.key);
}

function normalizePositive(value: number) {
  return clamp((value + 1) / 2, 0, 1);
}

function getResultClusterCode(axisScores: AxisSignalMap): ResultClusterCode {
  const d = normalizePositive(axisScores.pace);
  const a = 1 - d;
  const c = normalizePositive(axisScores.drive);
  const e = 1 - c;
  const p = normalizePositive(axisScores.focus);
  const r = 1 - p;
  const n = normalizePositive(axisScores.texture);
  const s = 1 - n;

  const clusterScores: Record<ResultClusterCode, number> = {
    CHASER: d * 0.34 + p * 0.28 + n * 0.22 + c * 0.16,
    WORLDBUILDER: c * 0.36 + n * 0.24 + p * 0.2 + a * 0.2,
    EMPATH: e * 0.34 + r * 0.28 + a * 0.24 + s * 0.14,
    OBSERVER: r * 0.36 + e * 0.22 + c * 0.18 + s * 0.14 + d * 0.1,
    CLOSER: s * 0.34 + p * 0.3 + c * 0.2 + e * 0.16,
    MOODIST: a * 0.38 + s * 0.24 + r * 0.22 + e * 0.16,
  };

  return RESULT_CLUSTER_CODES.reduce((bestCode, code) =>
    clusterScores[code] > clusterScores[bestCode] ? code : bestCode
  );
}

export function analyzeTasteMbti(
  ratings: ContentRating[],
  sessionId: string,
  id: string = crypto.randomUUID(),
  skippedContentIds: string[] = []
): TasteMbtiResult {
  const ratedContents = ratings
    .map((rating) => ({
      rating,
      content: STREAMING_CONTENTS.find((item) => item.id === rating.contentId),
    }))
    .filter(
      (item): item is { rating: ContentRating; content: StreamingContent } =>
        Boolean(item.content)
    );

  const { scores, evidence, ratingVariance, sampleSize } =
    getAxisScores(ratedContents);
  const axisResults = AXIS_CONFIG.map((config) =>
    buildAxisResult(
      config,
      scores[config.axis],
      (evidence as AxisEvidenceMap)[config.axis],
      sampleSize,
      ratingVariance,
      sessionId
    )
  );

  const code = getResultClusterCode(scores);
  const copy = RESULT_COPY[code] ?? FALLBACK_RESULT_COPY;

  return {
    ...copy,
    code,
    id,
    sessionId,
    axisResults,
    topTraits: getTopTraits(scores, axisResults),
    ratings,
    skippedContentIds,
    recommendedContentIds: recommendContents(
      ratings,
      axisResults,
      skippedContentIds
    ),
    createdAt: new Date().toISOString(),
  };
}
