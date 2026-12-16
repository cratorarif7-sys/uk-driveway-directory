# UK Driveway & Paving Directory

A fast, accessible, zero-dependency static website: a searchable directory of driveway and paving installers across the UK. Plain HTML, CSS and JavaScript, so it hosts free anywhere.

> **All 48 listings are fictional sample data** (Ofcom drama phone numbers, `example.com` emails). Replace `data/contractors.json` with real, consented listings before launch.

## Features

- Home page with search, popular services, featured installers and region browsing
- Search page: text search, service, region, rating, verified-only, sorting, pagination, shareable URLs
- Installer profile pages with services, areas, reviews, contact details and a quote form
- Personal shortlist (saved in the visitor's browser)
- "List your business" form with full UK validation (phone, postcode, email)
- Spam honeypot, light/dark mode, keyboard and screen-reader friendly, print styles
- SEO: per-page titles/descriptions, schema.org JSON-LD on profiles, auto-generated sitemap and robots.txt
- Automated tests and a GitHub Actions workflow that tests then deploys to GitHub Pages

## Run locally

Requires Node 18+ (only for the preview server and tests; the site itself needs no build).

```bash
node scripts/serve.js        # http://localhost:8080
node tests/run-tests.js      # unit + static checks (no dependencies)
node tests/e2e.js            # optional browser test (needs Google Chrome)
```

Opening `index.html` by double-click will not load listings (browsers block `fetch` on `file://`), so use the server, or `python3 -m http.server`.

## Configure forms

Edit `js/config.js`:

| Setting | Effect |
|---|---|
| `formEndpoint` | JSON POST URL from Formspree, Web3Forms, Getform etc. Forms send there. |
| `contactEmail` | Used if no endpoint is set: opens the visitor's email app, pre-filled. |
| both empty | Demo mode: forms validate, save locally and tell the visitor nothing was sent. |

## Add or change listings

Edit `data/contractors.json` (see any entry for the fields), commit, and the site redeploys. `scripts/generate-data.js` regenerates the sample set. Services and regions are defined in `js/lib.js`.

## Project layout

```
index.html search.html contractor.html add-business.html about.html privacy.html 404.html
css/styles.css
js/        lib.js (pure logic), app.js (shared UI), config.js, page scripts
data/contractors.json
scripts/   generate-data.js, generate-sitemap.js, serve.js
tests/run-tests.js
.github/workflows/pages.yml
```

## Deploying

See [DEPLOY.md](DEPLOY.md) for GitHub Pages, Cloudflare Pages and Netlify.

## Licence

MIT. See `LICENSE`.
