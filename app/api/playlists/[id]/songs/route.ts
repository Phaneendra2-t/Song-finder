import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

const AddSongSchema = z.object({
  songId: z.string().min(1),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const playlist = await prisma.playlist.findUnique({ where: { id } });
  if (!playlist || playlist.userId !== user.userId) {
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const result = AddSongSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "Invalid song ID" }, { status: 400 });
    }

    const { songId } = result.data;

    const song = await prisma.song.findUnique({ where: { id: songId } });
    if (!song) return NextResponse.json({ error: "Song not found" }, { status: 404 });

    const existing = await prisma.playlistSong.findUnique({
      where: { playlistId_songId: { playlistId: id, songId } },
    });
    if (existing) {
      return NextResponse.json({ error: "Song already in playlist" }, { status: 409 });
    }

    const maxPos = await prisma.playlistSong.aggregate({
      where: { playlistId: id },
      _max: { position: true },
    });
    const position = (maxPos._max.position ?? -1) + 1;

    await prisma.playlistSong.create({
      data: { playlistId: id, songId, position },
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Add to playlist error:", error);
    return NextResponse.json({ error: "Failed to add song" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const playlist = await prisma.playlist.findUnique({ where: { id } });
  if (!playlist || playlist.userId !== user.userId) {
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const songId = searchParams.get("songId");
  if (!songId) return NextResponse.json({ error: "songId required" }, { status: 400 });

  await prisma.playlistSong.deleteMany({ where: { playlistId: id, songId } });
  return NextResponse.json({ success: true });
}
