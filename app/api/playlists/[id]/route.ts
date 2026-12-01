import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { serializeSong } from "@/lib/song-helpers";

const UpdatePlaylistSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  songs: z.array(z.object({ songId: z.string(), position: z.number().int().min(0) })).optional(),
});

async function getPlaylistAndVerifyOwner(playlistId: string, userId: string) {
  const playlist = await prisma.playlist.findUnique({ where: { id: playlistId } });
  if (!playlist) return null;
  if (playlist.userId !== userId) return null;
  return playlist;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const playlist = await prisma.playlist.findUnique({
    where: { id },
    include: {
      songs: {
        include: { song: true },
        orderBy: { position: "asc" },
      },
    },
  });

  if (!playlist || playlist.userId !== user.userId) {
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
  }

  return NextResponse.json({
    playlist: {
      ...playlist,
      songs: playlist.songs.map((ps) => ({ ...ps, song: serializeSong(ps.song) })),
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const playlist = await getPlaylistAndVerifyOwner(id, user.userId);
  if (!playlist) return NextResponse.json({ error: "Playlist not found" }, { status: 404 });

  try {
    const body = await req.json();
    const result = UpdatePlaylistSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: result.error.issues[0].message }, { status: 400 });
    }

    const { name, description, songs } = result.data;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.playlist.update({
        where: { id },
        data: {
          ...(name ? { name } : {}),
          ...(description !== undefined ? { description } : {}),
        },
      });

      if (songs) {
        await tx.playlistSong.deleteMany({ where: { playlistId: id } });
        if (songs.length > 0) {
          await tx.playlistSong.createMany({
            data: songs.map((s) => ({ playlistId: id, songId: s.songId, position: s.position })),
          });
        }
      }

      return tx.playlist.findUnique({
        where: { id },
        include: { songs: { include: { song: true }, orderBy: { position: "asc" } } },
      });
    });

    return NextResponse.json({
      playlist: updated
        ? {
            ...updated,
            songs: updated.songs.map((ps) => ({ ...ps, song: serializeSong(ps.song) })),
          }
        : null,
    });
  } catch (error) {
    console.error("Update playlist error:", error);
    return NextResponse.json({ error: "Failed to update playlist" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const playlist = await getPlaylistAndVerifyOwner(id, user.userId);
  if (!playlist) return NextResponse.json({ error: "Playlist not found" }, { status: 404 });

  await prisma.playlist.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
