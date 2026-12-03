import { useParams } from "react-router";
import { ExhibitDetail } from "../components/ExhibitDetail";
import { getExhibit } from "../lib/exhibits";
import { NotFound } from "./NotFound";

export function Exhibit() {
  const { exhibitId } = useParams();
  const exhibit = getExhibit(exhibitId);
  if (!exhibit) return <NotFound />;
  // key: remount when moving between exhibits so the restoration moment replays correctly
  return (
    <div className="pt-20">
      <ExhibitDetail key={exhibit.id} exhibit={exhibit} />
    </div>
  );
}
