# Data explorer: local legislators and their constituencies

Interactive maps, filters and downloads for two data sets built for the PhD dissertation of
Lucas Antonio Cividanes Gomes (Political Science, University of São Paulo):

1. **Vote hotspots of council candidates, 2008–2024.** Polling stations where each council candidate's vote share
   forms a statistically significant spatial cluster (local Getis-Ord Gi*, inverse-distance weights,
   Benjamini–Hochberg-adjusted permutation p < 0.05), in 128 Brazilian municipalities and five municipal elections.
2. **Council amendments in São Paulo, 2009–2024.** Individual budget amendments released by São Paulo city
   councilors, with the executing agency, value and, for 2021–2024, the executing organization (CNPJ), the
   executing agency's SEI process and the site where the amendment was carried out.

**Explore:** https://lucascividanes.github.io/cividanes-phds-diss-data/ (English and Portuguese)

## Files

| Path | Content |
|---|---|
| `data/hotspots/cities.json` | The 128 municipalities, with registered voters, seats, candidates and hotspot counts per election |
| `data/hotspots/<year>/<TSE code>.json` | Stations, candidates and hotspots of one municipality-election (column-oriented JSON) |
| `data/hotspots/codebook_hotspots.csv` | Variables of the hotspot downloads |
| `data/amendments.csv` | One row per released amendment (UTF-8 CSV) |
| `data/codebook.csv` | Variables of the amendments file |
| `data/hotspots_2020.json` | 2020 hotspots of the councilors with 2021–2024 amendments |

The full hotspot data set, as one CSV per municipality-election, is archived on Zenodo: [doi:10.5281/zenodo.25200130](https://doi.org/10.5281/zenodo.25200130).

## Sources

Electoral court (TSE): votes by polling station, candidates, voter profile by section. Geocoded polling stations:
Hidalgo and colleagues (2008–2020) and TSE (2024). São Paulo Casa Civil: released amendments. Municipal
secretariats (SEME, SMC, SMDHC, SMS, Subprefeituras): answers to Access to Information Law (LAI) requests.
IPEA: Mapa das Organizações da Sociedade Civil (MOSC). Receita Federal: public CNPJ registry.

## Citation

Cividanes Gomes, Lucas Antonio. 2026. *Vote hotspots of council candidates in 128 Brazilian municipalities,
2008–2024* [data set]. Version 1.0. Zenodo. https://doi.org/10.5281/zenodo.25200130

Cividanes Gomes, Lucas Antonio. 2026. *Council amendments in São Paulo, 2009–2024* [data set]. University of
São Paulo.

## Licence

- **Data** (everything under `data/`, and the Zenodo deposit): [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). You may share and adapt the data for any purpose, provided you cite the source (see Citation above). See `LICENSE`.
- **Code** (`index.html`, `css/`, `js/`): MIT. See `LICENSE-CODE`.

The data derive from public records of the Brazilian electoral court (TSE), the São Paulo city government, IPEA and
the Receita Federal. Their licences and terms still apply to the original records.

The page is static (HTML, JavaScript and data files). It is generated from the dissertation's replication code;
please do not edit the data files here by hand.
