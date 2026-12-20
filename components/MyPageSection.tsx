"use client";

import React, { useEffect, useRef, useState } from "react";
import { cleanText, CourseSummary, decodeReviewMeta } from "@/lib/reviewMeta";

export type SubmittedReviewSummary = {
    id: number;
    courseId: number;
    courseTitle: string;
    rating: number;
    comment: string;
    createdAt?: string;
};

type Props = {
    userEmail?: string | null;
    profileName: string;
    onChangeProfileName: (name: string) => void;
    profileAvatar: string | null;
    onChangeProfileAvatar: (dataUrl: string | null) => void;
    loggedOut: boolean;
    onToggleLogout: () => void;
    submittedReviews?: SubmittedReviewSummary[];
    reviewsLoading?: boolean;
    authorKey?: string | null;
    onEditReview?: (item: SubmittedReviewSummary) => void;
    onReviewDeleted?: (courseId: number) => void | Promise<void>;
    favoriteCourses: CourseSummary[];
    onOpenCourse: (courseId: number) => void;
};

export function MyPageSection({
    userEmail = null,
    profileName,
    onChangeProfileName,
    profileAvatar,
    onChangeProfileAvatar,
    loggedOut,
    onToggleLogout,
    submittedReviews = [],
    reviewsLoading = false,
    authorKey = null,
    onEditReview,
    onReviewDeleted,
    favoriteCourses,
    onOpenCourse,
}: Props) {
    const [editingName, setEditingName] = useState(false);
    const [draftName, setDraftName] = useState(profileName);
    const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
    const [selectedReview, setSelectedReview] = useState<SubmittedReviewSummary | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const avatarAreaRef = useRef<HTMLDivElement | null>(null);
    const favoritesSectionRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        setDraftName(profileName);
    }, [profileName]);

    useEffect(() => {
        if (!loggedOut) return;
        setEditingName(false);
        setAvatarMenuOpen(false);
        setSelectedReview(null);
    }, [loggedOut]);

    useEffect(() => {
        if (!avatarMenuOpen) return;
        const onDocClick = (e: MouseEvent) => {
            if (avatarAreaRef.current && !avatarAreaRef.current.contains(e.target as Node)) {
                setAvatarMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", onDocClick);
        return () => document.removeEventListener("mousedown", onDocClick);
    }, [avatarMenuOpen]);

    const handleSaveName = () => {
        const trimmed = draftName.trim();
        if (trimmed) onChangeProfileName(trimmed);
        setEditingName(false);
    };

    const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!file.type.startsWith("image/")) return;
        if (file.size > 1.5 * 1024 * 1024) {
            alert("画像は1.5MB以下にしてください");
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                onChangeProfileAvatar(reader.result);
                setAvatarMenuOpen(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleDeleteReview = async (item: SubmittedReviewSummary) => {
        if (loggedOut || deletingId !== null) return;
        if (!window.confirm(`「${cleanText(item.courseTitle)}」の口コミを削除しますか？`)) {
            return;
        }

        setDeletingId(item.id);
        try {
            const res = await fetch(`/api/courses/${item.courseId}/reviews`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    reviewId: item.id,
                    authorKey,
                    authorName: profileName,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || "口コミの削除に失敗しました");
            }
            setSelectedReview(null);
            if (onReviewDeleted) {
                await onReviewDeleted(item.courseId);
            }
        } catch (err) {
            alert(err instanceof Error ? err.message : "口コミの削除に失敗しました");
        } finally {
            setDeletingId(null);
        }
    };

    const displayName = loggedOut ? "ゲスト" : cleanText(profileName);

    const renderEmptyReviewsMessage = () => (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-[#FAF9F7]/70 px-6 py-8 text-center">
            <p className="text-sm font-medium text-stone-600">
                {reviewsLoading ? "口コミを読み込んでいます..." : "表示できる口コミはありません"}
            </p>
        </div>
    );

    const selectedDecoded = selectedReview ? decodeReviewMeta(selectedReview.comment) : null;

    return (
        <section className="max-w-[760px] mx-auto bg-white rounded-3xl border border-stone-200/90 p-8 shadow-sm space-y-7">
            {/* プロフィール上部 */}
            <div className="flex flex-col items-center text-center space-y-3">
                <div ref={avatarAreaRef} className="relative">
                    <button
                        type="button"
                        disabled={loggedOut}
                        onClick={() => setAvatarMenuOpen((prev) => !prev)}
                        aria-label="アイコンメニューを開く"
                        className="w-20 h-20 rounded-full bg-stone-100 border border-stone-200/90 text-stone-700 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-stone-300 disabled:opacity-50"
                    >
                        {!loggedOut && profileAvatar ? (
                            <img src={profileAvatar} alt={displayName} className="w-full h-full object-cover" />
                        ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-9 h-9" aria-hidden="true">
                                <circle cx="12" cy="8.5" r="3.5" />
                                <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" strokeLinecap="round" />
                            </svg>
                        )}
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFile}
                        className="hidden"
                    />

                    {!loggedOut && avatarMenuOpen && (
                        <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-36 rounded-xl bg-[#FAF9F7] border border-stone-200 shadow-lg py-1 z-20 text-left">
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                            >
                                画像を変更
                            </button>
                            {profileAvatar && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChangeProfileAvatar(null);
                                        setAvatarMenuOpen(false);
                                    }}
                                    className="w-full px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-50/70"
                                >
                                    画像を削除
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {editingName && !loggedOut ? (
                    <div className="flex items-center gap-2">
                        <input
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") handleSaveName();
                                if (e.key === "Escape") {
                                    setDraftName(profileName);
                                    setEditingName(false);
                                }
                            }}
                            autoFocus
                            className="h-9 px-3 rounded-xl border border-stone-300 bg-white text-base font-extrabold text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-200"
                        />
                        <button
                            type="button"
                            onClick={handleSaveName}
                            className="h-9 px-3 rounded-xl bg-slate-800 text-stone-50 text-xs font-bold hover:bg-slate-900"
                        >
                            保存
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setDraftName(profileName);
                                setEditingName(false);
                            }}
                            className="h-9 px-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-500 hover:bg-stone-50"
                        >
                            取消
                        </button>
                    </div>
                ) : (
                    <div className="inline-flex items-center gap-1.5">
                        <h2 className="text-2xl font-extrabold text-stone-900">{displayName}</h2>
                        {!loggedOut && (
                            <button
                                type="button"
                                onClick={() => {
                                    setDraftName(profileName);
                                    setEditingName(true);
                                }}
                                aria-label="ユーザー名を編集"
                                className="w-8 h-8 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 inline-flex items-center justify-center transition-colors"
                            >
                                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                    <path d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5" strokeLinecap="round" />
                                    <path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" strokeLinejoin="round" />
                                </svg>
                            </button>
                        )}
                    </div>
                )}

                <p className="text-xs text-stone-400">{loggedOut ? "未ログイン" : userEmail || "メールアドレス未設定"}</p>
            </div>

            {/* 投稿した口コミ一覧（枠内スライド方式・コメント1行・開いて修正/削除） */}
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-stone-900">投稿した口コミ</h2>
                    <span className="px-2 py-0.5 rounded-full bg-stone-100 text-xs font-bold text-stone-700">
                        {submittedReviews.length}件
                    </span>
                </div>

                {submittedReviews.length === 0 ? (
                    renderEmptyReviewsMessage()
                ) : (
                    <div className="rounded-2xl border border-stone-200/90 bg-[#FAF9F7]/70 p-3">
                        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1">
                            {submittedReviews.map((item) => {
                                const decoded = decodeReviewMeta(item.comment);
                                return (
                                    <div
                                        key={item.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => !loggedOut && setSelectedReview(item)}
                                        onKeyDown={(e) => {
                                            if (!loggedOut && (e.key === "Enter" || e.key === " ")) {
                                                e.preventDefault();
                                                setSelectedReview(item);
                                            }
                                        }}
                                        className={`snap-start shrink-0 rounded-xl border border-stone-200/90 bg-white p-4 space-y-1.5 transition-colors ${submittedReviews.length > 1
                                            ? "w-[260px] sm:w-[280px]"
                                            : "w-full"
                                            } ${loggedOut
                                                ? "opacity-75"
                                                : "hover:border-stone-400 cursor-pointer"
                                            }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-extrabold text-stone-900 text-left truncate">
                                                {cleanText(item.courseTitle)}
                                            </span>
                                            <span className="text-xs font-bold text-amber-600/90 shrink-0">
                                                ★{item.rating.toFixed(1)}
                                            </span>
                                        </div>
                                        <p className="text-xs text-stone-600 truncate">
                                            {decoded.body || "コメントなし"}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* お気に入り一覧（枠内スライド方式・授業名と先生のみ） */}
            <div ref={favoritesSectionRef} className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
                    <span>お気に入り登録中の授業</span>
                    <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px]">
                        {favoriteCourses.length}件
                    </span>
                </div>

                {favoriteCourses.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-stone-200 bg-[#FAF9F7]/70 p-6 text-center text-xs text-stone-400">
                        お気に入り登録中の授業はありません
                    </div>
                ) : (
                    <div className="rounded-2xl border border-stone-200/90 bg-[#FAF9F7]/70 p-3">
                        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1">
                            {favoriteCourses.map((course) => (
                                <div
                                    key={course.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => onOpenCourse(course.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            onOpenCourse(course.id);
                                        }
                                    }}
                                    className={`snap-start shrink-0 rounded-xl border border-stone-200/90 bg-white p-4 cursor-pointer hover:border-stone-400 transition-colors space-y-1 ${favoriteCourses.length > 1
                                        ? "w-[260px] sm:w-[280px]"
                                        : "w-full"
                                        }`}
                                >
                                    <div className="text-sm font-extrabold text-stone-900 truncate">
                                        {cleanText(course.title)}
                                    </div>
                                    <div className="text-xs text-stone-500 truncate">
                                        担当: {cleanText(course.teacher) || "未設定"}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* ログアウト */}
            <div className="pt-3 border-t border-stone-100 flex justify-center">
                <button
                    type="button"
                    onClick={onToggleLogout}
                    className="h-10 px-6 rounded-xl border border-stone-300 bg-[#FAF9F7] text-xs font-bold text-stone-700 hover:bg-stone-100"
                >
                    {loggedOut ? "ログインする" : "ログアウト"}
                </button>
            </div>

            {/* 投稿済み口コミの詳細モーダル（修正・削除・授業詳細） */}
            {selectedReview && selectedDecoded && (
                <div
                    onClick={() => deletingId === null && setSelectedReview(null)}
                    className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-[#FAF9F7] rounded-2xl border border-stone-200/90 max-w-lg w-full p-6 space-y-4 shadow-xl"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-0.5">
                                <div className="text-xs text-stone-400">投稿した口コミ</div>
                                <h3 className="text-base font-extrabold text-stone-900">
                                    {cleanText(selectedReview.courseTitle)}
                                </h3>
                            </div>
                            <button
                                type="button"
                                disabled={deletingId !== null}
                                onClick={() => setSelectedReview(null)}
                                aria-label="閉じる"
                                className="w-8 h-8 rounded-full border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 inline-flex items-center justify-center text-base leading-none"
                            >
                                ×
                            </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                            <span className="px-2.5 py-1 rounded-md bg-amber-50/90 text-amber-700">
                                ★{selectedReview.rating.toFixed(1)}
                            </span>
                            {selectedDecoded.courseYear && (
                                <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700">
                                    {selectedDecoded.courseYear}
                                </span>
                            )}
                            {selectedDecoded.retake && (
                                <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700">
                                    再履修
                                </span>
                            )}
                            {selectedDecoded.scoreRange && (
                                <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700">
                                    {selectedDecoded.scoreRange}
                                </span>
                            )}
                            {selectedDecoded.format && (
                                <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700">
                                    {selectedDecoded.format}
                                </span>
                            )}
                        </div>

                        <div className="rounded-xl border border-stone-200/90 bg-white p-4 text-sm text-stone-700 whitespace-pre-wrap">
                            {selectedDecoded.body || "コメントなし"}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => {
                                    const targetCourseId = selectedReview.courseId;
                                    setSelectedReview(null);
                                    onOpenCourse(targetCourseId);
                                }}
                                className="h-9 px-3.5 rounded-xl border border-stone-200 bg-white text-xs font-bold text-stone-600 hover:bg-stone-100"
                            >
                                授業を見る
                            </button>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={deletingId !== null}
                                    onClick={() => handleDeleteReview(selectedReview)}
                                    className="h-9 px-4 rounded-xl border border-rose-300 bg-rose-50/80 text-xs font-bold text-rose-800 hover:bg-rose-100/80 disabled:opacity-50"
                                >
                                    {deletingId === selectedReview.id ? "削除中..." : "削除する"}
                                </button>
                                <button
                                    type="button"
                                    disabled={deletingId !== null || !onEditReview}
                                    onClick={() => {
                                        const target = selectedReview;
                                        setSelectedReview(null);
                                        onEditReview?.(target);
                                    }}
                                    className="h-9 px-4 rounded-xl bg-slate-800 text-xs font-bold text-stone-50 hover:bg-slate-900 disabled:opacity-50"
                                >
                                    修正する
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}