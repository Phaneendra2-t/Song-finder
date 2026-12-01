"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search as SearchIcon, RotateCcw, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SongCard } from "@/components/song-card";
import { useLibrary } from "@/hooks/use-library";
import { SongDTO } from "@/lib/types";
import { ALL_GENRES, ALL_LANGUAGES, ALL_MOODS } from "@/lib/catalog";

const ENERGIES = ["LOW", "MEDIUM", "HIGH", "VERY_HIGH"];
const TEMPOS = ["VERY_SLOW", "SLOW", "MODERATE", "FAST", "VERY_FAST"];

function SearchCatalogContent() {
  const searchParams = useSearchParams();
  const { favoriteIds, playlists, refresh, handleFavoriteChange } = useLibrary();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [genres, setGenres] = useState(searchParams.get("genres") || "");
  const [moods, setMoods] = useState(searchParams.get("moods") || "");
  const [languages, setLanguages] = useState(searchParams.get("languages") || "");
  const [energy, setEnergy] = useState(searchParams.get("energy") || "");
  const [tempo, setTempo] = useState(searchParams.get("tempo") || "");
  const [eraValue, setEraValue] = useState(() => {
    const dec = searchParams.get("releaseDecade");
    if (dec) return `decade:${dec}`;
    const maxY = searchParams.get("maxYear");
    if (maxY) return `maxYear:${maxY}`;
    return "";
  });
  const [explicitFilter, setExplicitFilter] = useState("");
  const [sortBy, setSortBy] = useState("popularity");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [songs, setSongs] = useState<SongDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchSongs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (genres) params.set("genres", genres);
      if (moods) params.set("moods", moods);
      if (languages) params.set("languages", languages);
      if (energy) params.set("energy", energy);
      if (tempo) params.set("tempo", tempo);
      if (explicitFilter) params.set("explicit", explicitFilter);

      if (eraValue.startsWith("decade:")) {
        params.set("releaseDecade", eraValue.replace("decade:", ""));
      } else if (eraValue.startsWith("maxYear:")) {
        params.set("maxYear", eraValue.replace("maxYear:", ""));
      }

      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      params.set("page", page.toString());
      params.set("limit", "12");

      const res = await fetch(`/api/songs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setSongs(data.songs || []);
        setTotal(data.pagination?.total || 0);
        setPages(data.pagination?.pages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [q, genres, moods, languages, energy, tempo, eraValue, explicitFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSongs();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchSongs]);

  const resetFilters = () => {
    setQ("");
    setGenres("");
    setMoods("");
    setLanguages("");
    setEnergy("");
    setTempo("");
    setEraValue("");
    setExplicitFilter("");
    setSortBy("popularity");
    setSortOrder("desc");
    setPage(1);
  };

  const activeChips: { label: string; clear: () => void }[] = [];
  if (genres) activeChips.push({ label: `Genre: ${genres}`, clear: () => { setGenres(""); setPage(1); } });
  if (moods) activeChips.push({ label: `Mood: ${moods}`, clear: () => { setMoods(""); setPage(1); } });
  if (languages) activeChips.push({ label: `Language: ${languages}`, clear: () => { setLanguages(""); setPage(1); } });
  if (energy) activeChips.push({ label: `Energy: ${energy}`, clear: () => { setEnergy(""); setPage(1); } });
  if (tempo) activeChips.push({ label: `Tempo: ${tempo}`, clear: () => { setTempo(""); setPage(1); } });
  if (eraValue) activeChips.push({ label: `Era: ${eraValue.replace("decade:", "").replace("maxYear:", "<=")}`, clear: () => { setEraValue(""); setPage(1); } });
  if (explicitFilter) activeChips.push({ label: explicitFilter === "false" ? "Clean Only" : "Explicit", clear: () => { setExplicitFilter(""); setPage(1); } });

  return (
    <div className="container mx-auto space-y-8 px-4 py-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Search Full Catalog</h1>
        <p className="text-sm text-muted-foreground">
          Browse {total} matching tracks across every era (1950s classics to 2025 hits), genre, mood, and language.
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search by song title, artist, or album..."
              className="pl-9"
            />
          </div>
          <Button variant="outline" onClick={resetFilters} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Reset All
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          <select
            value={genres}
            onChange={(e) => {
              setGenres(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm capitalize"
            aria-label="Filter by genre"
          >
            <option value="">All Genres</option>
            {ALL_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            value={moods}
            onChange={(e) => {
              setMoods(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm capitalize"
            aria-label="Filter by mood"
          >
            <option value="">All Moods</option>
            {ALL_MOODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={languages}
            onChange={(e) => {
              setLanguages(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
            aria-label="Filter by language"
          >
            <option value="">All Languages</option>
            {ALL_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={eraValue}
            onChange={(e) => {
              setEraValue(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
            aria-label="Filter by era"
          >
            <option value="">All Eras</option>
            <option value="decade:2020">2020s (New)</option>
            <option value="decade:2010">2010s</option>
            <option value="decade:2000">2000s</option>
            <option value="decade:1990">1990s</option>
            <option value="decade:1980">1980s</option>
            <option value="decade:1970">1970s</option>
            <option value="decade:1960">1960s</option>
            <option value="maxYear:1979">Oldies (&lt;1980)</option>
            <option value="maxYear:1989">Classics (&lt;1990)</option>
          </select>

          <select
            value={energy}
            onChange={(e) => {
              setEnergy(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
            aria-label="Filter by energy"
          >
            <option value="">Any Energy</option>
            {ENERGIES.map((en) => (
              <option key={en} value={en}>
                {en.replace("_", " ")}
              </option>
            ))}
          </select>

          <select
            value={tempo}
            onChange={(e) => {
              setTempo(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
            aria-label="Filter by tempo"
          >
            <option value="">Any Tempo</option>
            {TEMPOS.map((t) => (
              <option key={t} value={t}>
                {t.replace("_", " ")}
              </option>
            ))}
          </select>

          <select
            value={explicitFilter}
            onChange={(e) => {
              setExplicitFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
            aria-label="Filter explicit"
          >
            <option value="">Clean &amp; Explicit</option>
            <option value="false">Clean Only</option>
            <option value="true">Explicit Only</option>
          </select>

          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split(":");
              setSortBy(sb);
              setSortOrder(so);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
            aria-label="Sort songs"
          >
            <option value="popularity:desc">Most Popular</option>
            <option value="releaseYear:desc">Newest First</option>
            <option value="releaseYear:asc">Oldest First</option>
            <option value="duration:asc">Shortest First</option>
            <option value="duration:desc">Longest First</option>
          </select>
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeChips.map((chip) => (
              <Badge key={chip.label} variant="accent" className="gap-1.5 pr-1.5 capitalize">
                {chip.label}
                <button
                  type="button"
                  onClick={chip.clear}
                  className="cursor-pointer rounded-full p-0.5 hover:bg-primary/20"
                  aria-label={`Remove ${chip.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl border bg-muted" />
          ))}
        </div>
      ) : songs.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <p className="text-base font-medium">No songs match your filters</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing a filter or broadening your search term.
          </p>
          <Button variant="outline" className="mt-4" onClick={resetFilters}>
            Reset filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {songs.map((song) => (
              <SongCard
                key={song.id}
                song={song}
                isFavorite={favoriteIds.has(song.id)}
                onFavoriteChange={handleFavoriteChange}
                playlists={playlists}
                onAddedToPlaylist={refresh}
              />
            ))}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={page >= pages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8">
          <div className="h-64 animate-pulse rounded-xl border bg-muted" />
        </div>
      }
    >
      <SearchCatalogContent />
    </Suspense>
  );
}
