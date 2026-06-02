export const SQUARE_CATALOG_SEED_URLS = [
    'https://developer.squareup.com/docs/catalog-api',
    'https://developer.squareup.com/reference/square/catalog-api',
] as const;

export const SQUARE_CATALOG_ALLOWED_PATHS = ['/docs/catalog-api', '/reference/square/catalog-api'] as const;

export const SQUARE_CATALOG_EXCLUDED_HOSTS = [
    'community.squareup.com',
    'developer.squareup.com/forums',
    'squareup.com',
    'youtube.com',
    'youtu.be',
    'medium.com',
    'reddit.com',
] as const;

export const SQUARE_CATALOG_INSTRUCTION_PROMPT = `
Gather only official Square Catalog API documentation suitable for creating a concise Claude Skill.

Scope:
- Start from https://developer.squareup.com/docs/catalog-api
- Start from https://developer.squareup.com/reference/square/catalog-api
- Keep only developer.squareup.com URLs under /docs/catalog-api or /reference/square/catalog-api
- Exclude forums, blog posts, marketing pages, videos, authenticated pages, and non-Square domains

Focus:
- CatalogObject wrappers
- items and item variations
- categories
- taxes
- modifiers and modifier lists
- images
- catalog search
- inventory relationships and boundaries
- update semantics and gotchas
`.trim();

export type RagWebBrowserItem = {
    metadata?: {
        url?: unknown;
        title?: unknown;
        description?: unknown;
    };
    searchResult?: {
        url?: unknown;
        title?: unknown;
        description?: unknown;
    };
    markdown?: unknown;
};

export type CatalogDocItem = {
    id: string;
    platform: 'web';
    url: string;
    title: string | null;
    section: 'docs' | 'reference';
    text: string;
    rawMarkdown: string | null;
    source: 'square-developer-docs';
    searchRank: number;
    collectedAt: string;
};

type NormalizeOptions = {
    includeRawMarkdown: boolean;
    collectedAt: string;
};

export function buildSquareCatalogQueries(startUrls: string[] = [...SQUARE_CATALOG_SEED_URLS]): string[] {
    const validSeeds = startUrls.filter((url) => isAllowedSquareCatalogUrl(url));
    const seedQuery = validSeeds.length > 0 ? validSeeds.join(' OR ') : SQUARE_CATALOG_SEED_URLS.join(' OR ');

    return [
        `${seedQuery} Square Catalog API documentation items variations categories taxes modifiers images inventory`,
        'site:developer.squareup.com/docs/catalog-api Square Catalog API docs CatalogObject items variations modifiers categories taxes images',
        'site:developer.squareup.com/reference/square/catalog-api Square Catalog API reference SearchCatalogObjects SearchCatalogItems CatalogObject',
    ];
}

export function isAllowedSquareCatalogUrl(value: unknown): value is string {
    if (typeof value !== 'string' || value.trim() === '') return false;

    try {
        const url = new URL(value);
        const hostname = url.hostname.toLowerCase();

        if (hostname !== 'developer.squareup.com') return false;

        return SQUARE_CATALOG_ALLOWED_PATHS.some(
            (allowedPath) => url.pathname === allowedPath || url.pathname.startsWith(`${allowedPath}/`),
        );
    } catch {
        return false;
    }
}

export function normalizeCatalogDocItem(
    item: RagWebBrowserItem,
    searchRank: number,
    options: NormalizeOptions,
): CatalogDocItem | null {
    const url = asString(item.metadata?.url) || asString(item.searchResult?.url);
    if (!isAllowedSquareCatalogUrl(url)) return null;

    const markdown = asString(item.markdown);
    const title = asString(item.metadata?.title) || asString(item.searchResult?.title) || null;
    const text = [
        asString(item.searchResult?.description),
        asString(item.metadata?.description),
        markdown,
    ]
        .filter(Boolean)
        .join('\n\n')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 4000);

    const rawMarkdown = markdown.trim().slice(0, 30000) || null;
    if (!text && !rawMarkdown) return null;

    return {
        id: url,
        platform: 'web',
        url,
        title,
        section: getCatalogSection(url),
        text,
        rawMarkdown: options.includeRawMarkdown ? rawMarkdown : null,
        source: 'square-developer-docs',
        searchRank,
        collectedAt: options.collectedAt,
    };
}

export function createMarkdownBundle(items: CatalogDocItem[]): string {
    const pages = items.map((item) => {
        const title = item.title || item.url;
        const markdown = item.rawMarkdown || item.text;

        return [`## ${title}`, '', `Source: ${item.url}`, '', markdown].join('\n');
    });

    return `${['# Square Catalog API Docs Export', '', ...pages].join('\n\n').trimEnd()  }\n`;
}

function getCatalogSection(url: string): CatalogDocItem['section'] {
    return new URL(url).pathname.startsWith('/reference/') ? 'reference' : 'docs';
}

function asString(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}
