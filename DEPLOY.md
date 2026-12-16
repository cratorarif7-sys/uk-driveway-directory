# Deploy for free

Everything below costs nothing. The site is static files, so no server or database is needed.

## Option A: GitHub Pages (recommended, automatic)

1. **Create a GitHub account** at github.com if you do not have one.
2. **Create a repository**: click **New**, name it `uk-driveway-directory`, leave it **Public** (free Pages for private repos needs a paid plan), and do **not** tick "Add a README". Click **Create repository**.
3. **Upload the project**
   - *Easiest (no Git needed):* unzip the download, open your new repo, click **uploading an existing file**, drag in the *contents* of the unzipped folder (including the hidden `.github` folder and `.nojekyll`; if your file manager hides them, use the Git method), then **Commit changes**.
   - *Git method:*
     ```bash
     cd uk-driveway-directory
     git init
     git add .
     git commit -m "Initial commit"
     git branch -M main
     git remote add origin https://github.com/YOUR-USERNAME/uk-driveway-directory.git
     git push -u origin main
     ```
4. **Turn on Pages**: repo **Settings > Pages > Build and deployment > Source: GitHub Actions**.
5. **Watch it deploy**: open the **Actions** tab. The "Deploy to GitHub Pages" run tests, builds the sitemap and publishes. It takes about a minute. If it did not start, click the workflow and **Run workflow**.
6. **Visit** `https://YOUR-USERNAME.github.io/uk-driveway-directory/`. Every later push to `main` redeploys automatically.

If the run fails, open it in **Actions**: the test step prints exactly which check failed.

## Option B: Cloudflare Pages (free, fast CDN)

1. Push the project to GitHub (steps 1-3 above).
2. In the Cloudflare dashboard go to **Workers & Pages > Create > Pages > Connect to Git** and pick the repo.
3. Build command: leave **empty**. Build output directory: `/` (the repo root). Click **Save and Deploy**.
4. Your site is live at `https://PROJECT.pages.dev`. The included `_headers` file adds security headers.

## Option C: Netlify (free tier)

1. Push to GitHub, then in Netlify choose **Add new site > Import from Git** and pick the repo.
2. Leave the build command empty and publish directory as `.` (already set in `netlify.toml`). Click **Deploy**.
   Or drag the unzipped folder onto https://app.netlify.com/drop.

## Make the forms work (free)

The "List your business" and "Request a quote" forms need somewhere to send messages. Pick one:

- **Formspree** (free tier): create a form at formspree.io, copy its endpoint URL (looks like `https://formspree.io/f/xxxxxxx`), and set `formEndpoint` in `js/config.js`.
- Other services that accept a JSON POST (for example Getform) also work with `formEndpoint`.
- **Email only:** set `contactEmail` in `js/config.js`. Visitors' email apps open pre-filled.

Edit the file on GitHub (pencil icon), commit, and the site redeploys.

## Before you go public

- Replace `data/contractors.json` with real listings you have permission to publish.
- Review `privacy.html` and `about.html` and add your own details and contact address.
- Optional custom domain: GitHub **Settings > Pages > Custom domain**, or add it in Cloudflare/Netlify. Free HTTPS is automatic.
- Submit `https://YOUR-SITE/sitemap.xml` in Google Search Console (the sitemap is generated automatically on GitHub Pages deploys).

## Troubleshooting

| Problem | Fix |
|---|---|
| Blank listings locally | Use `node scripts/serve.js`, not double-click. |
| 404 on GitHub Pages | Check Settings > Pages source is **GitHub Actions** and the Actions run succeeded. |
| Workflow missing | The `.github` folder was not uploaded. Use the Git method or create `.github/workflows/pages.yml` in the web editor. |
| Forms say "Demo mode" | Set `formEndpoint` or `contactEmail` in `js/config.js`. |
