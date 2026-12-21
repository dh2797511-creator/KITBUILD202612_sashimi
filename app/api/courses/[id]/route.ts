import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});


const AUTHOR_KEY_RE = /\[投稿者キー:([^\]]+)\]/;
const AUTHOR_NAME_RE = /\[投稿者:([^\]]+)\]/;

function applyProfileNamesToReviews<T extends { comment?: string | null }>(
    reviews: T[],
    profileMap: Map<string, string>
): T[] {
    if (profileMap.size === 0 || reviews.length === 0) return reviews;
    return reviews.map((r) => {
        const comment = typeof r.comment === "string" ? r.comment : "";
        const keyMatch = comment.match(AUTHOR_KEY_RE);
        const authorKey = keyMatch?.[1]?.trim() ?? "";
        if (!authorKey) return r;
        const latestName = profileMap.get(authorKey);
        if (!latestName) return r;

        const nextComment = AUTHOR_NAME_RE.test(comment)
            ? comment.replace(AUTHOR_NAME_RE, `[投稿者:${latestName}]`)
            : `[投稿者:${latestName}] ${comment}`;
        return { ...r, comment: nextComment };
    });
}

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params;
    const courseId = Number(id);

    if (!Number.isInteger(courseId) || courseId <= 0) {
        return NextResponse.json({ error: "不正な講義IDです" }, { status: 400 });
    }

    try {
        const courseRes = await pool.query(
            `
            SELECT
                c.id,
                c.title,
                c.teacher,
                c.semester,
                c."scheduleText",
                c."syllabusSummary",
                c.textbook,
                c."createdAt",
                c."updatedAt",
                COUNT(r.id)::int AS "reviewCount",
                ROUND(AVG(r.rating)::numeric, 1)::float AS "avgRating"
            FROM "public"."Course" c
            LEFT JOIN "public"."Review" r ON r."courseId" = c.id
            WHERE c.id = $1
            GROUP BY c.id
            `,
            [courseId]
        );

        const course = courseRes.rows[0];
        if (!course) {
            return NextResponse.json({ error: "講義が見つかりません" }, { status: 404 });
        }

        const voterKey = (_req.nextUrl.searchParams.get("voterKey") ?? "").trim().slice(0, 200);
        let reviews = [];
        let likedReviewIds: number[] = [];

        try {
            const reviewsRes = await pool.query(
                `
                SELECT
                    r.id,
                    r."courseId",
                    r.rating,
                    r.comment,
                    r."createdAt",
                    r."updatedAt",
                    COALESCE(h.cnt, 0)::int AS "helpfulCount"
                FROM "public"."Review" r
                LEFT JOIN (
                    SELECT review_id, COUNT(*)::int AS cnt
                    FROM "public"."ReviewHelpful"
                    GROUP BY review_id
                ) h ON h.review_id = r.id
                WHERE r."courseId" = $1
                ORDER BY r.id DESC
                `,
                [courseId]
            );
            reviews = reviewsRes.rows;

            if (voterKey && reviews.length > 0) {
                const reviewIds = reviews.map((r: { id: number }) => r.id);
                const likedRes = await pool.query(
                    `
                    SELECT review_id
                    FROM "public"."ReviewHelpful"
                    WHERE voter_key = $1 AND review_id = ANY($2::int[])
                    `,
                    [voterKey, reviewIds]
                );
                likedReviewIds = likedRes.rows.map((row: { review_id: number }) => Number(row.review_id));
            }
        } catch {
            const fallbackRes = await pool.query(
                `
                SELECT id, "courseId", rating, comment, "createdAt", "updatedAt"
                FROM "public"."Review"
                WHERE "courseId" = $1
                ORDER BY id DESC
                `,
                [courseId]
            );
            reviews = fallbackRes.rows.map((r) => ({ ...r, helpfulCount: 0 }));
        }

        const profileMap = new Map<string, { displayName: string; avatarUrl: string | null }>();
        try {
            const keys = Array.from(
                new Set(
                    reviews
                        .map((r: { comment?: string | null }) =>
                            typeof r.comment === "string"
                                ? r.comment.match(AUTHOR_KEY_RE)?.[1]?.trim() ?? ""
                                : ""
                        )
                        .filter(Boolean)
                )
            );
            if (keys.length > 0) {
                const profRes = await pool.query(
                    `
                    SELECT "authorKey", "displayName", "avatarUrl"
                    FROM "public"."AuthorProfile"
                    WHERE "authorKey" = ANY($1::text[])
                    `,
                    [keys]
                );
                for (const row of profRes.rows) {
                    if (typeof row.authorKey === "string" && typeof row.displayName === "string") {
                        profileMap.set(row.authorKey, {
                            displayName: row.displayName,
                            avatarUrl: typeof row.avatarUrl === "string" ? row.avatarUrl : null,
                        });
                    }
                }
            }
        } catch {
            // AuthorProfile 未作成時などは既存 comment のまま返す
        }

        const resolvedReviews = reviews.map((r: { comment?: string | null }) => {
            const comment = typeof r.comment === "string" ? r.comment : "";
            const key = comment.match(AUTHOR_KEY_RE)?.[1]?.trim() ?? "";
            const prof = key ? profileMap.get(key) : undefined;
            if (!prof) return { ...r, authorAvatar: null };
            const nextComment = AUTHOR_NAME_RE.test(comment)
                ? comment.replace(AUTHOR_NAME_RE, `[投稿者:${prof.displayName}]`)
                : `[投稿者:${prof.displayName}] ${comment}`;
            return { ...r, comment: nextComment, authorAvatar: prof.avatarUrl };
        });

        return NextResponse.json({
            course,
            reviews: resolvedReviews,
            likedReviewIds,
        });
    } catch (error) {
        console.error("GET /api/courses/[id] error:", error);
        return NextResponse.json(
            { error: "講義詳細の取得に失敗しました" },
            { status: 500 }
        );
    }
}