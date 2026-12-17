import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CourseDetailClient } from "@/components/course-detail-client";
import { prisma } from "@/lib/prisma";
import type { CourseItem } from "@/lib/mock-data";


async function CourseDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const dbCourse = await prisma.course.findUnique({
    where: { id },
    include: {
      reviews: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!dbCourse) {
    notFound();
  }

  const yearLevel = dbCourse.grade ? `${dbCourse.grade}年` : "";
  const term = `${yearLevel}${dbCourse.semester ?? ""}`;

  // Prisma のデータを既存の CourseDetailClient が受け取る CourseItem 型に変換
  const course = {
    id: dbCourse.id,
    name: dbCourse.name,
    teacher: dbCourse.teacher,
    credits: dbCourse.credits,
    requirement: dbCourse.requirement,
    yearLevel,
    term,
    schedule: dbCourse.schedule ?? "",
    courseFormat: dbCourse.courseFormat ?? "",
    courseTrack: dbCourse.courseFormat ?? "共通",
    syllabusUrl: dbCourse.syllabusUrl ?? "",
    syllabusSummary: dbCourse.gradingPolicy ?? "",
    gradingPolicy: dbCourse.gradingPolicy ?? "",
    reviews: dbCourse.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      easiness: r.easiness ?? 0,
      satisfaction: r.satisfaction ?? 0,
      costPerf: r.costPerf ?? 0,
      homeworkAmount: r.homeworkAmount ?? 0,
      examDifficulty: r.examDifficulty ?? 0,
      courseFormat: r.courseFormat ?? "",
      scoreRange: r.scoreRange ?? "",
      academicYear: r.academicYear ?? "",
      isRetake: r.isRetake,
      comment: r.comment,
      helpfulCount: r.helpfulCount,
      createdAt: r.createdAt.toISOString(),
    })),
  } as unknown as CourseItem;

  return <CourseDetailClient course={course} initialFavorite={false} />;
}

export default function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-slate-500">
          授業詳細を読み込み中...
        </div>
      }
    >
      <CourseDetailContent params={params} />
    </Suspense>
  );
}
