#!/usr/bin/env node
/* Dependency-free test suite. Run: node tests/run-tests.js */
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { execFileSync } = require("child_process");
const L = require("../js/lib.js");

const root = path.join(__dirname, "..");
let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("  ok   " + name); }
  catch (e) { failed++; console.log("  FAIL " + name + "\n       " + e.message); }
}
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const data = JSON.parse(read("data/contractors.json"));

console.log("Data");
test("has at least 40 listings", () => assert.ok(data.length >= 40));
test("ids unique and URL-safe", () => {
  const ids = data.map((c) => c.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  ids.forEach((i) => assert.ok(/^[a-z0-9-]+$/.test(i), i));
});
test("required fields valid on every listing", () => {
  data.forEach((c) => {
    ["name", "city", "region", "postcode", "phone", "email", "website", "description"].forEach((k) => assert.ok(c[k], c.id + " missing " + k));
    assert.ok(L.REGIONS.includes(c.region), c.id + " bad region " + c.region);
    assert.ok(c.services.length >= 1 && c.services.every((s) => L.SERVICES.includes(s)), c.id + " bad services");
    assert.ok(L.isUkPostcode(c.postcode), c.id + " postcode " + c.postcode);
    assert.ok(L.isUkPhone(c.phone), c.id + " phone " + c.phone);
    assert.ok(L.isEmail(c.email), c.id + " email");
    assert.ok(c.rating >= 0 && c.rating <= 5);
    assert.strictEqual(c.reviewCount === 0, c.rating === 0, c.id + " rating/review mismatch");
  });
});
test("emails and sites use reserved example.com", () => {
  data.forEach((c) => { assert.ok(c.email.endsWith("@example.com")); assert.ok(c.website.includes("example.com")); });
});
test("every region and service has at least one listing", () => {
  L.REGIONS.forEach((r) => assert.ok(data.some((c) => c.region === r), "no listing in " + r));
  const covered = new Set(); data.forEach((c) => c.services.forEach((s) => covered.add(s)));
  L.SERVICES.forEach((s) => assert.ok(covered.has(s), "no listing for " + s));
});

console.log("Library");
test("escapeHtml neutralises markup", () => assert.strictEqual(L.escapeHtml('<img src=x onerror="a">'), "&lt;img src=x onerror=&quot;a&quot;&gt;"));
test("slugify", () => assert.strictEqual(L.slugify("Patios & Paving!"), "patios-and-paving"));
test("stars", () => { assert.strictEqual(L.stars(4.4), "★★★★☆"); assert.strictEqual(L.stars(0), "☆".repeat(5)); });
test("filter by service", () => {
  const r = L.filterContractors(data, { service: "Resin Bound" });
  assert.ok(r.length > 0 && r.every((c) => c.services.includes("Resin Bound")));
});
test("filter by region", () => {
  const r = L.filterContractors(data, { region: "Scotland" });
  assert.ok(r.length > 0 && r.every((c) => c.region === "Scotland"));
});
test("text search matches city, case-insensitive, multi-term", () => {
  const r = L.filterContractors(data, { q: "manchester NORTH west" });
  assert.ok(r.length > 0 && r.every((c) => c.city === "Manchester"));
});
test("min rating and verified", () => {
  const r = L.filterContractors(data, { minRating: 4.5, verified: true });
  assert.ok(r.every((c) => c.rating >= 4.5 && c.verified));
});
test("sort by rating descending", () => {
  const r = L.filterContractors(data, { sort: "rating" });
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].rating >= r[i].rating);
});
test("onlyIds shortlist filter", () => {
  const ids = [data[0].id, data[3].id];
  assert.strictEqual(L.filterContractors(data, { onlyIds: ids }).length, 2);
  assert.strictEqual(L.filterContractors(data, { onlyIds: [] }).length, 0);
});
test("no-match query returns empty", () => assert.strictEqual(L.filterContractors(data, { q: "zzzzqqq" }).length, 0));
test("pagination clamps and covers all items", () => {
  const f = L.filterContractors(data, {});
  const p1 = L.paginate(f, 1), pBad = L.paginate(f, 999), pNeg = L.paginate(f, -4);
  assert.strictEqual(p1.items.length, L.PAGE_SIZE);
  assert.strictEqual(pBad.page, pBad.pages);
  assert.strictEqual(pNeg.page, 1);
  let n = 0; for (let i = 1; i <= p1.pages; i++) n += L.paginate(f, i).items.length;
  assert.strictEqual(n, f.length);
});
test("validators: UK phone/postcode/email", () => {
  ["07700 900123", "+44 7700 900123", "020 7946 0000", "0161 496 0000"].forEach((p) => assert.ok(L.isUkPhone(p), p));
  ["12345", "abc", "+1 555 123 4567"].forEach((p) => assert.ok(!L.isUkPhone(p), p));
  ["SW1A 1AA", "M1 1AE", "b33 8th", "EH1 1YZ"].forEach((p) => assert.ok(L.isUkPostcode(p), p));
  ["12345", "SW1A", "ABCDE 1AA"].forEach((p) => assert.ok(!L.isUkPostcode(p), p));
  assert.ok(L.isEmail("a@b.co") && !L.isEmail("a@b") && !L.isEmail("a b@c.com"));
});
test("validateBusiness accepts good input, rejects bad", () => {
  const good = { name: "Test Paving", city: "Leeds", region: "Yorkshire", postcode: "LS1 4AP", email: "a@b.com", phone: "07700 900111",
    services: ["Block Paving"], description: "We lay block paving driveways across West Yorkshire.", website: "https://example.com", agree: true };
  assert.deepStrictEqual(L.validateBusiness(good), {});
  const errs = L.validateBusiness({});
  ["name", "city", "region", "postcode", "email", "phone", "services", "description", "agree"].forEach((k) => assert.ok(errs[k], k));
  assert.ok(L.validateBusiness(Object.assign({}, good, { website: "javascript:alert(1)" })).website);
});
test("validateEnquiry", () => {
  assert.deepStrictEqual(L.validateEnquiry({ name: "Al", email: "a@b.com", message: "Need a 40sqm block paved drive." }), {});
  assert.ok(L.validateEnquiry({ name: "", email: "x", message: "hi" }).email);
});
test("JSON-LD contains required schema fields", () => {
  const ld = L.buildLocalBusinessJsonLd(data[0], "https://x.test/c");
  assert.strictEqual(ld["@type"], "HomeAndConstructionBusiness");
  assert.strictEqual(ld.address.addressCountry, "GB");
  JSON.parse(JSON.stringify(ld));
});
test("mailto builder encodes subject and body", () => {
  const m = L.toMailto("a@b.com", "Hi & bye", { name: "X", services: ["A", "B"] });
  assert.ok(m.startsWith("mailto:a@b.com?subject=Hi%20%26%20bye&body="));
  assert.ok(m.includes("services%3A%20A%2C%20B"));
});

