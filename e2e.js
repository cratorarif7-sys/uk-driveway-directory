// Optional end-to-end browser test (needs Google Chrome + Node 22). Run: node tests/e2e.js
// Starts its own local server and a throwaway Chrome profile.
const os = require("os"), fs = require("fs"), path = require("path");
const server = require("../scripts/serve.js"); server.listen(8765);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "dp-e2e-"));
const { spawn } = require("child_process");
const http = require("http");
const BASE = "http://localhost:8765/";
const port = 9333;
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJson = (u) => new Promise((res, rej) => http.get(u, (r) => { let d = ""; r.on("data", (c) => d += c); r.on("end", () => res(JSON.parse(d))); }).on("error", rej));
let pass = 0, fail = 0;
const check = (n, c, extra) => { if (c) { pass++; console.log("  ok   " + n); } else { fail++; console.log("  FAIL " + n + (extra ? " -> " + extra : "")); } };

(async () => {
  let targets;
  for (let i = 0; i < 40; i++) { try { targets = await getJson("http://127.0.0.1:" + port + "/json"); break; } catch (e) { await sleep(250); } }
  const page = targets.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.onopen = r);
  let id = 0; const pending = {}; const errors = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; }
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description : d.params.exceptionDetails.text);
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push("console.error: " + d.params.args.map((a) => a.value || a.description).join(" "));
  };
  const send = (method, params) => new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const go = async (path) => { await send("Page.navigate", { url: BASE + path }); await sleep(900); };
  await send("Runtime.enable"); await send("Page.enable");

  console.log("Search page");
  await go("search.html");
  check("12 cards on page 1", (await ev("document.querySelectorAll('#results .card').length")) === 12);
  check("pager rendered", (await ev("document.querySelectorAll('#pager button').length")) >= 5);
  await ev("document.querySelector('#pager button[data-p=\"2\"]').click()"); await sleep(300);
  check("page 2 reflected in URL", (await ev("location.search")).includes("page=2"));
  check("page 2 has cards", (await ev("document.querySelectorAll('#results .card').length")) > 0);
  await ev("(()=>{const s=document.getElementById('service');s.value='Block Paving';s.dispatchEvent(new Event('change'))})()"); await sleep(300);
  const c1 = await ev("document.getElementById('count').textContent");
  check("service filter updates count + URL", /for Block Paving/.test(c1) && (await ev("location.search")).includes("service=Block"), c1);
  check("filter resets to page 1", !(await ev("location.search")).includes("page="));
  const firstId = await ev("document.querySelector('#results .save-btn').dataset.id");
  await ev("document.querySelector('#results .save-btn').click()"); await sleep(200);
  check("save persists to localStorage", (await ev("localStorage.getItem('dp-saved')")).includes(firstId));
  await ev("(()=>{const c=document.querySelector('[name=saved]');c.checked=true;c.dispatchEvent(new Event('change'))})()"); await sleep(300);
  check("shortlist-only shows the saved installer", (await ev("document.querySelectorAll('#results .card').length")) === 1);
  await ev("document.getElementById('reset').click()"); await sleep(300);
  check("reset restores all 48", /^48 /.test(await ev("document.getElementById('count').textContent")));
  await go("search.html?q=zzzz");
  check("empty state shown", (await ev("!!document.getElementById('clear')")));

  console.log("Profile page");
  await go("contractor.html?id=" + firstId);
  check("profile renders h1", (await ev("document.querySelector('h1')?.textContent.length")) > 3);
  check("JSON-LD injected and valid", await ev("JSON.parse(document.querySelector('script[type=\"application/ld+json\"]').textContent)['@type']==='HomeAndConstructionBusiness'"));
  check("saved state shown", (await ev("document.getElementById('save').getAttribute('aria-pressed')")) === "true");
  await ev("document.querySelector('#enquiry [type=submit]').click()"); await sleep(300);
  check("empty enquiry shows errors", (await ev("document.querySelectorAll('#enquiry .err:not(:empty)').length")) === 3);
  await ev("(()=>{const f=document.getElementById('enquiry');f.name.value='Sam Jones';f.email.value='sam@test.co.uk';f.message.value='Need 45 sqm resin driveway in LS1.';f.querySelector('[type=submit]').click()})()"); await sleep(400);
  const st = await ev("document.querySelector('#enquiry .form-status').textContent");
  check("valid enquiry accepted (demo mode message)", /Demo mode/.test(st), st);
  check("submission stored locally", (await ev("JSON.parse(localStorage.getItem('dp-submissions')).length")) >= 1);

  console.log("Add business");
  await go("add-business.html");
  check("services checkboxes rendered", (await ev("document.querySelectorAll('#svc-checks input').length")) === 12);
  await ev("document.querySelector('#biz-form [type=submit]').click()"); await sleep(300);
  check("empty form shows 9 errors", (await ev("document.querySelectorAll('#biz-form .err:not(:empty)').length")) === 9);
  await ev(`(()=>{const f=document.getElementById('biz-form');f.name.value='Test Paving Ltd';f.city.value='Leeds';f.region.value='Yorkshire';f.postcode.value='LS1 4AP';f.email.value='a@b.com';f.phone.value='07700 900111';f.description.value='We lay block paving driveways across West Yorkshire.';f.querySelector('[name=services]').checked=true;f.agree.checked=true;f.querySelector('[type=submit]').click()})()`); await sleep(400);
  check("valid business accepted", /Demo mode/.test(await ev("document.querySelector('#biz-form .form-status').textContent")));
  await ev("(()=>{const f=document.getElementById('biz-form');f._hp.value='bot';f.querySelector('[type=submit]').click()})()"); await sleep(200);

  console.log("Theme + home");
  await go("index.html");
  await ev("document.getElementById('theme-toggle').click()"); await sleep(100);
  check("theme toggle sets data-theme", ["dark", "light"].includes(await ev("document.documentElement.getAttribute('data-theme')")));
  check("home tiles rendered", (await ev("document.querySelectorAll('#svc-tiles a').length")) === 12 && (await ev("document.querySelectorAll('#region-tiles a').length")) === 12);

  check("no JS errors during run", errors.length === 0, errors.join(" | "));
  console.log("\n" + pass + " passed, " + fail + " failed");
  ws.close(); chrome.kill(); server.close(); await sleep(800); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); chrome.kill(); server.close(); process.exit(1); });
