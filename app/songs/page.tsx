"use client";

import { EditionPage, EditionTitle } from "../components/EditionPage";
import { useCallback, useEffect, useMemo, useState } from "react";

import { DifficultyChip } from "../components/DifficultyChip";
import { GlowButton } from "../components/GlowButton";
import { SongDetailModal } from "../components/SongDetailModal";
import { db } from "../lib/db";
import type { MaimaiRegions, MaimaiSong } from "../lib/maimai";
import { fetchMaimaiSongs, maimaiCoverUrl } from "../lib/maimai";
import { pickN, seededRng } from "../lib/rng";
import { useLocalStorageState } from "../lib/useLocalStorageState";

type SheetEntry = {
  id: string;
  title: string;
  artist: string;
  category: string;
  bpm: number | null;
  maxLevelValue: number | null;
  imageName: string | null;
  regions: MaimaiRegions;
  sheetVersions: string[];
  difficulties?: string[];
  status: "available" | "banned" | "picked";
};

type BanPickMode = {
  enabled: boolean;
  teamA: string;
  teamB: string;
  bansPerTeam: number;
  picksPerTeam: number;
};

type RegionFilter = "all" | "jp" | "intl" | "usa" | "cn";
type SheetVersionFilter = "all" | string;
const ITEMS_PER_PAGE = 12;
const REGION_KEYS = ["jp", "intl", "usa", "cn"] as const;
const DIFFICULTY_ORDER = ["basic", "advanced", "expert", "master", "remaster"] as const;
type RegionKey = (typeof REGION_KEYS)[number];

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function uniq<T>(arr: T[]) {
  return Array.from(new Set(arr));
}

function includesLoose(haystack: string, needle: string) {
  return haystack.toLowerCase().includes(needle.trim().toLowerCase());
}

function regionAvailable(value: string | boolean) {
  if (typeof value === "boolean") return value;
  const text = value.trim().toLowerCase();
  return text.length > 0 && text !== "false" && text !== "0";
}

function emptyRegions(): MaimaiRegions {
  return {
    jp: false,
    intl: false,
    usa: false,
    cn: false,
  };
}

function normalizeRegionValue(value: unknown) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value;
  return false;
}

function normalizeRegions(regions: unknown): MaimaiRegions {
  if (!regions || typeof regions !== "object") return emptyRegions();
  const source = regions as Partial<Record<RegionKey, unknown>>;
  return {
    jp: normalizeRegionValue(source.jp),
    intl: normalizeRegionValue(source.intl),
    usa: normalizeRegionValue(source.usa),
    cn: normalizeRegionValue(source.cn),
  };
}

function deriveRegionsFromSheets(
  sheets: Array<{ regions?: unknown }> | undefined,
): MaimaiRegions {
  if (!Array.isArray(sheets) || sheets.length === 0) return emptyRegions();

  const merged = emptyRegions();
  for (const key of REGION_KEYS) {
    const values = sheets.map((s) => normalizeRegions(s?.regions)[key]);
    if (values.some((v) => v === true)) {
      merged[key] = true;
      continue;
    }
    const firstText = values.find((v): v is string => typeof v === "string" && v.trim().length > 0);
    merged[key] = firstText ?? false;
  }
  return merged;
}

function getSongRegions(song: Pick<MaimaiSong, "regions" | "sheets">): MaimaiRegions {
  const normalized = normalizeRegions(song.regions);
  if (REGION_KEYS.some((key) => regionAvailable(normalized[key]))) {
    return normalized;
  }
  return deriveRegionsFromSheets(song.sheets);
}

function getSongSheetVersions(song: Pick<MaimaiSong, "sheets">): string[] {
  if (!Array.isArray(song.sheets)) return [];
  return uniq(
    song.sheets
      .map((s) => (typeof s.version === "string" ? s.version.trim() : ""))
      .filter((v) => v.length > 0),
  );
}

function getSongDifficulties(song: Pick<MaimaiSong, "sheets">): string[] {
  if (!Array.isArray(song.sheets)) return [];
  const present = new Set(song.sheets.map((s) => s.difficulty));
  return DIFFICULTY_ORDER.filter((d) => present.has(d));
}

