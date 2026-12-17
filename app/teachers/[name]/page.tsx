import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StarDisplay } from "@/components/star-rating";
import {
  getCourseStats,
  getTeacherProfile,
} from "@/lib/mock-data";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function TeacherContent({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  const teacherName = safeDecode(name);
  const profile = getTeacherProfile(teacherName);

  if (profile.courses.length === 0) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-4 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 hover:underline">
          授業検索トップ
        </Link>{" "}
        / <span className="text-slate-700">{profile.teacherName}</span>
      </div>

      <Card className="border-blue-200 bg-white">
        <CardContent className="p-6">
          <p className="text-xs font-medium text-blue-700">教員別評価</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {profile.teacherName}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-700">総合評価</span>
              <StarDisplay value={profile.avgRating} />
              <span className="font-bold text-orange-600">
                {profile.avgRating.toFixed(1)}
              </span>
            </div>
            <span className="text-slate-500">
              担当授業 {profile.courses.length}件 / 総口コミ{" "}
              {profile.reviewCount}件
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-xs">
            <Badge variant="default">
              平均楽単度: {profile.avgEasiness.toFixed(1)} / 5.0
            </Badge>
            <Badge variant="outline">
              平均満足度: {profile.avgSatisfaction.toFixed(1)} / 5.0
            </Badge>
          </div>
        </CardContent>
      </Card>

      <h2 className="mt-8 text-lg font-bold text-slate-900">
        この先生の担当授業一覧
      </h2>

      <div className="mt-4 space-y-4">
        {profile.courses.map((course) => {
          const stats = getCourseStats(course);
          return (
            <Link
              key={course.id}
              href={`/courses/${course.id}`}
              className="block group"
            >
              <Card className="transition-colors group-hover:border-blue-400">
                <CardContent className="p-5">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700">
                    {course.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {course.term} / {course.schedule} / {course.requirement} /{" "}
                    {course.credits}単位
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-sm">
                    <StarDisplay value={stats.avgRating} size="sm" />
                    <span className="font-bold text-orange-600">
                      {stats.avgRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-slate-500">
                      ({stats.reviewCount}件)
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function TeacherPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-slate-500">
          教員別評価を読み込み中...
        </div>
      }
    >
      <TeacherContent params={params} />
    </Suspense>
  );
}
