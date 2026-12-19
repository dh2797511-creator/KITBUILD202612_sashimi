import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

const AUTHOR_KEY_TAG_RE = /\[投稿者キー:([^\]]+)\]/;

function extractAuthorKeyFromComment(comment: string | null): string | null {
    if (!comment) return null;
    const match = comment.match(AUTHOR_KEY_TAG_RE);
    return match?.[1]?.trim() || null;
}

function attachAuthorKey(comment: string, authorKey: string | null): string {
    if (!authorKey) return comment;
    if (AUTHOR_KEY_TAG_RE.test(comment)) {
        return comment.replace(AUTHOR_KEY_TAG_RE, `[投稿者キー:${authorKey}]`);
    }
    return `[投稿者キー:${authorKey}] ${comment}`;
}

function extractAuthorNameFromComment(comment: string | null): string | null {
    if (!comment) return null;
    const match = comment.match(/\[投稿者:([^\]]+)\]/);
    return match?.[1]?.trim() || null;
}

async function recalculateCourseStats(courseId: number) {
    await pool.query(
        `
    UPDATE "public"."Course"
    SET "updatedAt" = now()
    WHERE id = $1
    `,
        [courseId]
    );
}

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params;
    const courseId = Number(id);

    if (!Number.isInteger(courseId) || courseId <= 0) {
        return NextResponse.json({ error: "不正な講義IDです" }, { status: 400 });
    }

    try {
        const body = await req.json();
        const rating = Number(body.rating);
        const rawComment = typeof body.comment === "string" ? body.comment.trim() : "";
        const authorKey =
            typeof body.authorKey === "string" && body.authorKey.trim()
                ? body.authorKey.trim().slice(0, 128)
                : null;
        const authorName =
            typeof body.authorName === "string" && body.authorName.trim()
                ? body.authorName.trim()
                : null;

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return NextResponse.json(
                { error: "評価は1〜5の整数で入力してください" },
                { status: 400 }
            );
        }

        if (!rawComment) {
            return NextResponse.json(
                { error: "口コミ内容を入力してください" },
                { status: 400 }
            );
        }

        // 講義の存在確認
        const courseCheck = await pool.query(
            `SELECT id FROM "public"."Course" WHERE id = $1`,
            [courseId]
        );
        if (courseCheck.rowCount === 0) {
            return NextResponse.json(
                { error: "講義が見つかりません" },
                { status: 404 }
            );
        }

        // 重複判定の直前ログ
        console.error("POST /api/courses/[id]/reviews before duplicate check:", {
            courseId,
            rating,
            authorKeyPresent: Boolean(authorKey),
            authorName,
        });

        // 1授業1人1回制限チェック（authorKey 優先、なければ comment 内の投稿者名でフォールバック）
        const existingRes = await pool.query(
            `SELECT id, rating, comment, "createdAt", "updatedAt"
             FROM "public"."Review"
             WHERE "courseId" = $1
             ORDER BY id DESC`,
            [courseId]
        );

        const targetName = authorName || extractAuthorNameFromComment(rawComment);
        const duplicate = existingRes.rows.find((row) => {
            const rowKey = extractAuthorKeyFromComment(row.comment);
            if (authorKey && rowKey) {
                return rowKey === authorKey;
            }
            if (targetName) {
                return extractAuthorNameFromComment(row.comment) === targetName;
            }
            return false;
        });

        if (duplicate) {
            return NextResponse.json(
                {
                    error: "すでに投稿済みです（修正してください）",
                    existingReviewId: duplicate.id,
                },
                { status: 409 }
            );
        }

        const storedComment = attachAuthorKey(rawComment, authorKey);

        // INSERT の直前ログ
        console.error("POST /api/courses/[id]/reviews before INSERT:", {
            courseId,
            rating,
            commentLength: storedComment.length,
        });

        const { rows } = await pool.query(
            `
      INSERT INTO "public"."Review" ("courseId", rating, comment, "updatedAt")
      VALUES ($1, $2, $3, now())
      RETURNING id, "courseId", rating, comment, "createdAt", "updatedAt"
      `,
            [courseId, rating, storedComment]
        );

        await recalculateCourseStats(courseId);

        return NextResponse.json({ review: rows[0] }, { status: 201 });
    } catch (error) {
        console.error("POST /api/courses/[id]/reviews error:", error);
        const detail = error instanceof Error ? error.message : String(error);
        return NextResponse.json(
            { error: `口コミの保存に失敗しました（${detail}）` },
            { status: 500 }
        );
    }
}

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params;
    const courseId = Number(id);

    if (!Number.isInteger(courseId) || courseId <= 0) {
        return NextResponse.json({ error: "不正な講義IDです" }, { status: 400 });
    }

    try {
        const body = await req.json();
        const reviewId = Number(body.reviewId);
        const rating = Number(body.rating);
        const rawComment = typeof body.comment === "string" ? body.comment.trim() : "";
        const authorKey =
            typeof body.authorKey === "string" && body.authorKey.trim()
                ? body.authorKey.trim().slice(0, 128)
                : null;
        const authorName =
            typeof body.authorName === "string" && body.authorName.trim()
                ? body.authorName.trim()
                : null;

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return NextResponse.json(
                { error: "評価は1〜5の整数で入力してください" },
                { status: 400 }
            );
        }

        if (!rawComment) {
            return NextResponse.json(
                { error: "口コミ内容を入力してください" },
                { status: 400 }
            );
        }

        let targetRow: { id: number; comment: string | null } | null = null;

        if (Number.isInteger(reviewId) && reviewId > 0) {
            const byId = await pool.query(
                `SELECT id, comment FROM "public"."Review" WHERE id = $1 AND "courseId" = $2`,
                [reviewId, courseId]
            );
            targetRow = byId.rows[0] ?? null;
        } else {
            const allRes = await pool.query(
                `SELECT id, comment FROM "public"."Review" WHERE "courseId" = $1 ORDER BY id DESC`,
                [courseId]
            );
            targetRow =
                allRes.rows.find((row) => {
                    const rowKey = extractAuthorKeyFromComment(row.comment);
                    if (authorKey && rowKey) return rowKey === authorKey;
                    if (authorName) return extractAuthorNameFromComment(row.comment) === authorName;
                    return false;
                }) ?? null;
        }

        if (!targetRow) {
            return NextResponse.json(
                { error: "修正対象の口コミが見つかりません" },
                { status: 404 }
            );
        }

        const savedKey = extractAuthorKeyFromComment(targetRow.comment);
        if (savedKey && authorKey && savedKey !== authorKey) {
            return NextResponse.json(
                { error: "他のユーザーの口コミは修正できません" },
                { status: 403 }
            );
        }

        const effectiveKey = authorKey ?? savedKey;
        const storedComment = attachAuthorKey(rawComment, effectiveKey);

        const { rows } = await pool.query(
            `
      UPDATE "public"."Review"
      SET rating = $1,
          comment = $2,
          "updatedAt" = now()
      WHERE id = $3 AND "courseId" = $4
      RETURNING id, "courseId", rating, comment, "createdAt", "updatedAt"
      `,
            [rating, storedComment, targetRow.id, courseId]
        );

        await recalculateCourseStats(courseId);

        return NextResponse.json({ review: rows[0] }, { status: 200 });
    } catch (error) {
        console.error("PATCH /api/courses/[id]/reviews error:", error);
        const detail = error instanceof Error ? error.message : String(error);
        return NextResponse.json(
            { error: `口コミの更新に失敗しました（${detail}）` },
            { status: 500 }
        );
    }
}

