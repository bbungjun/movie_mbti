import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabaseServer';
import { STREAMING_CONTENTS } from '@/features/taste/data/streamingContents';
import { analyzeTasteMbti } from '@/features/taste/lib/analyzeTasteMbti';
import { fetchTasteTmdbMetadata } from '@/features/taste/lib/tmdbClient';
import type { ContentRating, TasteMbtiResult } from '@/features/taste/types';

interface AnalyzePayload {
  ratings?: ContentRating[];
  skippedContentIds?: string[];
  sessionId?: string;
}

interface NormalizedAnalyzePayload {
  ratings: ContentRating[];
  skippedContentIds: string[];
  sessionId: string;
}

function isValidRating(value: unknown): value is ContentRating {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const rating = value as Partial<ContentRating>;
  return (
    typeof rating.contentId === 'string' &&
    typeof rating.rating === 'number' &&
    rating.rating >= 0 &&
    rating.rating <= 5
  );
}

function normalizePayload(value: unknown): NormalizedAnalyzePayload | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const payload = value as AnalyzePayload;
  const ratings = Array.isArray(payload.ratings) ? payload.ratings : [];
  const skippedContentIds = Array.isArray(payload.skippedContentIds)
    ? payload.skippedContentIds.filter((item): item is string => typeof item === 'string')
    : [];

  if (ratings.length === 0 || !ratings.every(isValidRating)) {
    return null;
  }

  return {
    ratings,
    skippedContentIds,
    sessionId:
      typeof payload.sessionId === 'string' && payload.sessionId.length > 0
        ? payload.sessionId
        : crypto.randomUUID(),
  };
}

async function persistResult(result: TasteMbtiResult) {
  const supabase = createSupabaseServerClient();
  const { error: resultError } = await supabase
    .from('taste_results')
    .upsert(
      {
        id: result.id,
        session_id: result.sessionId,
        mbti_code: result.code,
        axis_results: result.axisResults,
        top_traits: result.topTraits,
        skipped_content_ids: result.skippedContentIds,
        recommended_content_ids: result.recommendedContentIds,
        created_at: result.createdAt,
      },
      { onConflict: 'id' }
    );

  if (resultError) {
    throw resultError;
  }

  const { error: deleteError } = await supabase
    .from('taste_ratings')
    .delete()
    .eq('result_id', result.id);

  if (deleteError) {
    throw deleteError;
  }

  if (result.ratings.length === 0) {
    return;
  }

  const { error: ratingsError } = await supabase.from('taste_ratings').insert(
    result.ratings.map((rating) => ({
      result_id: result.id,
      session_id: result.sessionId,
      content_id: rating.contentId,
      rating: rating.rating,
      created_at: result.createdAt,
    }))
  );

  if (ratingsError) {
    throw ratingsError;
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const payload = normalizePayload(body);

  if (!payload) {
    return NextResponse.json(
      { error: 'Invalid analysis payload.' },
      { status: 400 }
    );
  }

  const ratedOrCandidateIds = [
    ...payload.ratings.map((rating) => rating.contentId),
    ...STREAMING_CONTENTS.map((content) => content.id),
  ];
  const tmdbMetadata = await fetchTasteTmdbMetadata(ratedOrCandidateIds);
  const result = analyzeTasteMbti(
    payload.ratings,
    payload.sessionId ?? crypto.randomUUID(),
    undefined,
    payload.skippedContentIds,
    { tmdbMetadata }
  );

  try {
    await persistResult(result);
  } catch (error) {
    console.error('Failed to persist analyzed taste result', error);
  }

  return NextResponse.json(result, { status: 201 });
}
