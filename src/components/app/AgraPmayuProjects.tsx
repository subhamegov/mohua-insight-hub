import { AgraFigure } from "./AgraFigure";
import { housingFigure } from "@/data/agra/figureProvenance";
import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "./Breadcrumbs";
import { DataTable, type Column } from "./DataTable";
import { Field, PageHeader, Panel } from "./Primitives";
import { AGRA_PMAYU_PROJECTS, agraPmayuBodySummary, type AgraPmayuProject } from "@/data/agra/pmayuProjects";
import { AGRA_MISSION_REGISTRY } from "@/data/agra/missionRegistry";
import { agraSourceById } from "@/data/agra/sourceRegistry";
import { downloadCsv, toCsv } from "@/lib/exportData";
import { text } from "@/lib/format";
import { AgraLoanFunnel } from "./AgraSvanidhi";

const agraSearch = { city: "CITY-AGRA" } as never;

function SourceContext() {
  const source = agraSourceById("SRC-AGRA-PMAYU-PROJECTS");
  return (
    <p className="my-4 break-words text-xs text-muted-foreground">
      Government records · VERIFIED · Public government data · Source: {source?.title}
      {" · "}{source?.source_id} · Observed and accessed 2026-11-24.
      {" "}Publication date: {text(source?.publication_date ?? null)}. Public URL: {text(source?.url ?? null)}.
    </p>
  );
}

