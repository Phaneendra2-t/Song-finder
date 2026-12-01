export interface SongDTO {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  releaseYear?: number | null;
  durationSeconds: number;
  coverImageUrl?: string | null;
  previewUrl?: string | null;
  externalUrl?: string | null;
  genres: string[];
  languages: string[];
  moods: string[];
  energy: "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";
  tempo: "VERY_SLOW" | "SLOW" | "MODERATE" | "FAST" | "VERY_FAST";
  popularity: number;
  explicit: boolean;
  confidence?: number;
  reason?: string;
}

export interface PlaylistSongDTO {
  playlistId: string;
  songId: string;
  position: number;
  song: SongDTO;
}

export interface PlaylistDTO {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  songs: PlaylistSongDTO[];
}
