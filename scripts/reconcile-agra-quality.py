"""Reconcile only public extracts; retain no withheld beneficiary rows or personal data."""
import csv
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "src/data/agra/raw"
UPLOADS = Path("/mnt/user-uploads")
if not UPLOADS.exists():
    UPLOADS = Path("/tmp/user-uploads")

def loaded(name):
    return json.loads((RAW / (name + ".json")).read_text())

def source(name):
    path = UPLOADS / name
    return list(csv.DictReader(path.read_text().splitlines(), delimiter="\t")), hashlib.sha256(path.read_bytes()).hexdigest()

checks = []
def check(filename, retained, withheld, target, route, note):
    rows, digest = source(filename)
    checks.append(dict(id=f"AGRA-RECON-{len(checks)+1:02}", source_file=filename, source_sha256=digest,
        source_count=len(rows), retained_count=retained, withheld_count=withheld,
        loaded_table=target, route=route, note=note, status="pass" if len(rows)==retained+withheld else "fail"))

for table in loaded("pmayu_aggregates")["tables"]:
    check(table["source_file"], len(table["rows"]), table["withheld_row_count"], "pmayu_aggregates.json: " + table["id"], "/housing",
          "Published rows plus explicitly withheld below-threshold rows. Count agreement does not reconcile beneficiary totals.")
check("agra-poi-master.tsv", len(loaded("poi")), 0, "poi.json", "/assets", "All source rows retained, including unmappable records.")
check("masterplan-villages.tsv", sum(f["properties"]["feature_role"]=="village_boundary" for f in loaded("reference_geography.geojson")["features"]), 0, "reference_geography.geojson.json", "/wards", "160 village attributes, not polygon geometry.")
check("masterplan-land-use-2031.tsv", len(loaded("land_use")), 0, "land_use.json", "/localities", "Attribute rows only; source polygons are not loaded.")
check("masterplan-land-use-summary.tsv", len(loaded("land_use_summary")["classes"]), 0, "land_use_summary.json: classes", "/localities", "Class count only; exact areas are derived separately from source attribute strings.")
check("masterplan-metro-stations.tsv", len(loaded("masterplan_stations")), 0, "masterplan_stations.json", "/livelihoods", "Separate from the MRTS station list.")
check("masterplan-roads.tsv", len(loaded("roads")), 0, "roads.json", "/localities", "Road attributes retained; length unit remains unstated.")
# The PMAY-U source was supplied as a pasted table, not as a separate TSV.
name="Load_Agra_s_PMAY-U_project_records._All_27_rows_pasted.txt"
path=UPLOADS/name
lines=path.read_text().splitlines()
start=next(i for i,line in enumerate(lines) if line.startswith("body\tlgd\t"))
end=next(i for i in range(start+1,len(lines)) if not lines[i].strip())
rows=list(csv.DictReader(lines[start:end],delimiter="\t"))
checks.append(dict(id="AGRA-RECON-12",source_file=name,source_sha256=hashlib.sha256(path.read_bytes()).hexdigest(),source_count=len(rows),retained_count=len(loaded("pmayu_projects")),withheld_count=0,loaded_table="pmayu_projects.json",route="/projects",note="27 records from the supplied pasted source table; original ministry file not inspected.",status="pass" if len(rows)==len(loaded("pmayu_projects")) else "fail"))

poi_source,digest=source("agra-poi-master.tsv")
poi_loaded=loaded("poi")
# Six deterministic source-record spot checks, including a monument with no location.
chosen=poi_source[:5]+[next(row for row in poi_source if row["geo_status"]!="ok" and "monument" in row["layer"].lower())]
spots=[]
for row in chosen:
    match=next(r for r in poi_loaded if r["source_file"]==row["source_file"] and r["source_row"]==row["source_row"])
    fields=["name_en","name_hi","latitude","longitude"]
    # Empty source cells are retained as null; compare their original empty-string bytes.
    status="pass" if all((match[key] or "").encode("utf-8")==row[key].encode("utf-8") for key in fields) else "fail"
    spots.append(dict(id=f"AGRA-SPOT-{len(spots)+1:02}",source_file="agra-poi-master.tsv",source_sha256=digest,record_source_file=row["source_file"],record_source_row=row["source_row"],fields={key:row[key] for key in fields},status=status))
assert len(checks)==12 and len(spots)==6
report=dict(reference_date=datetime.now(timezone.utc).date().isoformat(),basis="Executed against supplied public extracts; not an audit of unavailable original ministry packages.",row_checks=checks,spot_checks=spots)
(RAW / "quality_reconciliation.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print(f"Source-count checks: {sum(c['status']=='pass' for c in checks)} pass / {sum(c['status']=='fail' for c in checks)} fail")
print(f"UTF-8 cell spot checks: {sum(c['status']=='pass' for c in spots)} pass / {sum(c['status']=='fail' for c in spots)} fail")