import { Link } from "@tanstack/react-router";
import { Panel } from "./Primitives";
import { ULB_IDENTITY_REGIMES, ULB_IDENTITY_MEASUREMENTS as measured, AGRA_ULB_IDENTITY_EXAMPLE as agra } from "@/data/agra/ulbIdentity";

export function UlbIdentityPanel(){
  return <Panel title="How schemes identify a ULB" description="The same local body is represented by different numbering systems—or by names alone.">
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">ULB identifier fields and numbering regime by scheme</caption>
        <thead><tr className="border-b border-border"><th className="p-2">Scheme / dataset</th><th className="p-2">Source fields</th><th className="p-2">Identification regime</th></tr></thead>
        <tbody>{ULB_IDENTITY_REGIMES.map(r=><tr key={r.scheme} className="border-b border-border last:border-0"><th scope="row" className="p-2 align-top font-medium">{r.scheme}</th><td className="p-2 align-top"><ul>{r.fields.map(f=><li key={f} className="break-all font-mono text-xs">{f}</li>)}</ul></td><td className={`p-2 align-top ${r.crosswalk_required?"font-semibold text-destructive":"text-foreground"}`}>{r.note}</td></tr>)}</tbody>
      </table>
    </div>
    <div className="mt-4 border-l-2 border-destructive pl-3">
      <h3 className="text-sm font-semibold text-destructive">Census ≠ LGD: crosswalk required</h3>
      <p className="mt-1 text-sm">Census codes and LGD codes are different numbering systems. AMRUT 2.0 cannot be joined to PMAY-U or PM-SVANidhi by comparing code values. A verified Census-to-LGD crosswalk is required; nothing in the supplied data provides one.</p>
    </div>
    <h3 className="mt-5 text-sm font-semibold">Measured consequence</h3>
    <dl className="mt-2 grid gap-4 sm:grid-cols-2">
      <div><dt className="field-label">LGD-based comparison: PMAY-U ↔ PM-SVANidhi</dt><dd className="mt-1 text-lg font-semibold">{measured.state_agreement_percent.toFixed(2)}% state agreement</dd><dd className="mt-1 text-sm">{measured.shared_lgd_codes.toLocaleString("en-IN")} shared LGD codes; state labels agree for {measured.state_agreement_codes.toLocaleString("en-IN")}.</dd></div>
      <div><dt className="field-label">Name-only comparison: two schemes, one state</dt><dd className="mt-1 text-lg font-semibold">{measured.name_matches} / {measured.name_comparison_rows} exact matches</dd><dd className="mt-1 text-sm">Exact ULB-name matching returned zero matches. Names are labels, not reliable identity keys. The schemes and state in this comparison are not specified.</dd></div>
    </dl>
    <p className="mt-3 text-xs text-muted-foreground">National figures supplied with this comparison; not rerun on the Agra-only extract. Reporting period and underlying national comparison rows are not available. The 84 PM-SVANidhi collisions and the 64 affected multi-state codes are separate supplied findings. The shared-code comparison has {measured.shared_lgd_codes-measured.state_agreement_codes} state disagreements; no record-level reconciliation between these populations is supplied.</p>
    <div className="mt-5 border-t border-border pt-4">
      <h3 className="text-sm font-semibold">Worked example: {agra.name} · LGD {agra.lgd_code}</h3>
      <p className="mt-2 text-sm">Agra’s LGD 249062 is one of the {measured.affected_multistate_codes} affected codes. Its PM-SVANidhi source files the same code under both Uttar Pradesh and Delhi in all three loan terms. Uttar Pradesh is selected for Agra; the Delhi rows are retained as conflicts, not added to its totals.</p>
      <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Agra first-term source rows for LGD 249062</caption><thead><tr className="border-b border-border"><th className="p-2">First-term state label</th><th className="p-2">Eligible</th><th className="p-2">Sanctioned</th><th className="p-2">Disbursed</th></tr></thead><tbody>{agra.loans.filter(l=>l.term==="first").flatMap(l=>[{state:l.state,eligible:l.eligible,sanctioned:l.sanctioned,disbursed:l.disbursed},...l.conflicts.map(c=>({state:c.source_row.state,...c.figures}))]).map(r=><tr key={r.state} className="border-b border-border last:border-0"><th scope="row" className="p-2 font-medium">{r.state}</th><td className="num p-2">{r.eligible.toLocaleString("en-IN")}</td><td className="num p-2">{r.sanctioned.toLocaleString("en-IN")}</td><td className="num p-2">{r.disbursed.toLocaleString("en-IN")}</td></tr>)}</tbody></table></div>
      <p className="mt-2 text-xs text-muted-foreground">Loaded evidence: {agra.projects.length} PMAY-U project rows keyed by this LGD and {agra.loans.length} selected loan-term rows, each with its Delhi conflict.</p>
      <Link to="/integrity-checks/$checkId" params={{checkId:"AGRA-CHECK-04"}} search={{city:"CITY-AGRA"}} className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-2">Inspect Agra’s LGD and state conflicts</Link>
    </div>
  </Panel>;
}