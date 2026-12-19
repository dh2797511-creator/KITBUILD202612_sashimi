import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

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

        const reviewsRes = await pool.query(
            `
            SELECT id, "courseId", rating, comment, "createdAt", "updatedAt"
            FROM "public"."Review"
            WHERE "courseId" = $1
            ORDER BY id DESC
            `,
            [courseId]
        );

        return NextResponse.json({
            course,
            reviews: reviewsRes.rows,
        });
    } catch (error) {
        console.error("GET /api/courses/[id] error:", error);
        return NextResponse.json(
            { error: "講義詳細の取得に失敗しました" },
            { status: 500 }
        );
    }
}