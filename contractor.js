(function () {
  "use strict";
  var L = window.DPLib, DP = window.DP, esc = DP.esc;
  var root = document.getElementById("profile");
  var id = new URLSearchParams(location.search).get("id") || "";

  function notFound() {
    document.title = "Installer not found | " + window.DP_CONFIG.siteName;
    root.innerHTML = '<div class="empty card"><h1>Installer not found</h1><p class="muted">That profile does not exist or has been removed.</p><a class="btn" href="search.html">Browse all installers</a></div>';
  }

  function setMeta(c) {
    var title = c.name + " | " + c.services[0] + " in " + c.city;
    document.title = title;
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute("content", c.name + " in " + c.city + ", " + c.region + ": " + c.services.join(", ") + ". " + c.description);
    var url = location.origin + location.pathname + "?id=" + encodeURIComponent(c.id);
    var can = document.querySelector('link[rel="canonical"]');
    if (can) can.setAttribute("href", url);
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(L.buildLocalBusinessJsonLd(c, url)).replace(/</g, "\\u003c");
    document.head.appendChild(s);
  }

  function render(c) {
    setMeta(c);
    var saved = DP.getSaved().indexOf(c.id) !== -1;
    var tel = c.phone.replace(/\s+/g, "");
    root.innerHTML =
      '<p class="crumbs"><a href="index.html">Home</a> / <a href="' + DP.pageUrl("search.html", { region: c.region }) + '">' + esc(c.region) +
      '</a> / ' + esc(c.name) + '</p>' +
      '<div class="detail"><div>' +
      '<div class="card"><div>' + (c.featured ? '<span class="badge feat">Featured</span>' : "") +
      (c.verified ? '<span class="badge ok">Verified</span>' : "") + (c.insured ? '<span class="badge ok">Insured</span>' : "") + '</div>' +
      '<h1>' + esc(c.name) + '</h1>' +
      '<p class="muted">' + esc(c.city) + ', ' + esc(c.region) + ' &middot; Established ' + c.established + '</p>' +
      '<div class="rating">' + (c.reviewCount ? L.stars(c.rating) + ' <small>' + c.rating.toFixed(1) + ' from ' + c.reviewCount + ' reviews</small>' : '<small>No reviews yet</small>') + '</div>' +
      '<p>' + esc(c.description) + '</p>' +
      '<h2>Services</h2><div>' + c.services.map(function (s) { return '<a class="chip" href="' + DP.pageUrl("search.html", { service: s }) + '">' + esc(s) + '</a>'; }).join("") + '</div>' +
      '<h2>Areas covered</h2><div>' + c.areas.map(function (a) { return '<span class="chip">' + esc(a) + '</span>'; }).join("") + '</div>' +
      '<p><button type="button" id="save" class="btn ghost save-btn" data-id="' + esc(c.id) + '" aria-pressed="' + saved + '">' + (saved ? "★ Saved" : "☆ Save to shortlist") + '</button> ' +
      '<button type="button" id="share" class="btn ghost">Share</button></p></div>' +
      '<div class="card" style="margin-top:16px"><h2>Reviews</h2>' +
      (c.reviews.length ? c.reviews.map(function (r) {
        return '<div class="review"><div class="rating">' + L.stars(r.rating) + '</div><p style="margin:4px 0">' + esc(r.text) +
          '</p><small class="muted">' + esc(r.author) + ' &middot; ' + esc(r.date) + '</small></div>';
      }).join("") : '<p class="muted">No reviews yet.</p>') +
      '<p class="muted"><small>Sample reviews for demonstration only.</small></p></div></div>' +
      '<aside><div class="card"><h2>Contact</h2><ul class="facts">' +
      '<li><span>Phone</span><a href="tel:' + esc(tel) + '">' + esc(c.phone) + '</a></li>' +
      '<li><span>Website</span><a href="' + esc(c.website) + '" rel="nofollow noopener" target="_blank">Visit site</a></li>' +
      '<li><span>Postcode</span><span>' + esc(c.postcode) + '</span></li>' +
      '<li><span>Free quote</span><span>' + (c.freeQuote ? "Yes" : "On request") + '</span></li></ul></div>' +
      '<form class="card" id="enquiry" style="margin-top:16px" novalidate><h2>Request a quote</h2>' +
      '<div class="hp"><label>Leave blank<input name="_hp" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="field"><label for="e-name">Your name</label><input id="e-name" name="name" autocomplete="name"><div class="err" data-err="name"></div></div>' +
      '<div class="field"><label for="e-email">Email</label><input id="e-email" name="email" type="email" autocomplete="email"><div class="err" data-err="email"></div></div>' +
      '<div class="field"><label for="e-phone">Phone (optional)</label><input id="e-phone" name="phone" type="tel" autocomplete="tel"><div class="err" data-err="phone"></div></div>' +
      '<div class="field"><label for="e-msg">About the job</label><textarea id="e-msg" name="message" placeholder="Surface type, approximate size, postcode, timing"></textarea><div class="err" data-err="message"></div></div>' +
      '<button class="btn accent" type="submit">Send enquiry</button><div class="notice form-status" role="status" style="display:none"></div></form>' +
      '</aside></div>';

    var status = root.querySelector(".form-status");
    new MutationObserver(function () { status.style.display = status.textContent ? "block" : "none"; })
      .observe(status, { childList: true, characterData: true, subtree: true });
    DP.handleForm(document.getElementById("enquiry"), "enquiry", { business: c.name, businessId: c.id });
    DP.bindSaveButtons(root);
    document.getElementById("share").addEventListener("click", function () {
      var url = location.href;
      if (navigator.share) { navigator.share({ title: c.name, url: url }).catch(function () {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(url).then(function () { DP.toast("Link copied"); }); }
      else { DP.toast(url); }
    });
  }

  DP.loadData().then(function (list) {
    var c = list.filter(function (x) { return x.id === id; })[0];
    if (c) render(c); else notFound();
  }).catch(function () {
    root.innerHTML = '<p class="notice warn">Could not load listing data. If you opened this file directly from disk, run a local server (see README).</p>';
  });
})();
