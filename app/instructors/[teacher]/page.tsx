import Link from "next/link";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

type Props = {
  params: Promise<{ teacher: string }>;
};

type InstructorCourseRow = {
  id: number | string;
  title: string;
  semester: string | null;
  reviewCount: number;
  avgRating: number | null;
};

export default async function InstructorProfilePage({ params }: Props) {
  const { teacher } = await params;
  const teacherName = decodeURIComponent(teacher);

  const { rows } = await pool.query<InstructorCourseRow>(
    `
    SELECT
      c.id,
      c.title,
      c.semester,
      COUNT(r.id)::int AS "reviewCount",
      ROUND(AVG(r.rating)::numeric, 1)::float AS "avgRating"
    FROM "public"."Course" c
    LEFT JOIN "public"."Review" r ON r."courseId" = c.id
    WHERE c.teacher = $1
    GROUP BY c.id
    ORDER BY c.id DESC
    `,
    [teacherName]
  );

  const totalReviews = rows.reduce((sum, r) => sum + r.reviewCount, 0);
  const ratedCourses = rows.filter((r) => r.avgRating !== null);
  const overallAvg =
    ratedCourses.length > 0
      ? (
          ratedCourses.reduce((sum, r) => sum + (r.avgRating ?? 0), 0) /
          ratedCourses.length
        ).toFixed(1)
      : null;

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="mb-4">
        <Link href="/courses" className="text-sm underline">
          ← 講義一覧へ戻る
        </Link>
      </div>

      <h1 className="text-2xl font-bold">{teacherName}</h1>
      <p className="mt-2 text-sm text-neutral-600">
        担当講義数: {rows.length} / レビュー総数: {totalReviews}
        {overallAvg ? ` / 平均評価: ${overallAvg}` : ""}
      </p>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">担当講義一覧</h2>
        {rows.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">
            該当する講義が見つかりませんでした。
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {rows.map((course) => (
              <li key={course.id} className="rounded border p-3">
                <Link
                  href={`/courses/${course.id}`}
                  className="font-medium underline"
                >
                  {course.title}
                </Link>
                <div className="mt-1 text-sm text-neutral-600">
                  {course.semester ? `開講期: ${course.semester}` : "開講期未設定"}
                  {" ・ "}
                  {course.reviewCount > 0
                    ? `平均 ${course.avgRating} (${course.reviewCount}件)`
                    : "レビューなし"}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
