import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAllIssues, paginateItems } from '@/features/issues/utils/fetch-issues';

const fetchMock = vi.fn();

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

describe('fetch-issues helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches all pages sequentially when totalPages > 1 so issues never truncate at 50', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (url.includes('page=1')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [{ id: 'i-1' }, { id: 'i-2' }],
              meta: { total: 3, page: 1, limit: 2, totalPages: 2 },
            }),
            { status: 200 }
          )
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            data: [{ id: 'i-3' }],
            meta: { total: 3, page: 2, limit: 2, totalPages: 2 },
          }),
          { status: 200 }
        )
      );
    });

    const rows = await fetchAllIssues<{ id: string }>({ scope: 'mine', limit: 2 });

    expect(rows.map((r) => r.id)).toEqual(['i-1', 'i-2', 'i-3']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('scope=mine');
  });

  it('paginates item arrays and clamps out-of-range page numbers', () => {
    const source = [1, 2, 3, 4, 5];
    expect(paginateItems(source, 2, 2)).toEqual({
      items: [3, 4],
      page: 2,
      totalPages: 3,
      total: 5,
    });
    expect(paginateItems(source, 99, 2)).toEqual({
      items: [5],
      page: 3,
      totalPages: 3,
      total: 5,
    });
  });
});
