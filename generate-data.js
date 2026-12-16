#!/usr/bin/env node
/* Generates data/contractors.json: 48 FICTIONAL sample listings.
   Phones use Ofcom drama ranges, emails use example.com (reserved). */
const fs = require("fs");
const path = require("path");
const { SERVICES, slugify } = require("../js/lib.js");

let seed = 20261216;
function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const CITIES = [
  ["London", "London", "SW1A", [51.5, -0.12]], ["Croydon", "London", "CR0", [51.37, -0.1]],
  ["Brighton", "South East", "BN1", [50.82, -0.14]], ["Southampton", "South East", "SO14", [50.9, -1.4]],
  ["Reading", "South East", "RG1", [51.45, -0.97]], ["Oxford", "South East", "OX1", [51.75, -1.26]],
  ["Bristol", "South West", "BS1", [51.45, -2.59]], ["Exeter", "South West", "EX1", [50.72, -3.53]],
  ["Plymouth", "South West", "PL1", [50.37, -4.14]], ["Cambridge", "East of England", "CB1", [52.2, 0.12]],
  ["Norwich", "East of England", "NR1", [52.63, 1.3]], ["Chelmsford", "East of England", "CM1", [51.74, 0.47]],
  ["Nottingham", "East Midlands", "NG1", [52.95, -1.15]], ["Leicester", "East Midlands", "LE1", [52.64, -1.13]],
  ["Birmingham", "West Midlands", "B1", [52.48, -1.9]], ["Coventry", "West Midlands", "CV1", [52.41, -1.51]],
  ["Manchester", "North West", "M1", [53.48, -2.24]], ["Liverpool", "North West", "L1", [53.41, -2.98]],
  ["Preston", "North West", "PR1", [53.76, -2.7]], ["Newcastle upon Tyne", "North East", "NE1", [54.97, -1.61]],
  ["Sunderland", "North East", "SR1", [54.91, -1.38]], ["Leeds", "Yorkshire", "LS1", [53.8, -1.55]],
  ["Sheffield", "Yorkshire", "S1", [53.38, -1.47]], ["York", "Yorkshire", "YO1", [53.96, -1.08]],
  ["Glasgow", "Scotland", "G1", [55.86, -4.25]], ["Edinburgh", "Scotland", "EH1", [55.95, -3.19]],
  ["Aberdeen", "Scotland", "AB10", [57.15, -2.09]], ["Cardiff", "Wales", "CF10", [51.48, -3.18]],
  ["Swansea", "Wales", "SA1", [51.62, -3.94]], ["Belfast", "Northern Ireland", "BT1", [54.6, -5.93]]
];

const P1 = ["Prime", "Elite", "Crown", "Heritage", "Granite", "Oakfield", "Stonegate", "Highland", "Riverside", "Meridian", "Beacon", "Kingsway", "Harbour", "Ironbridge", "Willow", "Summit"];
const P2 = ["Driveways", "Paving", "Surfacing", "Landscapes", "Groundworks", "Paving & Drives", "Driveway Co", "Hardscapes"];
const AREA_EXTRA = ["North", "South", "East", "West", "Central", "Greater", "Surrounding Villages"];
const DESC = [
  "Family-run team delivering durable, well-drained driveways with a clear written quote and a workmanship guarantee.",
  "Specialists in premium surfaces, from sub-base preparation through to finishing, with tidy sites and clear communication.",
  "Local installers focused on long-lasting driveways and patios, using quality materials and proper drainage planning.",
  "Experienced surfacing contractors handling domestic projects of every size, with free on-site measuring and fixed prices.",
  "Accredited installers offering design advice, SuDS-compliant drainage options and an aftercare cleaning and sealing service."
];
const REVIEW_TEXT = [
  ["Brilliant job on our new drive. Turned up on time and left everything spotless.", 5],
  ["Fair price and neat finish. Communication was clear from quote to completion.", 5],
  ["Good quality work, though it ran two days over the original schedule.", 4],
  ["The team were professional and the drainage has worked well through heavy rain.", 5],
  ["Happy with the result. Would have liked a little more notice before starting.", 4],
  ["Excellent patio and path. Very tidy and helpful with design choices.", 5]
];
const REVIEWERS = ["A. Patel", "J. Thompson", "S. Williams", "M. Evans", "K. Murray", "L. O'Connor", "D. Ahmed", "R. Clarke", "H. Singh", "E. Bennett"];

const out = [];
const used = new Set();
for (let i = 0; i < 48; i++) {
  const [city, region, pc, ll] = CITIES[i % CITIES.length];
  let name, id, tries = 0;
  do { name = pick(P1) + " " + pick(P2); id = slugify(name + " " + city); tries++; } while (used.has(id) && tries < 50);
  used.add(id);
  const svcCount = int(3, 6);
  const services = [];
  while (services.length < svcCount) { const s = pick(SERVICES); if (!services.includes(s)) services.push(s); }
  const reviewCount = int(0, 8) === 0 ? 0 : int(6, 140);
  const rating = reviewCount ? Math.round((3.8 + rnd() * 1.2) * 10) / 10 : 0;
  const reviews = reviewCount ? Array.from({ length: 3 }, (_, k) => {
    const [text, r] = REVIEW_TEXT[(i + k) % REVIEW_TEXT.length];
    return { author: REVIEWERS[(i * 3 + k) % REVIEWERS.length], rating: r, date: "2026-" + String(int(1, 11)).padStart(2, "0") + "-" + String(int(1, 28)).padStart(2, "0"), text };
  }) : [];
  out.push({
    id, name, city, region,
    postcode: pc + " " + int(1, 9) + String.fromCharCode(65 + int(0, 25)) + String.fromCharCode(65 + int(0, 25)),
    phone: "07700 900" + String(int(100, 999)),
    email: "enquiries+" + id.slice(0, 30) + "@example.com",
    website: "https://www.example.com/" + id,
    description: pick(DESC),
    services,
    areas: [city, city + " " + pick(AREA_EXTRA), pick(CITIES)[0]].filter((v, k, a) => a.indexOf(v) === k),
    established: int(1994, 2021),
    rating, reviewCount, reviews,
    verified: rnd() > 0.35,
    featured: i < 6,
    insured: rnd() > 0.15,
    freeQuote: rnd() > 0.1,
    lat: Math.round((ll[0] + (rnd() - 0.5) * 0.05) * 1e4) / 1e4,
    lng: Math.round((ll[1] + (rnd() - 0.5) * 0.05) * 1e4) / 1e4
  });
}

const file = path.join(__dirname, "..", "data", "contractors.json");
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
console.log("Wrote " + out.length + " listings to " + file);
