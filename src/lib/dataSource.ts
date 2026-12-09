export type DataSource = "sheets" | "strava";

export const DATA_SOURCE_COOKIE = "mm_data_source";

export function parseDataSource(value?: string | string[] | null): DataSource {
  const raw = Array.isArray(value) ? value[0] : value;
  const normalized = String(raw ?? "").trim().toLowerCase();
  if (normalized === "strava") return "strava";
  return "sheets";
}