console.log("Site files");
const htmlFiles = fs.readdirSync(root).filter((f) => f.endsWith(".html"));
test("all expected pages exist", () => {
  ["index", "search", "contractor", "add-business", "about", "privacy", "404"].forEach((p) => assert.ok(htmlFiles.includes(p + ".html"), p));
});
test("every local href/src in HTML points to an existing file", () => {
  htmlFiles.forEach((f) => {
    const html = read(f);
    const re = /(?:href|src|action)="([^"#?]+)(?:[?#][^"]*)?"/g; let m;
    while ((m = re.exec(html))) {
      const u = m[1];
      if (/^(https?:|mailto:|tel:|data:|\/|javascript:)/.test(u) || u === "") continue;
      assert.ok(fs.existsSync(path.join(root, u)), f + " references missing " + u);
    }
  });
});
test("every page has lang, viewport, title, description (except 404 description)", () => {
  htmlFiles.forEach((f) => {
    const h = read(f);
    assert.ok(/<html lang="en-GB">/.test(h) && /name="viewport"/.test(h) && /<title>[^<]+<\/title>/.test(h), f);
    if (f !== "404.html") assert.ok(/name="description"/.test(h), f + " no description");
  });
});
test("script load order: config, lib, app before page script", () => {
  htmlFiles.filter((f) => /js\/app\.js/.test(read(f))).forEach((f) => {
    const h = read(f);
    assert.ok(h.indexOf("js/config.js") < h.indexOf("js/lib.js") && h.indexOf("js/lib.js") < h.indexOf("js/app.js"), f);
  });
});
test("element ids used by scripts exist in matching pages", () => {
  const checks = {
    "js/home.js": ["index.html", ["f-service", "f-region", "svc-tiles", "region-tiles", "featured"]],
    "js/search.js": ["search.html", ["filters", "results", "count", "pager", "reset"]],
    "js/contractor.js": ["contractor.html", ["profile"]],
    "js/add-business.js": ["add-business.html", ["biz-form", "svc-checks"]]
  };
  Object.keys(checks).forEach((js) => {
    const [page, ids] = checks[js], html = read(page);
    ids.forEach((id) => assert.ok(html.includes('id="' + id + '"'), page + " lacks #" + id));
  });
});
test("search form has all named controls used by search.js", () => {
  const h = read("search.html");
  ["q", "service", "region", "minRating", "sort", "verified", "saved"].forEach((n) => assert.ok(h.includes('name="' + n + '"'), n));
});
test("form field error slots match validator keys", () => {
  const biz = read("add-business.html");
  ["name", "city", "region", "postcode", "email", "phone", "website", "services", "description", "agree"].forEach((k) => assert.ok(biz.includes('data-err="' + k + '"'), k));
  const c = read("js/contractor.js");
  ["name", "email", "phone", "message"].forEach((k) => assert.ok(c.includes('data-err="' + k + '"'), k));
});
test("JavaScript files parse (node --check)", () => {
  ["js/lib.js", "js/app.js", "js/config.js", "js/home.js", "js/search.js", "js/contractor.js", "js/add-business.js",
    "scripts/generate-data.js", "scripts/generate-sitemap.js"].forEach((f) => execFileSync(process.execPath, ["--check", path.join(root, f)]));
});
test("deploy files present", () => {
  [".github/workflows/pages.yml", ".nojekyll", "README.md", "DEPLOY.md", "LICENSE", "package.json", "robots.txt", "netlify.toml", "_headers"]
    .forEach((f) => assert.ok(fs.existsSync(path.join(root, f)), f));
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
