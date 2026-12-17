import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      courseId,
      rating,
      easiness,
      satisfaction,
      costPerf,
      homeworkAmount,
      examDifficulty,
      courseFormat,
      scoreRange,
      academicYear,
      isRetake,
      comment,
    } = body;

    if (!courseId || !rating || !comment?.trim()) {
      return NextResponse.json(
        { error: "授業・総合評価・コメントは必須です" },
        { status: 400 }
      );
    }

    // 認証実装前はテストユーザーに紐付け
    const user = await prisma.user.findUnique({
      where: { email: "test@example.ac.jp" },
    });

    if (!user) {
      return NextResponse.json(
        { error: "ユーザーが見つかりません（先に seed.ts を実行してください）" },
        { status: 404 }
      );
    }

    const review = await prisma.review.create({
      data: {
        userId: user.id,
        courseId,
        rating: Number(rating),
        easiness: easiness ? Number(easiness) : null,
        satisfaction: satisfaction ? Number(satisfaction) : null,
        costPerf: costPerf ? Number(costPerf) : null,
        homeworkAmount: homeworkAmount ? Number(homeworkAmount) : null,
        examDifficulty: examDifficulty ? Number(examDifficulty) : null,
        courseFormat: courseFormat || null,
        scoreRange: scoreRange || null,
        academicYear: academicYear || null,
        isRetake: Boolean(isRetake),
        comment: comment.trim(),
      },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("POST /api/reviews error:", error);
    return NextResponse.json(
      { error: "口コミの投稿に失敗しました" },
      { status: 500 }
    );
  }
}
