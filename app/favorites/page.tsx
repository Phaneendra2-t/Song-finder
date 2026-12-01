"use client";

import Link from "next/link";
import { Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SongCard } from "@/components/song-card";
import { useAuth } from "@/contexts/auth-context";
import { useLibrary } from "@/hooks/use-library";

export default function FavoritesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { favoriteSongs, favoriteIds, playlists, loading, refresh, handleFavoriteChange } = useLibrary();

  if (authLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="h-40 animate-pulse rounded-xl border bg-muted" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center space-y-4">
          <Heart className="mx-auto h-10 w-10 text-primary" />
          <h1 className="text-2xl font-bold">Your Favorites</h1>
          <p className="text-sm text-muted-foreground">
            Log in to save songs you love and access them anywhere.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Button asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/register">Sign Up</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-8 px-4 py-8">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <Heart className="h-7 w-7 text-red-500 fill-red-500" />
            Favorites
          </h1>
          <p className="text-sm text-muted-foreground">
            {favoriteSongs.length} saved {favoriteSongs.length === 1 ? "track" : "tracks"}
          </p>
        </div>

        <Button variant="outline" asChild className="gap-2">
          <Link href="/">
            <Sparkles className="h-4 w-4" />
            Discover more
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl border bg-muted" />
          ))}
        </div>
      ) : favoriteSongs.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center space-y-3">
          <p className="text-base font-medium">No favorites yet</p>
          <p className="text-sm text-muted-foreground">
            Tap the heart icon on any song from Discover or Search to save it here.
          </p>
          <Button asChild>
            <Link href="/search">Browse Catalog</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favoriteSongs.map((song) => (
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
    </div>
  );
}
