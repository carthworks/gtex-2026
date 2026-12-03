import { NextRequest, NextResponse } from "next/server";
import {
  bulkUpdateOutreachStatus,
  readOutreachStore,
  updateOutreachRecord,
  updateSenderProfile,
} from "@/lib/data-store";
import type { OutreachLogEntry, OutreachStatus, SenderProfile } from "@/types/company";

export const dynamic = "force-dynamic";

const VALID_STATUSES: OutreachStatus[] = [
  "new",
  "shortlisted",
  "contacted",
  "replied",
  "meeting_booked",
  "not_interested",
];

export async function GET() {
  const store = readOutreachStore();
  return NextResponse.json(store);
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();

    // Bulk status update support
    if (Array.isArray(body.companyIds) && body.status) {
      if (!VALID_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "Invalid outreach status" }, { status: 400 });
      }
      const updatedCount = bulkUpdateOutreachStatus(body.companyIds, body.status);
      return NextResponse.json({ updatedCount, status: body.status });
    }

    const companyId = String(body.companyId || "").trim();
    if (!companyId) {
      return NextResponse.json({ error: "companyId is required" }, { status: 400 });
    }

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid outreach status" }, { status: 400 });
    }

    const record = updateOutreachRecord(companyId, {
      status: body.status as OutreachStatus | undefined,
      notes: typeof body.notes === "string" ? body.notes : undefined,
      contactEmail:
        typeof body.contactEmail === "string" ? body.contactEmail : undefined,
      contactPerson:
        typeof body.contactPerson === "string" ? body.contactPerson : undefined,
      logEntry: body.logEntry as Omit<OutreachLogEntry, "id" | "createdAt"> | undefined,
    });

    return NextResponse.json({ record });
  } catch (error) {
    console.error("PATCH /api/outreach error:", error);
    return NextResponse.json(
      { error: "Failed to update outreach record" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<SenderProfile>;
    const senderProfile = updateSenderProfile({
      ...(typeof body.senderName === "string" ? { senderName: body.senderName } : {}),
      ...(typeof body.senderRole === "string" ? { senderRole: body.senderRole } : {}),
      ...(typeof body.senderCompany === "string"
        ? { senderCompany: body.senderCompany }
        : {}),
      ...(typeof body.valueProposition === "string"
        ? { valueProposition: body.valueProposition }
        : {}),
      ...(typeof body.callToAction === "string"
        ? { callToAction: body.callToAction }
        : {}),
      ...(typeof body.senderWebsite === "string"
        ? { senderWebsite: body.senderWebsite }
        : {}),
    });
    return NextResponse.json({ senderProfile });
  } catch (error) {
    console.error("PUT /api/outreach error:", error);
    return NextResponse.json(
      { error: "Failed to save sender profile" },
      { status: 500 }
    );
  }
}
