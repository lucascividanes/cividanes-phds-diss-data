/* Hotspot bases tab: Chapter 1 vote hotspots for 128 municipalities x 5 elections.
   Data: data/hotspots/cities.json and data/hotspots/<year>/<CD_TSE>.json (column-oriented),
   built by 98_dashboard/scripts/02_build_hotspots.R. */
(function () {
  "use strict";
  const { t, tv, withLang, locale, fmtInt } = window.I18N;

  // Thesis palette (Okabe-Ito), fixed order. A candidate keeps its color while selected.
  const PALETTE = ["#0072B2", "#E69F00", "#009E73", "#D55E00", "#56B4E9", "#CC79A7"];
  const MAX_SEL = PALETTE.length;
  const SIZE_BANDS = [0, 300e3, 500e3, 1e6, 3e6, Infinity];
  const DEFAULT = { year: "2024", city: "71072" };   // São Paulo
  const FEW = 2;                                      // note when at most this many candidates have a hotspot

  const $ = (id) => document.getElementById(id);
  const fmtPct = (v) => (v == null || isNaN(v) ? "" : (100 * v).toLocaleString(locale, { maximumFractionDigits: 1 }) + "%");
  const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const debounce = (fn, ms) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };
  // short display labels for TSE results (the CSV keeps TSE's text)
  const resultLabel = (r) => {
    if (!r) return "";
    if (/votes not counted/.test(r)) return t("res.notcounted");
    if (/^ELEITO POR QP/.test(r)) return t("res.qp");
    if (/^ELEITO POR M[ÉE]DIA|^M[ÉE]DIA/.test(r)) return t("res.avg");
    if (/^ELEITO/.test(r)) return t("res.elected");
    if (/^SUPLENTE/.test(r)) return t("res.sub");
    if (/^N[ÃA]O ELEITO/.test(r)) return t("res.not");
    return r.charAt(0) + r.slice(1).toLowerCase();
  };
  const sizeBand = (e) => (e == null ? -1 : SIZE_BANDS.findIndex((b, i) => e >= b && e < SIZE_BANDS[i + 1]));

  let CITIES = [], BUILT = "", D = null, CAND = [], HOT_BY_C = [];
  let map, hotLayer, stLayer, table;
  let selected = [];                 // [{ c: candidate index, nr, color }]
  let pendingCands = [];             // numbers from the URL, applied after the city loads
  let carry = null;                  // { year, items: [{ name, nr, color }] } kept across an election change
  let started = false, loadSeq = 0;

  /* ---------- Start ---------- */
  function start() {
    if (started) return;
    started = true;
    initMap();
    initTable();
    $("h-sel-note").textContent = t("h.selnote", { n: MAX_SEL });
    fetch("data/hotspots/cities.json").then((r) => r.json()).then((j) => {
      CITIES = j.cities;
      BUILT = j.built;
      $("h-built").textContent = BUILT;
      document.querySelectorAll(".h-cite-year").forEach((e) => (e.textContent = BUILT.slice(0, 4)));
      $("h-year").innerHTML = j.years.slice().reverse().map((y) => `<option>${y}</option>`).join("");
      fillRegions();
      fillUfs();

      const q = new URLSearchParams(location.search);
      $("h-year").value = q.get("year") || DEFAULT.year;
      pendingCands = (q.get("cand") || "").split(",").filter(Boolean);
      fillCities(q.get("city") || DEFAULT.city);
      bind();
      loadCity();
    }).catch((e) => {
      $("tab-hotspots").insertAdjacentHTML("afterbegin", `<p class="panel">${esc(t("loaderror", { msg: e.message }))}</p>`);
    });
  }

  function fillRegions() {
    const regions = [...new Set(CITIES.map((c) => c.region))].sort();
    $("h-region").innerHTML = `<option value="">${esc(t("all"))}</option>` +
      regions.map((r) => `<option value="${esc(r)}">${esc(tv("reg.", r))}</option>`).join("");
  }
  function fillUfs() {
    const r = $("h-region").value, cur = $("h-uf").value;
    const ufs = [...new Set(CITIES.filter((c) => !r || c.region === r).map((c) => c.uf))].sort();
    $("h-uf").innerHTML = `<option value="">${esc(t("all"))}</option>` + ufs.map((u) => `<option>${u}</option>`).join("");
    if (ufs.includes(cur)) $("h-uf").value = cur;
  }

  function bind() {
    $("h-year").addEventListener("change", () => {
      // keep the selected candidates: matched by ballot name in the new election
      if (D && selected.length) {
        carry = { year: D.year, items: selected.map((s) => ({ name: CAND[s.c].name, nr: s.nr, color: s.color })) };
      }
      fillCities($("h-city").value);
      loadCity(true);
    });
    for (const id of ["h-region", "h-uf", "h-size"]) {
      $(id).addEventListener("change", () => {
        if (id === "h-region") fillUfs();
        const before = $("h-city").value;
        fillCities(before);
        if ($("h-city").value !== before) loadCity();
      });
    }
    $("h-city").addEventListener("change", () => loadCity());
    const tf = debounce(applyTableFilter, 120);
    $("h-search").addEventListener("input", tf);
    for (const id of ["h-party", "h-elected", "h-withhot", "h-selonly"]) $(id).addEventListener("change", applyTableFilter);
    $("h-allst").addEventListener("change", drawStations);
    $("h-dl-city").addEventListener("click", () => download(hotRows(null), fileStem() + ".csv"));
    $("h-dl-sel").addEventListener("click", () => download(hotRows(new Set(selected.map((s) => s.c))), fileStem() + "_selected.csv"));
    $("h-dl-cand").addEventListener("click", () => download(candRows(), fileStem() + "_candidates.csv"));
    $("h-dl-cities").addEventListener("click", () => download(cityRows(), "hotspots_municipalities.csv"));
  }

  /* ---------- City list (filters narrow it) ---------- */
  function fillCities(keep) {
    const y = $("h-year").value, r = $("h-region").value, uf = $("h-uf").value, sz = $("h-size").value;
    const list = CITIES.filter((c) =>
      (!r || c.region === r) && (!uf || c.uf === uf) &&
      (sz === "" || sizeBand((c.years[y] || {}).electorate) === +sz))
      .sort((a, b) => a.name.localeCompare(b.name, "pt"));
    $("h-city").innerHTML = list.length
      ? list.map((c) => `<option value="${c.cd}">${esc(c.name)} (${c.uf})</option>`).join("")
      : `<option value="">${esc(t("h.nocity"))}</option>`;
    if (list.some((c) => c.cd === keep)) $("h-city").value = keep;
    $("h-city-count").textContent = t("h.count", { n: list.length, total: CITIES.length });
  }

  /* ---------- Load one municipality-election ---------- */
  function loadCity(keepCarry) {
    const y = $("h-year").value, cd = $("h-city").value;
    if (!keepCarry) carry = null;
    if (!cd) return;
    const seq = ++loadSeq;
    const city = CITIES.find((c) => c.cd === cd), info = city.years[y] || {};
    $("hk-electorate").textContent = info.electorate != null ? fmtInt.format(info.electorate) : "n/a";
    $("hk-seats").textContent = info.seats != null ? fmtInt.format(info.seats) : "–";
    for (const k of ["hk-cand", "hk-cand-hot", "hk-hot"]) $(k).textContent = "…";
    $("h-map-title").textContent = t("h.maptitle", { city: `${city.name} (${city.uf})`, year: y });
    selected = [];
    $("h-kept").hidden = true;
    fetch(`data/hotspots/${y}/${cd}.json`).then((r) => r.json()).then((d) => {
      if (seq !== loadSeq) return;           // a newer request was made meanwhile
      D = d;
      D.city = city;
      prepare();
      const nCandHot = CAND.filter((c) => c.n_hot > 0).length;
      $("hk-cand").textContent = fmtInt.format(CAND.length);
      $("hk-cand-hot").textContent = fmtInt.format(nCandHot);
      $("hk-hot").textContent = fmtInt.format(D.hot.s.length);
      $("h-few").hidden = nCandHot > FEW;
      $("h-few").textContent = nCandHot === 0 ? t("h.few0") : nCandHot === 1 ? t("h.few1") : t("h.few", { n: nCandHot });
      const parties = [...new Set(CAND.map((c) => c.party).filter(Boolean))].sort();
      $("h-party").innerHTML = `<option value="">${esc(t("h.allparties"))}</option>` +
        parties.map((p) => `<option>${esc(p)}</option>`).join("");
      table.replaceData(CAND).then(applyTableFilter);
      const b = L.latLngBounds(D.stations.lat.map((la, i) => [la, D.stations.lon[i]]));
      if (b.isValid()) map.fitBounds(b, { padding: [10, 10] });
      drawStations();
      for (const nr of pendingCands) { const c = CAND.find((x) => x.nr === nr); if (c) toggle(c.c); }
      pendingCands = [];
      if (carry) applyCarry();
      redraw();
    }).catch((e) => {
      if (seq === loadSeq) $("hk-cand").textContent = "error";
      console.error(e);
    });
  }

  // re-select candidates from the previous election by ballot name (same number breaks ties)
  function applyCarry() {
    const kept = [], lost = [];
    for (const it of carry.items) {
      const k = norm(it.name);
      const hits = CAND.filter((c) => norm(c.name) === k);
      const c = hits.length > 1 ? (hits.find((h) => h.nr === it.nr) || null) : hits[0];
      if (c && !selected.some((s) => s.c === c.c)) { selected.push({ c: c.c, nr: c.nr, color: it.color }); kept.push(c.name); }
      else lost.push(it.name);
    }
    const msg = [];
    if (kept.length) msg.push(t("h.kept", { kept: kept.join(", ") }));
    if (lost.length) msg.push(t("h.notkept", { year: D.year, names: lost.join(", ") }));
    $("h-kept").textContent = msg.join(" ");
    $("h-kept").hidden = msg.length === 0;
    carry = null;
  }

  function prepare() {
    const c = D.candidates;
    CAND = c.nr.map((nr, i) => ({
      c: i, nr, name: c.name[i], party: c.party[i], result: c.result[i], elected: c.elected[i] === 1,
      votes: c.votes[i], n_hot: c.n_hot[i], share_hot: c.share_hot[i], _q: norm(c.name[i]) + " " + nr,
    }));
    HOT_BY_C = CAND.map(() => []);
    D.hot.c.forEach((ci, k) => HOT_BY_C[ci].push(k));
  }

  /* ---------- Candidate table ---------- */
  function initTable() {
    table = new Tabulator("#h-table", {
      data: [], layout: "fitColumns", height: "470px", index: "c", columnDefaults: { headerWordWrap: true },
      placeholder: t("h.nocand"),
      initialSort: [{ column: "votes", dir: "desc" }],
      columns: [
        { title: "", field: "c", width: 30, headerSort: false, hozAlign: "center",
          formatter: (cell) => { const s = selected.find((x) => x.c === cell.getValue());
            return s ? `<i class="dot" style="background:${s.color}"></i>` : ""; } },
        { title: t("col.candidate"), field: "name", minWidth: 140 },
        { title: t("col.no"), field: "nr", width: 66 },
        { title: t("col.party"), field: "party", width: 86 },
        { title: t("col.result"), field: "result", minWidth: 96, formatter: (c) => esc(resultLabel(c.getValue())),
          tooltip: (e, c) => c.getValue() },
        { title: t("col.votes"), field: "votes", width: 78, hozAlign: "right", sorter: "number",
          formatter: (c) => fmtInt.format(c.getValue()) },
        { title: t("col.nhot"), field: "n_hot", width: 84, hozAlign: "right", sorter: "number", headerTooltip: t("col.nhot.tip") },
        { title: t("col.share"), field: "share_hot", width: 92, hozAlign: "right", sorter: "number",
          formatter: (c) => fmtPct(c.getValue()), headerTooltip: t("col.share.tip") },
      ],
      rowFormatter: (row) => row.getElement().classList.toggle("is-selected", selected.some((s) => s.c === row.getData().c)),
    });
    table.on("rowClick", (e, row) => { toggle(row.getData().c); redraw(); });
  }

  function applyTableFilter() {
    const q = norm($("h-search").value), p = $("h-party").value;
    const el = $("h-elected").checked, wh = $("h-withhot").checked, so = $("h-selonly").checked;
    const sel = new Set(selected.map((s) => s.c));
    table.setFilter((d) => (!q || d._q.includes(q)) && (!p || d.party === p) && (!el || d.elected) &&
                           (!wh || d.n_hot > 0) && (!so || sel.has(d.c)));
  }

  /* ---------- Selection ---------- */
  function toggle(ci) {
    const i = selected.findIndex((s) => s.c === ci);
    if (i >= 0) selected.splice(i, 1);
    else {
      if (selected.length >= MAX_SEL) {
        $("h-sel-note").textContent = t("h.selmax", { n: MAX_SEL });
        $("h-sel-note").classList.add("warn");
        return;
      }
      const used = new Set(selected.map((s) => s.color));
      selected.push({ c: ci, nr: CAND[ci].nr, color: PALETTE.find((col) => !used.has(col)) });
    }
    $("h-sel-note").textContent = t("h.selnote", { n: MAX_SEL });
    $("h-sel-note").classList.remove("warn");
  }

  function redraw() {
    table.getRows().forEach((r) => r.reformat());
    if ($("h-selonly").checked) applyTableFilter();
    $("h-chips").innerHTML = selected.map((s) => {
      const c = CAND[s.c];
      return `<button class="chip" type="button" data-c="${s.c}" title="${esc(t("h.remove"))}">
        <i class="dot" style="background:${s.color}"></i>${esc(c.name)} · ${esc(c.party)} · ${fmtInt.format(c.n_hot)} ${esc(t("h.hotspots"))}<span aria-hidden="true">×</span></button>`;
    }).join("");
    $("h-chips").querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => { toggle(+b.dataset.c); redraw(); }));
    $("h-dl-sel").disabled = selected.length === 0;
    drawHot();
    syncUrl();
  }

  /* ---------- Map ---------- */
  function initMap() {
    map = L.map("h-map", { preferCanvas: true }).setView([-15.8, -47.9], 4);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    stLayer = L.layerGroup().addTo(map);
    hotLayer = L.layerGroup().addTo(map);
  }

  function drawStations() {
    stLayer.clearLayers();
    if (!D || !$("h-allst").checked) return;
    const s = D.stations;
    for (let i = 0; i < s.id.length; i++) {
      L.circleMarker([s.lat[i], s.lon[i]], { radius: 2.5, stroke: false, fillColor: "#57606a", fillOpacity: 0.35 })
        .bindTooltip(esc(s.name[i] || s.id[i])).addTo(stLayer);
    }
  }

  function drawHot() {
    hotLayer.clearLayers();
    if (!D || !selected.length) return;
    const s = D.stations, h = D.hot, pts = [];
    // larger rings first so later (smaller) ones stay visible at shared stations
    selected.forEach((sel, k) => {
      const c = CAND[sel.c], r = 6.5 - 0.75 * k;
      for (const j of HOT_BY_C[sel.c]) {
        const si = h.s[j], lat = s.lat[si], lon = s.lon[si];
        pts.push([lat, lon]);
        L.circleMarker([lat, lon], { radius: r, color: "#ffffff", weight: 1, fillColor: sel.color, fillOpacity: 0.9 })
          .bindPopup(`<b>${esc(s.name[si] || t("h.station"))}</b><br><span class="pop-k">${esc(s.id[si])}</span>` +
            `<div><i class="dot" style="background:${sel.color}"></i>${esc(c.name)} (${esc(c.party)})</div>` +
            `<div><span class="pop-k">${esc(t("h.popvotes"))}</span> ${esc(t("h.popof", { v: fmtInt.format(h.v[j]), t: fmtInt.format(s.votes[si]), p: fmtPct(h.v[j] / s.votes[si]) }))}</div>` +
            `<div><span class="pop-k">Gi* z:</span> ${h.z[j]} · <span class="pop-k">${esc(t("h.popadj"))}</span> ${h.p[j]}</div>`, { maxWidth: 320 })
          .addTo(hotLayer);
      }
    });
    const b = L.latLngBounds(pts);
    if (b.isValid()) map.fitBounds(b, { padding: [24, 24], maxZoom: 15 });
  }

  /* ---------- URL (hotspots is the default tab: no ?tab=) ---------- */
  function syncUrl() {
    if (document.body.dataset.tab !== "hotspots" || !D) return;
    const q = new URLSearchParams({ year: $("h-year").value, city: $("h-city").value });
    if (selected.length) q.set("cand", selected.map((s) => s.nr).join(","));
    history.replaceState(null, "", "?" + withLang(q).toString());
  }

  /* ---------- Downloads (built in the browser; English variable names and values) ---------- */
  function fileStem() { return `hotspots_${D.year}_${D.city.uf}_${D.cd}`; }
  function hotRows(only) {
    const s = D.stations, h = D.hot, out = [];
    for (let j = 0; j < h.s.length; j++) {
      if (only && !only.has(h.c[j])) continue;
      const c = CAND[h.c[j]], si = h.s[j];
      out.push({
        year: D.year, uf: D.city.uf, cd_tse: D.cd, cd_ibge: D.city.ibge, municipality: D.city.name,
        nr_candidate: c.nr, candidate: c.name, party: c.party, result: c.result, elected: c.elected ? 1 : 0,
        id_local: s.id[si], station_name: s.name[si] || "", lat: s.lat[si], lon: s.lon[si],
        cand_votes_station: h.v[j], council_votes_station: s.votes[si],
        vote_share_station: +(h.v[j] / s.votes[si]).toFixed(5), gi_z: h.z[j], p_adj_bh: h.p[j],
      });
    }
    return out;
  }
  function candRows() {
    return CAND.map((c) => ({ year: D.year, uf: D.city.uf, cd_tse: D.cd, municipality: D.city.name, nr_candidate: c.nr,
      candidate: c.name, party: c.party, result: c.result, elected: c.elected ? 1 : 0, votes: c.votes,
      n_hotspot_stations: c.n_hot, vote_share_in_hotspots: c.share_hot }));
  }
  function cityRows() {
    const out = [];
    for (const c of CITIES) for (const [y, v] of Object.entries(c.years)) {
      out.push({ year: +y, uf: c.uf, region: c.region, cd_tse: c.cd, cd_ibge: c.ibge, municipality: c.name,
        registered_voters: v.electorate, seats: v.seats, candidates: v.n_cand, candidates_with_hotspot: v.n_cand_hot,
        hotspots: v.n_hot, polling_stations: v.n_stations });
    }
    return out;
  }
  function download(rows, name) {
    const csv = "﻿" + Papa.unparse(rows);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.DASH_TABS = window.DASH_TABS || {};
  window.DASH_TABS.hotspots = { start, show: () => { if (map) map.invalidateSize(); syncUrl(); } };
})();
