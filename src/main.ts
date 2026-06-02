import { setTimeout } from 'node:timers/promises';

import { Actor, log } from 'apify';
import { ApifyClient } from 'apify-client';

import { createRagWebBrowserInput } from './rag-web-browser-input.js';
import {
    buildSquareCatalogQueries,
    type CatalogDocItem,
    createMarkdownBundle,
    normalizeCatalogDocItem,
    type RagWebBrowserItem,
    SQUARE_CATALOG_ALLOWED_PATHS,
    SQUARE_CATALOG_INSTRUCTION_PROMPT,
    SQUARE_CATALOG_SEED_URLS,
} from './square-catalog-docs.js';

type ActorInput = {
    startUrls?: (string | { url?: string })[];
    maxResults?: number;
    includeRawMarkdown?: boolean;
};

Actor.on('aborting', async () => {
    log.warning('Actor abort requested; waiting briefly for storage operations to settle.');
    await setTimeout(1000);
    await Actor.exit();
});

await Actor.main(async () => {
    try {
        const input = ((await Actor.getInput()) || {}) as ActorInput;
        const maxResults = clampInteger(input.maxResults, 20, 1, 50);
        const includeRawMarkdown = input.includeRawMarkdown ?? true;
        const startUrls = normalizeStartUrls(input.startUrls);
        const queries = buildSquareCatalogQueries(startUrls);
        const collectedAt = new Date().toISOString();

        const env = Actor.getEnv();
        const token = process.env.APIFY_API_TOKEN || (env as { token?: string }).token || process.env.APIFY_TOKEN;
        const client = new ApifyClient({ token });

        log.info('Starting Square Catalog API docs collection.', {
            startUrls,
            maxResults,
            includeRawMarkdown,
            allowedPaths: SQUARE_CATALOG_ALLOWED_PATHS,
        });
        log.info('Using Square Catalog docs instruction prompt.', { prompt: SQUARE_CATALOG_INSTRUCTION_PROMPT });

        const rawItems: RagWebBrowserItem[] = [];

        for (const query of queries) {
            const remaining = maxResults * 2;
            log.info('Calling RAG Web Browser.', { query, maxResults: remaining });

            try {
                const run = await client.actor('apify/rag-web-browser').call(createRagWebBrowserInput(query, remaining));
                if (!run.defaultDatasetId) {
                    log.warning('RAG Web Browser run had no default dataset.', { query, runId: run.id });
                    continue;
                }

                const { items } = await client.dataset(run.defaultDatasetId).listItems();
                log.info('Received raw RAG Web Browser items.', { query, count: items.length });
                rawItems.push(...(items as RagWebBrowserItem[]));
            } catch (error) {
                log.error('RAG Web Browser call failed; continuing with remaining queries.', {
                    query,
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }

        const results = normalizeAndDedupe(rawItems, maxResults, { includeRawMarkdown, collectedAt });

        if (results.length > 0) {
            await Actor.pushData(results);
        } else {
            log.warning('No allowlisted Square Catalog API docs were found in the RAG results.');
        }

        await Actor.setValue('CATALOG_API_DOCS.md', createMarkdownBundle(results), {
            contentType: 'text/markdown; charset=utf-8',
        });
        await Actor.setValue(
            'MANIFEST.json',
            JSON.stringify(
                {
                    collectedAt,
                    startUrls,
                    allowedPaths: SQUARE_CATALOG_ALLOWED_PATHS,
                    rawItemCount: rawItems.length,
                    resultCount: results.length,
                    queries,
                },
                null,
                2,
            ),
            { contentType: 'application/json; charset=utf-8' },
        );

        log.info('Finished Square Catalog API docs collection.', {
            rawItemCount: rawItems.length,
            resultCount: results.length,
        });
    } catch (error) {
        log.exception(error as Error, 'Square Catalog API docs collection failed.');
        throw error;
    }
});

function normalizeAndDedupe(
    rawItems: RagWebBrowserItem[],
    maxResults: number,
    options: { includeRawMarkdown: boolean; collectedAt: string },
): CatalogDocItem[] {
    const seenUrls = new Set<string>();
    const results: CatalogDocItem[] = [];

    for (const [index, rawItem] of rawItems.entries()) {
        const normalized = normalizeCatalogDocItem(rawItem, index + 1, options);
        if (!normalized || seenUrls.has(normalized.url)) continue;

        seenUrls.add(normalized.url);
        results.push(normalized);

        if (results.length >= maxResults) break;
    }

    return results;
}

function normalizeStartUrls(startUrls: ActorInput['startUrls']): string[] {
    const urls =
        startUrls
            ?.map((entry) => (typeof entry === 'string' ? entry : entry.url))
            .filter((url): url is string => typeof url === 'string' && url.trim() !== '')
            .map((url) => url.trim()) || [];

    return urls.length > 0 ? urls : [...SQUARE_CATALOG_SEED_URLS];
}

function clampInteger(value: unknown, defaultValue: number, min: number, max: number): number {
    const parsed = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(parsed)) return defaultValue;

    return Math.min(Math.max(Math.trunc(parsed), min), max);
}
