import { afterEach, describe, expect, it, vi } from 'vitest';
import { getItems, MAX_IMAGE_SIZE_BYTES, validateImageFile } from '../services/itemService';

describe('itemService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates image file presence, MIME type, and 5 MB limit', () => {
    expect(validateImageFile(null)).toMatch(/choose an image/i);
    expect(validateImageFile({ type: 'application/pdf', size: 1024 })).toMatch(/Unsupported file type/i);
    expect(validateImageFile({ type: 'image/png', size: MAX_IMAGE_SIZE_BYTES + 1 })).toMatch(/5 MB/i);
    expect(validateImageFile({ type: 'image/webp', size: 2048 })).toBeNull();
  });

  it('builds query parameters cleanly when fetching marketplace items', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], pagination: { currentPage: 1, totalPages: 0, totalItems: 0 } }),
    });

    await getItems({
      category: 'Book',
      department: 'All',
      search: '  casio  ',
      urgentOnly: true,
      page: 2,
      limit: 20,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const calledUrl = mockFetch.mock.calls[0][0];
    expect(calledUrl).toContain('/api/items?');
    expect(calledUrl).toContain('category=Book');
    expect(calledUrl).not.toContain('department=All');
    expect(calledUrl).toContain('search=casio');
    expect(calledUrl).toContain('urgentOnly=true');
    expect(calledUrl).toContain('page=2');
  });
});
