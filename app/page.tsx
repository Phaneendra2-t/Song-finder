"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Search,
  Loader2,
  Flame,
  SlidersHorizontal,
  ArrowRight,
  Disc3,
  Clock3,
  LayoutGrid,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SongCard } from "@/components/song-card";
import { useAuth } from "@/contexts/auth-context";
import { useLibrary } from "@/hooks/use-library";
import { SongDTO } from "@/lib/types";
import {
  ALL_GENRES,
  ALL_LANGUAGES,
  ERA_OPTIONS,
  EraOption,
  GENRE_CATEGORIES,
} from "@/lib/catalog";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "New 2024 pop and dance hits",
  "Golden oldies 60s and 70s classics",
  "80s and 90s retro rock anthems",
  "Romantic Bollywood songs (old & new)",
  "High energy workout hip-hop and metal",
  "Calm classical, jazz & lo-fi for studying",
  "Upbeat K-Pop, J-Pop & Afrobeats party",
  "Chill Punjabi and indie road trip vibes",
];

const ENERGIES = ["LOW", "MEDIUM", "HIGH", "VERY_HIGH"] as const;

export default function DiscoverPage() {
  const { token } = useAuth();
  const { favoriteIds, playlists, refresh, handleFavoriteChange } = useLibrary();

  const [prompt, setPrompt] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [selectedEnergy, setSelectedEnergy] = useState("");
  const [selectedDecade, setSelectedDecade] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [isSearching, setIsSearching] = useState(false);
  const [clarifyingQuestion, setClarifyingQuestion] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<SongDTO[]>([]);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const [catalogTotal, setCatalogTotal] = useState<number>(0);
  const [newHits, setNewHits] = useState<SongDTO[]>([]);
  const [classics, setClassics] = useState<SongDTO[]>([]);
  const [activeEra, setActiveEra] = useState<EraOption>(ERA_OPTIONS[0]);
  const [eraSongs, setEraSongs] = useState<SongDTO[]>([]);
  const [eraLoading, setEraLoading] = useState(true);

  const [activeGenreId, setActiveGenreId] = useState<string>("pop");
  const [genreSongs, setGenreSongs] = useState<SongDTO[]>([]);
  const [genreLoading, setGenreLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadInitialSections() {
      try {
        const [allRes, newRes, oldRes] = await Promise.all([
          fetch("/api/songs?sortBy=popularity&limit=8"),
          fetch("/api/songs?minYear=2020&sortBy=popularity&limit=8"),
          fetch("/api/songs?maxYear=1989&sortBy=popularity&limit=8"),
        ]);

        if (allRes.ok && active) {
          const allData = await allRes.json();
          setCatalogTotal(allData.pagination?.total || 0);
          setEraSongs(allData.songs || []);
        }
        if (newRes.ok && active) {
          const newData = await newRes.json();
          setNewHits(newData.songs || []);
        }
        if (oldRes.ok && active) {
          const oldData = await oldRes.json();
          setClassics(oldData.songs || []);
        }
      } finally {
        if (active) setEraLoading(false);
      }
    }
    loadInitialSections();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadGenreSpotlight() {
      setGenreLoading(true);
      try {
        const res = await fetch(
          `/api/songs?genres=${encodeURIComponent(activeGenreId)}&sortBy=popularity&limit=8`
        );
        if (res.ok && active) {
          const data = await res.json();
          setGenreSongs(data.songs || []);
        }
      } finally {
        if (active) setGenreLoading(false);
      }
    }
    loadGenreSpotlight();
    return () => {
      active = false;
    };
  }, [activeGenreId]);

  const handleSelectEra = async (era: EraOption) => {
    setActiveEra(era);
    setEraLoading(true);
    try {
      const params = new URLSearchParams({ sortBy: "popularity", limit: "8" });
      if (era.paramType === "decade") params.set("releaseDecade", era.value);
      if (era.paramType === "maxYear") params.set("maxYear", era.value);
      const res = await fetch(`/api/songs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setEraSongs(data.songs || []);
      }
    } finally {
      setEraLoading(false);
    }
  };

  const runRecommend = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      toast({
        title: "Enter a mood or prompt",
        description: "Describe what kind of music you want to hear.",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    setClarifyingQuestion(null);
    setLastPrompt(trimmed);

    try {
      const filters: Record<string, unknown> = {};
      if (selectedGenre) filters.genres = [selectedGenre];
      if (selectedLanguage) filters.languages = [selectedLanguage];
      if (selectedEnergy) filters.energy = selectedEnergy;
      if (selectedDecade) filters.releaseDecade = parseInt(selectedDecade, 10);

      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prompt: trimmed,
          filters: Object.keys(filters).length > 0 ? filters : undefined,
          limit: 12,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Recommendation failed");
      }

      if (data.clarifyingQuestion) {
        setClarifyingQuestion(data.clarifyingQuestion);
        setRecommendations([]);
      } else {
        setRecommendations(data.songs || []);
      }
    } catch (error) {
      toast({
        title: "Could not get recommendations",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runRecommend(prompt);
  };

  const activeGenreMeta = GENRE_CATEGORIES.find((g) => g.id === activeGenreId);

  return (
    <div className="container mx-auto space-y-14 px-4 py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/15 via-card to-background p-6 md:p-10">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant="accent" className="gap-1.5 px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              AI Music Discovery
            </Badge>
            {catalogTotal > 0 && (
              <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs">
                <Disc3 className="h-3.5 w-3.5 text-primary" />
                {catalogTotal} Tracks · All Eras &amp; {GENRE_CATEGORIES.length} Genres
              </Badge>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Find the exact song for your{" "}
            <span className="text-primary">mood &amp; moment</span>
          </h1>

          <p className="text-sm text-muted-foreground sm:text-base">
            From 1950s golden oldies and 80s/90s classics to 2024–2025 chart-toppers across every
            genre and language.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., 80s rock classics, new 2024 pop hits, calm lo-fi..."
                className="h-12 pl-10 text-base"
              />
            </div>
            <Button type="submit" size="lg" className="h-12 gap-2 px-6" disabled={isSearching}>
              {isSearching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Finding...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Discover
                </>
              )}
            </Button>
          </form>

          {/* Optional filters toggle */}
          <div className="flex flex-col items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs text-muted-foreground"
              onClick={() => setShowFilters((v) => !v)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showFilters ? "Hide optional filters" : "Add genre / language / energy / decade filters"}
            </Button>

            {showFilters && (
              <div className="grid w-full grid-cols-1 gap-3 rounded-xl border bg-background/80 p-4 text-left sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Genre</label>
                  <select
                    value={selectedGenre}
                    onChange={(e) => setSelectedGenre(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm capitalize"
                  >
                    <option value="">Any genre</option>
                    {ALL_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Language</label>
                  <select
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                  >
                    <option value="">Any language</option>
                    {ALL_LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Energy</label>
                  <select
                    value={selectedEnergy}
                    onChange={(e) => setSelectedEnergy(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                  >
                    <option value="">Any energy</option>
                    {ENERGIES.map((en) => (
                      <option key={en} value={en}>
                        {en.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Decade</label>
                  <select
                    value={selectedDecade}
                    onChange={(e) => setSelectedDecade(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                  >
                    <option value="">Any decade</option>
                    <option value="2020">2020s (New)</option>
                    <option value="2010">2010s</option>
                    <option value="2000">2000s</option>
                    <option value="1990">1990s</option>
                    <option value="1980">1980s</option>
                    <option value="1970">1970s</option>
                    <option value="1960">1960s</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setPrompt(q);
                  runRecommend(q);
                }}
                className="cursor-pointer rounded-full border bg-background/70 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Clarifying Question */}
      {clarifyingQuestion && (
        <section className="rounded-xl border border-primary/40 bg-primary/10 p-5">
          <p className="text-sm font-medium text-foreground">
            Need a bit more detail: <span className="font-semibold">{clarifyingQuestion}</span>
          </p>
        </section>
      )}

      {/* Recommendations */}
      {lastPrompt && !isSearching && recommendations.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Recommended for you</h2>
              <p className="text-sm text-muted-foreground">
                Showing {recommendations.length} matches for &ldquo;{lastPrompt}&rdquo;
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {recommendations.map((song) => (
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
        </section>
      )}

      {/* Browse by Genre Category */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Browse All Genres</h2>
              <p className="text-sm text-muted-foreground">
                Pick any category to preview top tracks right here or explore the full catalog.
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild className="shrink-0 gap-1">
            <Link href={`/search?genres=${encodeURIComponent(activeGenreId)}`}>
              View all {activeGenreMeta?.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {GENRE_CATEGORIES.map((cat) => {
            const isActive = cat.id === activeGenreId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveGenreId(cat.id)}
                className={cn(
                  "cursor-pointer rounded-xl border bg-gradient-to-br p-3.5 text-left transition-all hover:scale-[1.01]",
                  cat.gradient,
                  isActive
                    ? "border-primary ring-2 ring-primary/40 shadow-md"
                    : "border-border/80 hover:border-primary/40"
                )}
              >
                <p className="font-semibold text-sm">{cat.label}</p>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                  {cat.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {genreLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border bg-muted" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {genreSongs.map((song) => (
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
        )}
      </section>

      {/* Browse by Era (Old to New) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clock3 className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Explore by Era — Old &amp; New</h2>
              <p className="text-sm text-muted-foreground">
                Switch between 1950s–70s classics, 80s/90s retro, 2000s, and 2020s new releases.
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild className="gap-1">
            <Link
              href={
                activeEra.paramType === "decade"
                  ? `/search?releaseDecade=${activeEra.value}`
                  : activeEra.paramType === "maxYear"
                  ? `/search?maxYear=${activeEra.value}`
                  : "/search"
              }
            >
              Browse {activeEra.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {ERA_OPTIONS.map((era) => (
            <Button
              key={era.id}
              type="button"
              size="sm"
              variant={activeEra.id === era.id ? "default" : "outline"}
              onClick={() => handleSelectEra(era)}
            >
              {era.label}
            </Button>
          ))}
        </div>

        {eraLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border bg-muted" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {eraSongs.map((song) => (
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
        )}
      </section>

      {/* New & Trending Hits (2020s) */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">New &amp; Trending Hits</h2>
          </div>
          <Button variant="ghost" size="sm" asChild className="gap-1">
            <Link href="/search?releaseDecade=2020">
              All 2020s hits
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {newHits.map((song) => (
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
      </section>

      {/* Timeless Classics (< 1990) */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">Timeless Classics &amp; Oldies</h2>
          </div>
          <Button variant="ghost" size="sm" asChild className="gap-1">
            <Link href="/search?maxYear=1989">
              All classics
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {classics.map((song) => (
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
      </section>
    </div>
  );
}
