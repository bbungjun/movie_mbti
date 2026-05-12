export type ContentType = 'movie' | 'series';

export interface TasteTraits {
  /** 사건 밀도, 긴장감, 액션성 */
  stimulation: number;
  /** 감정선, 여운, 내면 묘사 */
  emotion: number;
  /** 세계관, 설정 신선도, 콘셉트의 강도 */
  imagination: number;
  /** 생활감, 사회성, 현실적 설득력 */
  realism: number;
  /** 이야기 전개 정교함, 복선/회수, 완성도 */
  structure: number;
  /** 캐릭터 관계, 케미, 공감성 */
  relationship: number;
  /** 결말 만족도, 정리감, 완주 보상 */
  closure: number;
  /** 변주, 예측불가, 형식적 새로움 */
  novelty: number;
}

export interface TasteProfileAxes {
  dopamine: number;
  afterglow: number;
  concept: number;
  emotionDriven: number;
  plotDriven: number;
  relationshipDriven: number;
}

export type TastePreferenceKey = keyof TasteProfileAxes | keyof TasteTraits;

export interface StreamingContent {
  id: string;
  title: string;
  type: ContentType;
  tmdbId?: number;
  tmdbMediaType?: 'movie' | 'tv';
  genres: string[];
  posterPath: string | null;
  year: string;
  summary: string;
  providers: string[];
  traits: TasteTraits;
  profileAxes: TasteProfileAxes;
}

export interface ContentRating {
  contentId: string;
  rating: number;
}

export interface TasteAxisResult {
  axis: 'pace' | 'drive' | 'focus' | 'texture';
  leftCode: string;
  rightCode: string;
  selectedCode: string;
  label: string;
  leftLabel: string;
  rightLabel: string;
  confidence: 'high' | 'medium' | 'mixed';
  leftScore: number;
  rightScore: number;
}

export interface TasteAnalysisInsight {
  axis: TasteAxisResult['axis'];
  title: string;
  body: string;
  evidence: string[];
}

export interface TmdbContentMetadata {
  contentId: string;
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  voteAverage: number;
  voteCount: number;
  popularity: number;
  runtime: number | null;
  keywords: string[];
  cast: string[];
  directors: string[];
  creators: string[];
}

export interface RecommendationReason {
  contentId: string;
  score: number;
  components: {
    personalProfile: number;
    genre: number;
    traitVector: number;
    tmdbMetadata: number;
    sameTypeAnalytics: number;
    dislikePenalty: number;
    diversityPenalty: number;
  };
}

export interface TasteResultCopy {
  code: string;
  title: string;
  subtitle: string;
  description: string;
  strengths: string[];
  watchStyle: string;
}

export interface TasteProfileResult extends TasteResultCopy {
  id: string;
  sessionId: string;
  axisResults: TasteAxisResult[];
  topTraits: TastePreferenceKey[];
  ratings: ContentRating[];
  skippedContentIds: string[];
  recommendedContentIds: string[];
  analysisInsights?: TasteAnalysisInsight[];
  recommendationReasons?: RecommendationReason[];
  createdAt: string;
}

export type TasteMbtiResult = TasteProfileResult;

export interface TasteAnalyticsContent {
  contentId: string;
  averageRating: number;
  adjustedAverageRating: number;
  votes: number;
}

export interface TasteAnalyticsResult {
  code: string;
  topRatedContents: TasteAnalyticsContent[];
}
