import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { EnergyLevel, Tempo, Prisma } from "@prisma/client";
import { hasAnyCaseInsensitive, serializeSong } from "@/lib/song-helpers";

const SongsQuerySchema = z.object({
  q: z.string().optional(),
  genres: z.string().optional(),
  moods: z.string().optional(),
  languages: z.string().optional(),
  energy: z.enum(["LOW", "MEDIUM", "HIGH", "VERY_HIGH"]).optional(),
  tempo: z.enum(["VERY_SLOW", "SLOW", "MODERATE", "FAST", "VERY_FAST"]).optional(),
  explicit: z.enum(["true", "false"]).optional(),
  minPopularity: z.string().optional(),
  maxDuration: z.string().optional(),
  minDuration: z.string().optional(),
  releaseDecade: z.string().optional(),
  minYear: z.string().optional(),
  maxYear: z.string().optional(),
  sortBy: z.enum(["relevance", "popularity", "releaseYear", "duration"]).default("popularity"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.string().default("1"),
  limit: z.string().default("20"),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const params = Object.fromEntries(searchParams.entries());

  try {
    const result = SongsQuerySchema.safeParse(params);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const {
      q,
      genres,
      moods,
      languages,
      energy,
      tempo,
      explicit,
      minPopularity,
      maxDuration,
      minDuration,
      releaseDecade,
      minYear,
      maxYear,
      sortBy,
      sortOrder,
      page,
      limit,
    } = result.data;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: Prisma.SongWhereInput = {};

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { artist: { contains: q } },
        { album: { contains: q } },
      ];
    }

    if (energy) {
      where.energy = energy as EnergyLevel;
    }
    if (tempo) {
      where.tempo = tempo as Tempo;
    }
    if (explicit !== undefined) {
      where.explicit = explicit === "true";
    }
    if (minPopularity) {
      const pop = parseInt(minPopularity, 10);
      if (!Number.isNaN(pop)) {
        where.popularity = { gte: pop };
      }
    }
    if (maxDuration || minDuration) {
      const minD = minDuration ? parseInt(minDuration, 10) : undefined;
      const maxD = maxDuration ? parseInt(maxDuration, 10) : undefined;
      where.durationSeconds = {
        ...(minD !== undefined && !Number.isNaN(minD) ? { gte: minD } : {}),
        ...(maxD !== undefined && !Number.isNaN(maxD) ? { lte: maxD } : {}),
      };
    }
    if (releaseDecade) {
      const decade = parseInt(releaseDecade, 10);
      if (!Number.isNaN(decade)) {
        where.releaseYear = { gte: decade, lt: decade + 10 };
      }
    } else if (minYear || maxYear) {
      const minY = minYear ? parseInt(minYear, 10) : undefined;
      const maxY = maxYear ? parseInt(maxYear, 10) : undefined;
      where.releaseYear = {
        ...(minY !== undefined && !Number.isNaN(minY) ? { gte: minY } : {}),
        ...(maxY !== undefined && !Number.isNaN(maxY) ? { lte: maxY } : {}),
      };
    }

    const orderBy: Prisma.SongOrderByWithRelationInput = {};
    if (sortBy === "popularity") orderBy.popularity = sortOrder;
    else if (sortBy === "releaseYear") orderBy.releaseYear = sortOrder;
    else if (sortBy === "duration") orderBy.durationSeconds = sortOrder;
    else orderBy.popularity = "desc";

    const genreList = genres ? genres.split(",").map((s) => s.trim()).filter(Boolean) : [];
    const moodList = moods ? moods.split(",").map((s) => s.trim()).filter(Boolean) : [];
    const languageList = languages ? languages.split(",").map((s) => s.trim()).filter(Boolean) : [];

    const rawSongs = await prisma.song.findMany({
      where,
      orderBy,
    });

    const filtered = rawSongs
      .map(serializeSong)
      .filter((song) => {
        if (genreList.length > 0 && !hasAnyCaseInsensitive(song.genres, genreList)) return false;
        if (moodList.length > 0 && !hasAnyCaseInsensitive(song.moods, moodList)) return false;
        if (languageList.length > 0 && !hasAnyCaseInsensitive(song.languages, languageList)) return false;
        return true;
      });

    const total = filtered.length;
    const songs = filtered.slice(skip, skip + limitNum);

    return NextResponse.json({
      songs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
        hasMore: pageNum * limitNum < total,
      },
    });
  } catch (error) {
    console.error("Songs error:", error);
    return NextResponse.json({ error: "Failed to fetch songs" }, { status: 500 });
  }
}
