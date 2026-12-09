import { cookies } from "next/headers";
import { DATA_SOURCE_COOKIE, parseDataSource, type DataSource } from "./dataSource";

/**
 * Resolves the active data source on the server.
 * Priority: explicit `?source=` query param -> `mm_data_source` cookie -> `"sheets"`.
 */
export async function getServerDataSource(
  searchParamsSource?: string | string[] | null
): Promise<DataSource> {
  if (searchParamsSource !== undefined && searchParamsSource !== null) {
    const raw = Array.isArray(searchParamsSource)
      ? searchParamsSource[0]
      : searchParamsSource;
    if (raw && raw.trim() !== "") {
      return parseDataSource(raw);
    }
  }

  try {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(DATA_SOURCE_COOKIE)?.value;
    if (cookieVal) return parseDataSource(cookieVal);
  } catch {
    // cookies() may not be available outside request context
  }

  return "sheets";
}
