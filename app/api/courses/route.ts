import { NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

export async function GET() {
    try {
        const { rows } = await pool.query(`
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
      GROUP BY c.id
      ORDER BY c.id DESC
    `);

        return NextResponse.json({ courses: rows });
    } catch (error) {
        console.error("GET /api/courses error:", error);
        return NextResponse.json(
            { error: "講義一覧の取得に失敗しました" },
            { status: 500 }
        );
    }
}