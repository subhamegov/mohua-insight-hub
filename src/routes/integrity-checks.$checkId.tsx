import { createFileRoute } from "@tanstack/react-router";
import { useCity } from "@/lib/cityContext";
import { AgraIntegrityDetail } from "@/components/app/AgraIntegrity";
import { Unavailable } from "@/components/app/Unavailable";

export const Route=createFileRoute("/integrity-checks/$checkId")({
  head:()=>({meta:[
    {title:"Agra integrity check evidence | MoHUA Urban Intelligence"},
    {name:"description",content:"Honest results and traceable source records for twelve checks of Agra government payloads."},
    {property:"og:title",content:"Agra integrity check evidence: MoHUA Urban Intelligence"},
    {property:"og:description",content:"Offending records, full counts and unavailable-source limitations for Agra integrity checks."},
    {property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},
  ]}),component:CheckPage,
});
function CheckPage(){
  const {city}=useCity();
  const {checkId}=Route.useParams();
  if(city.city_id!=="CITY-AGRA")return <Unavailable title="This check is not in the current city’s records" detail="Agra checks are never reused for another city." backTo="/data-integrity" backLabel="data integrity"/>;
  return <AgraIntegrityDetail checkId={checkId}/>;
}