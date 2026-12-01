import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { serializeSong } from "@/lib/song-helpers";

const AddFavoriteSchema = z.object({
  songId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = AddFavoriteSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: "Invalid song ID" }, { status: 400 });
    }

    const { songId } = result.data;

    // Verify song exists
    const song = await prisma.song.findUnique({ where: { id: songId } });
    if (!song) {
      return NextResponse.json({ error: "Song not found" }, { status: 404 });
    }

    await prisma.favorite.upsert({
      where: { userId_songId: { userId: user.userId, songId } },
      create: { userId: user.userId, songId },
      update: {},
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Add favorite error:", error);
    return NextResponse.json({ error: "Failed to add favorite" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: user.userId },
      include: { song: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ favorites: favorites.map((f) => serializeSong(f.song)) });
  } catch (error) {
    console.error("Get favorites error:", error);
    return NextResponse.json({ error: "Failed to get favorites" }, { status: 500 });
  }
}
