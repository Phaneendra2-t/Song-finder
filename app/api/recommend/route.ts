import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { parseUserPrompt, rankAndExplainSongs } from "@/lib/gemini";
import { rateLimit, getRateLimitIdentifier } from "@/lib/rate-limit";
import { sanitizeInput } from "@/lib/utils";
import { hasAnyCaseInsensitive, serializeSong, SerializedSong } from "@/lib/song-helpers";
import { EnergyLevel, Tempo, Prisma } from "@prisma/client";

const RecommendSchema = z.object({
  prompt: z.string().min(1).max(500),
  filters: z
    .object({
      genres: z.array(z.string()).optional(),
      moods: z.array(z.string()).optional(),
      languages: z.array(z.string()).optional(),
      energy: z.enum(["LOW", "MEDIUM", "HIGH", "VERY_HIGH"]).optional(),
      tempo: z.enum(["VERY_SLOW", "SLOW", "MODERATE", "FAST", "VERY_FAST"]).optional(),
      explicit: z.boolean().optional(),
      minPopularity: z.number().int().min(0).max(100).optional(),
      releaseDecade: z.number().int().optional(),
    })
    .optional(),
  limit: z.number().int().min(1).max(20).default(10),
});

export async function POST(req: NextRequest) {
  const id = getRateLimitIdentifier(req);
  const aiLimit = parseInt(process.env.AI_RATE_LIMIT_RPM || "10", 10);
  if (!rateLimit(`ai:${id}`, aiLimit)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const result = RecommendSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { prompt, filters: manualFilters, limit } = result.data;
    const safePrompt = sanitizeInput(prompt);

    const user = getUserFromRequest(req);
    let userContext: { likedGenres?: string[]; dislikedArtists?: string[]; recentSongs?: string[] } | undefined;
    let excludedFeedbackSongIds: string[] = [];

    if (user) {
      const [likedFeedback, dislikedFeedback, recentEvents] = await Promise.all([
        prisma.feedback.findMany({
          where: { userId: user.userId, feedbackType: "LIKE" },
          include: { song: { select: { genres: true } } },
          take: 20,
        }),
        prisma.feedback.findMany({
          where: { userId: user.userId, feedbackType: { in: ["DISLIKE", "HIDE", "NOT_A_MATCH"] } },
          include: { song: { select: { id: true, artist: true } } },
          take: 50,
        }),
        prisma.listeningEvent.findMany({
          where: { userId: user.userId },
          include: { song: { select: { title: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);

      const likedGenres = [
        ...new Set(likedFeedback.flatMap((f) => serializeSong({ ...f.song, languages: "[]", moods: "[]" } as never).genres)),
      ];
      const dislikedArtists = [...new Set(dislikedFeedback.map((f) => f.song.artist))];
      const recentSongs = recentEvents.map((e) => e.song.title);
      excludedFeedbackSongIds = dislikedFeedback.map((f) => f.songId);

      userContext = { likedGenres, dislikedArtists, recentSongs };
    }

    const aiFilters = await parseUserPrompt(safePrompt, userContext);

    if (aiFilters.clarifyingQuestion) {
      return NextResponse.json({
        clarifyingQuestion: aiFilters.clarifyingQuestion,
        songs: [],
      });
    }

    const genres = [...(aiFilters.genres || []), ...(manualFilters?.genres || [])];
    const moods = [...(aiFilters.moods || []), ...(manualFilters?.moods || [])];
    const languages = [...(aiFilters.languages || []), ...(manualFilters?.languages || [])];
    const energy = manualFilters?.energy || aiFilters.energy;
    const tempo = manualFilters?.tempo || aiFilters.tempo;
    const explicit = manualFilters?.explicit ?? aiFilters.explicit;
    const minPopularity = manualFilters?.minPopularity || aiFilters.minPopularity || 0;
    const releaseDecades = manualFilters?.releaseDecade
      ? [manualFilters.releaseDecade]
      : aiFilters.releaseDecades || [];

    const where: Prisma.SongWhereInput = {};

    if (energy) {
      where.energy = energy as EnergyLevel;
    }
    if (tempo) {
      where.tempo = tempo as Tempo;
    }
    if (explicit !== null && explicit !== undefined) {
      where.explicit = explicit;
    }
    if (minPopularity > 0) {
      where.popularity = { gte: minPopularity };
    }
    if (releaseDecades.length === 1) {
      const dec = releaseDecades[0];
      where.releaseYear = { gte: dec, lt: dec + 10 };
    } else if (releaseDecades.length > 1) {
      where.OR = releaseDecades.map((dec) => ({
        releaseYear: { gte: dec, lt: dec + 10 },
      }));
    }
    if (excludedFeedbackSongIds.length > 0) {
      where.id = { notIn: excludedFeedbackSongIds };
    }

    const allMatchingScalar = (await prisma.song.findMany({
      where,
      orderBy: { popularity: "desc" },
    })).map(serializeSong);

    const excludedArtistsLower = (aiFilters.excludedArtists || []).map((a) => a.toLowerCase());
    const excludedSongsLower = (aiFilters.excludedSongs || []).map((t) => t.toLowerCase());

    let candidates: SerializedSong[] = allMatchingScalar.filter((song) => {
      if (excludedArtistsLower.some((a) => song.artist.toLowerCase().includes(a))) return false;
      if (excludedSongsLower.some((t) => song.title.toLowerCase().includes(t))) return false;
      if (genres.length > 0 && !hasAnyCaseInsensitive(song.genres, genres)) return false;
      if (moods.length > 0 && !hasAnyCaseInsensitive(song.moods, moods)) return false;
      if (languages.length > 0 && !hasAnyCaseInsensitive(song.languages, languages)) return false;
      return true;
    });

    // If strict filter combination yielded too few songs, broaden by relaxing array filters
    if (candidates.length < 5) {
      const broader = (
        await prisma.song.findMany({
          where: excludedFeedbackSongIds.length > 0 ? { id: { notIn: excludedFeedbackSongIds } } : undefined,
          take: 40,
          orderBy: { popularity: "desc" },
        })
      ).map(serializeSong);

      const seen = new Set(candidates.map((c) => c.id));
      for (const s of broader) {
        if (!seen.has(s.id)) {
          candidates.push(s);
          seen.add(s.id);
        }
      }
    }

    candidates = candidates.slice(0, 30);

    const { rankings } = await rankAndExplainSongs(
      candidates.map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        genres: s.genres,
        moods: s.moods,
        languages: s.languages,
        energy: s.energy,
        tempo: s.tempo,
        popularity: s.popularity,
      })),
      safePrompt,
      aiFilters
    );

    const songMap = new Map(candidates.map((s) => [s.id, s]));
    const rankedSongs = rankings
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, limit)
      .map((r) => {
        const song = songMap.get(r.songId);
        if (!song) return null;
        return {
          ...song,
          confidence: r.confidence,
          reason: r.reason,
        };
      })
      .filter((s): s is SerializedSong & { confidence: number; reason: string } => s !== null);

    if (user && rankedSongs.length > 0) {
      await prisma.listeningEvent.createMany({
        data: rankedSongs.slice(0, 3).map((s) => ({
          userId: user.userId,
          songId: s.id,
          eventType: "SEARCH",
        })),
      });
    }

    return NextResponse.json({
      songs: rankedSongs,
      filters: aiFilters,
      total: rankedSongs.length,
    });
  } catch (error) {
    console.error("Recommend error:", error);
    return NextResponse.json(
      { error: "Failed to get recommendations. Please try again." },
      { status: 500 }
    );
  }
}
