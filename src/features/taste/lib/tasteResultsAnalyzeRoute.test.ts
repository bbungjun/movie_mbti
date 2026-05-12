import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/taste-results/analyze/route';

describe('/api/taste-results/analyze', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('returns a fallback analysis when TMDB token and Supabase env are not configured', async () => {
    vi.stubEnv('TMDB_READ_ACCESS_TOKEN', '');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const response = await POST(
      new Request('http://localhost/api/taste-results/analyze', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: 'api-session',
          ratings: [
            { contentId: 'squid-game', rating: 5 },
            { contentId: 'kingdom', rating: 5 },
            { contentId: 'reply-1988', rating: 1 },
          ],
          skippedContentIds: ['dp'],
        }),
      })
    );
    const result = await response.json();

    expect(response.status).toBe(201);
    expect(result.sessionId).toBe('api-session');
    expect(result.recommendedContentIds).toHaveLength(4);
    expect(result.recommendedContentIds).not.toContain('dp');
    expect(result.analysisInsights.length).toBeGreaterThan(0);
  });
});
