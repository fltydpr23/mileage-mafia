import { NextResponse } from "next/server";
import { appendRowStrict, ensureSheetTab, getSheet } from "@/lib/sheets";
import {
  ENTRY_FEE,
  LEAGUE_1_SIZE,
  MAX_PLEDGE_KM,
  MIN_PLEDGE_KM,
  RULES,
  getRegistrationStatus,
  validateDob,
  validatePbTime,
} from "@/lib/registration";
import { get2026SeedRank, type LeagueTier } from "@/lib/league2027";
import { getWaitingRoomData } from "@/lib/waitingRoom";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHEET_TAB = "Onboarding_2027";
const SHEET_HEADERS = [
  "Timestamp (IST)",
  "Runner Name",
  "Annual Pledge (km)",
  "Weekly Target (km)",
  "Monthly Target (km)",
  "Rules Accepted",
  "Buy-In Amount (INR)",
  "Payment Status",
  "2026 5K PB",
  "2026 10K PB",
  "Category",
  "DOB (YYYY-MM-DD)",
];

function normName(v: unknown) {
  return String(v ?? "").trim().toLowerCase();
}

export async function GET() {
  try {
    const summary = await getWaitingRoomData();
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    console.error("[GET /api/onboarding-2027]", err);
    return NextResponse.json(
      { ok: false, error: "Could not load waiting room roster." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    if (getRegistrationStatus() === "closed") {
      return NextResponse.json(
        { ok: false, error: "Registration closed on Friday, 15 January 2027." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));

    const name = String(body.name ?? "").trim();
    const pledgeKm = Math.floor(Number(body.pledge));
    const acceptedRules = Number(body.acceptedRules);
    const isVeteran = Boolean(body.isVeteran);

    if (!name || name.length > 40) {
      return NextResponse.json(
        { ok: false, error: "Enter a name of up to 40 characters." },
        { status: 400 }
      );
    }

    const dobCheck = validateDob(body.dob);
    if (!dobCheck.ok) {
      return NextResponse.json({ ok: false, error: dobCheck.error }, { status: 400 });
    }

    const pb5Check = validatePbTime(body.pb5k, "5k");
    if (!pb5Check.ok) {
      return NextResponse.json({ ok: false, error: pb5Check.error }, { status: 400 });
    }

    const pb10Check = validatePbTime(body.pb10k, "10k");
    if (!pb10Check.ok) {
      return NextResponse.json({ ok: false, error: pb10Check.error }, { status: 400 });
    }

    if (!Number.isFinite(pledgeKm) || pledgeKm < MIN_PLEDGE_KM || pledgeKm > MAX_PLEDGE_KM) {
      return NextResponse.json(
        { ok: false, error: `Enter a yearly target between ${MIN_PLEDGE_KM} and ${MAX_PLEDGE_KM} km.` },
        { status: 400 }
      );
    }

    if (acceptedRules !== RULES.length) {
      return NextResponse.json(
        { ok: false, error: "Accept every rule to continue." },
        { status: 400 }
      );
    }

    await ensureSheetTab(SHEET_TAB, SHEET_HEADERS);

    // Always read live from Sheets before rejecting duplicate names
    const existing = await getSheet(`${SHEET_TAB}!B2:B500`, { bypassCache: true });
    const wanted = normName(name);
    if ((existing ?? []).some((r) => normName(r?.[0]) === wanted)) {
      return NextResponse.json(
        { ok: false, error: "That name is already registered. Use a different name or ask an admin." },
        { status: 409 }
      );
    }

    const weeklyTarget = Number((pledgeKm / 52).toFixed(1));
    const monthlyTarget = Number((pledgeKm / 12).toFixed(1));
    const timestamp = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });

    const categoryLabel = isVeteran ? "Veteran" : "Debutant";
    const pb5k = pb5Check.formatted;
    const pb10k = pb10Check.formatted;

    const range = await appendRowStrict(`${SHEET_TAB}!A:L`, [
      timestamp,
      name,
      pledgeKm,
      weeklyTarget,
      monthlyTarget,
      `YES (${RULES.length}/${RULES.length} rules)`,
      ENTRY_FEE,
      "PENDING_VERIFICATION",
      pb5k ?? "—",
      pb10k ?? "—",
      categoryLabel,
      dobCheck.iso,
    ]);

    // "Onboarding_2027!A5:L5" -> row 5 -> entry no. 4 (row 1 is the header)
    const m = range.match(/!A(\d+):/);
    const entryNo = m ? Number(m[1]) - 1 : null;

    const seed2026 = get2026SeedRank(name);
    const openingTier: LeagueTier =
      seed2026 != null && seed2026 <= LEAGUE_1_SIZE ? "LEAGUE_1" : "SUB_LEAGUE";

    return NextResponse.json({
      ok: true,
      entry: {
        entryNo,
        name,
        pledgeKm,
        weeklyTarget,
        monthlyTarget,
        timestamp,
        isVeteran,
        pb5k,
        pb10k,
        seed2026,
        openingTier,
      },
    });
  } catch (err: any) {
    console.error("[Onboarding 2027 API Error]:", err);
    return NextResponse.json(
      { ok: false, error: "Unable to save your entry. Check your connection and try again." },
      { status: 500 }
    );
  }
}
