"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { normalizeCourseTitle } from "@/lib/courseTitle";

type InstructorProfile = {
    key: string;
    name: string;
    websiteUrl?: string | null;
    courseCount: number;
    reviewCount: number;
    ratingAvg: number | null;
    courses: Array<{
        id: string;
        title: string;
        ratingAvg: number | null;
        reviewCount: number;
    }>;
};

function safeExternalUrl(url?: string | null): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (!trimmed) return null;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
            return parsed.toString();
        }
        return null;
    } catch {
        return null;
    }
}

export default function InstructorProfilePage() {
    const params = useParams<{ key: string }>();
    const rawKey = decodeURIComponent(params?.key ?? "");
    const normalizedKey = normalizeCourseTitle(rawKey);

    const [profile, setProfile] = useState<InstructorProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!rawKey) return;
        let active = true;
        setLoading(true);
        setError(null);

        fetch(`/api/instructors?q=${encodeURIComponent(rawKey)}`, { cache: "no-store" })
            .then(async (res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then((data: { instructors?: InstructorProfile[] }) => {
                if (!active) return;
                const list = data.instructors ?? [];
                const matched =
                    list.find((i) => i.key === normalizedKey || i.key === rawKey) ??
                    list[0] ??
                    null;
                setProfile(matched);
            })
            .catch((e: unknown) => {
                if (!active) return;
                setError(e instanceof Error ? e.message : "読み込みに失敗しました");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [rawKey, normalizedKey]);

    const externalUrl = safeExternalUrl(profile?.websiteUrl);

    return (
        <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <Link
                    href="/courses"
                    className="text-sm font-bold text-stone-600 hover:text-stone-900 underline"
                >
                    ← 授業一覧へ戻る
                </Link>
            </div>

            {loading ? (
                <div className="rounded-2xl bg-white border border-stone-200 p-6 text-sm text-stone-500">
                    読み込み中...
                </div>
            ) : error ? (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-sm text-rose-800">
                    プロフィールの取得に失敗しました（{error}）
                </div>
            ) : !profile ? (
                <div className="rounded-2xl bg-white border border-stone-200 p-6 text-sm text-stone-500">
                    教員プロフィールが見つかりませんでした。
                </div>
            ) : (
                <>
                    <section className="rounded-2xl bg-white border border-stone-200 p-6 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-bold text-stone-400">教員プロフィール</p>
                                <h1 className="text-2xl font-extrabold text-stone-900">
                                    {profile.name}
                                </h1>
                            </div>

                            {externalUrl ? (
                                <a
                                    href={externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2.5"
                                >
                                    教員Webサイトを開く ↗
                                </a>
                            ) : (
                                <span className="text-xs text-stone-400">
                                    Webサイト未登録
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-center">
                            <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-3">
                                <div className="text-xs text-stone-500">担当授業</div>
                                <div className="text-lg font-extrabold text-stone-900">
                                    {profile.courseCount}
                                </div>
                            </div>
                            <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-3">
                                <div className="text-xs text-stone-500">口コミ数</div>
                                <div className="text-lg font-extrabold text-stone-900">
                                    {profile.reviewCount}
                                </div>
                            </div>
                            <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-3">
                                <div className="text-xs text-stone-500">平均評価</div>
                                <div className="text-lg font-extrabold text-stone-900">
                                    {profile.ratingAvg !== null ? profile.ratingAvg.toFixed(2) : "-"}
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-2xl bg-white border border-stone-200 p-6 space-y-3">
                        <h2 className="text-base font-extrabold text-stone-900">担当授業一覧</h2>
                        <ul className="space-y-2">
                            {profile.courses.map((course) => (
                                <li key={course.id}>
                                    <Link
                                        href={`/courses?courseId=${encodeURIComponent(course.id)}`}
                                        className="flex items-center justify-between rounded-xl border border-stone-200 px-4 py-3 text-sm hover:bg-stone-50"
                                    >
                                        <span className="font-bold text-stone-800">{course.title}</span>
                                        <span className="text-xs text-stone-500">
                                            {course.ratingAvg !== null
                                                ? `★${course.ratingAvg} (${course.reviewCount}件)`
                                                : `未評価 (${course.reviewCount}件)`}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                </>
            )}
        </main>
    );
}
