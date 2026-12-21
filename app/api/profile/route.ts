import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function ensureAuthorProfileTable() {
    await pool.query(
        `
        CREATE TABLE IF NOT EXISTS "public"."AuthorProfile" (
            "authorKey" text PRIMARY KEY,
            "displayName" text NOT NULL,
            "avatarUrl" text,
            "updatedAt" timestamptz NOT NULL DEFAULT now()
        )
        `
    );
    await pool.query(
        `ALTER TABLE "public"."AuthorProfile" ADD COLUMN IF NOT EXISTS "avatarUrl" text`
    );
}

export async function GET(req: NextRequest) {
    const authorKey = (req.nextUrl.searchParams.get("authorKey") ?? "").trim().slice(0, 128);
    if (!authorKey) {
        return NextResponse.json({ error: "authorKey は必須です" }, { status: 400 });
    }

    try {
        await ensureAuthorProfileTable();
        const { rows } = await pool.query(
            `
            SELECT "authorKey", "displayName", "avatarUrl", "updatedAt"
            FROM "public"."AuthorProfile"
            WHERE "authorKey" = $1
            `,
            [authorKey]
        );
        return NextResponse.json({ profile: rows[0] ?? null });
    } catch (error) {
        console.error("GET /api/profile error:", error);
        return NextResponse.json({ error: "プロフィールの取得に失敗しました" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const authorKey =
            typeof body.authorKey === "string" ? body.authorKey.trim().slice(0, 128) : "";
        const displayName =
            typeof body.displayName === "string" ? body.displayName.trim().slice(0, 80) : "";
        const avatarUrl =
            typeof body.avatarUrl === "string" && body.avatarUrl.trim()
                ? body.avatarUrl.trim().slice(0, 2_000_000)
                : null;

        if (!authorKey || !displayName) {
            return NextResponse.json(
                { error: "authorKey と displayName は必須です" },
                { status: 400 }
            );
        }

        await ensureAuthorProfileTable();
        await pool.query(
            `
            INSERT INTO "public"."AuthorProfile" ("authorKey", "displayName", "avatarUrl", "updatedAt")
            VALUES ($1, $2, $3, now())
            ON CONFLICT ("authorKey")
            DO UPDATE SET
                "displayName" = EXCLUDED."displayName",
                "avatarUrl" = EXCLUDED."avatarUrl",
                "updatedAt" = now()
            `,
            [authorKey, displayName, avatarUrl]
        );

        return NextResponse.json({ ok: true, authorKey, displayName, avatarUrl });
    } catch (error) {
        console.error("POST /api/profile error:", error);
        return NextResponse.json({ error: "プロフィールの保存に失敗しました" }, { status: 500 });
    }
}
