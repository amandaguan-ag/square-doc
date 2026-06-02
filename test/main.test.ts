import { describe, expect, it } from 'vitest';

import {
    buildSquareCatalogQueries,
    createMarkdownBundle,
    isAllowedSquareCatalogUrl,
    normalizeCatalogDocItem,
} from '../src/square-catalog-docs.js';

describe('Square Catalog API docs helpers', () => {
    it('allows only Square Catalog API docs and reference paths', () => {
        expect(isAllowedSquareCatalogUrl('https://developer.squareup.com/docs/catalog-api')).toBe(true);
        expect(isAllowedSquareCatalogUrl('https://developer.squareup.com/docs/catalog-api/what-it-does')).toBe(true);
        expect(isAllowedSquareCatalogUrl('https://developer.squareup.com/reference/square/catalog-api')).toBe(true);
        expect(isAllowedSquareCatalogUrl('https://developer.squareup.com/reference/square/catalog-api/search-catalog-objects')).toBe(
            true,
        );

        expect(isAllowedSquareCatalogUrl('https://developer.squareup.com/docs/orders-api')).toBe(false);
        expect(isAllowedSquareCatalogUrl('https://developer.squareup.com/blog/catalog-api')).toBe(false);
        expect(isAllowedSquareCatalogUrl('https://community.squareup.com/catalog-api')).toBe(false);
    });

    it('builds Square Catalog API constrained queries', () => {
        const queries = buildSquareCatalogQueries();

        expect(queries).toHaveLength(3);
        expect(queries.join('\n')).toContain('developer.squareup.com/docs/catalog-api');
        expect(queries.join('\n')).toContain('developer.squareup.com/reference/square/catalog-api');
        expect(queries.join('\n')).toContain('SearchCatalogObjects');
    });

    it('normalizes allowlisted RAG items into dataset rows', () => {
        const item = normalizeCatalogDocItem(
            {
                metadata: {
                    url: 'https://developer.squareup.com/reference/square/catalog-api/search-catalog-objects',
                    title: 'SearchCatalogObjects',
                    description: 'Search catalog objects.',
                },
                markdown: '# SearchCatalogObjects\n\nUse it for broad object search.',
            },
            2,
            { includeRawMarkdown: true, collectedAt: '2026-06-01T00:00:00.000Z' },
        );

        expect(item).toMatchObject({
            id: 'https://developer.squareup.com/reference/square/catalog-api/search-catalog-objects',
            section: 'reference',
            searchRank: 2,
            source: 'square-developer-docs',
        });
        expect(item?.text).toContain('Search catalog objects.');
        expect(item?.rawMarkdown).toContain('Use it for broad object search.');
    });

    it('skips non-allowlisted RAG items', () => {
        const item = normalizeCatalogDocItem(
            {
                metadata: {
                    url: 'https://developer.squareup.com/docs/orders-api',
                    title: 'Orders API',
                },
                markdown: '# Orders API',
            },
            1,
            { includeRawMarkdown: true, collectedAt: '2026-06-01T00:00:00.000Z' },
        );

        expect(item).toBeNull();
    });

    it('creates a markdown bundle from normalized docs', () => {
        const bundle = createMarkdownBundle([
            {
                id: 'https://developer.squareup.com/docs/catalog-api',
                platform: 'web',
                url: 'https://developer.squareup.com/docs/catalog-api',
                title: 'Catalog API',
                section: 'docs',
                text: 'Catalog API overview',
                rawMarkdown: '# Catalog API',
                source: 'square-developer-docs',
                searchRank: 1,
                collectedAt: '2026-06-01T00:00:00.000Z',
            },
        ]);

        expect(bundle).toContain('# Square Catalog API Docs Export');
        expect(bundle).toContain('Source: https://developer.squareup.com/docs/catalog-api');
    });
});
