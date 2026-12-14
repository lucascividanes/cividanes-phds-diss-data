/* São Paulo council amendments tab (static; data in data/, built by
   98_dashboard/scripts/01_build_amendments.R). */
(function () {
  "use strict";
  const { t, tv, withLang, locale, fmtInt } = window.I18N;

  // Thesis palette (Okabe-Ito), semantic order: Sports blue, Culture orange, Human Rights green
  const AGENCY_COLOR = {
    "SEME (Sports)": "#0072B2",
    "SMC (Culture)": "#E69F00",
    "SMDHC (Human Rights)": "#009E73",
    "Health": "#D55E00",
    "Subprefeituras": "#56B4E9",
  };
  const OTHER_COLOR = "#8c959f";
  const colorOf = (g) => AGENCY_COLOR[g] || OTHER_COLOR;
  const FIRST_DETAIL_YEAR = 2021;          // party, organization, CNPJ, NPO flag exist from here on

  const $ = (id) => document.getElementById(id);
  const fmtMoney = (v) => (v == null || isNaN(v) ? "" : "R$ " + fmtInt.format(Math.round(v)));
  const fmtMillion = (v) => {
    const pt = locale === "pt-BR";
    if (v >= 1e9) return (v / 1e9).toLocaleString(locale, { maximumFractionDigits: 2 }) + (pt ? " bi" : " bn");
    return (v / 1e6).toLocaleString(locale, { maximumFractionDigits: 1 }) + (pt ? " mi" : " mn");
  };
  const fmtCnpj = (c) => (c && c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : c || "");
  const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const debounce = (fn, ms) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };

  let ROWS = [], FILTERED = [], HOTSPOTS = null, FIELDS = [];
  let map, sitesLayer, hsLayer, table;
  const markerById = new Map();

  /* ---------- Load (when the tab is first shown; see tabs.js) ---------- */
  let started = false;
  function start() {
    if (started) return;
    started = true;
    Promise.all([
      fetch("data/amendments.csv").then((r) => r.text()),
      fetch("data/hotspots_2020.json").then((r) => r.json()),
      fetch("data/meta.json").then((r) => r.json()),
    ]).then(([csv, hs, meta]) => {
      const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });
      FIELDS = parsed.meta.fields;
      ROWS = parsed.data.map((r) => {
        r.year = +r.year;
        r.value = r.value === "" ? null : +r.value;
        r.value_committed = r.value_committed === "" ? null : +r.value_committed;
        r.lat = r.lat === "" ? null : +r.lat;
        r.lon = r.lon === "" ? null : +r.lon;
        r.located = r.located === "TRUE";
        r._search = norm(r.organization) + " " + (r.cnpj || "") + " " + fmtCnpj(r.cnpj);
        r._councilor = norm(r.councilor);
        return r;
      });
      HOTSPOTS = hs;
      $("built").textContent = meta.built;
      $("cite-year").textContent = meta.built.slice(0, 4);
      initFilters();
      initMap();
      initTable(() => {
        const b = L.latLngBounds(ROWS.filter((r) => r.located).map((r) => [r.lat, r.lon]));
        if (b.isValid()) map.fitBounds(b, { padding: [10, 10] });
        apply();
      });
    }).catch((e) => {
      $("tab-amendments").insertAdjacentHTML("afterbegin", `<p class="panel">${esc(t("loaderror", { msg: e.message }))}</p>`);
    });
  }
  window.DASH_TABS = window.DASH_TABS || {};
  window.DASH_TABS.amendments = { start, show: () => { if (map) map.invalidateSize(); if (FILTERED.length) drawChart(); syncUrl(); } };

  /* ---------- Filters ---------- */
  function initFilters() {
    const years = [...new Set(ROWS.map((r) => r.year))].sort((a, b) => a - b);
    for (const id of ["f-year-from", "f-year-to"]) $(id).innerHTML = years.map((y) => `<option>${y}</option>`).join("");
    $("f-year-from").value = years[0];
    $("f-year-to").value = years[years.length - 1];

    const uniq = (k) => [...new Set(ROWS.map((r) => r[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt"));
    $("councilors").innerHTML = uniq("councilor").map((c) => `<option value="${esc(c)}">`).join("");
    $("f-party").insertAdjacentHTML("beforeend", uniq("party").map((p) => `<option>${esc(p)}</option>`).join(""));
    $("f-agency").insertAdjacentHTML("beforeend",
      uniq("agency_group").map((g) => `<option value="${esc(g)}">${esc(tv("ag.", g))}</option>`).join(""));

    const run = debounce(apply, 150);
    for (const id of ["f-year-from", "f-year-to", "f-party", "f-agency", "f-npo", "f-located"]) $(id).addEventListener("change", apply);
    for (const id of ["f-councilor", "f-org", "f-vmin"]) $(id).addEventListener("input", run);
    $("f-reset").addEventListener("click", () => {
      $("f-year-from").value = years[0];
      $("f-year-to").value = years[years.length - 1];
      for (const id of ["f-councilor", "f-org", "f-vmin", "f-party", "f-agency", "f-npo"]) $(id).value = "";
      $("f-located").checked = false;
      $("hs-toggle").checked = false;
      apply();
    });
    $("hs-toggle").addEventListener("change", () => { drawHotspots(); syncUrl(); });
    readUrl();
    $("dl-filtered").addEventListener("click", downloadFiltered);
  }

  // Shareable state: ?tab=amendments&from=2021&to=2024&councilor=...&party=...&agency=...&org=...&npo=true&vmin=...&located=1&hotspots=1
  const URL_KEYS = { from: "f-year-from", to: "f-year-to", councilor: "f-councilor", party: "f-party",
                     agency: "f-agency", org: "f-org", npo: "f-npo", vmin: "f-vmin" };
  let wantHotspots = false;
  function readUrl() {
    const q = new URLSearchParams(location.search);
    for (const [k, id] of Object.entries(URL_KEYS)) if (q.has(k)) $(id).value = q.get(k);
    if (q.get("located") === "1") $("f-located").checked = true;
    wantHotspots = q.get("hotspots") === "1";
  }
  function syncUrl() {
    if (document.body.dataset.tab !== "amendments" || !ROWS.length) return;
    const q = new URLSearchParams({ tab: "amendments" });
    const years = [...$("f-year-from").options].map((o) => o.value);
    for (const [k, id] of Object.entries(URL_KEYS)) {
      const v = $(id).value;
      if (!v || (k === "from" && v === years[0]) || (k === "to" && v === years[years.length - 1])) continue;
      q.set(k, v);
    }
    if ($("f-located").checked) q.set("located", "1");
    if ($("hs-toggle").checked) q.set("hotspots", "1");
    history.replaceState(null, "", "?" + withLang(q).toString());
  }

  function currentFilters() {
    let y0 = +$("f-year-from").value, y1 = +$("f-year-to").value;
    if (y0 > y1) [y0, y1] = [y1, y0];
    return {
      y0, y1,
      councilor: norm($("f-councilor").value.trim()),
      party: $("f-party").value,
      agency: $("f-agency").value,
      org: norm($("f-org").value.trim()),
      npo: $("f-npo").value,
      vmin: $("f-vmin").value === "" ? null : +$("f-vmin").value,
      located: $("f-located").checked,
    };
  }

  function apply() {
    const f = currentFilters();
    const exactCouncilor = f.councilor && ROWS.some((r) => r._councilor === f.councilor);
    FILTERED = ROWS.filter((r) =>
      r.year >= f.y0 && r.year <= f.y1 &&
      (!f.councilor || (exactCouncilor ? r._councilor === f.councilor : r._councilor.includes(f.councilor))) &&
      (!f.party || r.party === f.party) &&
      (!f.agency || r.agency_group === f.agency) &&
      (!f.org || r._search.includes(f.org)) &&
      (!f.npo || r.npo === (f.npo === "true" ? "TRUE" : "FALSE")) &&
      (f.vmin == null || (r.value != null && r.value >= f.vmin)) &&
      (!f.located || r.located));
    // filters on fields recorded only from 2021 drop earlier years: say so
    const only2021 = [];
    if (f.party) only2021.push(t("a.f.party"));
    if (f.org) only2021.push(t("a.f.org"));
    if (f.npo) only2021.push(t("a.f.npo"));
    $("f-note").hidden = !(only2021.length && f.y0 < FIRST_DETAIL_YEAR);
    $("f-note").textContent = t("a.fnote", { fields: only2021.join("; ") });
    updateKpis();
    drawSites();
    updateHotspotToggle(exactCouncilor);
    if (f.councilor !== lastCouncilor) {          // zoom to the selection when the councilor changes
      lastCouncilor = f.councilor;
      const pts = FILTERED.filter((r) => r.located).map((r) => [r.lat, r.lon]);
      if ($("hs-toggle").checked && currentNr) for (const st of HOTSPOTS.stations[currentNr]) pts.push([st[0], st[1]]);
      const all = f.councilor ? pts : ROWS.filter((r) => r.located).map((r) => [r.lat, r.lon]);
      const bb = L.latLngBounds(all);
      if (bb.isValid()) map.fitBounds(bb, { padding: [20, 20], maxZoom: 14 });
    }
    drawChart();
    table.replaceData(FILTERED);
    syncUrl();
  }

  function updateKpis() {
    $("k-n").textContent = fmtInt.format(FILTERED.length);
    $("k-value").textContent = fmtMillion(FILTERED.reduce((s, r) => s + (r.value || 0), 0));
    $("k-councilors").textContent = fmtInt.format(new Set(FILTERED.map((r) => r.councilor)).size);
    $("k-located").textContent = fmtInt.format(FILTERED.filter((r) => r.located).length);
  }

  /* ---------- Map ---------- */
  function initMap() {
    map = L.map("map", { preferCanvas: true, zoomControl: true }).setView([-23.62, -46.6], 10);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.createPane("hotspots").style.zIndex = 390;   // below the sites (overlayPane = 400)
    hsLayer = L.layerGroup().addTo(map);
    sitesLayer = L.layerGroup().addTo(map);

    $("legend").innerHTML =
      Object.keys(AGENCY_COLOR).map((g) => `<span><i class="sw" style="background:${colorOf(g)}"></i>${esc(tv("ag.", g))}</span>`).join("") +
      `<span><i class="sw hollow"></i>${esc(t("a.hqlegend"))}</span>` +
      `<span id="hs-legend" hidden><i class="sw hs"></i>${esc(t("a.hslegend"))}</span>`;
  }

  const orgName = (r) => tv("org.", r.organization) || "";

  function popupHtml(r) {
    const line = (k, v) => (v ? `<div><span class="pop-k">${esc(t(k))}:</span> ${esc(v)}</div>` : "");
    return `<b>${esc(r.councilor)}</b>${r.party ? " (" + esc(r.party) + ")" : ""} · ${r.year}` +
      line("pop.agency", tv("ag.", r.agency_group)) +
      line("pop.org", orgName(r)) +
      line("col.cnpj", fmtCnpj(r.cnpj)) +
      line("pop.object", r.object) +
      line("pop.released", fmtMoney(r.value)) +
      line("pop.location", tv("loc.", r.loc_source)) +
      line("pop.address", r.address) +
      line("pop.sei", r.sei) +
      line("pop.seiex", r.sei_executor);
  }

  function drawSites() {
    sitesLayer.clearLayers();
    markerById.clear();
    for (const r of FILTERED) {
      if (!r.located) continue;
      const hq = r.loc_source === "Organization headquarters";
      const c = colorOf(r.agency_group);
      const m = L.circleMarker([r.lat, r.lon], {
        radius: 5, weight: hq ? 2 : 1.5, color: hq ? c : "#ffffff", opacity: 1,
        fillColor: hq ? "#ffffff" : c, fillOpacity: hq ? 1 : 0.9,
      }).bindPopup(popupHtml(r), { maxWidth: 320 });
      m.addTo(sitesLayer);
      markerById.set(r.id, m);
    }
  }

  // Hotspots are enabled only when one councilor is selected and they have a 2020 candidate number
  function selectedNr(exact) {
    if (!exact) return null;
    const r = FILTERED.find((x) => x.nr_2020) || ROWS.find((x) => x._councilor === norm($("f-councilor").value.trim()) && x.nr_2020);
    return r ? r.nr_2020 : null;
  }
  let currentNr = null, lastCouncilor = "";
  function updateHotspotToggle(exact) {
    currentNr = selectedNr(exact);
    const ok = currentNr && HOTSPOTS.stations[currentNr];
    $("hs-toggle").disabled = !ok;
    $("hs-toggle-wrap").title = ok ? "" : t("a.hsdisabled");
    if (!ok) $("hs-toggle").checked = false;
    else if (wantHotspots) $("hs-toggle").checked = true;
    wantHotspots = false;
    drawHotspots();
  }
  function drawHotspots() {
    hsLayer.clearLayers();
    const on = $("hs-toggle").checked && currentNr && HOTSPOTS.stations[currentNr];
    $("hs-legend").hidden = !on;
    if (!on) return;
    for (const [lat, lon, z, votes] of HOTSPOTS.stations[currentNr]) {
      L.circleMarker([lat, lon], {
        pane: "hotspots", radius: 4, stroke: false, fillColor: "#1f2328", fillOpacity: 0.28,
      }).bindTooltip(t("a.hstip", { z, v: fmtInt.format(votes) })).addTo(hsLayer);
    }
  }

  /* ---------- Chart: released value by year (single series, ink) ---------- */
  function drawChart() {
    const f = currentFilters();
    const years = [];
    for (let y = f.y0; y <= f.y1; y++) years.push(y);
    const agg = new Map(years.map((y) => [y, { v: 0, n: 0 }]));
    for (const r of FILTERED) { const a = agg.get(r.year); if (a) { a.v += r.value || 0; a.n += 1; } }

    const el = $("chart");
    const W = el.clientWidth || 360, H = el.clientHeight || 520;
    const m = { t: 8, r: 16, b: 26, l: 44 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = Math.max(1, ...[...agg.values()].map((a) => a.v));
    const step = niceStep(max / 1e6);
    const top = Math.ceil(max / 1e6 / step) * step;
    const x = (v) => (v / 1e6 / top) * iw;
    const band = ih / years.length, bh = Math.max(4, Math.min(22, band - 2));

    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g transform="translate(${m.l},${m.t})">`;
    for (let k = 0; k <= top + 1e-9; k += step) {
      const xx = x(k * 1e6);
      s += `<line class="gridline" x1="${xx}" x2="${xx}" y1="0" y2="${ih}"/>`;
      s += `<text class="axis" x="${xx}" y="${ih + 16}" text-anchor="middle"><tspan>${fmtInt.format(k)}</tspan></text>`;
    }
    years.forEach((y, i) => {
      const a = agg.get(y), w = x(a.v), yy = i * band + (band - bh) / 2;
      const rr = Math.min(4, w / 2, bh / 2);
      const d = w <= 0 ? "" :
        `M0,${yy} H${w - rr} Q${w},${yy} ${w},${yy + rr} V${yy + bh - rr} Q${w},${yy + bh} ${w - rr},${yy + bh} H0 Z`;
      s += `<g class="row" data-y="${y}"><rect x="-${m.l}" y="${i * band}" width="${W}" height="${band}" fill="transparent"/>` +
        (d ? `<path class="bar" d="${d}"/>` : "") +
        `<text class="axis" x="-8" y="${yy + bh / 2 + 4}" text-anchor="end">${y}</text></g>`;
    });
    s += `</g></svg>`;
    el.innerHTML = s;

    const tip = $("tooltip"), panel = el.parentElement;
    el.querySelectorAll(".row").forEach((g) => {
      const y = +g.dataset.y, a = agg.get(y);
      g.addEventListener("mousemove", (ev) => {
        el.querySelectorAll(".bar.hover").forEach((b) => b.classList.remove("hover"));
        const b = g.querySelector(".bar"); if (b) b.classList.add("hover");
        tip.hidden = false;
        tip.innerHTML = `<b>${y}</b><br>${fmtMoney(a.v)}<br>${esc(t("a.tipamend", { n: fmtInt.format(a.n) }))}`;
        const pr = panel.getBoundingClientRect();
        tip.style.left = Math.min(ev.clientX - pr.left + 12, pr.width - tip.offsetWidth - 8) + "px";
        tip.style.top = (ev.clientY - pr.top + 12) + "px";
      });
      g.addEventListener("mouseleave", () => {
        tip.hidden = true;
        const b = g.querySelector(".bar"); if (b) b.classList.remove("hover");
      });
    });
  }
  function niceStep(max) {
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw || 1))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  window.addEventListener("resize", debounce(() => FILTERED.length && drawChart(), 200));

  /* ---------- Table ---------- */
  function initTable(onBuilt) {
    const money = (cell) => fmtMoney(cell.getValue());
    table = new Tabulator("#table", {
      data: [],
      layout: "fitColumns",
      pagination: true,
      paginationSize: 25,
      paginationSizeSelector: [25, 50, 100],
      placeholder: t("a.none"),
      initialSort: [{ column: "year", dir: "desc" }],
      columnDefaults: { headerWordWrap: true },
      columns: [
        { title: t("col.year"), field: "year", width: 62, hozAlign: "right" },
        { title: t("col.councilor"), field: "councilor", minWidth: 140 },
        { title: t("col.party"), field: "party", width: 100 },
        { title: t("col.agency"), field: "agency_group", minWidth: 120,
          formatter: (c) => `<i class="sw" style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${colorOf(c.getValue())}"></i>${esc(tv("ag.", c.getValue()))}` },
        { title: t("col.org"), field: "organization", minWidth: 170, formatter: (c) => esc(orgName(c.getData())), tooltip: true },
        { title: t("col.cnpj"), field: "cnpj", width: 148, formatter: (c) => esc(fmtCnpj(c.getValue())) },
        { title: t("col.object"), field: "object", minWidth: 170, tooltip: true },
        { title: t("col.value"), field: "value", width: 118, hozAlign: "right", formatter: money, sorter: "number" },
        { title: t("col.cso"), field: "npo", width: 58, hozAlign: "center",
          formatter: (c) => (c.getValue() === "TRUE" ? esc(t("yes")) : c.getValue() === "FALSE" ? esc(t("nolabel")) : ""),
          headerTooltip: t("col.cso.tip") },
        { title: t("col.map"), field: "located", width: 58, hozAlign: "center",
          formatter: (c) => (c.getValue() ? (c.getData().loc_source === "Organization headquarters" ? esc(t("hq")) : "●") : ""),
          headerTooltip: t("col.map.tip") },
        { title: t("col.sei"), field: "sei", width: 150 },
        { title: t("col.seiex"), field: "sei_executor", width: 150, tooltip: true },
      ],
    });
    table.on("tableBuilt", onBuilt);
    table.on("rowClick", (e, row) => {
      const r = row.getData();
      const mk = markerById.get(r.id);
      if (!mk) return;
      map.setView([r.lat, r.lon], Math.max(map.getZoom(), 14));
      mk.openPopup();
      $("map").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function downloadFiltered() {
    const cols = FIELDS;
    const out = FILTERED.map((r) => Object.fromEntries(cols.map((k) => [k, k === "located" ? (r.located ? "TRUE" : "FALSE") : r[k]])));
    const csv = "﻿" + Papa.unparse(out, { columns: cols });   // BOM so Excel reads accents
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "sp_amendments_filtered.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
})();
