import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { normalizeCourseTitle } from "@/lib/courseTitle";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

type CourseRow = {
  id: string;
  title: string;
  teacher: string | null;
  ratingAvg: number | null;
  reviewCount: number | null;
};

export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
    const normalizedQ = normalizeCourseTitle(q);

    const { rows } = await pool.query<CourseRow>(`
      SELECT
        c.id,
        c.title,
        c.teacher,
        AVG(r.rating)::float AS "ratingAvg",
        COUNT(r.id)::int AS "reviewCount"
      FROM "public"."Course" c
      LEFT JOIN "public"."Review" r ON r."courseId" = c.id
      WHERE c.teacher IS NOT NULL AND c.teacher <> ''
      GROUP BY c.id, c.title, c.teacher
    `);

    const grouped = new Map<
      string,
      {
        key: string;
        name: string;
        courses: Array<{
          id: string;
          title: string;
          ratingAvg: number | null;
          reviewCount: number;
        }>;
        totalReviews: number;
        weightedRatingSum: number;
      }
    >();

    for (const row of rows) {
      const rawName = (row.teacher ?? "").trim();
      const key = normalizeCourseTitle(rawName);
      if (!key) continue;

      const reviewCount = row.reviewCount ?? 0;
      const ratingAvg = row.ratingAvg ?? 0;

      const current = grouped.get(key) ?? {
        key,
        name: rawName,
        courses: [],
        totalReviews: 0,
        weightedRatingSum: 0,
      };

      current.courses.push({
        id: row.id,
        title: row.title,
        ratingAvg: reviewCount > 0 ? Number(ratingAvg.toFixed(2)) : null,
        reviewCount,
      });
      current.totalReviews += reviewCount;
      current.weightedRatingSum += ratingAvg * reviewCount;
      grouped.set(key, current);
    }

    const instructors = Array.from(grouped.values())
      .map((item) => ({
        key: item.key,
        name: item.name,
        courseCount: item.courses.length,
        reviewCount: item.totalReviews,
        ratingAvg:
          item.totalReviews > 0
            ? Number((item.weightedRatingSum / item.totalReviews).toFixed(2))
            : null,
        courses: item.courses,
      }))
      .filter((item) => {
        if (!normalizedQ) return true;
        return (
          normalizeCourseTitle(item.name).includes(normalizedQ) ||
          item.courses.some((c) =>
            normalizeCourseTitle(c.title).includes(normalizedQ)
          )
        );
      });

    return NextResponse.json({ instructors });
  } catch (error) {
    console.error("GET /api/instructors error:", error);
    return NextResponse.json(
      { error: "教員一覧の取得に失敗しました" },
      { status: 500 }
    );
  }
}
