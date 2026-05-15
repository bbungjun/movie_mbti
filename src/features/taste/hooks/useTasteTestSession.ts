'use client';

import { useCallback, useMemo, useState } from 'react';
import { STREAMING_CONTENTS } from '../data/streamingContents';
import {
  MIN_WATCHED_SELECTION_COUNT,
  getWatchedSelectionStatus,
  normalizeSelectedContentIds,
  orderSelectedContents,
} from '../lib/tasteTestSelection';
import {
  InProgressTasteTest,
  TasteTestPhase,
} from '../storage/localTasteResultStorage';
import { StreamingContent } from '../types';

function getSavedSelectedContentIds(saved: InProgressTasteTest | null) {
  return normalizeSelectedContentIds(
    STREAMING_CONTENTS,
    saved?.selectedContentIds ?? saved?.testContentIds ?? []
  );
}

function getSavedTestContents(saved: InProgressTasteTest | null) {
  const selectedContentIds = getSavedSelectedContentIds(saved);
  return orderSelectedContents(STREAMING_CONTENTS, selectedContentIds);
}

function getSavedPhase(saved: InProgressTasteTest | null): TasteTestPhase {
  if (!saved) return 'selecting';
  if (saved.phase) return saved.phase;
  return saved.isTestStarted ? 'rating' : 'selecting';
}

export function useTasteTestSession() {
  const [testContents, setTestContents] = useState<StreamingContent[]>([]);
  const [selectedContentIds, setSelectedContentIds] = useState<string[]>([]);
  const [phase, setPhase] = useState<TasteTestPhase>('selecting');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [skippedIds, setSkippedIds] = useState<Set<string>>(new Set());
  const [isTestStarted, setIsTestStarted] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const hydrateFromSaved = useCallback((saved: InProgressTasteTest | null) => {
    const savedSelectedContentIds = getSavedSelectedContentIds(saved);
    const savedTestContents = getSavedTestContents(saved);

    if (saved) {
      const selectedIdSet = new Set(savedSelectedContentIds);

      setRatings(
        saved.ratings.reduce<Record<string, number>>((acc, rating) => {
          if (selectedIdSet.has(rating.contentId)) {
            acc[rating.contentId] = rating.rating;
          }
          return acc;
        }, {})
      );
      setSkippedIds(new Set(saved.skippedContentIds));
      setCurrentIndex(Math.min(saved.currentIndex, Math.max(0, savedTestContents.length - 1)));
      setIsTestStarted(saved.isTestStarted);
    } else {
      setRatings({});
      setSkippedIds(new Set());
      setCurrentIndex(0);
      setIsTestStarted(false);
    }

    setSelectedContentIds(savedSelectedContentIds);
    setTestContents(savedTestContents);
    setPhase(getSavedPhase(saved));
    setIsLoaded(true);
  }, []);

  const currentContent = testContents[currentIndex] ?? null;
  const currentRating = currentContent ? ratings[currentContent.id] ?? 0 : 0;
  const isSkipped = currentContent ? skippedIds.has(currentContent.id) : false;
  const ratedCount = Object.keys(ratings).length;
  const skippedCount = skippedIds.size;
  const answeredCount = ratedCount;
  const canSubmit = ratedCount > 0;
  const isLast =
    testContents.length > 0 && currentIndex === testContents.length - 1;
  const selectionStatus = getWatchedSelectionStatus(selectedContentIds);

  const serializedRatings = useMemo(
    () =>
      Object.entries(ratings).map(([contentId, rating]) => ({
        contentId,
        rating,
      })),
    [ratings]
  );

  const startTest = useCallback(() => {
    setIsTestStarted(true);
    setPhase('selecting');
  }, []);

  const toggleWatchedContent = useCallback((contentId: string) => {
    setSelectedContentIds((current) =>
      current.includes(contentId)
        ? current.filter((id) => id !== contentId)
        : [...current, contentId]
    );
  }, []);

  const startRatingSelectedContents = useCallback(() => {
    const selectedContents = orderSelectedContents(
      STREAMING_CONTENTS,
      selectedContentIds
    );

    if (selectedContents.length < MIN_WATCHED_SELECTION_COUNT) {
      return;
    }

    setTestContents(selectedContents);
    setCurrentIndex(0);
    setPhase('rating');
    setRatings((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([contentId]) =>
          selectedContentIds.includes(contentId)
        )
      )
    );
    setSkippedIds(new Set());
  }, [selectedContentIds]);

  const rateCurrentContent = useCallback((rating: number) => {
    setRatings((current) => {
      if (!currentContent) {
        return current;
      }

      const next = { ...current };

      if (rating <= 0) {
        delete next[currentContent.id];
        return next;
      }

      next[currentContent.id] = rating;
      return next;
    });

    setSkippedIds((current) => {
      if (!currentContent) {
        return current;
      }

      const next = new Set(current);
      next.delete(currentContent.id);
      return next;
    });
  }, [currentContent]);

  const removeCurrentContentFromSelection = useCallback(() => {
    if (!currentContent) {
      return;
    }

    const removedContentId = currentContent.id;

    setRatings((current) => {
      const next = { ...current };
      delete next[removedContentId];
      return next;
    });
    setSkippedIds((current) => {
      const next = new Set(current);
      next.add(removedContentId);
      return next;
    });
    setSelectedContentIds((current) =>
      current.filter((contentId) => contentId !== removedContentId)
    );
    setTestContents((current) => {
      const nextContents = current.filter(
        (content) => content.id !== removedContentId
      );

      setCurrentIndex((index) =>
        Math.min(index, Math.max(0, nextContents.length - 1))
      );

      if (nextContents.length === 0) {
        setPhase('selecting');
      }

      return nextContents;
    });
  }, [currentContent]);

  const skipCurrentContent = useCallback(() => {
    removeCurrentContentFromSelection();
  }, [removeCurrentContentFromSelection]);

  const goPrevious = useCallback(() => {
    setCurrentIndex((index) => Math.max(0, index - 1));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((index) => Math.min(testContents.length - 1, index + 1));
  }, [testContents.length]);

  return {
    testContents,
    selectedContentIds,
    phase,
    currentContent,
    currentIndex,
    currentRating,
    ratings,
    ratedCount,
    skippedIds,
    skippedCount,
    answeredCount,
    isSkipped,
    isLast,
    canSubmit,
    isTestStarted,
    isLoaded,
    selectionStatus,
    serializedRatings,
    startTest,
    toggleWatchedContent,
    startRatingSelectedContents,
    rateCurrentContent,
    removeCurrentContentFromSelection,
    skipCurrentContent,
    goPrevious,
    goNext,
    hydrateFromSaved,
  };
}
