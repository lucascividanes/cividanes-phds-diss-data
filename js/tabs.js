/* Tab switching. Hotspot bases is the default tab; ?tab=amendments opens the amendments tab.
   Each tab registers { start, show } in window.DASH_TABS and loads its data on first show.
   Also applies the publication settings in js/config.js (licence, DOIs, bundle link). */
(function () {
  "use strict";
  const { t, withLang } = window.I18N;
  const TABS = ["hotspots", "amendments"];

  function show(tab, push) {
    if (!TABS.includes(tab)) tab = "hotspots";
    document.body.dataset.tab = tab;
    document.querySelectorAll(".tab").forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => { p.hidden = p.id !== "tab-" + tab; });
    document.getElementById("page-title").textContent = t(`head.${tab}.title`);
    document.getElementById("page-lede").textContent = t(`head.${tab}.lede`);
    if (push) {
      const q = withLang(new URLSearchParams(tab === "hotspots" ? "" : "tab=" + tab));
      history.replaceState(null, "", q.toString() ? "?" + q.toString() : location.pathname);
    }
    const tb = (window.DASH_TABS || {})[tab];
    if (tb) { tb.start(); tb.show(); }
  }

  // publication settings
  const C = window.DASH_CONFIG || {};
  const doiLink = (doi) => `${t("doi")} <a href="https://doi.org/${encodeURI(doi)}">${doi.replace(/[<>&"]/g, "")}</a>`;
  if (C.hotspotsDoi) document.getElementById("h-doi").innerHTML = doiLink(C.hotspotsDoi);
  if (C.amendmentsDoi) document.querySelectorAll(".a-doi").forEach((e) => (e.innerHTML = doiLink(C.amendmentsDoi)));
  if (C.hotspotsBundleUrl) { const a = document.getElementById("h-dl-all"); a.href = C.hotspotsBundleUrl; a.hidden = false; }
  const licLink = (key, l) => `${t(key)} <a href="${encodeURI(l.url || "#")}">${l.name.replace(/[<>&"]/g, "")}</a>.`;
  const lic = [];
  if (C.license && C.license.name) lic.push(licLink("license", C.license));
  if (C.codeLicense && C.codeLicense.name) lic.push(licLink("license.code", C.codeLicense));
  if (lic.length) document.getElementById("foot-license").innerHTML = lic.join(" ");

  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab, true)));
  show(new URLSearchParams(location.search).get("tab") || "hotspots", false);
})();
