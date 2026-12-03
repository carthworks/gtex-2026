import { NextRequest, NextResponse } from "next/server";
import {
  getAllCompanies,
  getDefaultOutreach,
  getMapDots,
  parseQueryFromSearchParams,
  queryDirectory,
  readOutreachStore,
} from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    // Single-company lookup: /api/companies?id=<companyId>
    const singleId = searchParams.get("id");
    if (singleId) {
      const companies = getAllCompanies();
      const company = companies.find((c) => c.id === singleId);
      if (!company) {
        return NextResponse.json({ error: "Company not found" }, { status: 404 });
      }
      const store = readOutreachStore();
      return NextResponse.json({
        company: {
          ...company,
          outreach: store.records[company.id] || getDefaultOutreach(company.id),
        },
      });
    }

    const params = parseQueryFromSearchParams(searchParams);

    // Dotted world map payload: /api/companies?mode=map&...
    if (searchParams.get("mode") === "map") {
      return NextResponse.json(getMapDots(params));
    }

    const result = queryDirectory(params);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/companies error:", error);
    return NextResponse.json(
      { error: "Failed to query companies directory" },
      { status: 500 }
    );
  }
}
