/* Language: English (default text in index.html) or Portuguese.
   Choice: ?lang=pt|en in the URL, else the last choice (localStorage), else the browser language.
   Static text: elements with data-i18n (text), data-i18n-html (trusted markup from this file),
   data-i18n-ph (placeholder). Dynamic text: I18N.t(key, {vars}). Switching reloads the page with
   ?lang=..., so every part is rendered once in the right language and filters (kept in the URL) survive. */
(function () {
  "use strict";

  const D = {
    // ---- shared ----
    kicker: { pt: "Dados" },
    "tab.hotspots": { en: "Hotspot bases", pt: "Bases eleitorais (hotspots)" },
    "tab.amendments": { en: "São Paulo amendments", pt: "Emendas em São Paulo" },
    all: { pt: "Todos" }, any: { pt: "Qualquer" }, no: { pt: "Não" }, reset: { pt: "Limpar" },
    download: { pt: "Baixar dados" }, codebook: { pt: "Dicionário de variáveis" },
    about: { pt: "Sobre os dados" }, sources: { pt: "Fontes" }, caveats: { pt: "Cobertura e ressalvas" },
    citation: { pt: "Como citar" }, dataset: { pt: "conjunto de dados" }, usp: { pt: "Universidade de São Paulo" },
    built: { pt: "Versão de" }, tiles: { pt: "Mapas © colaboradores do OpenStreetMap." },
    dlnote: { en: "Downloaded files keep the original English variable names and values; see the codebook.",
              pt: "Os arquivos baixados mantêm os nomes e valores originais das variáveis, em inglês; veja o dicionário de variáveis." },
    loaderror: { en: "Could not load the data ({msg}).", pt: "Não foi possível carregar os dados ({msg})." },
    license: { en: "Data licence:", pt: "Licença dos dados:" },
    "license.code": { en: "Code licence:", pt: "Licença do código:" },
    doi: { en: "DOI:", pt: "DOI:" },

    // ---- headers ----
    "head.hotspots.title": { en: "Vote hotspots of council candidates, 2008–2024",
                             pt: "Hotspots de votação de candidatos a vereador, 2008–2024" },
    "head.hotspots.lede": {
      en: "Where each council candidate's vote is spatially concentrated, polling station by polling station, in 128 Brazilian municipalities and five municipal elections. Choose a municipality and election, pick candidates, and download the data.",
      pt: "Onde o voto de cada candidato a vereador se concentra no espaço, local de votação por local de votação, em 128 municípios brasileiros e cinco eleições municipais. Escolha um município e uma eleição, selecione candidatos e baixe os dados." },
    "head.amendments.title": { en: "Council amendments in São Paulo, 2009–2024", pt: "Emendas parlamentares de vereadores em São Paulo, 2009–2024" },
    "head.amendments.lede": {
      en: "Individual budget amendments released by São Paulo city councilors, with the executing agency, value and, for 2021–2024, the executing organization and the site where the amendment was carried out. Filter, explore on the map, and download the data.",
      pt: "Emendas individuais ao orçamento liberadas por vereadores de São Paulo, com o órgão executor, o valor e, para 2021–2024, a organização executora e o local onde a emenda foi executada. Filtre, explore no mapa e baixe os dados." },

    // ---- hotspot tab ----
    "h.year": { pt: "Eleição" }, "h.region": { pt: "Região" }, "h.uf": { pt: "UF" },
    "h.size": { pt: "Eleitorado" }, "h.city": { pt: "Município" },
    size0: { pt: "Até 300 mil" }, size1: { pt: "300 mil–500 mil" }, size2: { pt: "500 mil–1 milhão" },
    size3: { pt: "1–3 milhões" }, size4: { pt: "3 milhões ou mais" },
    "hk.electorate": { pt: "eleitores aptos" }, "hk.seats": { pt: "cadeiras na Câmara" },
    "hk.cand": { pt: "candidatos" }, "hk.candhot": { pt: "candidatos com hotspot" },
    "hk.hot": { pt: "hotspots (candidato × local)" },
    "h.candidates": { pt: "Candidatos" },
    "h.search": { pt: "Buscar nome ou número" },
    "h.elected": { pt: "Só eleitos" }, "h.withhot": { pt: "Só com hotspots" }, "h.selonly": { pt: "Só selecionados" },
    "h.allst": { pt: "Mostrar todos os locais de votação" },
    "h.mapnote": { pt: "Cada ponto é um local de votação onde a parcela do candidato nos votos para vereador do local forma um agrupamento estatisticamente significativo com os locais vizinhos. Quando candidatos selecionados compartilham um local, seus círculos ficam aninhados. Os candidatos selecionados são mantidos ao trocar o ano da eleição (pelo nome de urna)." },
    "h.dlcity": { pt: "Hotspots deste município e eleição (CSV)" },
    "h.dlsel": { pt: "Candidatos selecionados (CSV)" }, "h.dlcand": { pt: "Resumo por candidato (CSV)" },
    "h.dlcities": { pt: "Índice de municípios (CSV)" }, "h.dlall": { pt: "Todos os municípios e eleições (ZIP)" },
    "h.what": { pt: "O que é um hotspot" },
    "h.what1": { pt: "Para cada candidato a vereador, a variável é a parcela do candidato nos votos para vereador de cada local de votação. A estatística local Getis-Ord Gi* compara cada local e seus vizinhos com o restante da cidade. Os vizinhos são ponderados pelo inverso da distância em metros, e o próprio local conta como vizinho." },
    "h.what2": { pt: "A significância vem de permutações condicionais (de 499 a 9.999, mais quando a cidade tem mais locais). Os p-valores são ajustados para comparações múltiplas entre os locais de cada candidato (Benjamini–Hochberg)." },
    "h.what3": { pt: "Um local é hotspot quando o Gi* é positivo e o p-valor ajustado é menor que 0,05. Só os locais que são hotspots são publicados." },
    "h.cov1": { pt: "128 municípios brasileiros com pelo menos sete áreas de ponderação do Censo, nas eleições para vereador de 2008, 2012, 2016, 2020 e 2024. Os votos vêm do Tribunal Superior Eleitoral (TSE)." },
    "h.cov2": { pt: "Os locais de votação são georreferenciados com a base compilada por Hidalgo e colegas (2008–2020) e as coordenadas do TSE (2024). O eleitorado vem do perfil do eleitorado por seção do TSE." },
    "h.cov3": { pt: "Candidatos com candidatura indeferida ou sub judice aparecem com essa situação. Seus votos não foram computados no resultado oficial." },
    "h.cov4": { pt: "Os dados são descritivos. Um hotspot mostra onde o voto de um candidato se concentra no espaço, não por quê." },
    "h.citetitle": { pt: "Hotspots de votação de candidatos a vereador em 128 municípios brasileiros, 2008–2024" },
    "h.count": { en: "{n} of {total} municipalities", pt: "{n} de {total} municípios" },
    "h.nocity": { en: "No municipality matches", pt: "Nenhum município corresponde" },
    "h.allparties": { en: "All parties", pt: "Todos os partidos" },
    "h.maptitle": { en: "Hotspot stations · {city}, {year}", pt: "Locais com hotspot · {city}, {year}" },
    "h.selnote": { en: "Click up to {n} candidates to map their hotspots.", pt: "Clique em até {n} candidatos para ver seus hotspots no mapa." },
    "h.selmax": { en: "Up to {n} candidates at a time. Remove one first.", pt: "No máximo {n} candidatos por vez. Remova um antes." },
    "h.few0": { en: "No candidate has a hotspot in this municipality and election. In municipalities with few polling stations, the multiple-comparison adjustment rarely flags a station, so this reflects the method, not missing data.",
                pt: "Nenhum candidato tem hotspot neste município e eleição. Em municípios com poucos locais de votação, o ajuste para comparações múltiplas raramente aponta um local: isso reflete o método, não falta de dados." },
    "all": { en: "All", pt: "Todos" },
    "h.few1": { en: "Only 1 candidate has a hotspot in this municipality and election. In municipalities with few polling stations, the multiple-comparison adjustment rarely flags a station, so this reflects the method, not missing data.",
                pt: "Só 1 candidato tem hotspot neste município e eleição. Em municípios com poucos locais de votação, o ajuste para comparações múltiplas raramente aponta um local: isso reflete o método, não falta de dados." },
    "h.few": { en: "Only {n} candidates have a hotspot in this municipality and election. In municipalities with few polling stations, the multiple-comparison adjustment rarely flags a station, so this reflects the method, not missing data.",
               pt: "Só {n} candidatos têm hotspot neste município e eleição. Em municípios com poucos locais de votação, o ajuste para comparações múltiplas raramente aponta um local: isso reflete o método, não falta de dados." },
    "h.kept": { en: "Kept from the previous election: {kept}.", pt: "Mantidos da eleição anterior: {kept}." },
    "h.notkept": { en: "Not found in {year}: {names}.", pt: "Não encontrados em {year}: {names}." },
    "h.remove": { en: "Remove", pt: "Remover" },
    "h.hotspots": { en: "hotspots", pt: "hotspots" },
    "h.station": { en: "Polling station", pt: "Local de votação" },
    "h.popvotes": { en: "Votes at the station:", pt: "Votos no local:" },
    "h.popof": { en: "{v} of {t} council votes ({p})", pt: "{v} de {t} votos para vereador ({p})" },
    "h.popadj": { en: "adjusted p:", pt: "p ajustado:" },
    "h.nocand": { en: "No candidates match", pt: "Nenhum candidato corresponde" },
    "col.candidate": { en: "Candidate", pt: "Candidato" }, "col.no": { en: "No.", pt: "Nº" },
    "col.party": { en: "Party", pt: "Partido" }, "col.result": { en: "Result", pt: "Resultado" },
    "col.votes": { en: "Votes", pt: "Votos" }, "col.nhot": { en: "Hotspots", pt: "Hotspots" },
    "col.nhot.tip": { en: "Polling stations that are hotspots for the candidate", pt: "Locais de votação que são hotspots do candidato" },
    "col.share": { en: "% of votes in hotspots", pt: "% dos votos em hotspots" },
    "col.share.tip": { en: "Share of the candidate's votes (at geocoded stations) cast at hotspot stations",
                       pt: "Parcela dos votos do candidato (nos locais georreferenciados) obtida em locais com hotspot" },
    "res.notcounted": { en: "Votes not counted", pt: "Votos não computados" },
    "res.qp": { en: "Elected (QP)", pt: "Eleito (QP)" }, "res.avg": { en: "Elected (avg.)", pt: "Eleito (média)" },
    "res.elected": { en: "Elected", pt: "Eleito" }, "res.sub": { en: "Substitute", pt: "Suplente" },
    "res.not": { en: "Not elected", pt: "Não eleito" },
    "reg.North": { en: "North", pt: "Norte" }, "reg.Northeast": { en: "Northeast", pt: "Nordeste" },
    "reg.Center-West": { en: "Center-West", pt: "Centro-Oeste" }, "reg.Southeast": { en: "Southeast", pt: "Sudeste" },
    "reg.South": { en: "South", pt: "Sul" },

    // ---- amendments tab ----
    "a.from": { pt: "De" }, "a.to": { pt: "Até" }, "a.councilor": { pt: "Vereador(a)" },
    "a.allcouncilors": { pt: "Todos os vereadores" }, "a.party": { pt: "Partido" }, "a.agency": { pt: "Órgão" },
    "a.org": { pt: "Organização ou CNPJ" }, "a.orgph": { pt: "Buscar nome ou CNPJ" },
    "a.npo": { pt: "Organização da sociedade civil" }, "a.npoyes": { pt: "Sim (MOSC)" },
    "a.vmin": { pt: "Valor mínimo (R$)" }, "a.located": { pt: "Só com local no mapa" },
    "k.n": { pt: "emendas" }, "k.value": { pt: "liberados, R$ nominais" }, "k.councilors": { pt: "vereadores" },
    "k.located": { pt: "locais no mapa" },
    "a.maptitle": { pt: "Onde as emendas foram executadas" },
    "a.hstoggle": { pt: "Mostrar hotspots do(a) vereador(a) em 2020" },
    "a.mapnote": { pt: "Os locais existem apenas para 2021–2024 (secretarias de Esportes, Cultura e Direitos Humanos, e Saúde e Subprefeituras em 2024). Pontos vazados estão na sede da organização executora, não em um endereço de execução." },
    "a.charttitle": { pt: "Valor liberado por ano" }, "a.chartnote": { pt: "R$ milhões nominais, filtros atuais." },
    "a.tabletitle": { pt: "Emendas" }, "a.dlfiltered": { pt: "Baixar linhas filtradas (CSV)" },
    "a.dlfull": { pt: "Base completa (CSV)" },
    "a.src1": { pt: "<b>Emendas, 2009–2024:</b> liberações de emendas individuais registradas pela Casa Civil do município. Valores em reais nominais (sem correção pela inflação)." },
    "a.src2": { pt: "<b>Organização executora, processo SEI do órgão executor, valor empenhado e local, 2021–2024:</b> respostas das secretarias de Esportes (SEME), Cultura (SMC), Direitos Humanos (SMDHC), Saúde (SMS) e das Subprefeituras a pedidos pela Lei de Acesso à Informação (LAI)." },
    "a.src3": { pt: "<b>Organizações da sociedade civil:</b> Mapa das Organizações da Sociedade Civil (MOSC/IPEA). Uma organização é marcada quando seu CNPJ consta do mapa. Nomes ausentes dessas fontes vêm do cadastro público de CNPJ da Receita Federal." },
    "a.src4": { pt: "<b>Hotspots de votação (2020):</b> estatística local Getis-Ord Gi* da parcela de votos de cada candidato entre os locais de votação (pesos pelo inverso da distância em metros). Um local é hotspot quando a estatística é positiva e seu p-valor de permutação, ajustado para comparações múltiplas (Benjamini–Hochberg), é menor que 0,05." },
    "a.cov1": { pt: "Partido, objeto, tipo, organização, CNPJ, processo SEI do órgão executor e locais só são registrados a partir de 2021." },
    "a.cov2": { pt: "Os locais foram georreferenciados a partir do endereço de execução informado via LAI. Sem endereço, algumas emendas estão localizadas na sede da organização (indicado no mapa e na tabela)." },
    "a.cov3": { pt: "Os nomes dos vereadores seguem a grafia da fonte. Variações de grafia do mesmo nome foram unificadas." },
    "a.cov4": { pt: "Os dados são descritivos. A posição de um local em relação aos hotspots de um vereador não indica, por si só, por que a emenda foi destinada." },
    "a.citetitle": { pt: "Emendas parlamentares de vereadores em São Paulo, 2009–2024" },
    "a.fnote": { en: "{fields} recorded only from 2021 on: amendments from earlier years are excluded by this filter.",
                 pt: "{fields}: registrados apenas a partir de 2021. Emendas de anos anteriores ficam de fora com este filtro." },
    "a.f.party": { en: "Party is", pt: "Partido" }, "a.f.org": { en: "Organization and CNPJ are", pt: "Organização e CNPJ" },
    "a.f.npo": { en: "The civil society flag is", pt: "Indicação de organização da sociedade civil" },
    "a.hqlegend": { en: "Located at organization's headquarters", pt: "Localizado na sede da organização" },
    "a.hslegend": { en: "2020 vote hotspot (polling station)", pt: "Hotspot de votação em 2020 (local de votação)" },
    "a.hsdisabled": { en: "Pick one councilor (2021–2024) to enable", pt: "Escolha um(a) vereador(a) de 2021–2024 para ativar" },
    "a.hstip": { en: "2020 hotspot station · Gi* z = {z} · {v} votes", pt: "Local com hotspot em 2020 · Gi* z = {z} · {v} votos" },
    "a.tipamend": { en: "{n} amendments", pt: "{n} emendas" },
    "a.none": { en: "No amendments match the filters", pt: "Nenhuma emenda corresponde aos filtros" },
    "pop.agency": { en: "Agency", pt: "Órgão" }, "pop.org": { en: "Organization", pt: "Organização" },
    "pop.object": { en: "Object", pt: "Objeto" }, "pop.released": { en: "Released", pt: "Liberado" },
    "pop.location": { en: "Location", pt: "Localização" }, "pop.address": { en: "Address", pt: "Endereço" },
    "pop.sei": { en: "SEI (Casa Civil)", pt: "SEI (Casa Civil)" }, "pop.seiex": { en: "SEI (executor)", pt: "SEI (órgão executor)" },
    "col.year": { en: "Year", pt: "Ano" }, "col.councilor": { en: "Councilor", pt: "Vereador(a)" },
    "col.agency": { en: "Agency", pt: "Órgão" }, "col.org": { en: "Organization", pt: "Organização" },
    "col.cnpj": { en: "CNPJ", pt: "CNPJ" }, "col.object": { en: "Object", pt: "Objeto" },
    "col.value": { en: "Released (R$)", pt: "Liberado (R$)" }, "col.cso": { en: "CSO", pt: "OSC" },
    "col.cso.tip": { en: "Executing organization listed in MOSC/IPEA", pt: "Organização executora listada no MOSC/IPEA" },
    "col.map": { en: "Map", pt: "Mapa" },
    "col.map.tip": { en: "Click a mapped row to show it on the map", pt: "Clique numa linha com local para vê-la no mapa" },
    "col.sei": { en: "SEI (Casa Civil)", pt: "SEI (Casa Civil)" }, "col.seiex": { en: "SEI (executor)", pt: "SEI (órgão executor)" },
    yes: { en: "Yes", pt: "Sim" }, nolabel: { en: "No", pt: "Não" }, hq: { en: "HQ", pt: "Sede" },
    "ag.SEME (Sports)": { en: "SEME (Sports)", pt: "SEME (Esportes)" },
    "ag.SMC (Culture)": { en: "SMC (Culture)", pt: "SMC (Cultura)" },
    "ag.SMDHC (Human Rights)": { en: "SMDHC (Human Rights)", pt: "SMDHC (Direitos Humanos)" },
    "ag.Health": { en: "Health", pt: "Saúde" }, "ag.Subprefeituras": { en: "Subprefeituras", pt: "Subprefeituras" },
    "ag.Education": { en: "Education", pt: "Educação" }, "ag.Social Assistance": { en: "Social Assistance", pt: "Assistência Social" },
    "ag.Tourism": { en: "Tourism", pt: "Turismo" }, "ag.Other": { en: "Other", pt: "Outros" },
    "loc.Execution address": { en: "Execution address", pt: "Endereço de execução" },
    "loc.Organization headquarters": { en: "Organization headquarters", pt: "Sede da organização" },
    "org.Individual entrepreneur (MEI)": { en: "Individual entrepreneur (MEI)", pt: "Microempreendedor individual (MEI)" },
  };

  const q = new URLSearchParams(location.search);
  let lang = q.get("lang");
  if (lang !== "pt" && lang !== "en") {
    try { lang = localStorage.getItem("dash-lang"); } catch (e) { lang = null; }
  }
  if (lang !== "pt" && lang !== "en") lang = (navigator.language || "en").toLowerCase().startsWith("pt") ? "pt" : "en";

  function t(key, vars) {
    const e = D[key];
    let s = e ? (e[lang] != null ? e[lang] : e.en != null ? e.en : key) : key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return s;
  }
  // translate a data value with a prefix ("ag.", "loc.", "reg.", "org."); unknown values pass through
  function tv(prefix, value) {
    if (value == null || value === "") return value;
    const e = D[prefix + value];
    return e ? (e[lang] || e.en || value) : value;
  }

  function apply() {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    if (lang !== "en") {
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const e = D[el.dataset.i18n]; if (e && e[lang] != null) el.textContent = e[lang];
      });
      document.querySelectorAll("[data-i18n-html]").forEach((el) => {
        const e = D[el.dataset.i18nHtml]; if (e && e[lang] != null) el.innerHTML = e[lang];
      });
      document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
        const e = D[el.dataset.i18nPh]; if (e && e[lang] != null) el.placeholder = e[lang];
      });
    }
    document.querySelectorAll(".lang [data-lang]").forEach((b) => {
      b.classList.toggle("on", b.dataset.lang === lang);
      b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false");
      b.addEventListener("click", () => {
        if (b.dataset.lang === lang) return;
        try { localStorage.setItem("dash-lang", b.dataset.lang); } catch (e) { /* private mode */ }
        const u = new URLSearchParams(location.search);
        u.set("lang", b.dataset.lang);
        location.search = u.toString();
      });
    });
  }

  // keep ?lang= in the URLs that the tabs write
  function withLang(params) {
    if (new URLSearchParams(location.search).has("lang")) params.set("lang", lang);
    return params;
  }

  const locale = lang === "pt" ? "pt-BR" : "en-US";
  window.I18N = { lang, locale, t, tv, withLang, fmtInt: new Intl.NumberFormat(locale) };
  apply();
})();
