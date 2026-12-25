/**
 * Single source of truth for 2027 registration, two-tier league parameters,
 * fines, audit dates, and club rules.
 * Consumed by onboarding, waiting room, /rules, /pot, and the league engine.
 */

export const REGISTRATION_CLOSES_AT = "2027-01-15T23:59:59+05:30";
export const CLOSING_SOON_DAYS = 7;

export const ENTRY_FEE = 1200;
export const POT_SHARE = 1000;
export const CLUB_SHARE = 200;
export const MIN_PLEDGE_KM = 800;
export const MAX_PLEDGE_KM = 10000;

// 2027 Two-Tier League & Penalty Economy Constants
export const LEAGUE_1_SIZE = 6;
export const WEEKLY_BONUS_POINTS = 10;
export const ZERO_WEEK_FINE = 250;
export const RELEGATION_FINE = 250;
export const DOUBLE_UP_FINE_WRITEOFF = 250;
export const SPLIT_PODIUM_BONUSES = [1000, 750, 500] as const;
export const CHALLENGERS_SPLIT_WINNER_BONUS = 400;
export const CHALLENGERS_PLAYOFF_WIN_BONUS = 250;
export const SPLIT_PAYOUT_POOL_RATIO = 0.7;
export const YEAR_END_VAULT_RESERVE_RATIO = 0.3;
export const YEAR_END_PODIUM_SHARES = [0.5, 0.3, 0.2] as const;
export const PODIUM_BONUSES = [5000, 3000, 2000] as const; // legacy fallback reference only
export const AUDIT_DATES = ["April 30", "August 31", "December 31"] as const;

export type RegistrationStatus = "open" | "closing-soon" | "closed";

const DAY_MS = 86_400_000;

export function getRegistrationStatus(now: number = Date.now()): RegistrationStatus {
  const msLeft = Date.parse(REGISTRATION_CLOSES_AT) - now;
  if (msLeft <= 0) return "closed";
  return msLeft <= CLOSING_SOON_DAYS * DAY_MS ? "closing-soon" : "open";
}

export function getTimeLeft(now: number = Date.now()) {
  const ms = Math.max(0, Date.parse(REGISTRATION_CLOSES_AT) - now);
  const s = Math.floor(ms / 1000);
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3_600),
    minutes: Math.floor((s % 3_600) / 60),
    seconds: s % 60,
  };
}

export function formatClosingDate() {
  return "Friday, 15 January 2027, 11:59 pm IST";
}

export type DobValidation =
  | { ok: true; iso: string }
  | { ok: false; error: string };

/**
 * Validates a runner's Date of Birth ("YYYY-MM-DD" or "DD/MM/YYYY") and
 * normalizes to ISO "YYYY-MM-DD". Enforces real calendar dates and a sensible
 * age range (13–90 years as of the 2027 season start).
 */
export function validateDob(raw: unknown): DobValidation {
  const s = String(raw ?? "").trim();
  if (!s) {
    return { ok: false, error: "Enter your date of birth." };
  }

  let year = 0;
  let month = 0;
  let day = 0;

  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmyMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else {
    return { ok: false, error: "Enter a complete date of birth (DD / MM / YYYY)." };
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return { ok: false, error: "Enter a valid calendar date." };
  }

  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return { ok: false, error: "That calendar date does not exist." };
  }

  const minBirthDate = Date.UTC(1937, 0, 1);
  const maxBirthDate = Date.UTC(2014, 0, 1); // At least 13 by Jan 1, 2027
  if (d.getTime() < minBirthDate || d.getTime() > maxBirthDate) {
    return { ok: false, error: "Enter a birth year between 1937 and 2013." };
  }

  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { ok: true, iso };
}

export type PbValidation =
  | { ok: true; formatted: string | null }
  | { ok: false; error: string };

/**
 * Validates an optional 2026 5K or 10K PB string ("MM:SS" or "H:MM:SS").
 * Blank strings return `{ ok: true, formatted: null }`.
 */
