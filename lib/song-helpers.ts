import type { Song } from "@prisma/client";

export type SerializedSong = Omit<Song, "genres" | "languages" | "moods"> & {
  genres: string[];
  languages: string[];
  moods: string[];
};

export function parseStringArray(value: string | string[] | null | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

export function serializeSong(song: Song): SerializedSong {
  return {
    ...song,
    genres: parseStringArray(song.genres),
    languages: parseStringArray(song.languages),
    moods: parseStringArray(song.moods),
  };
}

export function hasAnyCaseInsensitive(haystack: string[], needles: string[]): boolean {
  if (needles.length === 0) return true;
  const lowerHaystack = haystack.map((h) => h.toLowerCase());
  return needles.some((needle) => {
    const n = needle.trim().toLowerCase();
    return lowerHaystack.some((h) => h === n || h.includes(n));
  });
}
