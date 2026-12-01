import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { serializeSong } from "@/lib/song-helpers";

const CreatePlaylistSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
});

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const playlists = await prisma.playlist.findMany({
      where: { userId: user.userId },
      include: {
        songs: {
          include: { song: true },
          orderBy: { position: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      playlists: playlists.map((p) => ({
        ...p,
        songs: p.songs.map((ps) => ({ ...ps, song: serializeSong(ps.song) })),
      })),
    });
  } catch (error) {
    console.error("Get playlists error:", error);
    return NextResponse.json({ error: "Failed to get playlists" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = CreatePlaylistSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const playlist = await prisma.playlist.create({
      data: {
        userId: user.userId,
        name: result.data.name,
        description: result.data.description,
      },
      include: { songs: true },
    });

    return NextResponse.json({ playlist }, { status: 201 });
  } catch (error) {
    console.error("Create playlist error:", error);
    return NextResponse.json({ error: "Failed to create playlist" }, { status: 500 });
  }
}
