/* Common site behaviour: header, footer, theme, saved list, data loading, forms. */
(function () {
  "use strict";
  var L = window.DPLib, CFG = window.DP_CONFIG || {};
  var esc = L.escapeHtml;

  var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#1f3a5f"/><path d="M5 23l5-9h12l5 9z" fill="#d98a1f"/><path d="M9 26h14" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';

  var PAGES = [
    ["index.html", "Home"], ["search.html", "Find installers"],
    ["add-business.html", "List your business"], ["about.html", "About"]
  ];

  function currentFile() {
    var f = location.pathname.split("/").pop();
    return f || "index.html";
  }

  function renderChrome() {
    var cur = currentFile();
    var h = document.getElementById("site-header");
    if (h) {
      h.className = "site";
      h.innerHTML = '<div class="wrap nav"><a class="logo" href="index.html">' + LOGO +
        '<span>' + esc(CFG.siteName || "Driveway Directory") + '</span></a><nav aria-label="Main">' +
        PAGES.map(function (p) {
          return '<a href="' + p[0] + '"' + (p[0] === cur ? ' aria-current="page"' : "") + ">" + p[1] + "</a>";
        }).join("") +
        '<button class="icon-btn" id="theme-toggle" type="button" aria-label="Toggle dark mode">◐</button></nav></div>';
    }
    var f = document.getElementById("site-footer");
    if (f) {
      f.className = "site";
      f.innerHTML = '<div class="wrap cols"><div><strong>' + esc(CFG.siteName) +
        '</strong><br>Sample directory. Listings are fictional demonstration data.</div>' +
        '<div><a href="search.html">Find installers</a><br><a href="add-business.html">List your business</a><br><a href="about.html">About &amp; contact</a></div>' +
        '<div><a href="privacy.html">Privacy &amp; cookies</a><br>&copy; ' + new Date().getFullYear() + '</div></div>';
    }
    var t = document.getElementById("theme-toggle");
    if (t) t.addEventListener("click", function () {
      var dark = document.documentElement.getAttribute("data-theme") === "dark" ||
        (!document.documentElement.getAttribute("data-theme") && matchMedia("(prefers-color-scheme: dark)").matches);
      var next = dark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("dp-theme", next); } catch (e) {}
    });
  }

  function initTheme() {
    try {
      var s = localStorage.getItem("dp-theme");
      if (s) document.documentElement.setAttribute("data-theme", s);
    } catch (e) {}
  }

  /* Saved shortlist */
  function getSaved() {
    try { return JSON.parse(localStorage.getItem("dp-saved") || "[]"); } catch (e) { return []; }
  }
  function toggleSaved(id) {
    var s = getSaved(), i = s.indexOf(id);
    if (i === -1) s.push(id); else s.splice(i, 1);
    try { localStorage.setItem("dp-saved", JSON.stringify(s)); } catch (e) {}
    return i === -1;
  }

  var cache = null;
  function loadData() {
    if (cache) return cache;
    cache = fetch("data/contractors.json").then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
    return cache;
  }

  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function pageUrl(file, params) {
    var q = Object.keys(params || {}).filter(function (k) { return params[k]; })
      .map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    return file + (q ? "?" + q : "");
  }

  function cardHtml(c, saved) {
    var isSaved = saved.indexOf(c.id) !== -1;
    return '<article class="card"><div>' +
      (c.featured ? '<span class="badge feat">Featured</span>' : "") +
      (c.verified ? '<span class="badge ok">Verified</span>' : "") + '</div>' +
      '<h3><a href="contractor.html?id=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a></h3>' +
      '<p class="muted" style="margin:0 0 6px">' + esc(c.city) + ", " + esc(c.region) + '</p>' +
      '<div class="rating" aria-label="Rated ' + c.rating + ' out of 5">' + (c.reviewCount ? L.stars(c.rating) +
        ' <small>' + c.rating.toFixed(1) + " (" + c.reviewCount + ")</small>" : "<small>No reviews yet</small>") + '</div>' +
      '<p style="margin:8px 0">' + esc(c.description.length > 110 ? c.description.slice(0, 107) + "..." : c.description) + '</p>' +
      '<div>' + c.services.slice(0, 4).map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; }).join("") + '</div>' +
      '<p style="margin:10px 0 0"><a class="btn small" href="contractor.html?id=' + encodeURIComponent(c.id) + '">View profile</a> ' +
      '<button type="button" class="btn small ghost save-btn" data-id="' + esc(c.id) + '" aria-pressed="' + isSaved + '">' +
      (isSaved ? "★ Saved" : "☆ Save") + '</button></p></article>';
  }

  function bindSaveButtons(root, onChange) {
    root.addEventListener("click", function (e) {
      var b = e.target.closest(".save-btn");
      if (!b) return;
      var now = toggleSaved(b.getAttribute("data-id"));
      b.setAttribute("aria-pressed", now);
      b.textContent = now ? "★ Saved" : "☆ Save";
      toast(now ? "Added to your shortlist" : "Removed from shortlist");
      if (onChange) onChange();
    });
  }

  function options(list, selected, placeholder) {
    return '<option value="">' + esc(placeholder) + '</option>' + list.map(function (v) {
      return '<option value="' + esc(v) + '"' + (v === selected ? " selected" : "") + ">" + esc(v) + "</option>";
    }).join("");
  }

  /* Generic form handler. type: "business" | "enquiry" */
  function handleForm(form, type, extra) {
    var status = form.querySelector(".form-status");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (form.querySelector(".hp input").value) return; // honeypot
      var fd = new FormData(form), data = {};
      fd.forEach(function (v, k) {
        if (k === "services" || k === "_hp") return;
        data[k] = typeof v === "string" ? v.trim() : v;
      });
      data.services = fd.getAll("services");
      data.agree = !!fd.get("agree");
      if (extra) Object.keys(extra).forEach(function (k) { data[k] = extra[k]; });
      var errs = type === "business" ? L.validateBusiness(data) : L.validateEnquiry(data);
      form.querySelectorAll(".err").forEach(function (n) { n.textContent = ""; });
      Object.keys(errs).forEach(function (k) {
        var n = form.querySelector('[data-err="' + k + '"]');
        if (n) n.textContent = errs[k];
      });
      if (Object.keys(errs).length) {
        status.className = "notice warn form-status";
        status.textContent = "Please fix the highlighted fields.";
        var first = form.querySelector(".err:not(:empty)");
        if (first && first.previousElementSibling) first.previousElementSibling.focus();
        return;
      }
      var subject = type === "business" ? "New directory listing: " + data.name : "Enquiry for " + (data.business || "a contractor");
      var payload = { _subject: subject, type: type };
      Object.keys(data).forEach(function (k) { payload[k] = data[k]; });
      try {
        var q = JSON.parse(localStorage.getItem("dp-submissions") || "[]");
        q.push({ at: new Date().toISOString(), payload: payload });
        localStorage.setItem("dp-submissions", JSON.stringify(q.slice(-20)));
      } catch (e) {}

      function done(cls, msg) {
        status.className = "notice " + cls + " form-status";
        status.textContent = msg;
        status.scrollIntoView({ block: "nearest" });
      }
      if (CFG.formEndpoint) {
        var btn = form.querySelector('[type="submit"]'); btn.disabled = true;
        fetch(CFG.formEndpoint, {
          method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(payload)
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          form.reset(); done("ok", "Thank you. Your message has been sent.");
        }).catch(function () {
          done("warn", "Sorry, we could not send that. Please try again shortly.");
        }).then(function () { btn.disabled = false; });
      } else if (CFG.contactEmail) {
        location.href = L.toMailto(CFG.contactEmail, subject, data);
        done("ok", "Your email app should open with the details filled in. Press send to finish.");
      } else {
        done("warn", "Demo mode: this site has no form service connected yet, so nothing was sent. Your details were only saved in this browser.");
      }
    });
  }

  initTheme();
  document.addEventListener("DOMContentLoaded", renderChrome);

  window.DP = {
    esc: esc, loadData: loadData, getSaved: getSaved, toggleSaved: toggleSaved, toast: toast,
    pageUrl: pageUrl, cardHtml: cardHtml, bindSaveButtons: bindSaveButtons, options: options,
    handleForm: handleForm
  };
})();
