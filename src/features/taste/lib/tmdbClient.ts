import { STREAMING_CONTENTS } from '../data/streamingContents';
import { StreamingContent, TmdbContentMetadata } from '../types';

const TMDB_API_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_METADATA_CONCURRENCY = 6;
const metadataCache = new Map<string, Promise<TmdbContentMetadata | null>>();

interface TmdbSearchResult {
  id: number;
  media_type?: 'movie' | 'tv';
}

interface TmdbDetailsResponse {
  id: number;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  runtime?: number | null;
  episode_run_time?: number[];
  keywords?: {
    keywords?: Array<{ name: string }>;
    results?: Array<{ name: string }>;
  };
  credits?: {
    cast?: Array<{ name: string }>;
    crew?: Array<{ name: string; job?: string }>;
  };
  created_by?: Array<{ name: string }>;
}

function getToken() {
  return process.env.TMDB_READ_ACCESS_TOKEN;
}

function getMediaType(content: StreamingContent): 'movie' | 'tv' {
  return content.tmdbMediaType ?? (content.type === 'movie' ? 'movie' : 'tv');
}

async function tmdbFetch<T>(path: string, token: string): Promise<T | null> {
  const response = await fetch(`${TMDB_API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    next: { revalidate: 60 * 60 * 24 },
  });

  if (!response.ok) {
    return null;
  }

  return response.json() as Promise<T>;
}

async function findTmdbId(
  content: StreamingContent,
  token: string
): Promise<number | null> {
  if (content.tmdbId) {
    return content.tmdbId;
  }

  const mediaType = getMediaType(content);
  const params = new URLSearchParams({
    query: content.title,
    include_adult: 'false',
    language: 'ko-KR',
  });
  const yearKey = mediaType === 'movie' ? 'year' : 'first_air_date_year';
  params.set(yearKey, content.year);

  const search = await tmdbFetch<{ results?: TmdbSearchResult[] }>(
    `/search/${mediaType}?${params.toString()}`,
    token
  );

  return search?.results?.[0]?.id ?? null;
}

function normalizeDetails(
  content: StreamingContent,
  tmdbId: number,
  details: TmdbDetailsResponse
): TmdbContentMetadata {
  const mediaType = getMediaType(content);
  const keywordItems =
    mediaType === 'movie'
      ? details.keywords?.keywords
      : details.keywords?.results;
  const directors =
    details.credits?.crew
      ?.filter((person) => person.job === 'Director')
      .map((person) => person.name)
      .slice(0, 5) ?? [];

  return {
    contentId: content.id,
    tmdbId,
    mediaType,
    voteAverage: details.vote_average ?? 0,
    voteCount: details.vote_count ?? 0,
    popularity: details.popularity ?? 0,
    runtime:
      details.runtime ??
      details.episode_run_time?.find((value) => value > 0) ??
      null,
    keywords: keywordItems?.map((keyword) => keyword.name).slice(0, 20) ?? [],
    cast: details.credits?.cast?.map((person) => person.name).slice(0, 8) ?? [],
    directors,
    creators: details.created_by?.map((person) => person.name).slice(0, 5) ?? [],
  };
}

async function fetchMetadataForContent(
  content: StreamingContent,
  token: string
): Promise<TmdbContentMetadata | null> {
  const mediaType = getMediaType(content);
  const tmdbId = await findTmdbId(content, token);

  if (!tmdbId) {
    return null;
  }

  const details = await tmdbFetch<TmdbDetailsResponse>(
    `/${mediaType}/${tmdbId}?${new URLSearchParams({
      append_to_response: 'keywords,credits',
      language: 'ko-KR',
    }).toString()}`,
    token
  );

  return details ? normalizeDetails(content, tmdbId, details) : null;
}

export async function fetchTasteTmdbMetadata(
  contentIds: string[]
): Promise<TmdbContentMetadata[]> {
  const token = getToken();

  if (!token) {
    return [];
  }

  const contents = Array.from(new Set(contentIds))
    .map((contentId) =>
      STREAMING_CONTENTS.find((content) => content.id === contentId)
    )
    .filter((content): content is StreamingContent => Boolean(content));

  try {
    const metadata: Array<TmdbContentMetadata | null> = [];

    for (let index = 0; index < contents.length; index += TMDB_METADATA_CONCURRENCY) {
      const batch = contents.slice(index, index + TMDB_METADATA_CONCURRENCY);
      const batchMetadata = await Promise.all(
        batch.map((content) => {
          const cacheKey = `${content.id}:${content.tmdbId ?? 'search'}`;
          const request =
            metadataCache.get(cacheKey) ?? fetchMetadataForContent(content, token);
          metadataCache.set(cacheKey, request);
          return request;
        })
      );
      metadata.push(...batchMetadata);
    }

    return metadata.filter(
      (item): item is TmdbContentMetadata => item !== null
    );
  } catch (error) {
    console.error('Failed to fetch TMDB metadata', error);
    return [];
  }
}
