'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createNewSession } from '@/lib/utils';
import { analyzeTasteMbti } from '../lib/analyzeTasteMbti';
import { persistTasteResult } from '../lib/persistTasteResult';
import {
  clearInProgressTest,
  saveTasteResult,
} from '../storage/localTasteResultStorage';
import { useTasteTestSession } from './useTasteTestSession';

type TasteTestSession = ReturnType<typeof useTasteTestSession>;

export function useTasteTestSubmission(session: TasteTestSession) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingResultId, setPendingResultId] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingResultId) {
      return;
    }

    const timeout = window.setTimeout(() => {
      router.push(`/result/${pendingResultId}`);
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [pendingResultId, router]);

  const submit = useCallback(async () => {
    if (!session.canSubmit || isSubmitting || pendingResultId !== null) {
      return;
    }

    setIsSubmitting(true);

    const sessionId = createNewSession();
    const skippedContentIds = Array.from(session.skippedIds);

    try {
      const response = await fetch('/api/taste-results/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ratings: session.serializedRatings,
          skippedContentIds,
          sessionId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to analyze taste result: ${response.status}`);
      }

      const result = await response.json();
      saveTasteResult(result);
      clearInProgressTest();
      setPendingResultId(result.id);
    } catch (error) {
      console.error('Failed to analyze taste result on server', error);
      const fallbackResult = analyzeTasteMbti(
        session.serializedRatings,
        sessionId,
        undefined,
        skippedContentIds
      );

      saveTasteResult(fallbackResult);
      persistTasteResult(fallbackResult).catch((persistError) => {
        console.error('Failed to save fallback taste result to database', persistError);
      });
      clearInProgressTest();
      setPendingResultId(fallbackResult.id);
    }
  }, [
    isSubmitting,
    pendingResultId,
    session.canSubmit,
    session.serializedRatings,
    session.skippedIds,
  ]);

  return {
    submit,
    isSubmitting,
    isAnalyzing: pendingResultId !== null,
  };
}
