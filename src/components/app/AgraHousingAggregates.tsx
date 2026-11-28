import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "./DataTable";
import { Field, PageHeader, Panel } from "./Primitives";
import { AGRA_AGGREGATE_ISSUES, AGRA_AGGREGATE_NOTICE, AGRA_AGGREGATE_TABLES, AGRA_AGGREGATES, AGRA_SUPPRESSION_NOTICE, aggregateHouses, aggregateLabel, aggregateReconciliation, type AggregateRow } from "@/data/agra/pmayuAggregates";
import { agraSourceById } from "@/data/agra/sourceRegistry";
import { aggregateFigure } from "@/data/agra/figureProvenance";
import { AgraFigure } from "./AgraFigure";

export function AgraAggregateNotice() {
  return <div className="space-y-2 text-xs text-muted-foreground"><p>{AGRA_AGGREGATE_NOTICE}</p><p>{AGRA_SUPPRESSION_NOTICE}</p></div>;
}

export function AgraHousingAggregates() {
  const [tableId, setTableId] = useState("placement-250m");
  const table = AGRA_AGGREGATE_TABLES.find((t) => t.id === tableId);
  if (!table) return <p className="text-sm text-muted-foreground">The selected aggregate table is not available.</p>;
  const reconciliation = aggregateReconciliation(table);
  const source = agraSourceById(AGRA_AGGREGATES.source_id);
  const columns: Column<AggregateRow>[] = [
    { key: "label", header: table.id === "placement-250m" ? "Aggregate cell" : "Area or band", value: aggregateLabel },
    { key: "houses", header: "Houses", align: "right", value: aggregateHouses, render:row=><AgraFigure label={`Houses · ${aggregateLabel(row)}`} provenance={()=>aggregateFigure(table,row)}>{aggregateHouses(row)}</AgraFigure> },
  ];
  const fields = Object.keys(table.rows[0] ?? {}).filter((key) => !["houses", "cell_id", "village", "band_km", "proposed_land_use_2031"].includes(key));
  for (const key of fields) columns.push({ key, header: key.replaceAll("_", " "), value: (row) => row[key] ?? null });
  return (
    <div className="space-y-4">
      <PageHeader title="Agra housing placement aggregates" subtitle="Aggregate geography only. Household identities, individual locations and service-readiness records are not available." />
      <AgraAggregateNotice />
      <p className="text-xs text-muted-foreground">Derived public government data · {source?.title} · {source?.source_id} · Observed and accessed {AGRA_AGGREGATES.observation_date}. Public URL and publication date: Not available.</p>
      <Panel title="Source reconciliation: corrections needed">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Beneficiary records in source" value={AGRA_AGGREGATES.source_population} mono />
          <Field label="Source records with coordinates" value={AGRA_AGGREGATES.source_geocoded} mono />
          <Field label="Without coordinates (derived difference)" value={AGRA_AGGREGATES.source_population - AGRA_AGGREGATES.source_geocoded} mono />
        </div>
        <ul className="mt-4 space-y-2 text-sm text-destructive">{AGRA_AGGREGATE_ISSUES.map((issue) => <li key={issue}>{issue}</li>)}</ul>
        <p className="mt-4 text-xs text-muted-foreground">The grid accounts for 25,462 located houses, not the stated 87.9% coverage. The grouping table lacks the outside-plan row. Source figures are not corrected here. Full reconciliation is pending corrected aggregate files.</p>
      </Panel>
      <nav aria-label="Aggregate tables" className="flex flex-wrap gap-2">
        {AGRA_AGGREGATE_TABLES.map((t) => <Button key={t.id} size="sm" variant={table.id === t.id ? "default" : "outline"} onClick={() => setTableId(t.id)} aria-pressed={table.id === t.id}>{t.title}</Button>)}
      </nav>
      <Panel title={table.title}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Houses in published rows" value={<AgraFigure label="Houses in published rows" provenance={()=>aggregateFigure(table)}>{reconciliation.published}</AgraFigure>} mono />
          <Field label="Houses in supplied table" value={reconciliation.sourceTotal} mono />
          <Field label="Below-threshold rows withheld" value={table.withheld_row_count} mono />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Source file: {table.source_file}. {table.rows.length} publishable rows. {reconciliation.reconciles ? "The supplied table matches the 25,512 located records; the 84 records without coordinates are not assigned to an area." : "This table is incomplete or has withheld rows. It does not fully reconcile to the source population."}</p>
        {table.id === "placement-250m" ? <p className="mt-3 text-xs text-muted-foreground">Coordinates are supplied 250 m cell centres, never dwelling positions. Geocoded counts and vertical distributions are not supplied per cell. Sanction-year distributions are source-reported. No household or service-delivery links are inferred.</p> : null}
      </Panel>
      <DataTable key={table.id} rows={[...table.rows]} columns={columns} getRowKey={(row) => `${aggregateLabel(row)}:${row["grouping"] ?? ""}`} searchPlaceholder="Search aggregate area or cell" />
    </div>
  );
}