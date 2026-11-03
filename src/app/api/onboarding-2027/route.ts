import { NextResponse } from "next/server";
import { appendRow, ensureSheetTab, getSheet } from "@/lib/sheets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHEET_TAB = "Onboarding_2027";
const SHEET_HEADERS = [
  "Timestamp (IST)",
  "Runner Name",
  "Annual Pledge (km)",
  "Weekly Target (km)",
  "Monthly Target (km)",
  "Oath Accepted",
  "Buy-In Amount (INR)",
  "Payment Status",
];

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const name = String(body.name ?? "").trim();
    const pledgeKm = Number(body.pledge);
    const oathAccepted = Boolean(body.oathAccepted);

    if (!name) {
      return NextResponse.json(
        { ok: false, error: "Runner name is required" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(pledgeKm) || pledgeKm < 800) {
      return NextResponse.json(
        { ok: false, error: "Minimum annual pledge is 800 km" },
        { status: 400 }
      );
    }

    if (!oathAccepted) {
      return NextResponse.json(
        { ok: false, error: "All rules must be accepted" },
        { status: 400 }
      );
    }

    const weeklyTarget = Number((pledgeKm / 52).toFixed(1));
    const monthlyTarget = Number((pledgeKm / 12).toFixed(1));
    const timestamp = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "medium",
    });

    await ensureSheetTab(SHEET_TAB, SHEET_HEADERS);

    await appendRow(`${SHEET_TAB}!A:H`, [
      timestamp,
      name,
      pledgeKm,
      weeklyTarget,
      monthlyTarget,
      "YES (9/9 Rules)",
      1499,
      "PENDING_VERIFICATION",
    ]);

    return NextResponse.json({
      ok: true,
      entry: {
        timestamp,
        name,
        pledgeKm,
        weeklyTarget,
        monthlyTarget,
        paymentStatus: "PENDING_VERIFICATION",
      },
    });
  } catch (err: any) {
    console.error("[Onboarding 2027 API Error]:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err?.message || "Failed to save onboarding entry",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const rows = await getSheet(`${SHEET_TAB}!A2:H500`);
    const entries = (rows ?? [])
      .filter((r) => r?.[1])
      .map((r) => ({
        timestamp: String(r?.[0] ?? ""),
        name: String(r?.[1] ?? ""),
        pledgeKm: Number(r?.[2] ?? 0),
        weeklyTarget: Number(r?.[3] ?? 0),
        monthlyTarget: Number(r?.[4] ?? 0),
        oathAccepted: String(r?.[5] ?? ""),
        buyInAmount: Number(r?.[6] ?? 1499),
        paymentStatus: String(r?.[7] ?? "PENDING_VERIFICATION"),
      }));

    return NextResponse.json({ ok: true, entries });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, entries: [], error: err?.message || "Failed to load entries" },
      { status: 500 }
    );
  }
}

