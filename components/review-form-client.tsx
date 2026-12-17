"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Search, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StarInput } from "@/components/star-rating";
import { MOCK_COURSES, getCourseById } from "@/lib/mock-data";

export function ReviewFormClient() {
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get("courseId") ?? "";

  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId);
  const [courseSearch, setCourseSearch] = useState("");
  const [rating, setRating] = useState(4);
  const [easiness, setEasiness] = useState(4.0);
  const [satisfaction, setSatisfaction] = useState(4.0);
  const [costPerformance, setCostPerformance] = useState(4.0);
  const [classFormat, setClassFormat] = useState("対面");
  const [assignmentFrequency, setAssignmentFrequency] = useState("毎回");
  const [examCount, setExamCount] = useState("2回");
  const [scoreRange, setScoreRange] = useState("80〜89");
  const [academicYear, setAcademicYear] = useState("2025年度");
  const [isRetake, setIsRetake] = useState(false);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const selectedCourse = useMemo(
    () => (selectedCourseId ? getCourseById(selectedCourseId) : undefined),
    [selectedCourseId],
  );

  const matchedCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return MOCK_COURSES;
    return MOCK_COURSES.filter((course) =>
      `${course.name} ${course.teacher} ${course.term}`
        .toLowerCase()
        .includes(q),
    );
  }, [courseSearch]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCourse) {
      setError("口コミを投稿する授業を選択してください。");
      return;
    }
    if (comment.trim().length < 10) {
      setError("授業の感想は10文字以上で入力してください。");
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-4 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600 hover:underline">
          授業検索トップ
        </Link>{" "}
        / <span className="text-slate-700">口コミ投稿</span>
      </div>

      <h1 className="text-2xl font-bold text-slate-900">口コミを投稿する</h1>
      <p className="mt-1 text-xs text-slate-500">
        投稿はすべて匿名として表示されます（OpenAI Moderation API 連携予定）。
      </p>

      {/* トップから来た場合の対象授業検索・選択（PDF Page 5 注釈） */}
      {!selectedCourse ? (
        <Card className="mt-6">
          <CardContent className="p-5 sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">
              1. 対象の授業を検索して選択してください
            </h2>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="授業名・教員名で絞り込み..."
                className="pl-9"
              />
            </div>

            <div className="mt-4 divide-y divide-slate-200 rounded-md border border-slate-200">
              {matchedCourses.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => {
                    setSelectedCourseId(course.id);
                    setError(null);
                  }}
                  className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-blue-50 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {course.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {course.teacher} ・ {course.schedule}（{course.term}）
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-600">
                    選択
                  </span>
                </button>
              ))}
              {matchedCourses.length === 0 && (
                <p className="p-4 text-center text-xs text-slate-500">
                  該当する授業がありません。
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="mt-6">
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {selectedCourse.name}
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  {selectedCourse.teacher}・{selectedCourse.schedule}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedCourseId("");
                  setSubmitted(false);
                }}
              >
                授業を変更
              </Button>
            </div>

            {submitted ? (
              <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                <h3 className="mt-2 text-base font-bold text-emerald-900">
                  口コミ入力を受け付けました（UIプロトタイプ）
                </h3>
                <p className="mt-1 text-xs text-emerald-800">
                  DB 連携（Prisma）および OpenAI Moderation API 導入後に Supabase へ保存されます。
                </p>
                <div className="mt-4 flex justify-center gap-3">
                  <Link
                    href={`/courses/${selectedCourse.id}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    授業詳細へ戻る
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setSubmitted(false);
                      setComment("");
                    }}
                  >
                    続けて入力する
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-6">
                {/* 総合評価（★1〜5） */}
                <div>
                  <p className="mb-2 text-sm font-bold text-slate-900">
                    総合評価（★1〜5）
                  </p>
                  <div className="flex items-center gap-3">
                    <StarInput value={rating} onChange={setRating} />
                    <span className="text-sm font-semibold text-orange-600">
                      {rating}.0 / 5.0
                    </span>
                  </div>
                </div>

                {/* 楽単度・満足度・時間対効果（入力スライダー） */}
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <label htmlFor="easiness">楽単度</label>
                      <span className="tabular-nums">{easiness.toFixed(1)} / 5.0</span>
                    </div>
                    <input
                      id="easiness"
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={easiness}
                      onChange={(e) => setEasiness(Number(e.target.value))}
                      className="mt-1 w-full accent-blue-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <label htmlFor="satisfaction">満足度</label>
                      <span className="tabular-nums">
                        {satisfaction.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <input
                      id="satisfaction"
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={satisfaction}
                      onChange={(e) => setSatisfaction(Number(e.target.value))}
                      className="mt-1 w-full accent-red-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <label htmlFor="costPerformance">時間対効果</label>
                      <span className="tabular-nums">
                        {costPerformance.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <input
                      id="costPerformance"
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={costPerformance}
                      onChange={(e) =>
                        setCostPerformance(Number(e.target.value))
                      }
                      className="mt-1 w-full accent-emerald-700"
                    />
                  </div>
                </div>

                {/* 授業形態・課題・テスト */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="classFormat"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      授業形態
                    </label>
                    <Select
                      id="classFormat"
                      value={classFormat}
                      onChange={(e) => setClassFormat(e.target.value)}
                      className="w-full bg-slate-100"
                    >
                      <option value="対面">対面</option>
                      <option value="Zoom">Zoom</option>
                      <option value="オンデマンド">オンデマンド</option>
                      <option value="ハイブリッド">ハイブリッド</option>
                    </Select>
                  </div>

                  <div>
                    <label
                      htmlFor="assignmentFrequency"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      課題
                    </label>
                    <Select
                      id="assignmentFrequency"
                      value={assignmentFrequency}
                      onChange={(e) => setAssignmentFrequency(e.target.value)}
                      className="w-full bg-slate-100"
                    >
                      <option value="毎回">毎回</option>
                      <option value="隔週">隔週</option>
                      <option value="数回">数回</option>
                      <option value="なし">なし</option>
                    </Select>
                  </div>

                  <div>
                    <label
                      htmlFor="examCount"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      テスト
                    </label>
                    <Select
                      id="examCount"
                      value={examCount}
                      onChange={(e) => setExamCount(e.target.value)}
                      className="w-full bg-slate-100"
                    >
                      <option value="なし">なし</option>
                      <option value="1回">1回</option>
                      <option value="2回">2回</option>
                      <option value="3回">3回</option>
                    </Select>
                  </div>
                </div>

                {/* 履修年度・点数範囲 */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="academicYear"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      履修年度
                    </label>
                    <Select
                      id="academicYear"
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      className="w-full"
                    >
                      <option value="2026年度">2026年度</option>
                      <option value="2025年度">2025年度</option>
                      <option value="2024年度">2024年度</option>
                      <option value="2023年度">2023年度</option>
                    </Select>
                  </div>

                  <div>
                    <label
                      htmlFor="scoreRange"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      点数（目安）
                    </label>
                    <Select
                      id="scoreRange"
                      value={scoreRange}
                      onChange={(e) => setScoreRange(e.target.value)}
                      className="w-full"
                    >
                      <option value="90〜100">90〜100</option>
                      <option value="80〜89">80〜89</option>
                      <option value="70〜79">70〜79</option>
                      <option value="60〜69">60〜69</option>
                      <option value="未回答">未回答</option>
                    </Select>
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRetake}
                        onChange={(e) => setIsRetake(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>再履修</span>
                    </label>
                  </div>
                </div>

                {/* 授業の感想 */}
                <div>
                  <label
                    htmlFor="comment"
                    className="mb-1.5 block text-sm font-bold text-slate-900"
                  >
                    授業の感想
                  </label>
                  <textarea
                    id="comment"
                    rows={5}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="テストの形式や過去問の必要性、受講する上での注意点"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />
                  <span>
                    誹謗中傷や不適切な表現は OpenAI Moderation API により自動ブロックされます。
                  </span>
                </div>

                {error && (
                  <p className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-3">
                  <Link
                    href={`/courses/${selectedCourse.id}`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    キャンセル
                  </Link>
                  <Button type="submit">投稿する</Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
