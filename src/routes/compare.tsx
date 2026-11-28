import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Panel, EmptyNote } from "@/components/app/Primitives";
import { Breadcrumbs } from "@/components/app/Breadcrumbs";
import { comparisonSet, localityBreakdown } from "@/data/four-city/comparison";
import { useCity } from "@/lib/cityContext";
import { isCityId } from "@/data/cities/registry";
import { count, text } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { comparisonDatasets, defaultComparisonScope, mixedComparison, COMPARISON_PROVENANCE_LABELS, type ComparisonScope } from "@/data/cities/comparisonPolicy";

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: [
      { title: "Compare cities | MoHUA Urban Intelligence" },
      {
        name: "description",
        content:
          "Compare city records with visible government, curated and synthetic provenance.",
      },
      { property: "og:title", content: "Compare cities: MoHUA Urban Intelligence" },
      {
        property: "og:description",
        content:
          "Compare city records with explicit provenance and no performance rankings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ComparePage,
});

function fmt(value: number | null, unit: string): string {
  if (value === null || Number.isNaN(value)) return "Not available";
  if (unit === "%") return `${value}%`;
  if (unit === "INR lakh") return `₹${count(value)} lakh`;
  return `${count(value)} ${unit}`;
}

function ComparePage() {
  const { cityId, setCityId } = useCity();
  const sampleSet = useMemo(() => comparisonSet(), []);
  const [scopeChoice, setScopeChoice] = useState<{cityId:string; value:ComparisonScope} | null>(null);
  const scope = scopeChoice?.cityId === cityId ? scopeChoice.value : defaultComparisonScope(cityId);
  const set = {
    indicatorKeys: sampleSet.indicatorKeys,
    cities: comparisonDatasets(scope).map((dataset) => ({
      cityId: dataset.profile.city_id,
      cityName: dataset.profile.name,
      state: dataset.profile.state,
      provenance: dataset.provenance,
      supplied: sampleSet.cities.find(c => c.cityId === dataset.profile.city_id)?.supplied ?? null,
      indicators: sampleSet.cities.find(c => c.cityId === dataset.profile.city_id)?.indicators ?? [],
    })),
  };
  const mixed = mixedComparison(set.cities.map(c => c.provenance));
  const [indicatorKey, setIndicatorKey] = useState("housing_service_readiness");
  const [drillCity, setDrillCity] = useState<string>(
    set.cities.some((c) => c.cityId === cityId) ? cityId : (set.cities[0]?.cityId ?? ""),
  );

  const selected = set.indicatorKeys.find((i) => i.key === indicatorKey);
  const rowsByCity = set.cities.map((c) => ({
    city: c,
    indicator: c.indicators.find((i) => i.key === indicatorKey) ?? null,
  }));
  const drill = set.cities.find((c) => c.cityId === drillCity) ?? set.cities[0] ?? null;
  const localityRows = useMemo(
    () => (drill ? localityBreakdown(drill.cityId, indicatorKey) : []),
    [drill, indicatorKey],
  );
  const drillIndicator = drill?.indicators.find((i) => i.key === indicatorKey) ?? null;

  return (
    <div className="space-y-4">
      <Breadcrumbs trail={[{ label: "Compare cities" }]} />
      <PageHeader
        title="Compare cities"
        subtitle="Government records, curated government sources and illustrative prototypes."
      />

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="comparison-scope" className="text-sm font-medium">Data provenance</label>
        <select id="comparison-scope" value={scope} onChange={e => setScopeChoice({cityId, value:e.target.value === "government_records" ? "government_records" : "all"})} className="max-w-full rounded-sm border border-input bg-background p-2 text-sm">
          <option value="all">All provenance classes</option>
          <option value="government_records">Government records only</option>
        </select>
      </div>
      {mixed ? <div role="alert" className="border-l-4 border-destructive bg-destructive/10 p-3 text-sm">
        Mixed provenance comparison. Synthetic figures are illustrative and must not be read as mission performance. Curated government sources and government extracts also have different coverage.
      </div> : null}
      <p className="text-xs text-muted-foreground">No rankings or league tables. City order is fixed, not ordered by performance. Government records only excludes curated and synthetic datasets.</p>

      <Panel title="Choose an indicator">
        <div className="flex flex-wrap gap-2">
          {set.indicatorKeys.map((i) => (
            <Button
              key={i.key}
              variant={i.key === indicatorKey ? "default" : "outline"}
              aria-pressed={i.key === indicatorKey}
              type="button"
              onClick={() => setIndicatorKey(i.key)}
              className={`rounded-sm border px-2.5 py-1.5 text-xs transition-colors ${
                i.key === indicatorKey
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground hover:bg-muted"
              }`}
            >
              {i.label}
            </Button>
          ))}
        </div>
        {selected ? (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">How it is computed: </span>
            {selected.definition} Unit: {selected.unit}.
          </p>
        ) : null}
      </Panel>

      <Panel title={`Side by side: ${selected?.label ?? "Indicator"}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background">
              <tr className="border-b border-border text-left">
                <th className="min-w-44 p-3">Indicator evidence</th>
                {rowsByCity.map(({city}) => <th key={city.cityId} scope="col" className="min-w-56 p-3 align-top">
                  <div>{city.cityName}</div><div className="mb-2 text-xs font-normal text-muted-foreground">{city.state}</div>
                  <Badge variant={city.provenance === "synthetic_prototype" ? "destructive" : city.provenance === "government_records" ? "default" : "secondary"}>{COMPARISON_PROVENANCE_LABELS[city.provenance]}</Badge>
                </th>)}
              </tr>
            </thead>
            <tbody>
              {["Value", "Numerator", "Denominator", "Reporting period", "Input records"].map(field => <tr key={field} className="border-b border-border/60 align-top">
                <th scope="row" className="p-3 text-left font-medium">{field}</th>
                {rowsByCity.map(({city,indicator}) => <td key={city.cityId} className="p-3">
                  {!indicator ? "Not available" : field === "Value" ? fmt(indicator.value, indicator.unit) : field === "Numerator" ? `${indicator.numerator === null ? "Not applicable" : count(indicator.numerator)}: ${indicator.numeratorLabel}` : field === "Denominator" ? `${indicator.denominator === null ? "Not applicable" : count(indicator.denominator)}: ${indicator.denominatorLabel}` : field === "Reporting period" ? text(indicator.period) : count(indicator.records)}
                </td>)}
              </tr>)}
              <tr className="align-top"><th scope="row" className="p-3 text-left">Records</th>{rowsByCity.map(({city,indicator}) => <td key={city.cityId} className="p-3">
                {!indicator ? <p className="mb-2 text-xs text-muted-foreground">No equivalent indicator inputs loaded. No substitution from prototype records.</p> : null}
                <Link to={indicator?.drill === "housing" ? "/housing" : indicator?.drill === "investment" ? "/investment" : indicator?.drill === "livelihoods" ? "/livelihoods" : indicator?.drill === "signals" ? "/signals" : indicator ? "/localities" : "/"} search={{city:city.cityId}} className="underline underline-offset-2">Open records</Link>
              </td>)}</tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title={
          drill
            ? `${drill.cityName}: ${selected?.label ?? "indicator"} by locality`
            : "Locality drill-down"
        }
      >
        {!drill ? (
          <EmptyNote>Select a city above to see the same indicator locality by locality.</EmptyNote>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {set.cities.map((c) => (
                <Button
                  key={c.cityId}
                  variant={c.cityId === drill.cityId ? "default" : "outline"}
                  aria-pressed={c.cityId === drill.cityId}
                  type="button"
                  onClick={() => {
                    setDrillCity(c.cityId);

                  }}
                  className={`rounded-sm border px-2.5 py-1 text-xs ${
                    c.cityId === drill.cityId
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  {c.cityName}
                </Button>
              ))}
            </div>
            <Badge className="mb-3" variant="outline">{COMPARISON_PROVENANCE_LABELS[drill.provenance]}</Badge>
            {drillIndicator ? (
              <p className="mb-3 text-xs text-muted-foreground">
                City value {fmt(drillIndicator.value, drillIndicator.unit)} for {text(drillIndicator.period)}. Locality figures use local records only. Points do not imply ward boundaries.
              </p>
            ) : null}
            {localityRows.length === 0 ? (
              <EmptyNote>No locality records are loaded for this indicator.</EmptyNote>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="py-2 pr-3 field-label">Locality</th>
                      <th className="py-2 pr-3 field-label">Value</th>
                      <th className="py-2 pr-3 field-label">Numerator</th>
                      <th className="py-2 pr-3 field-label">Denominator</th>
                      <th className="py-2 field-label">Records</th>
                    </tr>
                  </thead>
                  <tbody>
                    {localityRows.map((r) => (
                      <tr key={r.localityId} className="border-b border-border/60">
                        <td className="py-2 pr-3">
                          <Link
                            to="/localities/$localityId"
                            params={{ localityId: r.localityId }}
                            onClick={() => {
                              if (isCityId(drill.cityId)) setCityId(drill.cityId);
                            }}
                            className="underline underline-offset-2"
                          >
                            {r.localityName}
                          </Link>
                        </td>
                        <td className="py-2 pr-3 font-medium">
                          {fmt(r.value, drillIndicator?.unit ?? "")}
                        </td>
                        <td className="py-2 pr-3 text-xs">
                          {r.numerator === null ? "Not applicable" : count(r.numerator)}
                        </td>
                        <td className="py-2 pr-3 text-xs">
                          {r.denominator === null ? "Not applicable" : count(r.denominator)}
                        </td>
                        <td className="py-2 text-xs">{count(r.records)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-3 text-xs">
              <Link to="/housing" search={{city:drill.cityId}} className="underline underline-offset-2">
                Housing records
              </Link>
              <Link to="/investment" search={{city:drill.cityId}} className="underline underline-offset-2">
                Projects and infrastructure
              </Link>
              <Link to="/signals" search={{city:drill.cityId}} className="underline underline-offset-2">
                Decision signals
              </Link>
              <Link to="/national" className="underline underline-offset-2">
                Back to the national view
              </Link>
            </div>
          </>
        )}
      </Panel>

      <Panel title="Supplied prototype comparison records">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left"><th className="min-w-44 p-3">Sample field</th>{set.cities.map(c => <th key={c.cityId} scope="col" className="min-w-56 p-3 align-top"><div className="mb-2">{c.cityName}</div><Badge variant={c.provenance === "synthetic_prototype" ? "destructive" : "outline"}>{COMPARISON_PROVENANCE_LABELS[c.provenance]}</Badge></th>)}</tr></thead>
            <tbody>
              {([ ["Projects sampled", "project_sample_count"], ["Assets sampled", "asset_sample_count"], ["Completed houses (sample)", "housing_units_completed_sample"], ["Occupied houses (sample)", "housing_units_occupied_sample"], ["Complaints (sample)", "grievance_count_sample"] ] as const).map(([label,key]) => <tr key={key} className="border-b border-border/60"><th scope="row" className="p-3 text-left font-medium">{label}</th>{set.cities.map(c => <td key={c.cityId} className="p-3">{c.supplied ? count(c.supplied[key]) : "Not available"}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Illustrative sample totals, not citywide estimates or mission performance. Government and curated cities have no supplied prototype comparison rows.</p>
      </Panel>
    </div>
  );
}
