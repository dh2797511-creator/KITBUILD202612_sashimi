"use client";

import React, { useMemo, useState } from "react";
import {
    cleanText,
    computeAverage,
    computeLatestYearMode,
    CourseSummary,
    decodeReviewMeta,
    extractSubjectGroup,
    extractSyllabusSections,
    getCategoryBadgeClass,
    getSubjectGroupClass,
    parseMetaBadges,
    ReviewItem,
} from "@/lib/reviewMeta";

type Props = {
    course: CourseSummary;
    reviews: ReviewItem[];
    loading: boolean;
    isFavorite: boolean;
    likedReviews: number[];
    profileName?: string;
    currentAuthorKey?: string | null;
    linkedAuthorKeys?: string[];
    onToggleFavorite: (id: number) => void;
    onToggleLikeReview: (id: number) => void;
    onOpenPostModal: (courseId: number) => void;
    onClose: () => void;
};

function StarRating({ rating, showValue = false }: { rating: number | null; showValue?: boolean }) {
    if (rating === null) return <span className="text-xs font-bold text-stone-600">未評価</span>;
    const filled = Math.max(0, Math.min(5, Math.round(rating)));
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                    <svg
                        key={n}
                        viewBox="0 0 20 20"
                        className={`w-4 h-4 ${n <= filled ? "text-amber-500/75 fill-amber-500/75" : "text-slate-300 fill-slate-200/80"}`}
                    >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 00-1.175 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 00-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z" />
                    </svg>
                ))}
            </span>
            {showValue && <span className="text-sm font-extrabold text-stone-700">{rating.toFixed(1)}</span>}
        </span>
    );
}

