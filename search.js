(function () {
  "use strict";
  var L = window.DPLib, DP = window.DP;
  var form = document.getElementById("filters");
  var list = document.getElementById("results");
  var count = document.getElementById("count");
  var pager = document.getElementById("pager");
  var all = [];

  function readParams() {
    var p = new URLSearchParams(location.search);
    return {
      q: p.get("q") || "", service: p.get("service") || "", region: p.get("region") || "",
      minRating: p.get("minRating") || "", sort: p.get("sort") || "featured",
      verified: p.get("verified") === "1", saved: p.get("saved") === "1",
      page: parseInt(p.get("page"), 10) || 1
    };
  }

  function fillForm(s) {
    form.q.value = s.q;
    form.service.innerHTML = DP.options(L.SERVICES, s.service, "Any service");
    form.region.innerHTML = DP.options(L.REGIONS, s.region, "Anywhere in the UK");
    form.minRating.value = s.minRating;
    form.sort.value = s.sort;
    form.verified.checked = s.verified;
    form.saved.checked = s.saved;
  }

  function stateFromForm() {
    return {
      q: form.q.value.trim(), service: form.service.value, region: form.region.value,
      minRating: form.minRating.value, sort: form.sort.value,
      verified: form.verified.checked, saved: form.saved.checked
    };
  }

  function writeUrl(s, page) {
    var url = DP.pageUrl("search.html", {
      q: s.q, service: s.service, region: s.region, minRating: s.minRating,
      sort: s.sort !== "featured" ? s.sort : "", verified: s.verified ? "1" : "",
      saved: s.saved ? "1" : "", page: page > 1 ? String(page) : ""
    });
    history.replaceState(null, "", url);
  }

  function render(resetPage) {
    var s = stateFromForm();
    var page = resetPage ? 1 : readParams().page;
    var filtered = L.filterContractors(all, {
      q: s.q, service: s.service, region: s.region, minRating: s.minRating, sort: s.sort,
      verified: s.verified, onlyIds: s.saved ? DP.getSaved() : null
    });
    var pg = L.paginate(filtered, page);
    writeUrl(s, pg.page);

    var label = s.service || "driveway & paving";
    document.title = (s.service ? s.service + " installers" : "Find driveway & paving installers") +
      (s.region ? " in " + s.region : " across the UK") + " | " + (window.DP_CONFIG.siteName || "");
    count.textContent = pg.total + (pg.total === 1 ? " installer" : " installers") + " found" +
      (s.service ? " for " + s.service : "") + (s.region ? " in " + s.region : "");

    if (!pg.total) {
      list.innerHTML = '<div class="empty card"><h2>No matches</h2><p class="muted">' +
        (s.saved ? "You have not saved any installers matching these filters yet." : "Try removing a filter or searching a nearby town.") +
        '</p><button type="button" class="btn" id="clear">Clear filters</button></div>';
      var c = document.getElementById("clear");
      if (c) c.addEventListener("click", function () { fillForm({ q: "", service: "", region: "", minRating: "", sort: "featured", verified: false, saved: false }); render(true); });
      pager.innerHTML = "";
      return;
    }
    var saved = DP.getSaved();
    list.innerHTML = pg.items.map(function (c) { return DP.cardHtml(c, saved); }).join("");

    var html = "";
    if (pg.pages > 1) {
      html += '<button class="btn small ghost" data-p="' + (pg.page - 1) + '"' + (pg.page === 1 ? " disabled" : "") + '>Prev</button>';
      for (var i = 1; i <= pg.pages; i++) {
        html += '<button class="btn small ghost" data-p="' + i + '"' + (i === pg.page ? ' aria-current="true"' : "") + '>' + i + '</button>';
      }
      html += '<button class="btn small ghost" data-p="' + (pg.page + 1) + '"' + (pg.page === pg.pages ? " disabled" : "") + '>Next</button>';
    }
    pager.innerHTML = html;
  }

  pager.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-p]");
    if (!b || b.disabled) return;
    var s = stateFromForm();
    writeUrl(s, parseInt(b.getAttribute("data-p"), 10));
    render(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  form.addEventListener("submit", function (e) { e.preventDefault(); render(true); });
  ["service", "region", "minRating", "sort", "verified", "saved"].forEach(function (n) {
    form[n].addEventListener("change", function () { render(true); });
  });
  document.getElementById("reset").addEventListener("click", function () {
    fillForm({ q: "", service: "", region: "", minRating: "", sort: "featured", verified: false, saved: false });
    render(true);
  });
  DP.bindSaveButtons(list, function () { if (form.saved.checked) render(false); });

  fillForm(readParams());
  DP.loadData().then(function (d) { all = d; render(false); }).catch(function () {
    list.innerHTML = '<p class="notice warn">Could not load listings. If you opened this file directly from disk, run a local server (see README).</p>';
  });
})();
