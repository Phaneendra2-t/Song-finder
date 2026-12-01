"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ListMusic,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Music,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { useLibrary } from "@/hooks/use-library";
import { PlaylistDTO } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

export default function PlaylistsPage() {
  const { user, token, isLoading: authLoading } = useAuth();
  const { playlists, loading, refresh } = useLibrary();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const authHeaders = (): HeadersInit => ({
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ name: name.trim(), description: description.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create playlist");

      setName("");
      setDescription("");
      toast({ title: "Playlist created", description: `"${data.playlist.name}" is ready.` });
      await refresh();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Could not create playlist.",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePlaylist = async (playlist: PlaylistDTO) => {
    try {
      const res = await fetch(`/api/playlists/${playlist.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Playlist deleted", description: playlist.name });
      await refresh();
    } catch {
      toast({ title: "Error", description: "Could not delete playlist.", variant: "destructive" });
    }
  };

  const handleRemoveSong = async (playlistId: string, songId: string) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/songs?songId=${encodeURIComponent(songId)}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Removed song from playlist" });
      await refresh();
    } catch {
      toast({ title: "Error", description: "Could not remove song.", variant: "destructive" });
    }
  };

  const handleMoveSong = async (playlist: PlaylistDTO, index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= playlist.songs.length) return;

    const reordered = [...playlist.songs];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    try {
      const res = await fetch(`/api/playlists/${playlist.id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          songs: reordered.map((ps, pos) => ({ songId: ps.songId, position: pos })),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      await refresh();
    } catch {
      toast({ title: "Error", description: "Could not reorder playlist.", variant: "destructive" });
    }
  };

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
          <ListMusic className="mx-auto h-10 w-10 text-primary" />
          <h1 className="text-2xl font-bold">Your Playlists</h1>
          <p className="text-sm text-muted-foreground">
            Log in to create custom playlists and organize tracks.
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
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <ListMusic className="h-7 w-7 text-primary" />
          Playlists
        </h1>
        <p className="text-sm text-muted-foreground">
          Create mixes and add songs from Discover or Search using the playlist button on any card.
        </p>
      </div>

      {/* Create Playlist */}
      <Card>
        <CardHeader>
          <CardTitle>Create a New Playlist</CardTitle>
          <CardDescription>Give your mix a name and optional description.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Playlist name (e.g., Late Night Chill)"
              required
              className="sm:max-w-xs"
            />
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description..."
              className="flex-1"
            />
            <Button type="submit" disabled={creating} className="gap-2">
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Playlists List */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border bg-muted" />
          ))}
        </div>
      ) : playlists.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center space-y-2">
          <p className="text-base font-medium">No playlists yet</p>
          <p className="text-sm text-muted-foreground">Create your first playlist above!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {playlists.map((playlist) => (
            <Card key={playlist.id} className="flex flex-col">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>{playlist.name}</CardTitle>
                  {playlist.description && (
                    <CardDescription className="mt-1">{playlist.description}</CardDescription>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {playlist.songs.length} {playlist.songs.length === 1 ? "song" : "songs"}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeletePlaylist(playlist)}
                  className="text-destructive hover:text-destructive"
                  title="Delete playlist"
                  aria-label="Delete playlist"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="flex-1">
                {playlist.songs.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No songs yet.{" "}
                    <Link href="/search" className="text-primary hover:underline">
                      Browse songs
                    </Link>{" "}
                    to add tracks here.
                  </div>
                ) : (
                  <ul className="divide-y rounded-lg border">
                    {playlist.songs.map((item, idx) => (
                      <li key={item.songId} className="flex items-center justify-between gap-2 p-3 text-sm">
                        <div className="flex min-w-0 items-center gap-3">
                          <Music className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{item.song.title}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {item.song.artist} · {formatDuration(item.song.durationSeconds)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            disabled={idx === 0}
                            onClick={() => handleMoveSong(playlist, idx, -1)}
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            disabled={idx === playlist.songs.length - 1}
                            onClick={() => handleMoveSong(playlist, idx, 1)}
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          {item.song.externalUrl && (
                            <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                              <a
                                href={item.song.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Open track"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveSong(playlist.id, item.songId)}
                            aria-label="Remove song"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