export function AgraRecordsOverview() {
  return (
    <div className="space-y-4">
      <PageHeader title="Agra" subtitle="PMAY-U projects, PM-SVANidhi loans, transport source lists, asset points, reference geography and privacy-safe housing aggregates are loaded. Other record tables are not yet loaded." />
      <SourceContext />
      <AgraLoanFunnel />
      <Button asChild variant="outline" size="sm"><Link to="/livelihoods" search={agraSearch}>Street-vendor loan records and source conflicts</Link></Button>
      <Button asChild variant="outline" size="sm"><Link to="/livelihoods" search={agraSearch} hash="agra-transport">Transport sources and station links</Link></Button>
      <Panel title="Local bodies in scope" description={`${AGRA_PMAYU_PROJECTS.length} source rows. This is not a count of distinct physical housing sites.`}>
        <ul className="divide-y divide-border text-sm">
          {agraPmayuBodySummary().map((b) => (
            <li key={b.lgd_code} className="flex flex-wrap justify-between gap-2 py-3">
              <span>{b.name} · LGD {b.lgd_code}</span>
              <span className="num">{b.projects} project records</span>
            </li>
          ))}
        </ul>
        <Button asChild size="sm" className="mt-4">
          <Link to="/projects" search={agraSearch}>Open Agra project register</Link>
        </Button>
        <Button asChild size="sm" variant="outline" className="mt-4 ml-2">
          <Link to="/localities" search={agraSearch}>Reference geography</Link>
        </Button>
      </Panel>
      <Button asChild variant="outline" size="sm"><Link to="/housing" search={agraSearch}>Housing placement aggregates</Link></Button>
      <Button asChild variant="outline" size="sm"><Link to="/assets" search={agraSearch}>Agra asset register and locations</Link></Button>
      <Button asChild variant="outline" size="sm"><Link to="/localities" search={agraSearch} hash="agra-land-use">Master Plan 2031 land use</Link></Button>
      <Button asChild variant="outline" size="sm"><Link to="/localities" search={agraSearch} hash="agra-roads">Master-plan road segments</Link></Button>
      <Panel title="Mission coverage">
        <ul className="grid gap-4 md:grid-cols-2">
          {AGRA_MISSION_REGISTRY.map((m) => (
            <li key={m.mission_id} className="min-w-0 text-sm">
              <h3 className="font-medium">{m.name}</h3>
              <p className="mt-1 text-xs font-medium">
                {m.mission_id === "MISSION-AGRA-PMAYU" ? "Project records loaded" : m.mission_id === "MISSION-AGRA-PMSVANIDHI" ? "Six loan records loaded, three source conflicts retained" : m.mission_id === "MISSION-AGRA-URBAN-TRANSPORT" ? "28 MRTS and 30 master-plan source records loaded separately" : m.has_records ? "Source records held, tables not yet loaded" : "No Agra records in this pull"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{m.note}</p>
            </li>
          ))}
        </ul>
      </Panel>
      <p className="text-sm text-muted-foreground">Progress percentages, service readiness and project locations are not available. Cost units are unconfirmed. No synthetic records are used for Agra.</p>
    </div>
  );
}

const columns: Column<AgraPmayuProject>[] = [
  { key: "source_row", header: "Source row", value: (p) => p.source_row, render: (p) => (
    <Link to="/projects/$projectId" params={{ projectId: p.project_id }} search={agraSearch} className="font-medium text-primary underline underline-offset-2">Row {p.source_row}</Link>
  ) },
  { key: "body", header: "Local body", value: (p) => p.body_name, render: (p) => <div className="min-w-40">{p.body_name}<span className="num block text-xs text-muted-foreground">LGD {p.lgd_code}</span></div> },
  { key: "mission", header: "Mission", value: (p) => p.mission },
  { key: "vertical", header: "Vertical", value: (p) => p.vertical },
  { key: "approved", header: "Approved date", value: (p) => p.approved_date },
  { key: "sanctioned", header: "Houses sanctioned", align: "right", value: (p) => p.sanctioned, render: (p) => <AgraFigure label={`Houses sanctioned · row ${p.source_row}`} provenance={()=>housingFigure("sanctioned",p)}>{p.sanctioned}</AgraFigure> },
  { key: "completed", header: "Houses completed", align: "right", value: (p) => p.completed, render: (p) => <AgraFigure label={`Houses completed · row ${p.source_row}`} provenance={()=>housingFigure("completed",p)}>{p.completed}</AgraFigure> },
  { key: "occupied", header: "Houses occupied", align: "right", value: (p) => p.occupied, render: (p) => <AgraFigure label={`Houses occupied · row ${p.source_row}`} provenance={()=>housingFigure("occupied",p)}>{p.occupied}</AgraFigure> },
  { key: "cost", header: "Project cost (source units, unconfirmed)", value: (p) => p.project_cost, render: (p) => <AgraFigure label={`Project cost · row ${p.source_row}`} provenance={()=>housingFigure("project_cost",p)}>{p.project_cost_text}</AgraFigure> },
  { key: "physical_progress", header: "Physical progress", value: (p) => p.physical_progress_percentage, render: () => "Physical progress is not available." },
  { key: "financial_progress", header: "Financial progress", value: (p) => p.financial_progress_percentage, render: () => "Financial progress is not available." },
  { key: "issues", header: "Source checks", value: (p) => p.data_issues.join(" "), render: (p) => p.data_issues.length ? <span className="block min-w-48 text-destructive">{p.data_issues.join(" ")} Values retained.</span> : "No housing count contradiction detected" },
];

export function AgraProjectRegister() {
  const municipalRows=AGRA_PMAYU_PROJECTS.filter(p=>p.lgd_code==="249062");
  return (
    <div className="space-y-4">
      <Breadcrumbs trail={[{ label: "Projects" }]} />
      <PageHeader title="Agra PMAY-U project register" subtitle={`${AGRA_PMAYU_PROJECTS.length} government source rows across three local bodies. Repeated rows are retained.`} actions={
        <Button variant="outline" size="sm" onClick={() => {
          const headers = ["project_id", "source_row", "lgd_code", "body", "mission", "vertical", "approved_date", "sanctioned", "completed", "occupied", "project_cost", "project_cost_unit", "physical_progress_percentage", "financial_progress_percentage", "service_readiness", "record_type", "data_classification", "source_id", "observation_date", "data_issues"];
          const rows = AGRA_PMAYU_PROJECTS.map((p) => [p.project_id, p.source_row, p.lgd_code, p.source_body_name, p.mission, p.vertical, p.approved_date, p.sanctioned, p.completed, p.occupied, p.project_cost_text, p.project_cost_unit, p.physical_progress_percentage, p.financial_progress_percentage, p.service_readiness, p.record_type, p.data_classification, p.source_id, p.observation_date, p.data_issues.join(" ")]);
          downloadCsv("agra-pmayu-project-records", toCsv(headers, rows));
        }}><Download />Export CSV</Button>
      } />
      <SourceContext />
      <p className="text-sm text-muted-foreground">Zero housing counts are carried as reported. Completion is not service readiness. Costs are not converted to rupees, lakh or crore. Row references are application identifiers, not government project IDs.</p>
      <section className="border-y border-border py-3" aria-label="Municipal housing totals"><h2 className="text-sm font-semibold">Agra Municipal Corporation · LGD 249062 · 21 source rows</h2><div className="mt-3 grid gap-3 sm:grid-cols-3">{(["sanctioned","completed","occupied"] as const).map(column=><Field key={column} label={`Houses ${column}`} value={<AgraFigure label={`Municipal houses ${column}`} provenance={()=>housingFigure(column)}>{municipalRows.reduce((sum,p)=>sum+p[column],0).toLocaleString("en-IN")}</AgraFigure>} mono/>)}</div></section>
      <DataTable rows={AGRA_PMAYU_PROJECTS} columns={columns} getRowKey={(p) => p.project_id} searchPlaceholder="Search Agra source row, local body, mission or vertical" searchValues={(p) => [p.project_id, p.lgd_code, p.source_body_name]} filters={[
        { key: "lgd", label: "LGD code", options: agraPmayuBodySummary().map((b) => String(b.lgd_code)), match: (p, v) => p.lgd_code === v },
        { key: "vertical", label: "Vertical", options: [...new Set(AGRA_PMAYU_PROJECTS.map((p) => p.vertical))], match: (p, v) => p.vertical === v },
      ]} />
    </div>
  );
}

export function AgraProjectDetail({ project: p }: { project: AgraPmayuProject }) {
  return (
    <div className="space-y-4">
      <Button variant="link" asChild className="px-0"><Link to="/projects" search={agraSearch}>Return to Agra project register</Link></Button>
      <PageHeader title={`${p.mission} ${p.vertical}: source row ${p.source_row}`} subtitle={`${p.body_name} · LGD ${p.lgd_code}`} />
      <SourceContext />
      {p.data_issues.length ? <div role="note" className="border-l-4 border-destructive bg-muted p-4 text-sm"><h2 className="font-semibold text-destructive">Source housing counts are inconsistent</h2>{p.data_issues.map((issue) => <p key={issue}>{issue}</p>)}<p className="mt-2">All source values are retained without correction.</p></div> : null}
      <Panel title="Housing and approval">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Approved date" value={p.approved_date} mono />
          <Field label="Houses sanctioned" value={<AgraFigure label="Houses sanctioned" provenance={()=>housingFigure("sanctioned",p)}>{p.sanctioned}</AgraFigure>} mono />
          <Field label="Houses completed" value={<AgraFigure label="Houses completed" provenance={()=>housingFigure("completed",p)}>{p.completed}</AgraFigure>} mono />
          <Field label="Houses occupied (source reported)" value={<AgraFigure label="Houses occupied (source reported)" provenance={()=>housingFigure("occupied",p)}>{p.occupied}</AgraFigure>} mono />
          <Field label="Project cost (source units, unconfirmed)" value={<AgraFigure label="Project cost (source units, unconfirmed)" provenance={()=>housingFigure("project_cost",p)}>{p.project_cost_text}</AgraFigure>} mono />
          <Field label="Physical progress" value={p.physical_progress_percentage} />
          <Field label="Financial progress" value={p.financial_progress_percentage} />
          <Field label="Service readiness" value={p.service_readiness} />
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Completed houses are not assumed occupied or serviced. The occupied figure is independently carried from the source. No progress percentage is calculated.</p>
      </Panel>
      <Panel title="Geographic reference"><Field label="Project location" value={p.geometry} /><p className="mt-2 text-xs text-muted-foreground">No project coordinates or village linkage are supplied. No point is plotted.</p></Panel>
      <details className="border-t border-border py-4">
        <summary className="cursor-pointer text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">Source fields and provenance</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Application record ID" value={p.project_id} />
          <Field label="Government project ID" value={p.source_record_id} />
          <Field label="Record type" value={p.record_type} />
          <Field label="Classification" value="Public government data" />
          <Field label="Provenance" value="Government records" />
          <Field label="Source ID" value={p.source_id} />
          <Field label="Observation date" value={p.observation_date} />
          {Object.entries(p.raw_attributes).map(([key, value]) => <Field key={key} label={`Source: ${key}`} value={value} />)}
        </div>
      </details>
    </div>
  );
}