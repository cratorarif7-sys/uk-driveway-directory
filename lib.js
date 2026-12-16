/* Shared pure logic. Works in the browser (window.DPLib) and in Node (tests). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DPLib = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SERVICES = [
    "Block Paving", "Tarmac Driveways", "Resin Bound", "Resin Bonded",
    "Gravel Driveways", "Concrete Driveways", "Imprinted Concrete",
    "Patios & Paving", "Porcelain Paving", "Drainage (SuDS)",
    "Dropped Kerbs", "Cleaning & Sealing"
  ];

  var REGIONS = [
    "London", "South East", "South West", "East of England", "East Midlands",
    "West Midlands", "North West", "North East", "Yorkshire", "Scotland",
    "Wales", "Northern Ireland"
  ];

  var PAGE_SIZE = 12;

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function slugify(s) {
    return String(s || "").toLowerCase().replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function stars(rating) {
    var r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return "★".repeat(r) + "☆".repeat(5 - r);
  }

  function haystack(c) {
    return [c.name, c.city, c.region, c.description, (c.services || []).join(" "),
      (c.areas || []).join(" "), c.postcode].join(" ").toLowerCase();
  }

  /* opts: {q, service, region, minRating, sort, onlyIds, verified} */
  function filterContractors(list, opts) {
    opts = opts || {};
    var terms = String(opts.q || "").toLowerCase().split(/\s+/).filter(Boolean);
    var out = list.filter(function (c) {
      if (opts.service && (c.services || []).indexOf(opts.service) === -1) return false;
      if (opts.region && c.region !== opts.region) return false;
      if (opts.minRating && Number(c.rating) < Number(opts.minRating)) return false;
      if (opts.verified && !c.verified) return false;
      if (opts.onlyIds && opts.onlyIds.indexOf(c.id) === -1) return false;
      if (terms.length) {
        var h = haystack(c);
        for (var i = 0; i < terms.length; i++) if (h.indexOf(terms[i]) === -1) return false;
      }
      return true;
    });
    var sort = opts.sort || "featured";
    out = out.slice();
    out.sort(function (a, b) {
      if (sort === "rating") return b.rating - a.rating || b.reviewCount - a.reviewCount;
      if (sort === "reviews") return b.reviewCount - a.reviewCount;
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "experience") return b.established ? (a.established || 9999) - b.established : -1;
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.rating - a.rating;
    });
    return out;
  }

  function paginate(items, page, size) {
    size = size || PAGE_SIZE;
    var pages = Math.max(1, Math.ceil(items.length / size));
    var p = Math.min(Math.max(1, parseInt(page, 10) || 1), pages);
    return { page: p, pages: pages, total: items.length, items: items.slice((p - 1) * size, p * size) };
  }

  function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || "").trim()); }

  function isUkPhone(s) {
    var d = String(s || "").replace(/[\s()-]/g, "");
    return /^(?:\+44|0044|0)(?:7\d{9}|[1-3]\d{8,9}|8\d{8,9})$/.test(d);
  }

  function isUkPostcode(s) {
    return /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/.test(String(s || "").trim());
  }

  function validateBusiness(f) {
    var e = {};
    if (!f.name || f.name.trim().length < 3) e.name = "Enter your business name (3+ characters).";
    if (!f.city || f.city.trim().length < 2) e.city = "Enter the town or city you are based in.";
    if (REGIONS.indexOf(f.region) === -1) e.region = "Choose a region.";
    if (!isUkPostcode(f.postcode)) e.postcode = "Enter a valid UK postcode.";
    if (!isEmail(f.email)) e.email = "Enter a valid email address.";
    if (!isUkPhone(f.phone)) e.phone = "Enter a valid UK phone number.";
    if (!f.services || !f.services.length) e.services = "Select at least one service.";
    if (!f.description || f.description.trim().length < 30) e.description = "Describe your business (30+ characters).";
    if (f.website && !/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(f.website.trim())) e.website = "Website must start with http:// or https://";
    if (!f.agree) e.agree = "Please confirm you are authorised to list this business.";
    return e;
  }

  function validateEnquiry(f) {
    var e = {};
    if (!f.name || f.name.trim().length < 2) e.name = "Enter your name.";
    if (!isEmail(f.email)) e.email = "Enter a valid email address.";
    if (f.phone && !isUkPhone(f.phone)) e.phone = "Enter a valid UK phone number or leave blank.";
    if (!f.message || f.message.trim().length < 15) e.message = "Tell us about the job (15+ characters).";
    return e;
  }

  function buildLocalBusinessJsonLd(c, url) {
    var ld = {
      "@context": "https://schema.org",
      "@type": "HomeAndConstructionBusiness",
      "name": c.name,
      "description": c.description,
      "url": url,
      "telephone": c.phone,
      "email": c.email,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": c.city,
        "addressRegion": c.region,
        "postalCode": c.postcode,
        "addressCountry": "GB"
      },
      "areaServed": c.areas || [],
      "makesOffer": (c.services || []).map(function (s) {
        return { "@type": "Offer", "itemOffered": { "@type": "Service", "name": s } };
      })
    };
    if (c.reviewCount > 0) {
      ld.aggregateRating = { "@type": "AggregateRating", "ratingValue": c.rating, "reviewCount": c.reviewCount };
    }
    return ld;
  }

  function toMailto(to, subject, fields) {
    var body = Object.keys(fields).map(function (k) {
      var v = fields[k]; if (Array.isArray(v)) v = v.join(", ");
      return k + ": " + v;
    }).join("\n");
    return "mailto:" + encodeURIComponent(to).replace(/%40/g, "@") +
      "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  return {
    SERVICES: SERVICES, REGIONS: REGIONS, PAGE_SIZE: PAGE_SIZE,
    escapeHtml: escapeHtml, slugify: slugify, stars: stars,
    filterContractors: filterContractors, paginate: paginate,
    isEmail: isEmail, isUkPhone: isUkPhone, isUkPostcode: isUkPostcode,
    validateBusiness: validateBusiness, validateEnquiry: validateEnquiry,
    buildLocalBusinessJsonLd: buildLocalBusinessJsonLd, toMailto: toMailto
  };
});
