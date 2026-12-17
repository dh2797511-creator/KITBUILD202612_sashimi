import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const courses = await prisma.course.findMany({
      include: {
        reviews: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    const formatted = courses.map((course) => {
      const count = course.reviews.length;
      const avg = (key: "rating" | "easiness" | "satisfaction" | "costPerf") => {
        const vals = course.reviews
          .map((r) => r[key])
          .filter((v): v is number => typeof v === "number");
        if (vals.length === 0) return 0;
        return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
      };

      return {
        ...course,
        reviewCount: count,
        avgRating: avg("rating"),
        avgEasiness: avg("easiness"),
        avgSatisfaction: avg("satisfaction"),
        avgCostPerf: avg("costPerf"),
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("GET /api/courses error:", error);
    return NextResponse.json(
      { error: "授業データの取得に失敗しました" },
      { status: 500 }
    );
  }
}
