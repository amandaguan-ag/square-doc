Got it — you mean only the child pages under those two URL prefixes, not just the landing page.

Yes, Claude Code can crawl those if it can run shell/network commands, but it needs a crawler script. It will not automatically know every * URL unless it discovers links.

Use this prompt to Claude Code:

Create a small crawler for Square Catalog API docs.
Scope:
- Include only URLs that start with:
  - https://developer.squareup.com/docs/catalog-api/
  - https://developer.squareup.com/reference/square/catalog-api/
- Exclude:
  - /forums
  - /blog
  - /docs/payments
  - /docs/orders-api
  - external domains
  - images/css/js assets
Behavior:
1. Start from:
   - https://developer.squareup.com/docs/catalog-api
   - https://developer.squareup.com/reference/square/catalog-api
2. Discover internal links.
3. Keep only links matching the two prefixes above.
4. Download each matching page.
5. Convert page HTML to markdown.
6. Save files under:
   - docs/square/catalog-api/
7. Generate:
   - docs/square/catalog-api/index.md
   - skills/square-catalog-api/SKILL.md
8. Be polite:
   - max concurrency 2
   - 1 second delay between requests
   - max 100 pages

Important detail: use prefix matching, not wildcard literal matching.

So logic should be like:

url.startsWith("https://developer.squareup.com/docs/catalog-api/")
||
url.startsWith("https://developer.squareup.com/reference/square/catalog-api/")

But also include the root pages:

url === "https://developer.squareup.com/docs/catalog-api"
||
url === "https://developer.squareup.com/reference/square/catalog-api"

My opinion: this is totally reasonable. You’re not trying to scrape all Square docs — you’re building a small, scoped local reference for one API area.