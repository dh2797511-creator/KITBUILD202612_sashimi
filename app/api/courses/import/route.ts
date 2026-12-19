import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

type ImportItem = {
    title?: string;
    teacher?: string | null;
    syllabusSummary?: string | null;
    gradingPolicy?: string | null;
    textbook?: string | null;
    semester?: string | null;
    scheduleText?: string | null;
    syllabusUrl?: string | null;
};

const normalizeOptionalText = (val: unknown): string | null =>
    typeof val === "string" && val.trim() ? val.trim() : null;

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const rawItems: ImportItem[] = Array.isArray(body.courses)
            ? body.courses
            : [body];

        const saved = [];

        for (const item of rawItems) {
            const title = typeof item.title === "string" ? item.title.trim() : "";
            if (!title) continue;

            const teacher = normalizeOptionalText(item.teacher);
            const syllabusSummary = normalizeOptionalText(item.syllabusSummary);
            const gradingPolicy = normalizeOptionalText(item.gradingPolicy);
            const textbook = normalizeOptionalText(item.textbook);
            const semester = normalizeOptionalText(item.semester);
            const scheduleText = normalizeOptionalText(item.scheduleText);
            const syllabusUrl = normalizeOptionalText(item.syllabusUrl);

            // 同じ講義名＋教員があれば更新、なければ追加
            const existing = await pool.query(
                `
        SELECT id FROM "public"."Course"
        WHERE title = $1 AND COALESCE(teacher, '') = COALESCE($2, '')
        LIMIT 1
        `,
                [title, teacher]
            );

            if (existing.rowCount && existing.rowCount > 0) {
                const courseId = existing.rows[0].id;
                const updated = await pool.query(
                    `
          UPDATE "public"."Course"
          SET
            "syllabusSummary" = COALESCE($1, "syllabusSummary"),
            "textbook" = COALESCE($2, "textbook"),
            "semester" = COALESCE($3, "semester"),
            "scheduleText" = COALESCE($4, "scheduleText"),
            "syllabusUrl" = COALESCE($5, "syllabusUrl"),
            "updatedAt" = now()
          WHERE id = $6
          RETURNING id, title, teacher, "syllabusSummary", "textbook", "semester", "scheduleText", "syllabusUrl"
          `,
                    [syllabusSummary, textbook, semester, scheduleText, syllabusUrl, courseId]
                );
                saved.push(updated.rows[0]);
            } else {
                const inserted = await pool.query(
                    `
          INSERT INTO "public"."Course"
            (title, teacher, "syllabusSummary", "textbook", "semester", "scheduleText", "syllabusUrl", "updatedAt")
          VALUES ($1, $2, $3, $4, $5, $6, $7, now())
          RETURNING id, title, teacher, "syllabusSummary", "textbook", "semester", "scheduleText", "syllabusUrl"
          `,
                    [title, teacher, syllabusSummary, textbook, semester, scheduleText, syllabusUrl]
                );
                saved.push(inserted.rows[0]);
            }

            // gradingPolicy カラムがある環境向け（未作成でも取り込み全体を止めない）
            if (gradingPolicy) {
                const targetId = existing.rowCount && existing.rowCount > 0
                    ? existing.rows[0].id
                    : saved[saved.length - 1]?.id;
                if (targetId) {
                    await pool
                        .query(
                            `UPDATE "public"."Course" SET "gradingPolicy" = COALESCE($1, "gradingPolicy") WHERE id = $2`,
                            [gradingPolicy, targetId]
                        )
                        .catch(() => { });
                }
            }
        }

        if (saved.length === 0) {
            return NextResponse.json(
                { error: "有効な講義名（title）がありません" },
                { status: 400 }
            );
        }

        return NextResponse.json({ importedCount: saved.length, courses: saved }, { status: 201 });
    } catch (error) {
        console.error("POST /api/courses/import error:", error);
        return NextResponse.json(
            { error: "講義の取り込みに失敗しました" },
            { status: 500 }
        );
    }
}