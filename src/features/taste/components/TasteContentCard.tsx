'use client';

import { getTMDBImageUrl, getTMDBPosterSrcSet } from '@/lib/utils';
import { StreamingContent } from '../types';
import { RatingControls } from './RatingControls';

interface TasteContentCardProps {
  content: StreamingContent;
  rating: number;
  isSkipped: boolean;
  onRate: (rating: number) => void;
  onSkip: () => void;
  onRemoveFromSelection?: () => void;
}

export function TasteContentCard({
  content,
  rating,
  isSkipped,
  onRate,
  onSkip,
  onRemoveFromSelection,
}: TasteContentCardProps) {
  const posterUrl = getTMDBImageUrl(content.posterPath, 'w342');
  const posterSrcSet = getTMDBPosterSrcSet(content.posterPath);

  return (
    <article className="group mx-auto min-h-0 w-full max-w-[340px] shrink-0 animate-scale-in sm:max-w-lg">
      <div
        className={`overflow-hidden rounded-2xl border bg-neutral-900 shadow-card transition-all duration-300 ${
          isSkipped
            ? 'border-neutral-700'
            : rating > 0
              ? 'border-netflix-red/50 shadow-netflix'
              : 'border-white/10'
        }`}
      >
        {/* Poster Section */}
        <div className="relative h-[clamp(220px,44dvh,380px)] overflow-hidden bg-neutral-800 min-[390px]:h-[clamp(260px,48dvh,410px)] sm:aspect-[2/3] sm:h-auto">
          {/* TMDB already serves CDN-resized posters; direct srcSet avoids cold Vercel optimizer hops between cards. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posterUrl}
            alt=""
            aria-hidden="true"
            onError={(event) => {
              event.currentTarget.src = '/placeholder-poster.svg';
            }}
            className={`absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl transition-all duration-500 ${
              isSkipped ? 'opacity-20 grayscale' : ''
            }`}
            sizes="(max-width: 640px) 92vw, 512px"
            loading="eager"
            decoding="async"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posterUrl}
            srcSet={posterSrcSet}
            alt={content.title}
            onError={(event) => {
              event.currentTarget.src = '/placeholder-poster.svg';
              event.currentTarget.srcset = '';
            }}
            className={`absolute inset-0 h-full w-full object-contain transition-all duration-500 ${
              isSkipped ? 'scale-95 opacity-30 grayscale' : ''
            }`}
            sizes="(max-width: 640px) 92vw, 512px"
            loading="eager"
            decoding="async"
          />

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/95 via-neutral-900/10 to-transparent" />

          {/* Top badges - Smaller on mobile */}
          <div className="absolute left-0 right-0 top-0 flex items-start justify-between p-2 md:p-4">
            <div className="flex flex-col gap-1 md:gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm md:gap-1.5 md:rounded-md md:px-3 md:py-1.5 md:text-xs">
                {content.type === 'series' ? (
                  <>
                    <svg className="h-3 w-3 md:h-3.5 md:w-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                    </svg>
                    시리즈
                  </>
                ) : (
                  <>
                    <svg className="h-3 w-3 md:h-3.5 md:w-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm3 2h6v4H7V5zm8 8v2h1v-2h-1zm-2-2H7v4h6v-4zm2 0h1V9h-1v2zm1-4V5h-1v2h1zM5 5v2H4V5h1zm0 4H4v2h1V9zm-1 4h1v2H4v-2z" clipRule="evenodd" />
                    </svg>
                    영화
                  </>
                )}
              </span>
              <span className="inline-flex rounded bg-netflix-red/90 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm md:rounded-md md:px-3 md:py-1.5 md:text-xs">
                {content.year}
              </span>
            </div>

            {/* Rating display */}
            {rating > 0 && !isSkipped && (
              <div className="flex items-center gap-0.5 rounded-md bg-netflix-red px-1.5 py-1 shadow-lg md:gap-1 md:rounded-lg md:px-3 md:py-2">
                <svg className="h-3.5 w-3.5 text-white md:h-4 md:w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="text-sm font-black text-white md:text-lg">{rating}</span>
              </div>
            )}
          </div>

          {/* Skip overlay */}
          {isSkipped && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center gap-1.5 rounded-xl bg-black/80 px-6 py-4 backdrop-blur-sm md:gap-2 md:px-8 md:py-6">
                <svg className="h-6 w-6 text-neutral-400 md:h-8 md:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
                <span className="text-base font-bold text-neutral-300 md:text-lg">아직 안 봤어요</span>
              </div>
            </div>
          )}

          {/* Bottom content info overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-2 md:p-5">
            <h3 className="text-shadow-lg line-clamp-2 text-lg font-black leading-tight text-white md:text-3xl">
              {content.title}
            </h3>
          </div>
        </div>

        {/* Content Section - More compact on mobile */}
        <div className="space-y-1.5 p-2.5 md:space-y-5 md:p-5">
          {/* Summary - 2 lines on mobile */}
          <p className="hidden text-sm leading-relaxed text-neutral-400 md:line-clamp-2">
            {content.summary}
          </p>

          {/* Genre Tags - Scrollable on mobile */}
          <div className="hidden gap-1.5 overflow-x-auto pb-1 md:mx-0 md:flex md:flex-wrap md:gap-2 md:overflow-visible md:px-0 md:pb-0">
            {content.genres.map((genre) => (
              <span
                key={genre}
                className="shrink-0 rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium text-neutral-300 md:px-3 md:py-1.5"
              >
                {genre}
              </span>
            ))}
          </div>

          {/* Divider */}
          <div className="hidden h-px bg-gradient-to-r from-transparent via-white/10 to-transparent md:block" />

          {/* Rating Controls */}
          <RatingControls
            rating={rating}
            isSkipped={isSkipped}
            contentTitle={content.title}
            onRate={onRate}
            onSkip={onSkip}
          />

          {onRemoveFromSelection ? (
            <button
              type="button"
              onClick={onRemoveFromSelection}
              className="w-full rounded-lg px-3 py-2 text-center text-xs font-semibold text-neutral-500 underline-offset-4 transition-colors active:bg-white/5 hover:text-white hover:underline"
            >
              I did not watch this after all
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
