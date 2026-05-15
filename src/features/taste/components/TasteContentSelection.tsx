'use client';

import { getTMDBImageUrl, getTMDBPosterSrcSet } from '@/lib/utils';
import { orderSelectionCatalogContents } from '../lib/tasteTestSelection';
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
  canContinue,
  onToggle,
  onContinue,
}: TasteContentSelectionProps) {
  const selectedIds = new Set(selectedContentIds);
  const orderedContents = orderSelectionCatalogContents(contents);
  const ctaLabel = canContinue
    ? '선택한 작품 별점 매기기'
    : '3개 이상 선택 필요';

  return (
    <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col bg-netflix-black px-4 pb-24 pt-5 text-white md:py-10">
      <header className="shrink-0">
        <p className="text-xs font-bold uppercase text-netflix-red">STEP 1</p>
        <h2 className="mt-2 text-2xl font-black md:text-4xl">
          시청한 작품을 선택해주세요
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-400 md:text-base">
          시청한 작품을 선택하면, 이어서 별점을 매겨 취향을 분석합니다.
          많이 선택할수록 결과가 더 정확해져요.
        </p>
      </header>

      <div className="sticky top-0 z-20 -mx-4 mt-5 border-y border-white/10 bg-netflix-black/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:rounded-xl md:border md:bg-white/[0.04]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold">선택한 작품 {selectedCount}개</p>
            <p className="text-xs text-neutral-500">
              최소 3개 이상 선택하면 별점을 매길 수 있어요.
            </p>
          </div>
          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
            className="btn-netflix hidden h-11 rounded-lg px-5 text-sm disabled:bg-neutral-800 disabled:text-neutral-500 disabled:shadow-none sm:inline-flex sm:items-center sm:justify-center sm:font-bold sm:transition"
          >
            {ctaLabel}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6">
        {orderedContents.map((content) => {
          const selected = selectedIds.has(content.id);

          return (
            <button
              key={content.id}
              type="button"
              onClick={() => onToggle(content.id)}
              aria-pressed={selected}
              className={`group overflow-hidden rounded-md border text-left transition md:rounded-lg ${
                selected
                  ? 'border-netflix-red bg-netflix-red/15 shadow-card ring-1 ring-netflix-red/50'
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
                  <div className="absolute inset-0 bg-netflix-red/10" />
                ) : null}
                {selected ? (
                  <span className="absolute right-1 top-1 rounded-full bg-netflix-red px-1.5 py-0.5 text-[9px] font-black shadow-lg md:right-2 md:top-2 md:px-2 md:py-1 md:text-[10px]">
                    선택됨
                  </span>
                ) : null}
              </div>
              <div className="p-1.5 md:p-2">
                <p className="truncate text-[10px] font-bold leading-tight md:text-sm">
                  {content.title}
                </p>
                <p className="mt-0.5 hidden truncate text-[10px] text-neutral-500 sm:block">
                  {content.year} - {content.genres.slice(0, 2).join(', ')}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-netflix-black/95 px-4 py-3 text-white shadow-2xl backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">선택한 작품 {selectedCount}개</p>
            <p className="truncate text-xs text-neutral-500">
              많이 선택할수록 결과가 더 정확해져요.
            </p>
          </div>
          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
            className="btn-netflix h-12 shrink-0 rounded-lg px-4 text-sm disabled:bg-neutral-800 disabled:text-neutral-500 disabled:shadow-none"
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
