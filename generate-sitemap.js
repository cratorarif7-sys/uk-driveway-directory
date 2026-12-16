#!/usr/bin/env node
/* Writes sitemap.xml and robots.txt. Usage: SITE_URL=https://user.github.io/repo node scripts/generate-sitemap.js */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const site = (process.env.SITE_URL || "").replace(/\/+$/, "");
const contractors = JSON.parse(fs.readFileSync(path.join(root, "data", "contractors.json"), "utf8"));
const today = new Date().toISOString().slice(0, 10);

const pages = ["", "search.html", "add-business.html", "about.html", "privacy.html"]
  .concat(contractors.map((c) => "contractor.html?id=" + encodeURIComponent(c.id)));

const esc = (s) => s.replace(/&/g, "&amp;");
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map((p) => "  <url><loc>" + esc(site + "/" + p) + "</loc><lastmod>" + today + "</lastmod></url>").join("\n") +
  "\n</urlset>\n";

if (!site) { console.error("SITE_URL not set: writing sitemap with relative URLs is invalid, skipping."); process.exit(0); }
fs.writeFileSync(path.join(root, "sitemap.xml"), xml);
fs.writeFileSync(path.join(root, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: " + site + "/sitemap.xml\n");
console.log("Wrote sitemap.xml (" + pages.length + " URLs) and robots.txt for " + site);
