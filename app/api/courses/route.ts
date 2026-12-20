import { NextResponse } from "next/server";
import { Pool } from "pg";
import { normalizeCourseName } from "@/lib/normalize-course-name";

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

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const title = String(body.title ?? "").trim();
        const teacher = String(body.teacher ?? "").trim();
        const semester = body.semester ? String(body.semester).trim() : null;
        const scheduleText = body.scheduleText
            ? String(body.scheduleText).trim()
            : null;
        const syllabusSummary = body.syllabusSummary
            ? String(body.syllabusSummary).trim()
            : null;
        const textbook = body.textbook ? String(body.textbook).trim() : null;

        if (!title) {
            return NextResponse.json(
                { error: "授業名は必須です" },
                { status: 400 }
            );
        }

        if (!teacher) {
            return NextResponse.json(
                { error: "教員名は必須です" },
                { status: 400 }
            );
        }

        const normalizedTarget = normalizeCourseName(title);

        const { rows: existingCourses } = await pool.query(
            `SELECT id, title, teacher FROM "public"."Course"`
        );

        const duplicate = existingCourses.find(
            (row) => normalizeCourseName(row.title) === normalizedTarget
        );

        if (duplicate) {
            return NextResponse.json(
                {
                    error:
                        "同じ授業名の講義がすでに登録されているため投稿できません。",
                    existingCourse: duplicate,
                },
                { status: 409 }
            );
        }

        const { rows: inserted } = await pool.query(
            `
      INSERT INTO "public"."Course" (
        title,
        teacher,
        semester,
        "scheduleText",
        "syllabusSummary",
        textbook,
        "createdAt",
        "updatedAt"
      )
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING
        id,
        title,
        teacher,
        semester,
        "scheduleText",
        "syllabusSummary",
        textbook,
        "createdAt",
        "updatedAt"
      `,
            [title, teacher, semester, scheduleText, syllabusSummary, textbook]
        );

        return NextResponse.json({ course: inserted[0] }, { status: 201 });
    } catch (error) {
        console.error("POST /api/courses error:", error);
        return NextResponse.json(
            { error: "講義の登録に失敗しました" },
            { status: 500 }
        );
    }
}