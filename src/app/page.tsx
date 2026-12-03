import { DirectoryClient } from "@/components/DirectoryClient";
import { getMapDots, queryDirectory, readOutreachStore } from "@/lib/data-store";
import { computeSurveyInsights } from "@/lib/insights";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialData = queryDirectory({ page: 1, pageSize: 24, sort: "name_asc" });
  const initialMapDots = getMapDots({}).dots;
  const initialInsights = computeSurveyInsights();
  const outreachStore = readOutreachStore();

  return (
    <DirectoryClient
      initialData={initialData}
      initialMapDots={initialMapDots}
      initialInsights={initialInsights}
      initialSenderProfile={outreachStore.senderProfile}
    />
  );
}
