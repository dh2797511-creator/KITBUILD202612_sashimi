"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Heart, ThumbsUp, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { MetricBar, StarDisplay } from "@/components/star-rating";
import { cn } from "@/lib/utils";
import { type CourseItem, getCourseStats } from "@/lib/mock-data";

type ReviewSort = "recommended" | "rating" | "newest";

interface CourseDetailClientProps {
  course: CourseItem;
  initialFavorite?: boolean;
}

export function CourseDetailClient({
  course,
  initialFavorite = false,
}: CourseDetailClientProps) {
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [sortBy, setSortBy] = useState<ReviewSort>("recommended");
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<string[]>([]);

  const stats = useMemo(() => getCourseStats(course), [course]);

  const sortedReviews = useMemo(() => {
    return [...course.reviews].sort((a, b) => {
      switch (sortBy) {
        case "rating":
          return b.rating - a.rating;
        case "newest":
          return b.academicYear.localeCompare(a.academicYear);
        case "recommended":
        default:
          return b.helpfulCount - a.helpfulCount;
      }
    });
  }, [course.reviews, sortBy]);

  const toggleHelpful = (reviewId: string) => {
    setHelpfulReviewIds((prev) =>
      prev.includes(reviewId)
        ? prev.filter((id) => id !== reviewId)
        : [...prev, reviewId],
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-4 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 hover:underline">
          授業検索トップ
        </Link>{" "}
        / <span className="text-slate-700">{course.name}</span>
      </div>

      {/* 上部：タグとお気に入り */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant="default">{course.requirement}</Badge>
            <Badge variant="outline">{course.term}</Badge>
            <Badge variant="outline">{course.credits}単位</Badge>
            <Badge variant="secondary">{course.courseTrack}</Badge>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {course.name}
          </h1>
          <p className="text-sm text-slate-600">
            担当教員：
            <Link
              href={`/teachers/${encodeURIComponent(course.teacher)}`}
              className="font-semibold text-blue-600 underline-offset-2 hover:underline"
            >
              {course.teacher}
            </Link>
            <span className="ml-1 text-xs text-slate-500">
              （クリックで先生の他授業・評価を表示）
            </span>
            <span className="mx-2 text-slate-300">|</span>
            <span>{course.schedule}</span>
          </p>
        </div>

        <Button
          type="button"
          variant={isFavorite ? "default" : "outline"}
          onClick={() => setIsFavorite((prev) => !prev)}
          className={cn(
            isFavorite && "bg-rose-600 hover:bg-rose-700 text-white",
          )}
        >
          <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
          <span>{isFavorite ? "お気に入り登録済み" : "お気に入り登録"}</span>
        </Button>
      </div>

      {/* 総合評価ボックス（PDF Page 3） */}
      <Card className="mt-6 border-blue-500/70 bg-white">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-slate-900">総合評価</span>
              <span className="text-2xl font-bold text-orange-600 tabular-nums">
                {stats.avgRating.toFixed(1)}
              </span>
              <StarDisplay value={stats.avgRating} size="lg" />
            </div>
            <span className="text-sm text-slate-600">
              口コミ({stats.reviewCount}件)
            </span>
          </div>

          <div className="mt-5 space-y-3">
            <MetricBar
              label="楽単度"
              value={stats.avgEasiness}
              colorClass="bg-blue-600"
              trackClass="bg-blue-100"
            />
            <MetricBar
              label="満足度"
              value={stats.avgSatisfaction}
              colorClass="bg-red-600"
              trackClass="bg-red-100"
            />
            <MetricBar
              label="時間対効果"
              value={stats.avgCostPerformance}
              colorClass="bg-emerald-700"
              trackClass="bg-emerald-100"
            />
          </div>
        </CardContent>
      </Card>

      {/* 授業形態・課題・テスト */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="bg-slate-100 border-slate-300">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-slate-600">授業形態</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {course.classFormat}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-100 border-slate-300">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-slate-600">課題</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {course.assignmentSummary}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-100 border-slate-300">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-slate-600">テスト</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {course.examSummary}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* シラバス概要 */}
      <Card className="mt-5">
        <CardContent className="p-5 sm:p-6">
          <h2 className="text-sm font-bold text-slate-900">シラバス概要</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {course.syllabusSummary}
          </p>
          <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">成績の配点方法：</span>
            {course.gradingBreakdown}
          </p>
        </CardContent>
      </Card>

      {/* 受講生からの口コミ（PDF Page 4） */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            受講生からの口コミ
          </h2>
          <div className="flex items-center gap-3">
            <Select
              aria-label="口コミの並び替え"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ReviewSort)}
            >
              <option value="recommended">おすすめ順</option>
              <option value="rating">評価が高い順</option>
              <option value="newest">新しい年度順</option>
            </Select>
            <Link
              href={`/reviews/new?courseId=${course.id}`}
              className={buttonVariants()}
            >
              口コミを追加する
            </Link>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {sortedReviews.map((review) => {
            const isHelpful = helpfulReviewIds.includes(review.id);
            const displayCount = review.helpfulCount + (isHelpful ? 1 : 0);

            return (
              <Card key={review.id}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-slate-100">
                        <UserRound className="h-4 w-4 text-slate-600" />
                      </span>
                      <span className="text-sm font-medium text-slate-800">
                        {review.anonymousLabel}
                      </span>
                    </div>
                    <StarDisplay value={review.rating} />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                    <Badge variant="secondary">点数: {review.scoreRange}</Badge>
                    <Badge variant="secondary">
                      課題量: {review.workloadLevel}/5
                    </Badge>
                    <Badge variant="secondary">
                      テスト難易度: {review.examDifficulty}/5
                    </Badge>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-800">
                    {review.comment}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => toggleHelpful(review.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                        isHelpful
                          ? "border-blue-300 bg-blue-50 text-blue-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>参考になった ({displayCount})</span>
                    </button>

                    <span className="text-xs font-semibold text-slate-700">
                      {review.academicYear}
                      {review.isRetake ? "（再履修）" : ""}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
