"use client";

import { useState } from "react";
import { ExternalLink, Music, Clock, Calendar, Flame, Sparkles, PlayCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SongDTO } from "@/lib/types";
import { energyToLabel, formatDuration, formatYear, tempoToLabel } from "@/lib/utils";

interface TrackDetailDialogProps {
  song: SongDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TrackDetailDialog({ song, open, onOpenChange }: TrackDetailDialogProps) {
  const [imgError, setImgError] = useState(false);

  if (!song) return null;

  const ytUrl = `https://music.youtube.com/search?q=${encodeURIComponent(`${song.title} ${song.artist}`)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl overflow-hidden p-0">
        <div className="relative h-48 w-full bg-gradient-to-br from-primary/30 via-secondary to-accent">
          {song.coverImageUrl && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={song.coverImageUrl}
              alt={`${song.title} cover`}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Music className="h-14 w-14 text-primary/70" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute bottom-4 left-6 right-12 text-white">
            <DialogHeader>
              <DialogTitle className="text-2xl text-white">{song.title}</DialogTitle>
              <DialogDescription className="text-sm text-white/80">
                {song.artist}
                {song.album ? ` · ${song.album}` : ""}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {song.reason && (
            <div className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>{song.reason}</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 rounded-xl border bg-muted/40 p-3 text-center text-xs">
            <div className="space-y-1">
              <span className="flex items-center justify-center gap-1 text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" /> Year
              </span>
              <p className="font-semibold">{formatYear(song.releaseYear)}</p>
            </div>
            <div className="space-y-1">
              <span className="flex items-center justify-center gap-1 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" /> Duration
              </span>
              <p className="font-semibold">{formatDuration(song.durationSeconds)}</p>
            </div>
            <div className="space-y-1">
              <span className="flex items-center justify-center gap-1 text-muted-foreground">
                <Flame className="h-3.5 w-3.5" /> Popularity
              </span>
              <p className="font-semibold">{song.popularity} / 100</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">Genres:</span>
              {song.genres.map((g) => (
                <Badge key={g} variant="accent" className="capitalize">
                  {g}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">Moods:</span>
              {song.moods.map((m) => (
                <Badge key={m} variant="secondary" className="capitalize">
                  {m}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">Language &amp; Feel:</span>
              {song.languages.map((l) => (
                <Badge key={l} variant="outline">
                  {l}
                </Badge>
              ))}
              <Badge variant="outline">{energyToLabel(song.energy)}</Badge>
              <Badge variant="outline">{tempoToLabel(song.tempo)}</Badge>
              {song.explicit && <Badge variant="default">Explicit</Badge>}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t pt-4">
            {song.externalUrl && (
              <Button asChild className="flex-1 gap-2">
                <a href={song.externalUrl} target="_blank" rel="noopener noreferrer">
                  Listen on Spotify
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
            <Button variant="outline" asChild className="flex-1 gap-2">
              <a href={ytUrl} target="_blank" rel="noopener noreferrer">
                <PlayCircle className="h-4 w-4" />
                YouTube Music
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
