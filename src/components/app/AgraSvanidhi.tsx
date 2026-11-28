import { AgraFigure } from "./AgraFigure";
import { loanFigure, type LoanMeasure } from "@/data/agra/figureProvenance";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AGRA_SVANIDHI_RECORDS, loanAttrition, type VendorLoanRecord } from "@/data/agra/svanidhi";
import { agraSourceById } from "@/data/agra/sourceRegistry";
import { count, text } from "@/lib/format";
import { Breadcrumbs } from "./Breadcrumbs";
import { DataTable, type Column } from "./DataTable";
import { PageHeader, Panel } from "./Primitives";

const columns: Column<VendorLoanRecord>[] = [
  { key: "body", header: "Local body / LGD", value: (r) => r.body_name, render: (r) => <div>{r.body_name}<span className="num block text-xs text-muted-foreground">LGD {r.lgd_code}</span></div> },
  { key: "term", header: "Loan term", value: (r) => r.term },
  { key: "eligible", header: "Eligible", value: (r) => r.eligible, align: "right", render: (r) => <AgraFigure label={`eligible · ${r.id}`} provenance={()=>loanFigure(r,"eligible")}>{count(r.eligible)}</AgraFigure> },
  { key: "sanctioned", header: "Sanctioned", value: (r) => r.sanctioned, align: "right", render: (r) => <AgraFigure label={`sanctioned · ${r.id}`} provenance={()=>loanFigure(r,"sanctioned")}>{count(r.sanctioned)}</AgraFigure> },
  { key: "disbursed", header: "Disbursed", value: (r) => r.disbursed, align: "right", render: (r) => <AgraFigure label={`disbursed · ${r.id}`} provenance={()=>loanFigure(r,"disbursed")}>{count(r.disbursed)}</AgraFigure> },
  { key: "amount", header: "Disbursed amount (source units unconfirmed)", value: (r) => r.disbursed_amount, align: "right", render: (r) => <AgraFigure label={`disbursed_amount · ${r.id}`} provenance={()=>loanFigure(r,"disbursed_amount")}>{count(r.disbursed_amount)}</AgraFigure> },
  { key: "conflicts", header: "Source checks", value: (r) => r.conflicts.length, render: (r) => r.conflicts.length ? <a href={`#conflict-${r.id}`} className="text-destructive underline underline-offset-2">Delhi state conflict</a> : "No duplicate in supplied rows" },
];

export function AgraLoanFunnel() {
  const first = AGRA_SVANIDHI_RECORDS.find((r) => r.lgd_code === "249062" && r.term === "first");
  if (!first) return <p className="text-sm text-muted-foreground">Agra’s first-term loan records are not available.</p>;
  const drop = loanAttrition(first);
  return (
    <section className="space-y-4 border-y border-border py-4" aria-labelledby="agra-loan-funnel">
      <div>
        <h2 id="agra-loan-funnel" className="text-lg font-semibold">First-term loans: sanction is not disbursement</h2>
        <p className="mt-1 text-xs text-muted-foreground">Agra Municipal Corporation · LGD {first.lgd_code} · Uttar Pradesh source row</p>
        <p className="mt-1 break-words text-xs text-muted-foreground">Government records · Source: PM-SVANidhi ULB loan funnel ({first.source_id}) · Accessed {first.accessed_date} · Reporting period: Not available</p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {([{label:"Eligible applications",value:first.eligible,column:"eligible"},{label:"Sanctioned",value:first.sanctioned,column:"sanctioned"},{label:"Disbursed",value:first.disbursed,column:"disbursed"}] satisfies {label:string;value:number;column:LoanMeasure}[]).map(({label, value,column}) => (
          <li key={label} className="min-w-0 border-l-4 border-primary pl-3">
            <p className="field-label">{label}</p>
            <p className="num mt-1 text-3xl font-semibold"><AgraFigure label={label} provenance={()=>loanFigure(first,column)} className="text-3xl">{count(value)}</AgraFigure></p>
          </li>
        ))}
      </ol>
      <div className="border-l-4 border-destructive pl-3">
        <p className="font-semibold text-destructive"><AgraFigure label="Sanctioned-to-disbursed drop" provenance={()=>loanFigure(first,"sanctioned_drop")}>{count(drop.sanctionedToDisbursedDrop)}</AgraFigure> fewer disbursements than sanctions</p>
        <p className="mt-1 text-sm">Only <AgraFigure label="Sanctioned applications disbursed percentage" provenance={()=>loanFigure(first,"disbursed_percent")}>{drop.sanctionedDisbursedPercent?.toFixed(2)}%</AgraFigure> of sanctioned applications appear as disbursed ({count(first.disbursed)} of {count(first.sanctioned)}).</p>
        <p className="mt-1 text-xs text-muted-foreground">Derived from the supplied first-term counts. Eligible-to-sanctioned drop: <AgraFigure label="Eligible-to-sanctioned drop" provenance={()=>loanFigure(first,"eligible_drop")}>{count(drop.eligibleToSanctionedDrop)}</AgraFigure>. The source does not explain the gap or give a reporting period. This is not proof of rejection, delay or income change.</p>
      </div>
    </section>
  );
}