export function validatePbTime(raw: unknown, distance: "5k" | "10k"): PbValidation {
  const s = String(raw ?? "").trim();
  if (!s || s === "—" || s === "-") {
    return { ok: true, formatted: null };
  }

  const mmss = s.match(/^(\d{1,3}):([0-5]\d)$/);
  const hmmss = s.match(/^(\d):([0-5]\d):([0-5]\d)$/);

  let totalSec = 0;
  let formatted = "";

  if (mmss) {
    const mins = Number(mmss[1]);
    const secs = Number(mmss[2]);
    totalSec = mins * 60 + secs;
    if (mins >= 60) {
      const h = Math.floor(mins / 60);
      const remM = mins % 60;
      formatted = `${h}:${String(remM).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    } else {
      formatted = `${mins}:${String(secs).padStart(2, "0")}`;
    }
  } else if (hmmss) {
    const hrs = Number(hmmss[1]);
    const mins = Number(hmmss[2]);
    const secs = Number(hmmss[3]);
    totalSec = hrs * 3600 + mins * 60 + secs;
    formatted = hrs > 0
      ? `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      : `${mins}:${String(secs).padStart(2, "0")}`;
  } else {
    return {
      ok: false,
      error:
        distance === "5k"
          ? "Enter 2026 5K PB as MM:SS (e.g. 24:30), or leave blank."
          : "Enter 2026 10K PB as MM:SS or H:MM:SS (e.g. 51:00 or 1:04:30), or leave blank.",
    };
  }

  if (distance === "5k") {
    if (totalSec < 12 * 60 + 30 || totalSec > 60 * 60) {
      return { ok: false, error: "2026 5K PB must be between 12:30 and 60:00." };
    }
  } else {
    if (totalSec < 26 * 60 || totalSec > 2 * 3600) {
      return { ok: false, error: "2026 10K PB must be between 26:00 and 2:00:00." };
    }
  }

  return { ok: true, formatted };
}

export type RuleItem = {
  category: string;
  title: string;
  desc: string;
  tooltip?: string;
};

export const RULES: RuleItem[] = [
  // I. Activity & Tracking
  {
    category: "Activity & Tracking",
    title: "Strava only",
    desc: "If it isn't on Strava, it doesn't count. Manual logs are off limits. The only exception is a treadmill run that couldn't be synced via watch or app, verified with a clear photo of the finished treadmill screen showing distance and key details.",
  },
  {
    category: "Activity & Tracking",
    title: "Running only",
    desc: "Cycling, football, walks, and gym sessions don't count toward your mileage. Only runs and trail runs count.",
  },
  {
    category: "Activity & Tracking",
    title: "Pace cutoff",
    desc: "Flat runs slower than 9:15/km won't count. For runs with ≥ 250m elevation gain or designated trail runs, the pace cutoff is relaxed to 12:00/km.",
  },

  // II. Two-League Format & 4-Month Splits
  {
    category: "Two-League Format & Splits",
    title: "Premier League & Challengers League",
    desc: "The 2026 Top 6 start in the Premier League (strictly 6 seats all year). Returning veterans and all 2027 debutants start in Challengers League.",
    tooltip:
      "2026 Cutoff: Runners who logged more than 1,200 km or hit ≥ 50% of their yearly target in 2026 made the Premier League cut.",
  },
  {
    category: "Two-League Format & Splits",
    title: "Points System",
    desc: `Across three 4-month splits (Jan–Apr, May–Aug, Sep–Dec), every valid kilometer earns 1 point + ${WEEKLY_BONUS_POINTS} bonus points each week you hit your weekly target. The league table is ranked by points: the more you collect, the higher you climb. Points are whole numbers: each week's distance is rounded down, so 14.7 km counts as 14.`,
  },
  {
    category: "Two-League Format & Splits",
    title: "Relegation & Playoff Shootout",
    desc: "Every 4 months, #6 in the Premier League is automatically relegated and #1 in Challengers League is promoted (+₹400 split winner bonus). #5 in Premier League faces #2 in Challengers League in a 10-day sudden-death km shootout (April 21–30, August 22–31, December 22–31) — whoever logs more km wins, and if #2 Challengers League wins they earn promotion + a ₹250 bonus.",
  },

  // III. Registration & Commitment
  {
    category: "Registration & Commitment",
    title: "Locked 52-week target",
    desc: `Entries close on ${formatClosingDate()}. Every run from 1 January 2027 counts, even if you register later. Any changes to your details can be requested before the cutoff. Once registration closes, your yearly target (min ${MIN_PLEDGE_KM} km) is locked for all 52 weeks and cannot be lowered mid-season.`,
  },

  // IV. Buy-In, Fines & Prize Pot
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "The entry fee",
    desc: `Joining for 2027 is a one-time ₹${ENTRY_FEE.toLocaleString("en-IN")} buy-in: ₹${POT_SHARE.toLocaleString("en-IN")} goes straight into the base finisher pot, and ₹${CLUB_SHARE} covers domain hosting and site upkeep.`,
  },
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "₹250 fines & Deadline Days",
    desc: `Logging two consecutive 0 km weeks triggers a ₹${ZERO_WEEK_FINE} fine, and getting relegated from the Premier League triggers a ₹${RELEGATION_FINE} relegation fine + Badge of Shame. All fines must be settled in full on Deadline Days: April 30, August 31, and December 31. Your fine is someone else's reward. It funds the yearly/monthly challenges, birthday run bonuses, weekly streak bonuses etc - so please settle on Deadline Day.`,
  },
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "Double-Up Fine Write-Off",
    desc: `Run double (2×) your weekly target in any week to write off ₹${DOUBLE_UP_FINE_WRITEOFF} from your existing fines. For example, if you already have ₹500 in fines and hit 2× your weekly target for the next two weeks, your fine drops to ₹0. It only reduces fines you already owe (cannot go below ₹0).`,
  },
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "The Base Pot (Both Leagues)",
    desc: "Hit 100% of your yearly target by December 31 and you split the ₹1,000 × runners Base Pot equally — whether you finish in the Premier League or Challengers League.",
  },
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "Split & Streak Prizes (Every 4 Months)",
    desc: "On each Deadline Day (April 30, August 31, December 31), up to 70% of that split's collected fines funds split rewards: ₹1,000 / ₹750 / ₹500 for Premier League Top 3, ₹400 for Challengers League #1 (+₹250 for #2 if they win the Playoff), plus weekly target streak bonuses (scaled to the pool if fines are lower).",
  },
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "Year-End Premier Podium",
    desc: "The remaining 30% of every split's fines (plus any unused split pool) is locked for December 31 and split 50% / 30% / 20% among the top 3 Premier League survivors, ranked by total full-year Points (Split 1 + Split 2 + Split 3).",
  },

  // V. Governance
  {
    category: "Governance",
    title: "Group votes",
    desc: "If a grey area, disputed run, or rule question comes up during the year, we put it to a group vote and go with the majority.",
  },
];
