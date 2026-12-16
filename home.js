(function () {
  "use strict";
  var L = window.DPLib, DP = window.DP;

  document.getElementById("f-service").innerHTML = DP.options(L.SERVICES, "", "Any service");
  document.getElementById("f-region").innerHTML = DP.options(L.REGIONS, "", "Anywhere in the UK");

  document.getElementById("svc-tiles").innerHTML = L.SERVICES.map(function (s) {
    return '<a class="card tile" href="' + DP.pageUrl("search.html", { service: s }) + '"><strong>' + DP.esc(s) + '</strong></a>';
  }).join("");
  document.getElementById("region-tiles").innerHTML = L.REGIONS.map(function (r) {
    return '<a class="card tile" href="' + DP.pageUrl("search.html", { region: r }) + '"><strong>' + DP.esc(r) + '</strong></a>';
  }).join("");

  var box = document.getElementById("featured");
  DP.loadData().then(function (list) {
    var feat = L.filterContractors(list, { sort: "featured" }).slice(0, 6);
    var saved = DP.getSaved();
    box.innerHTML = feat.map(function (c) { return DP.cardHtml(c, saved); }).join("");
    DP.bindSaveButtons(box);
    var n = document.getElementById("stat-count");
    if (n) n.textContent = list.length;
  }).catch(function () {
    box.innerHTML = '<p class="notice warn">Could not load listings. If you opened this file directly from disk, run a local server (see README) because browsers block data loading from file:// pages.</p>';
  });
})();
