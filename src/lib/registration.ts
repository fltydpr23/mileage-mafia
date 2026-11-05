/**
 * Single source of truth for 2027 registration: cutoff, fees, and rules.
 * Used by the page, the countdown, and the API route so they can't drift.
 */

export const REGISTRATION_CLOSES_AT = "2027-01-08T23:59:59+05:30";
export const CLOSING_SOON_DAYS = 7;

export const ENTRY_FEE = 1299;
export const POT_SHARE = 1000;
export const CLUB_SHARE = 299;
export const MIN_PLEDGE_KM = 800;
export const MAX_PLEDGE_KM = 10000;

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
  return "8 January 2027, 11:59 pm IST";
}

export type RuleItem = {
  category: string;
  title: string;
  desc: string;
};

export const RULES: RuleItem[] = [
  // I. Activity & Tracking
  {
    category: "Activity & Tracking",
    title: "Strava only",
    desc: "If a run isn't logged on Strava, it doesn't count. No manual entries or untracked kilometers.",
  },
  {
    category: "Activity & Tracking",
    title: "Running only",
    desc: "Cycling, football, and gym sessions don't count toward your mileage. Only runs and trail runs count.",
  },
  {
    category: "Activity & Tracking",
    title: "Pace cutoff",
    desc: "Flat runs slower than 9:15/km won't count. For runs with ≥ 350m elevation gain or designated trail runs, the pace cutoff is relaxed to 12:00/km.",
  },

  // II. Registration & Commitment
  {
    category: "Registration & Commitment",
    title: "Registration window",
    desc: `Entries close on ${formatClosingDate()}. You can adjust your yearly target anytime until this cutoff. After the window closes, no new entries or target changes are accepted.`,
  },
  {
    category: "Registration & Commitment",
    title: "Target is locked",
    desc: "Your target is locked once registration closes on 8 January 2027. You can't lower it mid-season to avoid penalties.",
  },
  {
    category: "Registration & Commitment",
    title: "Full-year commitment",
    desc: "Once you're in for 2027, you're in for all 52 weeks.",
  },

  // III. Buy-In, Fines & Prize Pot
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "The entry fee",
    desc: "Joining for the year is a one-time ₹1,299 buy-in. ₹1,000 goes directly into the prize pot, and ₹299 covers domain hosting and site upkeep.",
  },
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "No back-to-back zero weeks",
    desc: "Missing a week happens. Missing two in a row incurs a ₹500 fine, settled at the end of each quarter (March 31, June 30, September 30, and December 31) into the penalty pool.",
  },
  {
    category: "Buy-In, Fines & Prize Pot",
    title: "Splitting the pot",
    desc: "All runners who hit their target split the base entry pot equally. The penalty pool funds year-end podium bonuses (₹5k for 1st, ₹3k for 2nd, ₹2k for 3rd) and in-season streak challenges.",
  },

  // IV. Governance
  {
    category: "Governance",
    title: "Group votes",
    desc: "If a grey area or rule question comes up during the year, we put it to a group vote and go with the majority.",
  },
];

