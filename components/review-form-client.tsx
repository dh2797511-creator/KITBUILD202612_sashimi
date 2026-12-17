"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Search, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StarInput } from "@/components/star-rating";

interface ApiCourseOption {
  id: string;
  name: string;
  teacher: string;
  credits: number;
  requirement: string;
  grade: number | null;
  semester: string | null;
}

export function ReviewFormClient() {
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get("courseId") ?? "";

  const [courses, setCourses] = useState<ApiCourseOption[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);

  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId);
  const [courseSearch, setCourseSearch] = useState("");
  const [rating, setRating] = useState(4);
  const [easiness, setEasiness] = useState(4);
  const [satisfaction, setSatisfaction] = useState(4);
  const [costPerf, setCostPerf] = useState(4);
  const [courseFormat, setCourseFormat] = useState("対面");
  const [homeworkAmount, setHomeworkAmount] = useState(3);
  const [examDifficulty, setExamDifficulty] = useState(3);
  const [scoreRange, setScoreRange] = useState("80〜90");
  const [academicYear, setAcademicYear] = useState("2025年度");
  const [isRetake, setIsRetake] = useState(false);
  const [comment, setComment] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function fetchCourses() {
      try {
        setIsLoadingCourses(true);
        const res = await fetch("/api/courses");
        if (!res.ok) throw new Error("授業一覧の取得に失敗しました");
        const data: ApiCourseOption[] = await res.json();
        setCourses(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "読み込みエラーが発生しました");
      } finally {
        setIsLoadingCourses(false);
      }
    }
    fetchCourses();
  }, []);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId),
    [courses, selectedCourseId]
  );

  const matchedCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((course) => {
      const term = `${course.grade ? `${course.grade}年` : ""}${course.semester ?? ""}`;
      return `${course.name} ${course.teacher} ${term}`.toLowerCase().includes(q);
    });
  }, [courses, courseSearch]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCourse) {
      setError("口コミを投稿する授業を選択してください。");
      return;
    }
    if (comment.trim().length < 10) {
      setError("授業の感想は10文字以上で入力してください。");
      return;
    }

    try {
      setError(null);
      setIsSubmitting(true);

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: selectedCourse.id,
          rating,
          easiness,
          satisfaction,
          costPerf,
          homeworkAmount,
          examDifficulty,
          courseFormat,
          scoreRange,
          academicYear,
          isRetake,
          comment: comment.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "口コミの投稿に失敗しました");
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "送信中にエラーが発生しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted && selectedCourse) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="text-xl font-bold text-slate-900">口コミを投稿しました！</h1>
            <p className="text-sm text-slate-600">
              「{selectedCourse.name}」への口コミをデータベースに保存しました。
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href={`/courses/${selectedCourse.id}`}
                className={buttonVariants({ variant: "default" })}
              >
                授業詳細で確認する
              </Link>
              <Link href="/" className={buttonVariants({ variant: "outline" })}>
                トップへ戻る
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">口コミを投稿</h1>
        <p className="flex items-center gap-1.5 text-sm text-slate-600">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          匿名で投稿されます。教員への誹謗中傷は控えてください。
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="font-semibold text-slate-900">1. 授業を選択</h2>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="授業名・教員名で絞り込み..."
                className="pl-9"
              />
            </div>

            {isLoadingCourses ? (
              <p className="text-sm text-slate-500">授業一覧を読み込み中...</p>
            ) : (
              <Select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
              >
                <option value="">授業を選択してください</option>
                {matchedCourses.map((course) => {
                  const term = `${course.grade ? `${course.grade}年` : ""}${course.semester ?? ""}`;
                  return (
                    <option key={course.id} value={course.id}>
                      {course.name}（{course.teacher} / {term}）
                    </option>
                  );
                })}
              </Select>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-5 p-6">
            <h2 className="font-semibold text-slate-900">2. 評価を入力</h2>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">総合評価</label>
              <StarInput value={rating} onChange={setRating} />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">楽単度（1〜5）</label>
                <Select
                  value={String(easiness)}
                  onChange={(e) => setEasiness(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">満足度（1〜5）</label>
                <Select
                  value={String(satisfaction)}
                  onChange={(e) => setSatisfaction(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">時間対効果（1〜5）</label>
                <Select
                  value={String(costPerf)}
                  onChange={(e) => setCostPerf(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">授業形態</label>
                <Select
                  value={courseFormat}
                  onChange={(e) => setCourseFormat(e.target.value)}
                >
                  <option value="対面">対面</option>
                  <option value="オンライン">オンライン</option>
                  <option value="オンデマンド">オンデマンド</option>
                  <option value="ハイブリッド">ハイブリッド</option>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">課題量（1〜5）</label>
                <Select
                  value={String(homeworkAmount)}
                  onChange={(e) => setHomeworkAmount(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">テスト難易度（1〜5）</label>
                <Select
                  value={String(examDifficulty)}
                  onChange={(e) => setExamDifficulty(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">成績・点数範囲</label>
                <Select value={scoreRange} onChange={(e) => setScoreRange(e.target.value)}>
                  <option value="90〜100">90〜100</option>
                  <option value="80〜90">80〜90</option>
                  <option value="70〜80">70〜80</option>
                  <option value="60〜70">60〜70</option>
                  <option value="〜59（落単）">〜59（落単）</option>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">履修年度</label>
                <Select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                >
                  <option value="2026年度">2026年度</option>
                  <option value="2025年度">2025年度</option>
                  <option value="2024年度">2024年度</option>
                  <option value="2023年度以前">2023年度以前</option>
                </Select>
              </div>

              <div className="flex items-center gap-2 pt-6">
                <input
                  id="isRetake"
                  type="checkbox"
                  checked={isRetake}
                  onChange={(e) => setIsRetake(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <label htmlFor="isRetake" className="text-sm text-slate-700">
                  再履修で受講した
                </label>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">
                授業の感想・アドバイス（10文字以上）
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
                placeholder="授業の分かりやすさ、課題・テストの対策、出席の厳しさなど..."
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/" className={buttonVariants({ variant: "outline" })}>
                キャンセル
              </Link>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "送信中..." : "口コミを投稿する"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
