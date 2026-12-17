"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StarDisplay } from "@/components/star-rating";
import {
  MOCK_COURSES,
  getAllTeachers,
  getCourseStats,
} from "@/lib/mock-data";

type SortOption = "recommended" | "rating" | "easiness" | "reviews";

const YEAR_AND_TRACK_OPTIONS = [
  "1年",
  "2年",
  "3年",
  "4年",
  "共通",
  "情報システムコース",
  "知能情報コース",
  "メディア情報コース",
];

const TERM_OPTIONS = ["1年前期", "2年前期", "2年後期", "3年前期", "3年後期"];

export function CourseExplorer() {
  const [queryInput, setQueryInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [yearOrTrack, setYearOrTrack] = useState("");
  const [term, setTerm] = useState("");
  const [requirement, setRequirement] = useState("");
  const [credits, setCredits] = useState("");
  const [teacher, setTeacher] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");

  const teachers = useMemo(() => getAllTeachers(), []);

  const filteredCourses = useMemo(() => {
    const keyword = (appliedQuery || queryInput).trim().toLowerCase();

    const matched = MOCK_COURSES.filter((course) => {
      if (keyword) {
        const target =
          `${course.name} ${course.teacher} ${course.courseTrack} ${course.syllabusSummary}`.toLowerCase();
        if (!target.includes(keyword)) {
          return false;
        }
      }

      if (
        yearOrTrack &&
        course.yearLevel !== yearOrTrack &&
        course.courseTrack !== yearOrTrack
      ) {
        return false;
      }

      if (term && course.term !== term) {
        return false;
      }

      if (requirement && course.requirement !== requirement) {
        return false;
      }

      if (credits && String(course.credits) !== credits) {
        return false;
      }

      if (teacher && course.teacher !== teacher) {
        return false;
      }

      return true;
    });

    return [...matched].sort((a, b) => {
      const statsA = getCourseStats(a);
      const statsB = getCourseStats(b);

      switch (sortBy) {
        case "rating":
          return statsB.avgRating - statsA.avgRating;
        case "easiness":
          return statsB.avgEasiness - statsA.avgEasiness;
        case "reviews":
          return statsB.reviewCount - statsA.reviewCount;
        case "recommended":
        default:
          return (
            statsB.avgRating * 2 +
            statsB.reviewCount -
            (statsA.avgRating * 2 + statsA.reviewCount)
          );
      }
    });
  }, [
    appliedQuery,
    queryInput,
    yearOrTrack,
    term,
    requirement,
    credits,
    teacher,
    sortBy,
  ]);

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedQuery(queryInput);
  };

  const resetFilters = () => {
    setQueryInput("");
    setAppliedQuery("");
    setYearOrTrack("");
    setTerm("");
    setRequirement("");
    setCredits("");
    setTeacher("");
    setSortBy("recommended");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* 検索バー */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-blue-600" />
          <Input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="授業名・教員名・キーワードで検索"
            className="h-12 bg-white pl-11 text-base"
          />
        </div>
        <Button type="submit" className="h-12 px-8 text-base font-semibold">
          検索
        </Button>
      </form>

      {/* 絞り込みフィルター（PDF Page 2: 学年/コース、開講期、必修選択、単位、教員名） */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          <Select
            aria-label="学年またはコース"
            value={yearOrTrack}
            onChange={(e) => setYearOrTrack(e.target.value)}
          >
            <option value="">学年・コース</option>
            {YEAR_AND_TRACK_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>

          <Select
            aria-label="開講期"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          >
            <option value="">開講期</option>
            {TERM_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>

          <Select
            aria-label="必修選択"
            value={requirement}
            onChange={(e) => setRequirement(e.target.value)}
          >
            <option value="">必修・選択</option>
            <option value="必修">必修</option>
            <option value="選択">選択</option>
          </Select>

          <Select
            aria-label="単位数"
            value={credits}
            onChange={(e) => setCredits(e.target.value)}
          >
            <option value="">単位</option>
            <option value="1">1単位</option>
            <option value="2">2単位</option>
            <option value="4">4単位</option>
          </Select>

          <Select
            aria-label="教員名"
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            className="col-span-2 sm:col-span-1"
          >
            <option value="">教員名</option>
            {teachers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* 件数表示と並び替え */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700">
            全{MOCK_COURSES.length}件中{" "}
            <strong className="mx-1 text-slate-900">
              {filteredCourses.length}
            </strong>
            件表示
          </span>
          {(queryInput ||
            yearOrTrack ||
            term ||
            requirement ||
            credits ||
            teacher) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
            >
              条件をクリア
            </button>
          )}
        </div>

        <Select
          aria-label="並び替え"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
        >
          <option value="recommended">おすすめ順</option>
          <option value="rating">評価が高い順</option>
          <option value="easiness">楽単度が高い順</option>
          <option value="reviews">口コミが多い順</option>
        </Select>
      </div>

      {/* 授業カード一覧 */}
      <div className="mt-4 space-y-4">
        {filteredCourses.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-slate-500">
              条件に一致する授業が見つかりませんでした。検索条件を変更してお試しください。
            </CardContent>
          </Card>
        ) : (
          filteredCourses.map((course) => {
            const stats = getCourseStats(course);
            return (
              <Link
                key={course.id}
                href={`/courses/${course.id}`}
                className="block group"
              >
                <Card className="transition-colors group-hover:border-blue-400 group-hover:bg-blue-50/20">
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-col gap-2">
                      <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-700">
                        {course.name}
                      </h2>
                      <p className="text-sm text-slate-600">
                        {course.teacher}（{course.schedule}）
                      </p>

                      <div className="mt-1 flex flex-wrap gap-2">
                        <Badge variant="default">{course.requirement}</Badge>
                        <Badge variant="outline">{course.term}</Badge>
                        <Badge variant="outline">{course.credits}単位</Badge>
                        <Badge variant="secondary">{course.courseTrack}</Badge>
                      </div>

                      <div className="mt-2 flex items-center gap-2.5 text-sm">
                        <span className="font-medium text-slate-700">評価</span>
                        <StarDisplay value={stats.avgRating} />
                        <span className="font-bold text-orange-600 tabular-nums">
                          {stats.avgRating.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({stats.reviewCount}件)
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
