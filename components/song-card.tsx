"use client";

import { useState } from "react";
import {
  Heart,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  ListPlus,
  Music,
  Clock,
  Sparkles,
  Check,
  Info,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TrackDetailDialog } from "@/components/track-detail-dialog";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "@/hooks/use-toast";
import { SongDTO, PlaylistDTO } from "@/lib/types";
import { cn, energyToLabel, formatDuration, tempoToLabel } from "@/lib/utils";

interface SongCardProps {
  song: SongDTO;
  isFavorite?: boolean;
  onFavoriteChange?: (songId: string, favorited: boolean) => void;
  playlists?: PlaylistDTO[];
  onAddedToPlaylist?: () => void;
}

export function SongCard({
  song,
  isFavorite = false,
  onFavoriteChange,
  playlists = [],
  onAddedToPlaylist,
}: SongCardProps) {
  const { user, token } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [feedbackState, setFeedbackState] = useState<"LIKE" | "DISLIKE" | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const authHeaders = (): HeadersInit => ({
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const handleFavoriteToggle = async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please log in to save favorites.",
        variant: "destructive",
      });
      return;
    }

    setFavLoading(true);
    try {
      if (isFavorite) {
        const res = await fetch(`/api/favorites/${song.id}`, {
          method: "DELETE",
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error("Failed to remove favorite");
        onFavoriteChange?.(song.id, false);
        toast({ title: "Removed from favorites", description: song.title });
      } else {
        const res = await fetch("/api/favorites", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ songId: song.id }),
        });
        if (!res.ok) throw new Error("Failed to add favorite");
        onFavoriteChange?.(song.id, true);
        toast({ title: "Added to favorites", description: song.title });
      }
    } catch {
      toast({
        title: "Action failed",
        description: "Could not update favorites.",
        variant: "destructive",
      });
    } finally {
      setFavLoading(false);
    }
  };

  const handleFeedback = async (feedbackType: "LIKE" | "DISLIKE") => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Log in to personalize future recommendations.",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ songId: song.id, feedbackType }),
      });
      if (!res.ok) throw new Error("Failed");
      setFeedbackState(feedbackType);
      toast({
        title: feedbackType === "LIKE" ? "Liked track" : "Feedback saved",
        description:
          feedbackType === "LIKE"
            ? `We'll surface more tracks like ${song.title}.`
            : `We'll avoid suggesting ${song.title} next time.`,
      });
    } catch {
      toast({
        title: "Error",
        description: "Could not submit feedback.",
        variant: "destructive",
      });
    }
  };

  const handleAddToPlaylist = async (playlistId: string, playlistName: string) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/songs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ songId: song.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Playlist update",
          description: data.error || "Could not add song.",
          variant: res.status === 409 ? "default" : "destructive",
        });
        return;
      }
      toast({
        title: "Added to playlist",
        description: `${song.title} added to "${playlistName}".`,
      });
      onAddedToPlaylist?.();
    } catch {
      toast({
        title: "Error",
        description: "Failed to add song to playlist.",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Card className="group flex flex-col overflow-hidden transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
        {/* Cover */}
        <button
          type="button"
          onClick={() => setDetailOpen(true)}
          className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-gradient-to-br from-primary/25 via-secondary to-accent text-left"
        >
          {song.coverImageUrl && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={song.coverImageUrl}
              alt={`${song.title} cover`}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Music className="h-12 w-12 text-primary/60" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            {song.confidence !== undefined && (
              <span className="flex items-center gap-1 rounded-full bg-primary/90 px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow">
                <Sparkles className="h-3 w-3" />
                {Math.round(song.confidence * 100)}%
              </span>
            )}
            {song.releaseYear && (
              <span className="rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
                {song.releaseYear}
              </span>
            )}
          </div>

          {song.explicit && (
            <span className="absolute right-3 top-3 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              E
            </span>
          )}

          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold leading-tight">{song.title}</h3>
              <p className="truncate text-xs text-white/80">{song.artist}</p>
            </div>
            <span className="flex shrink-0 items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-xs">
              <Clock className="h-3 w-3" />
              {formatDuration(song.durationSeconds)}
            </span>
          </div>
        </button>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-3 p-4">
          {song.reason && (
            <p className="rounded-md bg-primary/10 px-3 py-2 text-xs leading-relaxed text-foreground">
              {song.reason}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">{song.album || "Single"}</span>
            <span className="shrink-0 font-medium text-foreground/80">Pop {song.popularity}</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {song.genres.slice(0, 2).map((genre) => (
              <Badge key={genre} variant="accent" className="capitalize">
                {genre}
              </Badge>
            ))}
            {song.moods.slice(0, 2).map((mood) => (
              <Badge key={mood} variant="secondary" className="capitalize">
                {mood}
              </Badge>
            ))}
            {song.languages.slice(0, 1).map((lang) => (
              <Badge key={lang} variant="outline">
                {lang}
              </Badge>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{energyToLabel(song.energy)}</span>
            <span>{tempoToLabel(song.tempo)}</span>
          </div>

          {/* Actions */}
          <div className="mt-auto flex items-center justify-between gap-1 border-t pt-3">
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className={cn("h-8 w-8", isFavorite && "text-red-500 hover:text-red-600")}
                onClick={handleFavoriteToggle}
                disabled={favLoading}
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                title={isFavorite ? "Remove from favorites" : "Add to favorites"}
              >
                <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className={cn("h-8 w-8", feedbackState === "LIKE" && "text-primary")}
                onClick={() => handleFeedback("LIKE")}
                aria-label="Like recommendation"
                title="Like"
              >
                <ThumbsUp className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className={cn("h-8 w-8", feedbackState === "DISLIKE" && "text-destructive")}
                onClick={() => handleFeedback("DISLIKE")}
                aria-label="Dislike recommendation"
                title="Not for me"
              >
                <ThumbsDown className="h-4 w-4" />
              </Button>

              {user && playlists.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Add to playlist"
                      title="Add to playlist"
                    >
                      <ListPlus className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {playlists.map((pl) => {
                      const alreadyIn = pl.songs?.some((ps) => ps.songId === song.id);
                      return (
                        <DropdownMenuItem
                          key={pl.id}
                          onClick={() => handleAddToPlaylist(pl.id, pl.name)}
                          className="cursor-pointer justify-between"
                        >
                          <span className="max-w-40 truncate">{pl.name}</span>
                          {alreadyIn && <Check className="h-3.5 w-3.5 text-primary" />}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setDetailOpen(true)}
                aria-label="Track details"
                title="Track details"
              >
                <Info className="h-4 w-4" />
              </Button>
            </div>

            {song.externalUrl && (
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
                <a href={song.externalUrl} target="_blank" rel="noopener noreferrer">
                  Listen
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>
            )}
          </div>
        </div>
      </Card>

      <TrackDetailDialog song={song} open={detailOpen} onOpenChange={setDetailOpen} />
    </>
  );
}
