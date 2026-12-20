"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
    cleanText,
    CourseSummary,
    encodeReviewMeta,
    MediaFormat,
    parseMetaBadges,
    type ReviewItem,
} from "@/lib/reviewMeta";

type EditTarget = {
    reviewId: number;
    rating: number;
    comment: string;
};

type Props = {
    courses: CourseSummary[];
    reviewsByCourse?: Record<number, ReviewItem[]>;
    authEmail?: string | null;
    profileName: string;
    initialCourseId: number;
    lockedCourse: boolean;
    editTarget?: EditTarget | null;
    onSubmitted: (courseId: number) => Promise<void>;
    onClose: () => void;
};

const AUTHOR_KEY_STORAGE = "kitbuild_author_key_v1";
const normalizedTitle = (t?: string | null) =>
    cleanText(t).normalize("NFKC").toLowerCase();

function getOrCreateAuthorKey(): string {
    if (typeof window === "undefined") return "";
    const existing = window.localStorage.getItem(AUTHOR_KEY_STORAGE);
    if (existing && existing.trim()) return existing.trim();
    const generated =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `kb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(AUTHOR_KEY_STORAGE, generated);
    return generated;
}

function SelectArrow() {
    return (
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-md text-slate-400 group-focus-within:text-slate-700">
            <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                className="h-3.5 w-3.5"
            >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.5 7.5L10 12.5L14.5 7.5" />
            </svg>
        </span>
    );
}

function StarPicker({
    value,
    onChange,
    label,
}: {
    value: number;
    onChange: (n: number) => void;
    label: string;
}) {
    return (
        <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 w-24">{label}</span>
            <div className="inline-flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => onChange(value === n ? 0 : n)}
                        className="p-0.5"
                        aria-label={`${label} ${n}`}
                    >
                        <svg
                            viewBox="0 0 20 20"
                            className={`w-4 h-4 ${n <= value
                                ? "text-amber-500/80 fill-amber-500/80"
                                : "text-slate-300 fill-slate-200"
                                }`}
                        >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 00-1.175 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 00-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z" />
                        </svg>
                    </button>
                ))}
            </div>
        </div>
    );
}

const toHalfWidthDigits = (value: string) =>
    value.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));

const digitsOnly = (raw: string) => toHalfWidthDigits(raw).replace(/[^\d]/g, "");

const FIELD_CLASS =
    "w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-slate-500";

function parseInitialComment(raw?: string) {
    if (!raw) {
        return {
            body: "",
            courseYear: "",
            retake: false,
            scoreRange: "",
            format: "オンデマンド" as MediaFormat,
            assignmentCount: "",
            examCount: "",
            easyRating: 0,
            satisfactionRating: 0,
            timeValueRating: 0,
        };
    }
    const yearMatch = raw.match(/\[(?:年度|履修年度):([^\]]+)\]/);
    const retakeMatch = raw.match(/\[再履修(?::あり)?\]/);
    const scoreMatch = raw.match(/\[点数:([^\]]+)\]/);
    const formatMatch = raw.match(/\[形式:([^\]]+)\]/);
    const assignMatch = raw.match(/\[課題:(\d+)(?:回)?\]/);
    const examMatch = raw.match(/\[テスト:(\d+)(?:回)?\]/);
    const easyMatch = raw.match(/\[楽単:([1-5])\]/);
    const satMatch = raw.match(/\[満足:([1-5])\]/);
    const tvMatch = raw.match(/\[タイパ:([1-5])\]/);

    const body = raw
        .replace(/\[投稿者キー:[^\]]+\]\s*/g, "")
        .replace(/^(?:\[[^\]]+\]\s*)+/, "")
        .trim();

    const rawFormat = formatMatch?.[1]?.trim();
    const format: MediaFormat = rawFormat === "Zoom" ? "Zoom" : "オンデマンド";

    return {
        body,
        courseYear: yearMatch?.[1]?.trim() ?? "",
        retake: Boolean(retakeMatch),
        scoreRange: scoreMatch?.[1]?.trim() ?? "",
        format,
        assignmentCount: assignMatch?.[1] ?? "",
        examCount: examMatch?.[1] ?? "",
        easyRating: easyMatch ? Number(easyMatch[1]) : 0,
        satisfactionRating: satMatch ? Number(satMatch[1]) : 0,
        timeValueRating: tvMatch ? Number(tvMatch[1]) : 0,
    };
}

export function ReviewPostModal({
    courses,
    reviewsByCourse = {},
    authEmail = null,
    profileName,
    initialCourseId,
    lockedCourse,
    editTarget = null,
    onSubmitted,
    onClose,
}: Props) {
    const initialParsed = useMemo(() => parseInitialComment(editTarget?.comment), [editTarget?.comment]);

    const [courseQuery, setCourseQuery] = useState("");
    const [selectedCourseId, setSelectedCourseId] = useState<number>(initialCourseId || 0);
    const [searchResults, setSearchResults] = useState<CourseSummary[]>([]);
    const [hasSearched, setHasSearched] = useState(false);

    const [editingReviewId, setEditingReviewId] = useState<number | null>(editTarget?.reviewId ?? null);
    const [courseYear, setCourseYear] = useState(initialParsed.courseYear);
    const [retake, setRetake] = useState(initialParsed.retake);
    const [scoreRange, setScoreRange] = useState(initialParsed.scoreRange);
    const [format, setFormat] = useState<MediaFormat>(initialParsed.format);
    const [assignmentCount, setAssignmentCount] = useState(initialParsed.assignmentCount);
    const [examCount, setExamCount] = useState(initialParsed.examCount);
    const [easyRating, setEasyRating] = useState(initialParsed.easyRating);
    const [satisfactionRating, setSatisfactionRating] = useState(initialParsed.satisfactionRating);
    const [timeValueRating, setTimeValueRating] = useState(initialParsed.timeValueRating);
    const [comment, setComment] = useState(initialParsed.body);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [conflictReviewId, setConflictReviewId] = useState<number | null>(null);

    const isEditing = editingReviewId !== null;

    useEffect(() => {
        if (initialCourseId) {
            setSelectedCourseId(initialCourseId);
        }
    }, [initialCourseId]);

    useEffect(() => {
        if (editTarget) {
            setEditingReviewId(editTarget.reviewId);
            setConflictReviewId(null);
            const parsed = parseInitialComment(editTarget.comment);
            setCourseYear(parsed.courseYear);
            setRetake(parsed.retake);
            setScoreRange(parsed.scoreRange);
            setFormat(parsed.format);
            setAssignmentCount(parsed.assignmentCount);
            setExamCount(parsed.examCount);
            setEasyRating(parsed.easyRating);
            setSatisfactionRating(parsed.satisfactionRating);
            setTimeValueRating(parsed.timeValueRating);
            setComment(parsed.body);
        }
    }, [editTarget]);

    const runCourseSearch = () => {
        const q = courseQuery.normalize("NFKC").trim().toLowerCase();
        setHasSearched(true);
        if (!q) {
            setSearchResults([]);
            return;
        }
        const hits = courses.filter((c) => {
            const hay = [
                c.title,
                c.teacher ?? "",
                c.semester ?? "",
                c.scheduleText ?? "",
                c.syllabusSummary ?? "",
            ]
                .join(" ")
                .normalize("NFKC")
                .toLowerCase();
            return hay.includes(q);
        });
        setSearchResults(hits.slice(0, 30));
    };

    const selectedCourse = useMemo(
        () => courses.find((c) => c.id === selectedCourseId) ?? null,
        [courses, selectedCourseId]
    );

    const isFaceToFace = selectedCourse
        ? parseMetaBadges(selectedCourse).mode === "対面"
        : false;

    const selectedRatings = [easyRating, satisfactionRating, timeValueRating].filter(
        (n) => n > 0
    );
    const avg =
        selectedRatings.length > 0
            ? Number(
                (
                    selectedRatings.reduce((acc, n) => acc + n, 0) /
                    selectedRatings.length
                ).toFixed(1)
            )
            : null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);

        const targetCourseId = lockedCourse || isEditing ? initialCourseId : selectedCourseId;
        if (!targetCourseId) {
            setErrorMsg("対象講義を検索して候補から選択してください。");
            return;
        }

        const authorName = profileName.trim() || "情報太郎";
        const authorKey = getOrCreateAuthorKey();

        if (!isEditing && selectedCourse) {
            const targetNormTitle = normalizedTitle(selectedCourse.title);
            const sameTitleCourses = courses.filter(
                (c) => c.id !== targetCourseId && normalizedTitle(c.title) === targetNormTitle
            );
            const pastSameTitleReviews = sameTitleCourses.flatMap((c) => reviewsByCourse[c.id] ?? []);
            const myPastReviews = pastSameTitleReviews.filter((r) => {
                const raw = r.comment ?? "";
                const keyMatch = authorKey && raw.includes(`[投稿者キー:${authorKey}]`);
                const nameMatch = !raw.includes("[投稿者キー:") && raw.includes(`[投稿者:${authorName}]`);
                return Boolean(keyMatch || nameMatch);
            });
            const hasConflictYearWithoutRetake = myPastReviews.some((r) => {
                const m = r.comment?.match(/\[年度:([^\]]+)\]/);
                const pastYear = m?.[1]?.trim() ?? "";
                return Boolean(courseYear && pastYear && pastYear === courseYear && !retake);
            });
            if (hasConflictYearWithoutRetake) {
                setErrorMsg(
                    "同じ科目名（教員違い・同教員）の口コミは、履修年度が異なるか「再履修で受講した」にチェックを入れないと投稿できません。"
                );
                return;
            }
        }

        const trimmed = comment.trim();
        if (selectedRatings.length === 0) {
            setErrorMsg("評価（楽単度・満足度・時間対効果）を1つ以上選択してください");
            return;
        }
        if (!trimmed) {
            setErrorMsg("口コミ内容を入力してください");
            return;
        }

        const encodedComment = encodeReviewMeta(trimmed, {
            userName: authorName,
            courseYear,
            retake,
            scoreRange,
            format: isFaceToFace ? null : format,
            assignmentCount: digitsOnly(assignmentCount),
            examCount: digitsOnly(examCount),
            easyRating,
            satisfactionRating,
            timeValueRating,
        });
        const normalizedEmail = authEmail?.trim().toLowerCase() ?? "";
        const cleanedComment = encodedComment.replace(/\[投稿者メール:[^\]]+\]\s*/g, "").trim();
        const finalComment = normalizedEmail
            ? `${cleanedComment}\n[投稿者メール:${normalizedEmail}]`
            : cleanedComment;

        const fallbackRating = avg ?? editTarget?.rating ?? 3;
        const ratingInt = Math.max(1, Math.min(5, Math.round(fallbackRating)));

        setSubmitting(true);
        try {
            const url = `/api/courses/${targetCourseId}/reviews`;
            const res = await fetch(url, {
                method: isEditing ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...(isEditing ? { reviewId: editingReviewId } : {}),
                    rating: ratingInt,
                    comment: finalComment,
                    authorKey,
                    authorName,
                }),
            });
            const data = await res.json().catch(() => ({}));

            if (res.status === 409) {
                const existingId = typeof data.existingReviewId === "number" ? data.existingReviewId : null;
                setConflictReviewId(existingId);
                setErrorMsg(data.error || "すでに投稿済みです（修正してください）");
                return;
            }

            if (!res.ok) throw new Error(data.error || "口コミの保存に失敗しました");
            await onSubmitted(targetCourseId);
            onClose();
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "投稿に失敗しました");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-6"
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="bg-[#FAF9F7] border border-stone-200 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
            >
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">
                        {isEditing ? "口コミを修正する" : "口コミを投稿する"}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="閉じる"
                        className="w-8 h-8 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 inline-flex items-center justify-center text-base leading-none"
                    >
                        ×
                    </button>
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">対象講義</label>
                    {lockedCourse || isEditing ? (
                        <div className="h-10 px-3.5 rounded-xl bg-slate-100 border border-slate-200 flex items-center text-xs font-bold text-slate-800 truncate">
                            {selectedCourse
                                ? `${cleanText(selectedCourse.title)}${selectedCourse.teacher ? `（${cleanText(selectedCourse.teacher)}）` : ""
                                }`
                                : "講義未選択"}
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={courseQuery}
                                    disabled={lockedCourse}
                                    onChange={(e) => {
                                        setCourseQuery(e.target.value);
                                        setHasSearched(false);
                                        setConflictReviewId(null);
                                        setErrorMsg(null);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            runCourseSearch();
                                        }
                                    }}
                                    placeholder="講義名や教員名を入力"
                                    className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100"
                                />
                                {!lockedCourse && (
                                    <button
                                        type="button"
                                        onClick={runCourseSearch}
                                        aria-label="講義を検索"
                                        className="h-10 w-10 rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center shrink-0"
                                    >
                                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                            <circle cx="11" cy="11" r="6.5" />
                                            <path d="M16 16l4.5 4.5" strokeLinecap="round" />
                                        </svg>
                                    </button>
                                )}
                            </div>

                            {!lockedCourse && hasSearched && (
                                <div className="mt-1.5 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 max-h-48 overflow-y-auto">
                                    {searchResults.length === 0 ? (
                                        <div className="px-3.5 py-2.5 text-xs text-slate-400">
                                            当てはまる授業がありません
                                        </div>
                                    ) : (
                                        searchResults.map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedCourseId(c.id);
                                                    setCourseQuery(cleanText(c.title));
                                                    setSearchResults([]);
                                                    setHasSearched(false);
                                                    setConflictReviewId(null);
                                                    setErrorMsg(null);
                                                }}
                                                className="w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                                            >
                                                <span className="truncate font-medium">{cleanText(c.title)}</span>
                                                <span className="text-[11px] text-slate-400 shrink-0">{cleanText(c.teacher) || ""}</span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">履修年度</label>
                    <div className="group relative">
                        <select
                            value={courseYear}
                            onChange={(e) => setCourseYear(e.target.value)}
                            className={`${FIELD_CLASS} pr-9 appearance-none`}
                        >
                            <option value="">選択してください</option>
                            <option value="2026年度">2026年度</option>
                            <option value="2025年度">2025年度</option>
                            <option value="2024年度">2024年度</option>
                            <option value="2023年度">2023年度</option>
                            <option value="2022年度">2022年度</option>
                        </select>
                        <SelectArrow />
                    </div>
                </div>

                <div className="flex items-end gap-3">
                    <div className="flex-1 min-w-0">
                        <label className="block text-xs font-bold mb-1">成績範囲</label>
                        <div className="group relative">
                            <select
                                value={scoreRange}
                                onChange={(e) => setScoreRange(e.target.value)}
                                className={`${FIELD_CLASS} pr-9 appearance-none`}
                            >
                                <option value="">選択してください</option>
                                <option value="90〜100点">90〜100点</option>
                                <option value="80〜89点">80〜89点</option>
                                <option value="70〜79点">70〜79点</option>
                                <option value="60〜69点">60〜69点</option>
                                <option value="60点未満">60点未満</option>
                                <option value="履修中">履修中</option>
                            </select>
                            <SelectArrow />
                        </div>
                    </div>
                    <label className="inline-flex items-center gap-1.5 h-9 shrink-0 whitespace-nowrap text-xs font-semibold text-slate-600">
                        <input
                            type="checkbox"
                            checked={retake}
                            onChange={(e) => setRetake(e.target.checked)}
                            className="w-3.5 h-3.5 rounded border-slate-300"
                        />
                        <span>再履修で受講した</span>
                    </label>
                </div>

                {!isFaceToFace && (
                    <div>
                        <label className="block text-xs font-bold mb-1">授業形式</label>
                        <div className="flex gap-2">
                            {(["オンデマンド", "Zoom"] as const).map((fmt) => (
                                <button
                                    key={fmt}
                                    type="button"
                                    onClick={() => setFormat(fmt)}
                                    className={`h-9 px-3.5 rounded-lg text-xs font-bold border ${format === fmt
                                        ? "bg-slate-700 text-white border-slate-700"
                                        : "bg-white text-slate-700 border-slate-300"
                                        }`}
                                >
                                    {fmt}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-bold mb-1">課題回数</label>
                        <input
                            type="text"
                            value={assignmentCount}
                            onChange={(e) => setAssignmentCount(toHalfWidthDigits(digitsOnly(e.target.value)))}
                            inputMode="numeric"
                            pattern="[0-9]*"
                            placeholder="例: 2"
                            className={`${FIELD_CLASS} placeholder:text-slate-400`}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold mb-1">テスト回数</label>
                        <input
                            type="text"
                            value={examCount}
                            onChange={(e) => setExamCount(toHalfWidthDigits(digitsOnly(e.target.value)))}
                            inputMode="numeric"
                            pattern="[0-9]*"
                            placeholder="例: 2"
                            className={`${FIELD_CLASS} placeholder:text-slate-400`}
                        />
                    </div>
                </div>

                <div className="space-y-2.5 rounded-xl bg-white border border-stone-200 p-4">
                    <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                        <span className="inline-flex items-center gap-2 text-sm font-black tracking-wide text-slate-900">
                            <span className="w-1 h-4 rounded-full bg-slate-600" />
                            評価
                        </span>
                        <span
                            className={`text-xs font-extrabold ${avg !== null ? "text-amber-600" : "text-slate-500"
                                }`}
                        >
                            {avg !== null ? `★${avg.toFixed(1)}` : "未評価"}
                        </span>
                    </div>
                    <StarPicker label="楽単度" value={easyRating} onChange={setEasyRating} />
                    <StarPicker
                        label="満足度"
                        value={satisfactionRating}
                        onChange={setSatisfactionRating}
                    />
                    <StarPicker
                        label="時間対効果"
                        value={timeValueRating}
                        onChange={setTimeValueRating}
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">感想・コメント</label>
                    <textarea
                        rows={4}
                        required
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="授業の分かりやすさ、課題・テストの対策、出席の厳しさなどを書いてください。"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-500"
                    />
                </div>

                {errorMsg && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-2">
                        <p className="text-xs font-bold text-rose-700">{errorMsg}</p>
                        {!isEditing && conflictReviewId !== null && (
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingReviewId(conflictReviewId);
                                    setConflictReviewId(null);
                                    setErrorMsg(null);
                                }}
                                className="h-8 px-3 rounded-lg bg-slate-700 text-white text-xs font-bold hover:bg-slate-800"
                            >
                                既存の口コミを修正モードに切り替える
                            </button>
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg text-xs font-bold bg-stone-200/80 text-slate-700 hover:bg-stone-200"
                    >
                        キャンセル
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="h-9 px-5 rounded-lg text-xs font-bold bg-slate-700 hover:bg-slate-800 text-white disabled:opacity-50"
                    >
                        {submitting ? "保存中..." : isEditing ? "変更を保存" : "投稿する"}
                    </button>
                </div>
            </form>
        </div>
    );
}