export function AgraSvanidhi() {
  const source = agraSourceById("SRC-AGRA-PMSVANIDHI-ULB");
  return (
    <div className="min-w-0 space-y-5">
      <Breadcrumbs trail={[{ label: "Livelihoods and mobility" }]} />
      <PageHeader title="Agra: PM-SVANidhi loans" subtitle="Six local-body and loan-term records, with three Delhi duplicates retained as source conflicts." note="Government records · VERIFIED · Public government data" />
      <Button asChild variant="outline" size="sm"><Link to="/" search={{ city: "CITY-AGRA" } as never}>Return to Agra overview</Link></Button>
      <AgraLoanFunnel />
      <Panel title="Loan records" description="Uttar Pradesh rows only. Terms are shown separately, not summed as unique vendors.">
        <DataTable rows={[...AGRA_SVANIDHI_RECORDS]} columns={columns} getRowKey={(r) => r.id} searchPlaceholder="Search local body or loan term" searchValues={(r) => [r.lgd_code]} />
        <p className="mt-3 text-xs text-muted-foreground">Agra Development Authority (LGD 770109): no loan row supplied. Zero figures for Cantonment Board, Agra (LGD 277255) are source values, not missing-data substitutions. Amount units are not supplied and are excluded from INR totals.</p>
      </Panel>
      <Panel title="State-attribution conflicts" description="LGD 249062 is one of 64 affected nationally. Names are labels, never join keys.">
        <p className="mb-3 text-sm">The source places Agra Municipal Corporation under both Uttar Pradesh and Delhi. Uttar Pradesh is the record of truth. Delhi’s zero rows are retained below and excluded from the funnel and totals.</p>
        <div className="space-y-3">
          {AGRA_SVANIDHI_RECORDS.filter((r) => r.conflicts.length).map((r) => (
            <details key={r.id} id={`conflict-${r.id}`} className="min-w-0 border-b border-border pb-3">
              <summary className="cursor-pointer text-sm font-medium">{r.term} term · LGD {r.lgd_code} · Delhi duplicate</summary>
              <p className="mt-2 text-xs text-muted-foreground">{r.conflicts[0]?.note}</p>
              <p className="mt-2 text-xs">Source: {r.source_id} · Accessed {r.accessed_date}</p>
              <pre className="mt-2 max-w-full overflow-x-auto bg-muted p-3 text-xs">{JSON.stringify({ record_id: r.id, selected_source_row: r.source_row, declared_conflicts: r.conflicts }, null, 2)}</pre>
            </details>
          ))}
        </div>
      </Panel>
      <Panel title="Source and coverage">
        <p className="break-words text-sm">{source?.title} · {source?.source_id} · Accessed {source?.accessed_date}</p>
        <p className="mt-2 text-xs text-muted-foreground">{source?.verified_context}</p>
        <p className="mt-2 text-xs text-muted-foreground">Publication date: {text(source?.publication_date ?? null)} · Observation date and reporting period: Not available · Public URL: {text(source?.url ?? null)}</p>
        <details className="mt-3 min-w-0">
          <summary className="cursor-pointer text-sm">All selected source rows and record metadata</summary>
          <pre className="mt-2 max-w-full overflow-x-auto bg-muted p-3 text-xs">{JSON.stringify(AGRA_SVANIDHI_RECORDS, null, 2)}</pre>
        </details>
        <p className="mt-3 text-xs text-muted-foreground">No individual vendor, household or DAY-NULM records are loaded for Agra. Transport source lists are shown separately below, with no vendor linkage. Loan disbursement is not evidence of employment or higher income.</p>
      </Panel>
    </div>
  );
}