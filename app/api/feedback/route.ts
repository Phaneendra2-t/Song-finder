import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

const FeedbackSchema = z.object({
  songId: z.string().min(1),
  feedbackType: z.enum(["LIKE", "DISLIKE", "SAVE", "HIDE", "NOT_A_MATCH"]),
  reason: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = FeedbackSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { songId, feedbackType, reason } = result.data;

    const song = await prisma.song.findUnique({ where: { id: songId } });
    if (!song) {
      return NextResponse.json({ error: "Song not found" }, { status: 404 });
    }

    await prisma.feedback.upsert({
      where: {
        userId_songId_feedbackType: {
          userId: user.userId,
          songId,
          feedbackType,
        },
      },
      create: { userId: user.userId, songId, feedbackType, reason },
      update: { reason, createdAt: new Date() },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Feedback error:", error);
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}