export async function DELETE(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params;
    const courseId = Number(id);

    if (!Number.isInteger(courseId) || courseId <= 0) {
        return NextResponse.json({ error: "不正な講義IDです" }, { status: 400 });
    }

    try {
        const url = new URL(req.url);
        let body: Record<string, unknown> = {};
        try {
            body = await req.json();
        } catch {
            // query param fallback
        }

        const reviewId = Number(body.reviewId ?? url.searchParams.get("reviewId"));
        const authorKey =
            typeof body.authorKey === "string" && body.authorKey.trim()
                ? body.authorKey.trim().slice(0, 128)
                : url.searchParams.get("authorKey")?.trim() || null;
        const authorName =
            typeof body.authorName === "string" && body.authorName.trim()
                ? body.authorName.trim()
                : url.searchParams.get("authorName")?.trim() || null;

        if (!Number.isInteger(reviewId) || reviewId <= 0) {
            return NextResponse.json({ error: "不正な口コミIDです" }, { status: 400 });
        }

        const targetRes = await pool.query(
            `SELECT id, comment FROM "public"."Review" WHERE id = $1 AND "courseId" = $2`,
            [reviewId, courseId]
        );
        const targetRow = targetRes.rows[0];
        if (!targetRow) {
            return NextResponse.json(
                { error: "削除対象の口コミが見つかりません" },
                { status: 404 }
            );
        }

        const savedKey = extractAuthorKeyFromComment(targetRow.comment);
        if (savedKey && authorKey && savedKey !== authorKey) {
            return NextResponse.json(
                { error: "他のユーザーの口コミは削除できません" },
                { status: 403 }
            );
        }
        if (!savedKey && authorName) {
            const savedName = extractAuthorNameFromComment(targetRow.comment);
            if (savedName && savedName !== authorName) {
                return NextResponse.json(
                    { error: "他のユーザーの口コミは削除できません" },
                    { status: 403 }
                );
            }
        }

        await pool.query(
            `DELETE FROM "public"."Review" WHERE id = $1 AND "courseId" = $2`,
            [reviewId, courseId]
        );

        await recalculateCourseStats(courseId);

        return NextResponse.json({ deletedId: reviewId }, { status: 200 });
    } catch (error) {
        console.error("DELETE /api/courses/[id]/reviews error:", error);
        const detail = error instanceof Error ? error.message : String(error);
        return NextResponse.json(
            { error: `口コミの削除に失敗しました（${detail}）` },
            { status: 500 }
        );
    }
}
