'use client';

import { getTMDBImageUrl, getTMDBPosterSrcSet } from '@/lib/utils';
import { StreamingContent } from '../types';

interface TasteContentSelectionProps {
  contents: StreamingContent[];
  selectedContentIds: string[];
  selectedCount: number;
  remainingCount: number;
  canContinue: boolean;
  onToggle: (contentId: string) => void;
  onContinue: () => void;
}

export function TasteContentSelection({
  contents,
  selectedContentIds,
  selectedCount,
  remainingCount,
  canContinue,
  onToggle,
  onContinue,
}: TasteContentSelectionProps) {
  const selectedIds = new Set(selectedContentIds);

  return (
    <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col bg-netflix-black px-4 py-6 text-white md:py-10">
      <header className="shrink-0">
        <p className="text-xs font-bold uppercase text-netflix-red">Step 1</p>
        <h2 className="mt-2 text-2xl font-black md:text-4xl">
          Pick what you have watched
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-400 md:text-base">
          Choose the titles you actually remember watching. Your taste analysis
          will be based only on these ratings.
        </p>
      </header>

      <div className="sticky top-0 z-20 -mx-4 mt-5 border-y border-white/10 bg-netflix-black/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:rounded-xl md:border md:bg-white/[0.04]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold">{selectedCount} selected</p>
            <p className="text-xs text-neutral-500">
              {canContinue
                ? 'Ready to rate your watched titles.'
                : `Select ${remainingCount} more to continue.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
            className="btn-netflix h-11 rounded-lg px-5 text-sm disabled:bg-neutral-800 disabled:text-neutral-500 disabled:shadow-none"
          >
            Rate selected titles
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {contents.map((content) => {
          const selected = selectedIds.has(content.id);

          return (
            <button
              key={content.id}
              type="button"
              onClick={() => onToggle(content.id)}
              aria-pressed={selected}
              className={`group overflow-hidden rounded-lg border text-left transition ${
                selected
                  ? 'border-netflix-red bg-netflix-red/10 shadow-card'
                  : 'border-white/10 bg-white/[0.04] hover:border-white/30'
              }`}
            >
              <div className="relative aspect-[2/3] overflow-hidden bg-neutral-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getTMDBImageUrl(content.posterPath, 'w185')}
                  srcSet={getTMDBPosterSrcSet(content.posterPath)}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.src = '/placeholder-poster.svg';
                    event.currentTarget.srcset = '';
                  }}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                {selected ? (
                  <span className="absolute right-2 top-2 rounded-full bg-netflix-red px-2 py-1 text-[10px] font-black">
                    Seen
                  </span>
                ) : null}
              </div>
              <div className="p-2">
                <p className="truncate text-xs font-bold md:text-sm">
                  {content.title}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-neutral-500">
                  {content.year} - {content.genres.slice(0, 2).join(', ')}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