function regionsEqual(a: MaimaiRegions, b: MaimaiRegions) {
  return REGION_KEYS.every((key) => a[key] === b[key]);
}

function stringArrayEqual(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

export default function SongsPage() {
  const [songs, setSongs] = useState<MaimaiSong[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "dx" | "std">("all");
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("all");
  const [sheetVersionFilter, setSheetVersionFilter] = useState<SheetVersionFilter>("all");

  const [minLevel, setMinLevel] = useState<number>(1);
  const [maxLevel, setMaxLevel] = useState<number>(15);

  const [, setSeed] = useLocalStorageState<string>("dmmc.sheet.seed", "DMMC");
  const [sheetSize, setSheetSize] = useLocalStorageState<number>(
    "dmmc.sheet.size",
    12,
  );
  const [sheet, setSheet] = useLocalStorageState<SheetEntry[]>(
    "dmmc.sheet.entries",
    [],
  );

  const [mode, setMode] = useLocalStorageState<BanPickMode>(
    "dmmc.sheet.banpick.mode",
    {
      enabled: false,
      teamA: "Team A",
      teamB: "Team B",
      bansPerTeam: 1,
      picksPerTeam: 3,
    },
  );

  const [turn, setTurn] = useLocalStorageState<number>("dmmc.sheet.turn", 0);

  const [fx, setFx] = useState<{ id: number; chars: string } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const syncSongs = useCallback(async () => {
    setSyncing(true);
    try {
      const nextSongs = await fetchMaimaiSongs();
      const updatedAt = Date.now();
      await db.songCache.put({
        id: "maimai-songs",
        songs: nextSongs,
        updatedAt,
      });
      setSongs(nextSongs);
      setLastSyncedAt(updatedAt);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to sync songs");
    } finally {
      setSyncing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const cached = await db.songCache.get("maimai-songs");
        if (cached?.songs?.length) {
          if (!cancelled) {
            setSongs(cached.songs);
            setLastSyncedAt(cached.updatedAt);
            setLoading(false);
          }
          return;
        }

        const s = await fetchMaimaiSongs();
        if (!cancelled) {
          setSongs(s);
          const updatedAt = Date.now();
          setLastSyncedAt(updatedAt);
          await db.songCache.put({
            id: "maimai-songs",
            songs: s,
            updatedAt,
          });
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to fetch songs");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    if (!songs) return [];
    return ["all", ...uniq(songs.map((s) => s.category)).sort((a, b) => a.localeCompare(b))];
  }, [songs]);

  const sheetVersions = useMemo(() => {
    if (!songs) return [];
    return uniq(songs.flatMap((s) => getSongSheetVersions(s))).sort((a, b) => a.localeCompare(b));
  }, [songs]);

  const filtered = useMemo(() => {
    if (!songs) return [];

    return songs.filter((s) => {
      const songRegions = getSongRegions(s);
      const sheetVersions = getSongSheetVersions(s);

      if (query.trim()) {
        const q = query.trim();
        if (!includesLoose(s.title, q) && !includesLoose(s.artist, q)) return false;
      }
      if (category !== "all" && s.category !== category) return false;
      if (typeFilter === "dx" && !s.hasDx) return false;
      if (typeFilter === "std" && !s.hasStd) return false;
      if (regionFilter !== "all" && !regionAvailable(songRegions[regionFilter])) return false;
      if (sheetVersionFilter !== "all") {
        if (typeFilter === "all") {
          if (!sheetVersions.includes(sheetVersionFilter)) return false;
        } else if (
          !s.sheets.some(
            (sh) =>
              typeof sh.version === "string" &&
              sh.version.trim() === sheetVersionFilter &&
              sh.type === typeFilter,
          )
        ) {
          return false;
        }
      }

      const lv = s.maxLevelValue;
      if (lv != null) {
        if (lv < minLevel || lv > maxLevel) return false;
      }

      return true;
    });
  }, [
    songs,
    query,
    category,
    typeFilter,
    regionFilter,
    sheetVersionFilter,
    minLevel,
    maxLevel,
  ]);

  const songById = useMemo(() => {
    const map = new Map<string, MaimaiSong>();
    for (const s of songs ?? []) map.set(s.id, s);
    return map;
  }, [songs]);

  useEffect(() => {
    if (!songs || songs.length === 0) return;

    setSheet((prev) => {
      let changed = false;
      const next = prev.map((entry) => {
        const song = songById.get(entry.id);

        const nextRegions =
          entry.regions && typeof entry.regions === "object"
            ? normalizeRegions(entry.regions)
            : song
              ? getSongRegions(song)
              : emptyRegions();

        const nextSheetVersions =
          Array.isArray(entry.sheetVersions) && entry.sheetVersions.length > 0
            ? uniq(
                entry.sheetVersions
                  .filter((v): v is string => typeof v === "string")
                  .map((v) => v.trim())
                  .filter((v) => v.length > 0),
              )
            : song
              ? getSongSheetVersions(song)
              : [];
        const nextDifficulties =
          Array.isArray(entry.difficulties) && entry.difficulties.length > 0
            ? uniq(
                entry.difficulties
                  .filter((v): v is string => typeof v === "string")
                  .map((v) => v.trim().toLowerCase())
                  .filter((v) => v.length > 0),
              )
            : song
              ? getSongDifficulties(song)
              : [];

        if (
          regionsEqual(entry.regions, nextRegions) &&
          stringArrayEqual(entry.sheetVersions, nextSheetVersions) &&
          stringArrayEqual(entry.difficulties ?? [], nextDifficulties)
        ) {
          return entry;
        }

        changed = true;
        return {
          ...entry,
          regions: nextRegions,
          sheetVersions: nextSheetVersions,
          difficulties: nextDifficulties,
        };
      });

      return changed ? next : prev;
    });
  }, [songs, songById, setSheet]);

  const visibleSheet = useMemo(() => {
    return sheet.filter((s) => {
      const sourceSong = songById.get(s.id);
      const entryRegions =
        s.regions && typeof s.regions === "object"
          ? normalizeRegions(s.regions)
          : sourceSong
            ? getSongRegions(sourceSong)
            : emptyRegions();
      const entrySheetVersions =
        Array.isArray(s.sheetVersions) && s.sheetVersions.length > 0
          ? s.sheetVersions
          : sourceSong
            ? getSongSheetVersions(sourceSong)
            : [];

      if (regionFilter !== "all" && !regionAvailable(entryRegions[regionFilter])) return false;
      if (sheetVersionFilter !== "all" && !entrySheetVersions.includes(sheetVersionFilter)) {
        return false;
      }
      return true;
    });
  }, [sheet, regionFilter, sheetVersionFilter, songById]);

  const libraryEntries = useMemo<SheetEntry[]>(() => {
    return filtered.map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      category: s.category,
      bpm: s.bpm,
      maxLevelValue: s.maxLevelValue,
      imageName: s.imageName,
      regions: getSongRegions(s),
      sheetVersions: getSongSheetVersions(s),
      difficulties: getSongDifficulties(s),
      status: "available",
    }));
  }, [filtered]);

  const displayedEntries = mode.enabled ? visibleSheet : libraryEntries;

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(displayedEntries.length / ITEMS_PER_PAGE)),
    [displayedEntries.length],
  );

  const currentPage = clamp(page, 1, totalPages);

  const pagedEntries = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    return displayedEntries.slice(start, end);
  }, [displayedEntries, currentPage]);

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [
    query,
    category,
    typeFilter,
    regionFilter,
    sheetVersionFilter,
    minLevel,
    maxLevel,
    mode.enabled,
  ]);

  const stats = useMemo(() => {
    const total = songs?.length ?? 0;
    const shown = filtered.length;
    return { total, shown };
  }, [songs, filtered.length]);

  const selectedSong = useMemo(() => {
    if (!selectedSongId) return null;
    return songById.get(selectedSongId) ?? null;
  }, [selectedSongId, songById]);

  const actionPlan = useMemo(() => {
    if (!mode.enabled) return [] as Array<"banA" | "banB" | "pickA" | "pickB">;

    const plan: Array<"banA" | "banB" | "pickA" | "pickB"> = [];

    for (let i = 0; i < mode.bansPerTeam; i += 1) {
      plan.push("banA");
      plan.push("banB");
    }
    for (let i = 0; i < mode.picksPerTeam; i += 1) {
      plan.push("pickA");
      plan.push("pickB");
    }

    return plan;
  }, [mode]);

  const currentStep = actionPlan[turn] ?? null;

  const isDone = useMemo(() => {
    if (!mode.enabled) return false;
    return turn >= actionPlan.length;
  }, [mode.enabled, turn, actionPlan.length]);

  const promptText = useMemo(() => {
    if (!mode.enabled) return "Tap songs to preview from the full library.";
    if (isDone) return "Draft complete. Good luck and play clean.";

    switch (currentStep) {
      case "banA":
        return `${mode.teamA} — BAN a song`;
      case "banB":
        return `${mode.teamB} — BAN a song`;
      case "pickA":
        return `${mode.teamA} — PICK a song`;
      case "pickB":
        return `${mode.teamB} — PICK a song`;
      default:
        return "";
    }
  }, [mode, isDone, currentStep]);

  const picked = sheet.filter((x) => x.status === "picked");
  const banned = sheet.filter((x) => x.status === "banned");

  const selectedEntry = useMemo(() => {
    if (!selectedSongId) return null;
    return sheet.find((x) => x.id === selectedSongId) ?? null;
  }, [selectedSongId, sheet]);

  const modalActionLabel = useMemo(() => {
    if (!mode.enabled) return "Search Song";
    if (isDone) return null;
    if (!currentStep) return null;

    if (currentStep === "banA") return `${mode.teamA} — BAN`;
    if (currentStep === "banB") return `${mode.teamB} — BAN`;
    if (currentStep === "pickA") return `${mode.teamA} — PICK`;
    if (currentStep === "pickB") return `${mode.teamB} — PICK`;
    return null;
  }, [mode, isDone, currentStep]);

  const modalActionDisabled = useMemo(() => {
    if (!mode.enabled) return !selectedSong;
    if (!selectedEntry) return true;
    return selectedEntry.status !== "available";
  }, [mode.enabled, selectedEntry, selectedSong]);

  function generateSheet() {
    if (!songs) return;

    const nextSeed =
      "DMMC-" +
      Math.random().toString(16).slice(2) +
      "-" +
      Date.now().toString(16);
    setSeed(nextSeed);

    const charset =
      "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789★☆";
    let burst = "";
    for (let i = 0; i < 36; i += 1) {
      burst += charset[Math.floor(Math.random() * charset.length)];
    }
    setFx({ id: Date.now(), chars: burst });
    window.setTimeout(() => setFx(null), 900);

    const rng = seededRng(nextSeed + `|${query}|${category}|${typeFilter}|${minLevel}-${maxLevel}`);

    const pool = filtered.map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      category: s.category,
      bpm: s.bpm,
      maxLevelValue: s.maxLevelValue,
      imageName: s.imageName,
      regions: getSongRegions(s),
      sheetVersions: getSongSheetVersions(s),
      difficulties: getSongDifficulties(s),
      status: "available" as const,
    }));

    const chosen = pickN(pool, clamp(Number(sheetSize) || 12, 4, 40), rng);

    setSheet(chosen);
    setTurn(0);
  }

  function resetDraft() {
    setSheet([]);
    setSelectedSongId(null);
    setTurn(0);
  }

  function clickEntry(id: string) {
    setSelectedSongId(id);
  }

  function performModalAction() {
    if (!selectedSongId) return;
    if (!mode.enabled) {
      const song = songById.get(selectedSongId);
      if (!song) return;
      const searchQuery = encodeURIComponent(`${song.title} ${song.artist} maimai`);
      window.open(
        `https://www.youtube.com/results?search_query=${searchQuery}`,
        "_blank",
        "noopener,noreferrer",
      );
      return;
    }
    if (isDone) return;

    const step = currentStep;
    if (!step) return;

    setSheet((prev) => {
      const entry = prev.find((x) => x.id === selectedSongId);
      if (!entry) return prev;
      if (entry.status !== "available") return prev;

      const nextStatus = step.startsWith("ban") ? "banned" : "picked";
      return prev.map((x) =>
        x.id === selectedSongId ? { ...x, status: nextStatus } : x,
      );
    });

    setTurn((t) => t + 1);
    setSelectedSongId(null);
  }

  return (
    <EditionPage>
      <SongDetailModal
        open={!!selectedSong}
        song={selectedSong}
        onClose={() => setSelectedSongId(null)}
        actionLabel={modalActionLabel}
        onAction={modalActionLabel ? performModalAction : null}
        actionDisabled={modalActionDisabled}
      />

      {fx ? (
        <div
          key={fx.id}
          className="pointer-events-none fixed inset-0 z-50 grid place-items-center"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(149,52,61,0.18),transparent_60%)] opacity-80 animate-[pulse_0.6s_ease-in-out_1]" />
          <div className="max-w-4xl px-6 text-center font-mono text-sm font-black tracking-widest text-white/80 [text-shadow:0_0_14px_rgba(45,98,77,0.35)] animate-[floaty_0.8s_ease-in-out_1]">
            {fx.chars}
          </div>
        </div>
      ) : null}

      {/* Page Header */}
      <EditionTitle description="Filter the maimai catalog, generate a random sheet, or run a ban/pick draft.">Song library</EditionTitle>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
        {/* Filter + Song Grid */}
        <section className="edition-work">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="text-xs font-bold tracking-widest text-pine/60">FILTERS</div>
              <div className="mt-1 text-sm font-semibold text-pine/70">
                Showing {stats.shown} / {stats.total}
              </div>
            </div>
            <div className="text-xs font-semibold text-pine/50">
              {loading ? "Fetching songs…" : error ? "Fetch failed" : "Ready"}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-bold tracking-widest text-pine/60">SEARCH</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="title / artist"
                className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine placeholder:text-pine/30 outline-none ring-1 ring-transparent focus:ring-berry/30"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold tracking-widest text-pine/60">CATEGORY</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-bold tracking-widest text-pine/60">CHART TYPE</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
              >
                <option value="all">All</option>
                <option value="dx">DX only</option>
                <option value="std">STD only</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-bold tracking-widest text-pine/60">REGION</span>
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as RegionFilter)}
                className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
              >
                <option value="all">All regions</option>
                <option value="jp">Japan</option>
                <option value="intl">International (Asia/Australia)</option>
                <option value="usa">USA</option>
                <option value="cn">China</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-bold tracking-widest text-pine/60">SHEET VERSION</span>
              <select
                value={sheetVersionFilter}
                onChange={(e) => setSheetVersionFilter(e.target.value as SheetVersionFilter)}
                className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
              >
                <option value="all">All versions</option>
                {sheetVersions.map((v, index) => (
                  <option key={index} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold tracking-widest text-pine/60">MIN LV</span>
                <input
                  type="number"
                  value={minLevel}
                  onChange={(e) => setMinLevel(Number(e.target.value || 1))}
                  min={1}
                  max={15}
                  className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold tracking-widest text-pine/60">MAX LV</span>
                <input
                  type="number"
                  value={maxLevel}
                  onChange={(e) => setMaxLevel(Number(e.target.value || 15))}
                  min={1}
                  max={15}
                  className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
                />
              </label>
            </div>
          </div>

          {mode.enabled ? (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <label className="block">
                  <span className="text-xs font-bold tracking-widest text-pine/60">SHEET SIZE</span>
                  <input
                    type="number"
                    value={sheetSize}
                    onChange={(e) => setSheetSize(Number(e.target.value || 12))}
                    min={4}
                    max={40}
                    className="mt-2 w-[120px] rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={generateSheet}
                  disabled={loading || !!error}
                  className="season-action cursor-pointer disabled:opacity-50"
                >
                  Generate Random Sheet
                </button>
                <button
                  type="button"
                  onClick={resetDraft}
                  className="rounded-full cursor-pointer border border-pine/20 bg-pine/5 px-6 py-3 text-sm font-semibold text-pine/70 hover:bg-berry/10 hover:text-pine"
                >
                  Reset Sheet
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-bold tracking-widest text-pine/60">SHEET</div>
              {displayedEntries.length > 0 ? (
                <div className="text-xs font-semibold text-pine/55">
                  Page {currentPage} / {totalPages}
                </div>
              ) : null}
            </div>
            <p className="mt-2 text-sm font-semibold text-pine/70">{promptText}</p>

            <div className="song-register">
              {displayedEntries.length === 0 ? (
                <div className="py-5 text-sm text-pine/75">
                  {mode.enabled
                    ? sheet.length === 0
                      ? "Generate a sheet to begin."
                      : "No songs match the selected region/version filter."
                    : "No songs match the selected filters."}
                </div>
              ) : (
                pagedEntries.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => clickEntry(x.id)}
                    className={
                      "relative transition-colors " +
                      (x.status === "picked"
                        ? "border-emerald-400/25 bg-emerald-50 ring-emerald-300/15"
                        : x.status === "banned"
                          ? "border-red-400/25 bg-red-50 ring-red-300/15"
                          : "bg-transparent")
                    }
                  >
                    <div className="flex items-start gap-3 cursor-pointer">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-pine/10 bg-pine/5 ring-1 ring-pine/5">
                        {maimaiCoverUrl(x.imageName) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={maimaiCoverUrl(x.imageName) ?? ""}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center text-[10px] font-black tracking-widest text-pine/40">
                            DMMC
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgba(47,36,97,0.06)]" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-pine">
                              {x.title}
                            </div>
                            <div className="mt-1 truncate text-xs font-semibold text-pine/60">
                              {x.artist}
                            </div>
                          </div>
                          <div className="shrink-0 text-xs font-bold text-pine/55">
                            {x.maxLevelValue != null ? `MAX ${x.maxLevelValue}` : ""}
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-pine/55">
                          <span className="rounded-full bg-pine/5 px-3 py-1 ring-1 ring-pine/10">
                            {x.category}
                          </span>
                          {x.bpm != null ? (
                            <span className="rounded-full bg-pine/5 px-3 py-1 ring-1 ring-pine/10">
                              {x.bpm} BPM
                            </span>
                          ) : null}
                          {(Array.isArray(x.difficulties) ? x.difficulties : []).map((difficulty) => (
                            <DifficultyChip
                              key={`${x.id}-${difficulty}`}
                              difficulty={difficulty}
                              className="px-2 py-0.5 text-[9px]"
                            />
                          ))}
                          {x.status !== "available" ? (
                            <span className="rounded-full bg-pine/5 px-3 py-1 ring-1 ring-pine/10">
                              {x.status.toUpperCase()}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            {displayedEntries.length > 0 ? (
              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPage((p) => clamp(p - 1, 1, totalPages))}
                  disabled={currentPage <= 1}
                  className="rounded-full border border-pine/20 bg-pine/5 px-4 py-2 text-xs font-semibold text-pine/70 hover:bg-berry/10 hover:text-pine disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <div className="text-xs font-semibold text-pine/55">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(currentPage * ITEMS_PER_PAGE, displayedEntries.length)} of {displayedEntries.length}
                </div>
                <button
                  type="button"
                  onClick={() => setPage((p) => clamp(p + 1, 1, totalPages))}
                  disabled={currentPage >= totalPages}
                  className="rounded-full border border-pine/20 bg-pine/5 px-4 py-2 text-xs font-semibold text-pine/70 hover:bg-berry/10 hover:text-pine disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            ) : null}
          </div>
        </section>

        {/* Right Sidebar */}
        <div className="space-y-4">
          {/* Ban / Pick Mode */}
          <section className="edition-work">
            <div className="text-xs font-bold tracking-widest text-pine/60">BAN / PICK MODE</div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-pine/80">
                Draft Control
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode((m) => ({ ...m, enabled: !m.enabled }));
                  setTurn(0);
                  setSheet((prev) => prev.map((x) => ({ ...x, status: "available" })));
                }}
                className={
                  "rounded-full px-4 py-2 text-sm font-semibold ring-1 transition " +
                  (mode.enabled
                    ? "bg-berry/15 text-pine ring-berry/25"
                    : "bg-pine/5 text-pine/65 ring-pine/10 hover:bg-berry/10 hover:text-pine")
                }
              >
                {mode.enabled ? "Enabled" : "Disabled"}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3">
              <label className="block">
                <span className="text-xs font-bold tracking-widest text-pine/60">TEAM A</span>
                <input
                  value={mode.teamA}
                  onChange={(e) => setMode((m) => ({ ...m, teamA: e.target.value }))}
                  className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold tracking-widest text-pine/60">TEAM B</span>
                <input
                  value={mode.teamB}
                  onChange={(e) => setMode((m) => ({ ...m, teamB: e.target.value }))}
                  className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-bold tracking-widest text-pine/60">BANS / TEAM</span>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={mode.bansPerTeam}
                    onChange={(e) =>
                      setMode((m) => ({
                        ...m,
                        bansPerTeam: clamp(Number(e.target.value || 0), 0, 5),
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold tracking-widest text-pine/60">PICKS / TEAM</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={mode.picksPerTeam}
                    onChange={(e) =>
                      setMode((m) => ({
                        ...m,
                        picksPerTeam: clamp(Number(e.target.value || 0), 0, 10),
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-pine/20 bg-white/80 px-4 py-3 text-sm text-pine outline-none ring-1 ring-transparent focus:ring-berry/30"
                  />
                </label>
              </div>

              <div className="mt-1 rounded-2xl border border-pine/10 bg-white/60 p-4">
                <div className="text-xs font-bold tracking-widest text-pine/60">STATUS</div>
                <div className="mt-2 text-sm font-semibold text-pine/80">
                  Turn {Math.min(turn + 1, actionPlan.length)} / {actionPlan.length}
                </div>
                <div className="mt-1 text-xs font-semibold text-pine/55">
                  {mode.enabled ? (isDone ? "Completed" : "In Progress") : "Off"}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-red-400/20 bg-red-50 p-3">
                    <div className="text-xs font-bold tracking-widest text-red-500/70">BANNED</div>
                    <div className="mt-1 text-lg font-black text-red-600">{banned.length}</div>
                  </div>
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-50 p-3">
                    <div className="text-xs font-bold tracking-widest text-emerald-600/70">PICKED</div>
                    <div className="mt-1 text-lg font-black text-emerald-700">{picked.length}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTurn(0);
                      setSheet((prev) => prev.map((x) => ({ ...x, status: "available" })));
                    }}
                    className="rounded-full border border-pine/20 bg-pine/5 px-6 py-3 text-sm font-semibold text-pine/70 hover:bg-berry/10 hover:text-pine"
                  >
                    Reset Draft
                  </button>

                  <GlowButton
                    href="/tournament"
                    variant="pink"
                    className="w-full"
                    onClick={() => {
                      try {
                        const pickedIds = sheet.filter((x) => x.status === "picked").map((x) => x.id);
                        window.localStorage.setItem(
                          "dmmc.tournament.importSongs",
                          JSON.stringify({ ids: pickedIds, at: Date.now() }),
                        );
                      } catch {
                        // ignore
                      }
                    }}
                  >
                    Go to Tournament Bracket
                  </GlowButton>
                </div>
              </div>
            </div>
          </section>

          {/* Data Source */}
          <section className="edition-work">
            <div className="text-xs font-bold tracking-widest text-pine/60">DATA SOURCE</div>
            <p className="mt-2 text-sm leading-6 text-pine/70">
              Songs are cached in IndexedDB for faster load. Use sync to refresh from the community dataset.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={syncSongs}
                disabled={syncing}
                className="inline-flex items-center justify-center rounded-full border border-pine/20 bg-pine/5 px-4 py-2 text-sm font-semibold text-pine/70 hover:bg-berry/10 hover:text-pine disabled:cursor-not-allowed disabled:opacity-50"
              >
                {syncing ? "Syncing..." : "Sync"}
              </button>
              <span className="text-xs text-pine/55">
                {lastSyncedAt
                  ? `Last sync: ${new Date(lastSyncedAt).toLocaleString()}`
                  : "No sync history yet"}
              </span>
            </div>
            <a
              className="mt-3 inline-flex items-center justify-center rounded-full border border-pine/20 bg-pine/5 px-4 py-2 text-sm font-semibold text-pine/70 hover:bg-berry/10 hover:text-pine"
              href="https://arcade-songs.zetaraku.dev/maimai/"
              target="_blank"
              rel="noreferrer"
            >
              Thanks zetaraku.dev
            </a>
          </section>
        </div>
      </div>
    </EditionPage>
  );
}
