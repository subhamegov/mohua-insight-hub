<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Data identity rules

- Apply comparison scope and provenance through the shared comparison policy; keep absent real-city indicator inputs unavailable and preserve city registry order instead of generating performance rankings.

- Identify local bodies by Local Government Directory (`lgd_code`), never by ULB name: source government extracts disagree on state for 64 LGD codes and produce zero exact matches when joining ULB lists by name alone.
- Classify every city dataset by `provenance` (`"curated" | "government_records" | "synthetic_prototype"`) and gate Jalandhar-only curated features with `isCurated(dataset)` rather than `!dataset.synthetic`, so government-extract cities never inherit Jalandhar's curated layers or groupings.
- Keep Agra's real-extract source registry in `src/data/agra/sourceRegistry.ts` separate from the four-city synthetic registry, with `url: null` whenever no verified public URL exists.
- Store Agra's reference geography in `src/data/agra/` with `geometry: null`, collection-level `geometry_pending`, and per-feature `crs` until source shapefile polygons are converted; never assume a single collection CRS or invent centroid coordinates.
- Drive geography list/detail/navigation nouns from each city profile's geography unit and resolve records only within that city's loaded family; keep missing names explicit and never reuse curated ward groupings for other cities.
- Keep Agra project source rows and typed records in `src/data/agra/`; adapt only safe navigation fields into shared projects and gate city pages by loaded record family, because unknown cost units and unavailable datasets must never enter INR totals or unrelated analyses.
- Store only threshold-safe externally aggregated beneficiary rows in the Agra aggregate module, retain withheld-row and reconciliation status, and apply the Vite PERSONAL import guard to every client/server build so dwelling-level data cannot enter the application graph.
- Read beneficiary density only through the exact optional prompt-9 aggregate file; fail closed on missing or incompatible cells, enforce the requested resolution and disclosure threshold, and never substitute other datasets or regrid silently.
- Keep Agra loan records in a separate typed module, validate numeric strings at load, and attach state conflicts by LGD and term to the selected-state record so duplicate source faults never contaminate funnels or totals.
- Keep Agra POI source attributes and coordinate strings intact in the typed asset module; use geo_status to exclude unlocated points from maps and adapt only safe fields into shared asset counts so source precision and missing ownership remain honest.
- Keep Agra transport source sets separate with source-specific application IDs; name links are candidates only, never identity joins, and missing DMS or master-plan geometry must not be reconstructed or borrowed.
- Keep Agra land-use raw attributes and explicit unconfirmed operative-column status together; compute exact decimal area summaries at ingestion and never reconcile them with a boundary field of unknown units.
- Group land-use fills through an explicit source-class-to-parent catalogue with semantic token colors; retain source classes in area-ranked legends, tooltips and record sheets, and never fabricate missing polygon geometry.
- Keep Agra road ROW and Remarks unchanged beside derived width bands and plan vintages; disclose interpreted source spellings and never assign an unstated length unit.
- Derive Agra signals in its own evidence module and resolve every supporting ID against Agra source records; distinguish executed checks from supplied claims whose source metadata is unavailable.
- Evaluate Agra integrity against a source-preserving evidence catalogue, including source conflicts, with uncapped finding IDs and explicit untestable scope; redact privacy candidates before displaying evidence so checks cannot leak their own findings.
- Keep supplied national ULB-comparison measurements distinct from locally executed Agra checks; use one shared comparison panel across integrity views so national context never becomes synthetic city evidence.
- Use the same Agra POI map and source-status grouping on City Map and the asset register; list unmapped records independently of layer filters so a missing marker never implies a missing entity.
- Declare Master Plan CRS per layer in its catalogue and pass overlays through the all-or-nothing reprojection guard before Leaflet; missing or unsupported CRS must show a named notice, preventing silent UTM misplacement. Keep supplied CRS metadata distinct from absent geometry and unverified .prj files.
- Keep Agra relationships in a source-resolving module: group shared-LGD assertions at local-body scope without Cartesian record joins, label all explicit name candidates low-confidence and unverified, and record missing spatial evidence as unevaluated rather than fabricating candidate pairs.
- Resolve Agra figure provenance through the source registry and explicit source-column descriptors; open the existing Sheet preview in one click, keeping raw rows and IDs behind details and distinguishing derived figures from verified inputs.
- Derive Agra overview counts from its loaded source modules and bind every figure to source-resolving provenance; scope municipal housing and the first-term loan funnel by LGD instead of combining local bodies or terms.
- Keep Agra Master Plan map controls city-scoped with explicit government attribution and geometry-pending notices; isolate one overlay by clearing other official, POI and OSM overlays while retaining the OSM basemap, and draw fetched reference features in a lower Leaflet pane.