export function CourseDetailModal({
    course,
    reviews,
    loading,
    isFavorite,
    likedReviews,
    profileName,
    currentAuthorKey = null,
    linkedAuthorKeys = [],
    onToggleFavorite,
    onToggleLikeReview,
    onOpenPostModal,
    onClose,
}: Props) {
    const [reviewSort, setReviewSort] = useState<"newest" | "high" | "low">("newest");

    const badges = useMemo(
        () => ({
            ...parseMetaBadges(course),
            subjectGroup: extractSubjectGroup(course),
        }),
        [course]
    );
    const syllabus = useMemo(() => extractSyllabusSections(course), [course]);

    const subjectGroupLabel =
        badges.subjectGroup === "外国語" ? "外国語科目" : badges.subjectGroup;

    const aggregated = useMemo(() => {
        const modeLabel = badges.mode || "未設定";
        const latestFormat = computeLatestYearMode(reviews, (m) => m.format);
        const displayFormat = modeLabel === "対面" ? "選択なし" : latestFormat ?? modeLabel;
        const latestAssign = computeLatestYearMode(reviews, (m) => m.assignmentCount);
        const latestExam = computeLatestYearMode(reviews, (m) => m.examCount);

        const parsed = reviews.map((r) => decodeReviewMeta(r.comment));
        return {
            format: displayFormat,
            assignment: latestAssign ? `${latestAssign}回` : "未設定",
            exam: latestExam ? `${latestExam}回` : "未設定",
            avgEasy: computeAverage(parsed.map((p) => p.easyRating)) ?? course.avgRating,
            avgSatisfaction: computeAverage(parsed.map((p) => p.satisfactionRating)) ?? course.avgRating,
            avgTimeValue: computeAverage(parsed.map((p) => p.timeValueRating)),
        };
    }, [badges.mode, reviews, course.avgRating]);

    const sortedReviews = useMemo(() => {
        const list = [...reviews];
        if (reviewSort === "high") return list.sort((a, b) => b.rating - a.rating);
        if (reviewSort === "low") return list.sort((a, b) => a.rating - b.rating);
        return list.sort((a, b) => b.id - a.id);
    }, [reviews, reviewSort]);

    return (
        <div onClick={onClose} className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-6">
            <div onClick={(e) => e.stopPropagation()} className="bg-[#FAF9F7] rounded-2xl max-w-4xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 border border-stone-200/80">
                <div className="flex items-center justify-between gap-4">
                    <div className="text-xs text-stone-400">授業検索トップ / {cleanText(course.title)}</div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="閉じる"
                        className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 inline-flex items-center justify-center text-lg leading-none"
                    >
                        ×
                    </button>
                </div>

                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 text-left">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {badges.category && (
                                <span
                                    className={`h-6 px-2.5 inline-flex items-center rounded-md text-[11px] font-bold border opacity-85 ${getCategoryBadgeClass(badges.category)}`}
                                >
                                    {badges.category}
                                </span>
                            )}
                            {badges.subjectGroup && subjectGroupLabel && (
                                <span
                                    className={`h-6 px-2.5 inline-flex items-center rounded-md text-[11px] font-bold border opacity-85 ${getSubjectGroupClass(badges.subjectGroup)}`}
                                >
                                    {subjectGroupLabel}
                                </span>
                            )}
                            {[badges.termBadge, badges.mode, badges.credits]
                                .filter((b): b is string => Boolean(b))
                                .map((badge, i) => (
                                    <span
                                        key={`${badge}-${i}`}
                                        className="h-6 px-2.5 inline-flex items-center rounded-md text-[11px] font-bold border bg-stone-100 text-stone-600 border-stone-200/80"
                                    >
                                        {badge}
                                    </span>
                                ))}
                        </div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h2 className="text-2xl font-extrabold text-stone-800">{cleanText(course.title)}</h2>
                        </div>
                        <p className="text-sm text-stone-500">担当教員: {cleanText(course.teacher) || "未設定"}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => onToggleFavorite(course.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${isFavorite
                            ? "border-rose-200/80 bg-rose-50/70 text-rose-700/80"
                            : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                            }`}
                    >
                        {isFavorite ? "♥ 保存済" : "♡ お気に入り登録"}
                    </button>
                </div>

                <div className="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-4">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-extrabold text-stone-700">総合評価</span>
                            <StarRating rating={course.avgRating} showValue />
                        </div>
                        <span className="text-xs font-bold text-stone-500">口コミ({course.reviewCount}件)</span>
                    </div>
                    {[
                        { label: "楽単度", value: aggregated.avgEasy, barClass: "bg-gradient-to-r from-slate-400/85 to-slate-500/75" },
                        { label: "満足度", value: aggregated.avgSatisfaction, barClass: "bg-gradient-to-r from-rose-300/85 to-stone-400/80" },
                        { label: "時間対効果", value: aggregated.avgTimeValue, barClass: "bg-gradient-to-r from-[#9BB8A8] to-[#B7C9BE]" },
                    ].map((row) => (
                        <div key={row.label} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
                                <span>{row.label}</span>
                                <span>{row.value !== null ? `${row.value.toFixed(1)} / 5.0` : "未集計"}</span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all ${row.barClass}`}
                                    style={{ width: `${row.value !== null ? Math.min(100, Math.max(0, (row.value / 5) * 100)) : 0}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-stone-200/80 bg-stone-50/80 p-3.5 text-center">
                        <div className="text-xs font-bold text-stone-500">授業形態</div>
                        <div className="text-sm font-extrabold text-stone-700 mt-1">{aggregated.format}</div>
                    </div>
                    <div className="rounded-xl border border-stone-200/80 bg-stone-50/80 p-3.5 text-center">
                        <div className="text-xs font-bold text-stone-500">課題</div>
                        <div className="text-sm font-extrabold text-stone-700 mt-1">{aggregated.assignment}</div>
                    </div>
                    <div className="rounded-xl border border-stone-200/80 bg-stone-50/80 p-3.5 text-center">
                        <div className="text-xs font-bold text-stone-500">テスト</div>
                        <div className="text-sm font-extrabold text-stone-700 mt-1">{aggregated.exam}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-3">
                    <h3 className="text-sm font-extrabold text-stone-800">シラバス概要</h3>
                    <div className="space-y-3 text-xs text-stone-600">
                        <div>
                            <div className="font-bold text-stone-500">授業：</div>
                            <p className="mt-1 whitespace-pre-line leading-relaxed">{(syllabus.overview ?? "").replace(/^\s*\[科目区分\s*:[^\]]+\]\s*\r?\n?/gm, "").replace(/\[科目区分\s*:[^\]]+\]\s*/g, "").trim()}</p>
                        </div>
                        <div>
                            <div className="font-bold text-stone-500">成績評価方法および基準：</div>
                            <p className="mt-1 whitespace-pre-line leading-relaxed">{syllabus.grading}</p>
                        </div>
                        <div>
                            <div className="font-bold text-stone-500">教科書：</div>
                            <p className="mt-1 whitespace-pre-line leading-relaxed">{syllabus.textbook}</p>
                        </div>
                    </div>
                    {syllabus.url ? (
                        <a href={syllabus.url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-bold text-slate-700 hover:underline">
                            シラバスを開く
                        </a>
                    ) : (
                        <span className="inline-block text-xs font-bold text-stone-400">シラバスURL未登録</span>
                    )}
                </div>

                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                        <h3 className="text-lg font-extrabold text-slate-900 shrink-0">
                            受講生からの口コミ
                        </h3>
                        <div className="flex items-center gap-2 shrink-0">
                            <div className="relative inline-block">
                                <select
                                    value={reviewSort}
                                    onChange={(e) => setReviewSort(e.target.value as "newest" | "high" | "low")}
                                    className="h-9 pl-3 pr-9 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 whitespace-nowrap appearance-none focus:outline-none focus:border-slate-400"
                                >
                                    <option value="newest">新着順</option>
                                    <option value="high">評価が高い順</option>
                                    <option value="low">評価が低い順</option>
                                </select>
                                <svg
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 8l4 4 4-4" />
                                </svg>
                            </div>
                            <button
                                type="button"
                                onClick={() => onOpenPostModal(course.id)}
                                className="h-9 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                            >
                                口コミを追加する
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <p className="text-xs text-stone-500">口コミを読み込み中...</p>
                    ) : sortedReviews.length === 0 ? (
                        <p className="text-xs text-stone-500">まだ口コミはありません。</p>
                    ) : (
                        <div className="space-y-2.5">
                            {sortedReviews.map((r) => {
                                const parsed = decodeReviewMeta(r.comment);
                                const keyMatch = (r.comment ?? "").match(/\[投稿者キー:([^\]]+)\]/);
                                const reviewKey = keyMatch?.[1]?.trim() ?? "";
                                const ownedKeys = new Set(
                                    [currentAuthorKey, ...linkedAuthorKeys]
                                        .map((k) => (typeof k === "string" ? k.trim() : ""))
                                        .filter(Boolean)
                                );
                                const isOwnReview = Boolean(reviewKey && ownedKeys.has(reviewKey));
                                const authorName = isOwnReview && profileName?.trim()
                                    ? cleanText(profileName)
                                    : cleanText(parsed.userName || "情報太郎");
                                const liked = likedReviews.includes(r.id);
                                return (
                                    <div key={r.id} className="p-4 rounded-xl border border-stone-200/80 bg-white space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <div className="inline-flex items-center gap-2.5 text-sm font-bold text-stone-700">
                                                        <span className="w-7 h-7 rounded-full bg-stone-100 text-stone-500 inline-flex items-center justify-center">
                                                            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                                                <circle cx="12" cy="8.5" r="3.5" />
                                                                <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" strokeLinecap="round" />
                                                            </svg>
                                                        </span>
                                                        <span>{authorName}</span>
                                                    </div>
                                                    {parsed.retake && (
                                                        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200 text-[11px] font-bold">
                                                            再履修
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-bold">
                                                    {parsed.scoreRange && (
                                                        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200/80">
                                                            点数: {parsed.scoreRange}
                                                        </span>
                                                    )}
                                                    {parsed.assignmentCount && (
                                                        <span className="px-2 py-0.5 rounded-md bg-stone-100/90 text-stone-600">
                                                            課題量: {parsed.assignmentCount}回
                                                        </span>
                                                    )}
                                                    {parsed.examCount && (
                                                        <span className="px-2 py-0.5 rounded-md bg-stone-100/90 text-stone-600">
                                                            テスト: {parsed.examCount}回
                                                        </span>
                                                    )}
                                                    {(parsed.easyRating || parsed.satisfactionRating || parsed.timeValueRating) && (
                                                        <span className="px-2 py-0.5 rounded-md bg-stone-100/90 text-stone-600">
                                                            楽単 {parsed.easyRating ?? "-"} / 満足 {parsed.satisfactionRating ?? "-"} / タイパ {parsed.timeValueRating ?? "-"}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <StarRating rating={r.rating} />
                                        </div>
                                        <p className="text-xs text-stone-700 whitespace-pre-wrap">{parsed.body || "コメントなし"}</p>
                                        <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-[11px] text-stone-400">
                                            <button
                                                type="button"
                                                onClick={() => onToggleLikeReview(r.id)}
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition-colors ${liked
                                                    ? "border-stone-300 bg-stone-100 text-stone-800"
                                                    : "border-stone-200 text-stone-600 hover:bg-stone-50"
                                                    }`}
                                            >
                                                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white stroke-stone-500" strokeWidth="1.6">
                                                    <path d="M7 11v10H4a1 1 0 01-1-1v-8a1 1 0 011-1h3zm2 10h8.28a2 2 0 001.97-1.66l1.2-7A2 2 0 0018.48 10H14V6.5A2.5 2.5 0 0011.5 4L9 11v10z" />
                                                </svg>
                                                <span>参考になった ({typeof r.helpfulCount === "number" ? r.helpfulCount : (liked ? 1 : 0)})</span>
                                            </button>
                                            <span>{parsed.courseYear || new Date(r.createdAt).toLocaleDateString("ja-JP")}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}