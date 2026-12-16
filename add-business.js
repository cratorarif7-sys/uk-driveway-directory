(function () {
  "use strict";
  var L = window.DPLib, DP = window.DP;
  var form = document.getElementById("biz-form");
  form.region.innerHTML = DP.options(L.REGIONS, "", "Choose a region");
  document.getElementById("svc-checks").innerHTML = L.SERVICES.map(function (s, i) {
    return '<label><input type="checkbox" name="services" value="' + DP.esc(s) + '" id="svc' + i + '"> ' + DP.esc(s) + '</label>';
  }).join("");
  DP.handleForm(form, "business");
})();
