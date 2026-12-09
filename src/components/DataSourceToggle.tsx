"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DATA_SOURCE_COOKIE,
  parseDataSource,
  type DataSource,
} from "@/lib/dataSource";

interface DataSourceToggleProps {
  initialSource?: DataSource;
  compact?: boolean;
}

function readCookieSource(): DataSource | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${DATA_SOURCE_COOKIE}=`));
  if (!match) return null;
  return parseDataSource(decodeURIComponent(match.split("=")[1] ?? ""));
}

export default function DataSourceToggle({
  initialSource,
  compact = false,
}: DataSourceToggleProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [source, setSource] = useState<DataSource>(initialSource ?? "sheets");

  useEffect(() => {
    if (initialSource) {
      setSource(initialSource);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const paramSource = params.get("source");
    if (paramSource) {
      setSource(parseDataSource(paramSource));
      return;
    }
    const cookieSource = readCookieSource();
    if (cookieSource) {
      setSource(cookieSource);
    }
  }, [initialSource]);

  const handleSelect = (next: DataSource) => {
    if (next === source) return;
    setSource(next);

    if (typeof document !== "undefined") {
      document.cookie = `${DATA_SOURCE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    }

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("source", next);
      window.history.replaceState({}, "", url.toString());
    }

    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div
      role="group"
      aria-label="Data Source"
      className={`inline-flex items-center rounded-full bg-black/50 border border-white/10 p-0.5 ${
        isPending ? "opacity-70" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => handleSelect("sheets")}
        className={`inline-flex items-center gap-1.5 rounded-full font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
          compact ? "px-2.5 py-1 text-[9px]" : "px-3 py-1.5 text-[10px]"
        } ${
          source === "sheets"
            ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.18)]"
            : "text-neutral-400 hover:text-white border border-transparent"
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            source === "sheets" ? "bg-cyan-400" : "bg-neutral-600"
          }`}
        />
        <span>Sheets</span>
      </button>

      <button
        type="button"
        onClick={() => handleSelect("strava")}
        className={`inline-flex items-center gap-1.5 rounded-full font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
          compact ? "px-2.5 py-1 text-[9px]" : "px-3 py-1.5 text-[10px]"
        } ${
          source === "strava"
            ? "bg-[#FC4C02]/20 text-[#ff7a45] border border-[#FC4C02]/50 shadow-[0_0_12px_rgba(252,76,2,0.22)]"
            : "text-neutral-400 hover:text-white border border-transparent"
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            source === "strava" ? "bg-[#FC4C02]" : "bg-neutral-600"
          }`}
        />
        <span>Strava</span>
      </button>
    </div>
  );
}
