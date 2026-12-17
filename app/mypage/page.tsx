import Link from "next/link";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MOCK_COURSES, MOCK_USER } from "@/lib/mock-data";

export default function MyPage() {
  const favoriteCourses = MOCK_COURSES.filter((course) =>
    MOCK_USER.favoriteCourseIds.includes(course.id),
  );

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <Card className="border-slate-300 bg-white">
        <CardContent className="p-8 sm:p-10 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-slate-300 bg-slate-100">
            <UserRound className="h-10 w-10 text-slate-600" />
          </div>

          <h1 className="mt-4 text-lg font-bold text-slate-900">
            {MOCK_USER.displayName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">{MOCK_USER.email}</p>

          {MOCK_USER.isUniversityVerified && (
            <div className="mt-2 flex justify-center">
              <Badge variant="default" className="gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                学内メール認証済み
              </Badge>
            </div>
          )}

          <dl className="mt-8 space-y-3 text-base text-slate-800">
            <div className="flex items-center justify-center gap-2">
              <dt>投稿した口コミ：</dt>
              <dd className="font-bold tabular-nums">
                {MOCK_USER.postedReviewsCount}件
              </dd>
            </div>
            <div className="flex items-center justify-center gap-2">
              <dt>参考になった：</dt>
              <dd className="font-bold tabular-nums">
                {MOCK_USER.helpfulReceivedCount}件
              </dd>
            </div>
            <div className="flex items-center justify-center gap-2">
              <dt>お気に入り授業：</dt>
              <dd className="font-bold tabular-nums">
                {favoriteCourses.length}件
              </dd>
            </div>
          </dl>

          {favoriteCourses.length > 0 && (
            <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4 text-left">
              <p className="text-xs font-semibold text-slate-700">
                お気に入り登録中の授業
              </p>
              <ul className="mt-2 space-y-1.5">
                {favoriteCourses.map((course) => (
                  <li key={course.id}>
                    <Link
                      href={`/courses/${course.id}`}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {course.name}（{course.teacher}）
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <hr className="my-8 border-slate-200" />

          <Link
            href="/login"
            className={buttonVariants({ variant: "outline", className: "gap-2" })}
          >
            <LogOut className="h-4 w-4" />
            <span>ログアウト</span>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
