"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { PlaylistDTO, SongDTO } from "@/lib/types";

export function useLibrary() {
  const { user, token } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteSongs, setFavoriteSongs] = useState<SongDTO[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLibrary = useCallback(async () => {
    if (!user) {
      return { favSongs: [] as SongDTO[], plList: [] as PlaylistDTO[] };
    }

    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
    const [favRes, plRes] = await Promise.all([
      fetch("/api/favorites", { headers }),
      fetch("/api/playlists", { headers }),
    ]);

    const favSongs: SongDTO[] = favRes.ok ? (await favRes.json()).favorites || [] : [];
    const plList: PlaylistDTO[] = plRes.ok ? (await plRes.json()).playlists || [] : [];
    return { favSongs, plList };
  }, [user, token]);

  const refresh = useCallback(async () => {
    if (!user) {
      setFavoriteIds(new Set());
      setFavoriteSongs([]);
      setPlaylists([]);
      return;
    }

    setLoading(true);
    try {
      const { favSongs, plList } = await fetchLibrary();
      setFavoriteSongs(favSongs);
      setFavoriteIds(new Set(favSongs.map((s) => s.id)));
      setPlaylists(plList);
    } catch {
      // Ignore network errors during background sync
    } finally {
      setLoading(false);
    }
  }, [user, fetchLibrary]);

  useEffect(() => {
    let active = true;

    async function sync() {
      if (!user) {
        await Promise.resolve();
        if (active) {
          setFavoriteIds(new Set());
          setFavoriteSongs([]);
          setPlaylists([]);
        }
        return;
      }

      try {
        const { favSongs, plList } = await fetchLibrary();
        if (active) {
          setFavoriteSongs(favSongs);
          setFavoriteIds(new Set(favSongs.map((s) => s.id)));
          setPlaylists(plList);
        }
      } catch {
        // Ignore network errors during background sync
      }
    }

    sync();
    return () => {
      active = false;
    };
  }, [user, fetchLibrary]);

  const handleFavoriteChange = useCallback((songId: string, favorited: boolean) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (favorited) next.add(songId);
      else next.delete(songId);
      return next;
    });
    if (!favorited) {
      setFavoriteSongs((prev) => prev.filter((s) => s.id !== songId));
    }
  }, []);

  return {
    favoriteIds,
    favoriteSongs,
    playlists,
    loading,
    refresh,
    handleFavoriteChange,
  };
}
