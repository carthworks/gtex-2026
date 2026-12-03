import { NextRequest, NextResponse } from "next/server";
import { exportFilteredCsv, parseQueryFromSearchParams } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = parseQueryFromSearchParams(request.nextUrl.searchParams);
    const csv = exportFilteredCsv(params);
    const filename = `global-clients-export-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("GET /api/companies/export error:", error);
    return NextResponse.json(
      { error: "Failed to export CSV" },
      { status: 500 }
    );
  }
}
