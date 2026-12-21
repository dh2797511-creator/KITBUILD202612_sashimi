import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __pgPool?: Pool };

function getPool(): Pool {
  if (!globalForPg.__pgPool) {
    const conn = process.env.DATABASE_URL;
    globalForPg.__pgPool = new Pool({
      connectionString: conn,
      ssl:
        conn?.includes("supabase.co") || conn?.includes("pooler.supabase.com")
          ? { rejectUnauthorized: false }
          : undefined,
    });
  }
  return globalForPg.__pgPool;
}

async function ensureTable(pool: Pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "public"."ReviewHelpful" (
      review_id integer NOT NULL,
      voter_key text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (review_id, voter_key)
    )
  `);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const reviewId = Number(id);
  if (!Number.isInteger(reviewId) || reviewId <= 0) {
    return NextResponse.json({ error: "Invalid review id" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const voterKey =
    typeof body.voterKey === "string" ? body.voterKey.trim().slice(0, 200) : "";
  if (!voterKey) {
    return NextResponse.json({ error: "voterKey is required" }, { status: 400 });
  }

  const pool = getPool();
  await ensureTable(pool);

  const existing = await pool.query(
    `SELECT 1 FROM "public"."ReviewHelpful" WHERE review_id = $1 AND voter_key = $2`,
    [reviewId, voterKey]
  );

  let liked = false;
  if (existing.rowCount && existing.rowCount > 0) {
    await pool.query(
      `DELETE FROM "public"."ReviewHelpful" WHERE review_id = $1 AND voter_key = $2`,
      [reviewId, voterKey]
    );
    liked = false;
  } else {
    await pool.query(
      `INSERT INTO "public"."ReviewHelpful" (review_id, voter_key) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [reviewId, voterKey]
    );
    liked = true;
  }

  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM "public"."ReviewHelpful" WHERE review_id = $1`,
    [reviewId]
  );
  const helpfulCount = countRes.rows[0]?.cnt ?? 0;

  return NextResponse.json({ reviewId, liked, helpfulCount });
}
