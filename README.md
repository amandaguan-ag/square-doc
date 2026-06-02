## What does Square Catalog API Docs Gatherer do?

**Square Catalog API Docs Gatherer** collects public documentation for the [Square Catalog API](https://developer.squareup.com/docs/catalog-api) and [Square Catalog API reference](https://developer.squareup.com/reference/square/catalog-api). It uses Apify's RAG Web Browser to discover and fetch relevant pages, then keeps only URLs under `developer.squareup.com/docs/catalog-api` and `developer.squareup.com/reference/square/catalog-api`.

The Actor exports clean JSON rows plus a combined markdown bundle that can be used as source material for a curated Claude Skill. Running it on Apify gives you API access, scheduling, integrations, monitoring, and cloud storage without crawling from your laptop.

## Why use Square Catalog API Docs Gatherer?

Use this Actor when you want a controlled refresh of Square Catalog API documentation before building internal notes, agent context, or a Claude Skill. It is intentionally narrow: it avoids the rest of Square's developer site, forums, marketing pages, videos, and non-official sources.

This is useful for developers working with catalog items, item variations, categories, taxes, modifiers, images, search endpoints, and inventory relationships. The output is designed for summarization and curation, not as a full website mirror.

## How to use Square Catalog API Docs Gatherer

1. Open the Actor in Apify Console.
2. Keep the default start URLs unless Square changes the Catalog API docs location.
3. Set **Max Results** to a small number such as `20` for routine refreshes.
4. Keep **Include Raw Markdown** enabled if you want to build a Claude Skill from the output.
5. Start the Actor.
6. Open the Dataset tab for JSON rows.
7. Open the key-value store record `CATALOG_API_DOCS.md` for the markdown bundle.

## Input

The Input tab defines:

```json
{
  "startUrls": [
    { "url": "https://developer.squareup.com/docs/catalog-api" },
    { "url": "https://developer.squareup.com/reference/square/catalog-api" }
  ],
  "maxResults": 20,
  "includeRawMarkdown": true
}
```

`startUrls` seeds the Square Catalog API docs search. `maxResults` limits the number of allowlisted pages exported. `includeRawMarkdown` controls whether markdown is included in each dataset item.

## Output

You can download the dataset in various formats such as JSON, HTML, CSV, or Excel. A representative item looks like this:

```json
{
  "id": "https://developer.squareup.com/reference/square/catalog-api/search-catalog-objects",
  "platform": "web",
  "url": "https://developer.squareup.com/reference/square/catalog-api/search-catalog-objects",
  "title": "SearchCatalogObjects",
  "section": "reference",
  "text": "Search catalog objects...",
  "rawMarkdown": "# SearchCatalogObjects...",
  "source": "square-developer-docs",
  "searchRank": 3,
  "collectedAt": "2026-06-01T00:00:00.000Z"
}
```

The Actor also writes `CATALOG_API_DOCS.md` and `MANIFEST.json` to the default key-value store.

## Data table

| Field | Description |
| --- | --- |
| `id` | Stable item ID, currently the page URL |
| `url` | Source Square documentation URL |
| `title` | Page title from metadata or search result |
| `section` | `docs` or `reference` |
| `text` | Cleaned summary text for quick review |
| `rawMarkdown` | Markdown extracted by RAG Web Browser when enabled |
| `source` | Fixed source label, `square-developer-docs` |
| `searchRank` | Original rank across raw RAG results |
| `collectedAt` | ISO timestamp for the run |

## Pricing / Cost estimation

How much does it cost to scrape Square Catalog API docs? The Actor is designed to stay small: it runs a few constrained RAG Web Browser searches and exports a limited number of pages. Start with `maxResults: 20` and increase only if you need more coverage. Apify free tier limits may apply depending on your account, proxy usage, and the current cost of the called marketplace Actor.

## Tips or Advanced options

Keep the URL allowlist narrow. This Actor is for public Square Catalog API documentation only, not the full Square developer site. If you need a Claude Skill, use the markdown bundle as raw material, then curate it into practical workflows, endpoint notes, gotchas, and examples. Do not dump every scraped page into a skill.

Important Square Catalog API notes to preserve during curation: catalog objects are wrapped in `CatalogObject`; updates are not sparse, so send the full existing object; use `SearchCatalogObjects` for broad object search; use `SearchCatalogItems` for item-focused search; inventory levels are handled by Inventory API, not Catalog API; completed Orders can subtract inventory.

## FAQ, disclaimers, and support

Is this legal? The Actor is intended for public, official Square documentation. You are responsible for following Square's Terms of Service, your company policy, and applicable law.

Does it access authenticated docs? No. Do not add private, authenticated, customer, or internal URLs.

Why not crawl all Square docs? A broad crawl creates noisy agent context and unnecessary traffic. This Actor keeps the source set focused so the final skill can stay concise.

For issues or feature requests, use the Actor Issues tab. Custom solutions can add scheduled refreshes, additional official Square API scopes, or a separate skill-generation step.
