"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StarDisplay } from "@/components/star-rating";

type SortOption = "recommended" | "rating" | "easiness" | "reviews";

interface ApiCourse {
  id: string;
  name: string;
  teacher: string;
  credits: number;
  requirement: string;
  grade: number | null;
  semester: string | null;
  schedule: string | null;
  courseFormat: string | null;
  gradingPolicy: string | null;
  reviewCount: number;
  avgRating: number;
  avgEasiness: number;
  avgSatisfaction: number;
  avgCostPerf: number;
}

const YEAR_AND_TRACK_OPTIONS = ["1年", "2年", "3年", "4年"];
const TERM_OPTIONS = ["1年前期", "1年後期", "2年前期", "2年後期", "3年前期", "3年後期", "4年前期", "4年後期"];

export function CourseExplorer() {
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [queryInput, setQueryInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [yearOrTrack, setYearOrTrack] = useState("");
  const [term, setTerm] = useState("");
  const [requirement, setRequirement] = useState("");
  const [credits, setCredits] = useState("");
  const [teacher, setTeacher] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");

  useEffect(() => {
    async function fetchCourses() {
      try {
        setIsLoading(true);
        const res = await fetch("/api/courses");
        if (!res.ok) {
          throw new Error("授業データの取得に失敗しました");
        }
        const data: ApiCourse[] = await res.json();
        setCourses(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "エラーが発生しました");
      } finally {
        setIsLoading(false);
      }
    }
    fetchCourses();
  }, []);

  const teachers = useMemo(() => {
    return Array.from(new Set(courses.map((c) => c.teacher))).sort();
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const keyword = (appliedQuery || queryInput).trim().toLowerCase();

    const matched = courses.filter((course) => {
      const yearLevel = course.grade ? `${course.grade}年` : "";
      const courseTerm = `${yearLevel}${course.semester ?? ""}`;

      if (keyword) {
        const target =
          `${course.name} ${course.teacher} ${course.courseFormat ?? ""} ${course.gradingPolicy ?? ""}`.toLowerCase();
        if (!target.includes(keyword)) {
          return false;
        }
      }

      if (yearOrTrack && yearLevel !== yearOrTrack) {
        return false;
      }

      if (term && courseTerm !== term) {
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
      if (sortBy === "rating") return b.avgRating - a.avgRating;
      if (sortBy === "easiness") return b.avgEasiness - a.avgEasiness;
      if (sortBy === "reviews") return b.reviewCount - a.reviewCount;
      return b.avgRating * 2 + b.reviewCount - (a.avgRating * 2 + a.reviewCount);
    });
  }, [courses, appliedQuery, queryInput, yearOrTrack, term, requirement, credits, teacher, sortBy]);

  const handleReset = () => {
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
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setAppliedQuery(queryInput);
              }}
              placeholder="授業名・教員名で検索..."
              className="pl-9"
            />
          </div>
          <Button onClick={() => setAppliedQuery(queryInput)}>検索</Button>
          <Button variant="outline" onClick={handleReset}>
            クリア
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Select value={yearOrTrack} onChange={(e) => setYearOrTrack(e.target.value)}>
            <option value="">学年すべて</option>
            {YEAR_AND_TRACK_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>

          <Select value={term} onChange={(e) => setTerm(e.target.value)}>
            <option value="">開講期すべて</option>
            {TERM_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </Select>

          <Select value={requirement} onChange={(e) => setRequirement(e.target.value)}>
            <option value="">必修/選択すべて</option>
            <option value="必修">必修</option>
            <option value="選択">選択</option>
          </Select>

          <Select value={credits} onChange={(e) => setCredits(e.target.value)}>
            <option value="">単位数すべて</option>
            <option value="1">1単位</option>
            <option value="2">2単位</option>
            <option value="4">4単位</option>
          </Select>

          <Select value={teacher} onChange={(e) => setTeacher(e.target.value)}>
            <option value="">教員すべて</option>
            {teachers.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="rounded-md bg-slate-100 px-3 py-1 text-sm text-slate-700">
          全{courses.length}件中 <strong>{filteredCourses.length}</strong> 件表示
        </div>
        <Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="w-40"
        >
          <option value="recommended">おすすめ順</option>
          <option value="rating">総合評価順</option>
          <option value="easiness">楽単度順</option>
          <option value="reviews">口コミ件数順</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-slate-500">授業データを読み込み中...</div>
      ) : error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="py-12 text-center text-slate-500">
          条件に一致する授業が見つかりませんでした。
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCourses.map((course) => {
            const yearLevel = course.grade ? `${course.grade}年` : "";
            const courseTerm = `${yearLevel}${course.semester ?? ""}`;

            return (
              <Link key={course.id} href={`/courses/${course.id}`} className="block">
                <Card className="transition-colors hover:border-blue-400">
                  <CardContent className="space-y-2 p-5">
                    <h2 className="text-lg font-bold text-slate-900">{course.name}</h2>
                    <p className="text-sm text-slate-600">
                      {course.teacher}
                      {course.schedule ? `（${course.schedule}）` : ""}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">{course.requirement}</Badge>
                      {courseTerm && <Badge variant="outline">{courseTerm}</Badge>}
                      <Badge variant="outline">{course.credits}単位</Badge>
                      {course.courseFormat && (
                        <Badge variant="outline">{course.courseFormat}</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-1 text-sm">
                      <span className="text-slate-600">評価</span>
                      <StarDisplay value={course.avgRating} />
                      <span className="font-bold text-orange-500">
                        {course.avgRating.toFixed(1)}
                      </span>
                      <span className="text-slate-500">({course.reviewCount}件)</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
