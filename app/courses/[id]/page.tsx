import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CourseDetailClient } from "@/components/course-detail-client";
import { MOCK_COURSES, MOCK_USER, getCourseById } from "@/lib/mock-data";

export function generateStaticParams() {
  return MOCK_COURSES.map((course) => ({ id: course.id }));
}

async function CourseDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const course = getCourseById(id);

  if (!course) {
    notFound();
  }

  const isFavorite = MOCK_USER.favoriteCourseIds.includes(course.id);

  return <CourseDetailClient course={course} initialFavorite={isFavorite} />;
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
