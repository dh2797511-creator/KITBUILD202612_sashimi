
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { CourseDetailModal } from "@/components/CourseDetailModal";
import { MyPageSection, type SubmittedReviewSummary } from "@/components/MyPageSection";
import { ReviewPostModal } from "@/components/ReviewPostModal";
import { normalizeCourseTitle } from "@/lib/courseTitle";
import {
    cleanText,
    extractSubjectGroup,
    formatSubjectGroupLabel,
    getCategoryBadgeClass,
    getSubjectGroupClass,
    parseMetaBadges,
    type CourseSummary,
    type ReviewItem,
} from "@/lib/reviewMeta";

type ViewMode = "search" | "ranking" | "mypage";
type SortMode = "recommended" | "rating_desc" | "rating_asc" | "reviews_desc";

type EditTarget = {
    reviewId: number;
    rating: number;
    comment: string;
};

type InstructorProfile = {
    key: string;
    name: string;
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

const AUTHOR_KEY_STORAGE = "kitbuild_author_key_v1";
const getStorageKeys = (email: string | null) => {
  const userScope = (email || "guest").trim().toLowerCase();
  return {
    favorites: `kitbuild_favorites_v1:${userScope}`,
    profileName: `kitbuild_profile_name_v1:${userScope}`,
    profileAvatar: `kitbuild_profile_avatar_v1:${userScope}`,
    authorKey: `kitbuild_author_key_v1:${userScope}`,
    linkedAuthorKeys: `kitbuild_linked_author_keys_v1:${userScope}`,
  };
};

function extractAuthorKey(comment?: string | null): string | null {
    if (!comment) return null;
    const m = comment.match(/\[投稿者キー:([^\]]+)\]/);
    return m?.[1]?.trim() || null;
}

function extractAuthorName(comment?: string | null): string | null {
    if (!comment) return null;
    const m = comment.match(/\[投稿者:([^\]]+)\]/);
    return m?.[1]?.trim() || null;
}

function extractAuthorEmail(comment?: string | null): string | null {
    if (!comment) return null;
    const m = comment.match(/\[投稿者メール:([^\]]+)\]/);
    return m?.[1]?.trim().toLowerCase() || null;
}

function normalizeText(value?: string | null): string {
    return (value ?? "").normalize("NFKC").toLowerCase().trim();
}

function semesterOrder(semester?: string | null): number {
    const s = semester ?? "";
    if (s.includes("前期")) return 0;
    if (s.includes("後期")) return 1;
    if (s.includes("通年")) return 2;
    return 9;
}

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

function SelectChevron() {
    return (
        <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500"
        >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 8l4 4 4-4" />
        </svg>
    );
}

function InstructorProfileModal({
    instructorKey,
    initialName,
    onClose,
    onSelectCourse,
}: {
    instructorKey: string | null;
    initialName?: string;
    onClose: () => void;
    onSelectCourse?: (courseId: string) => void;
}) {
    const [profile, setProfile] = useState<InstructorProfile | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!instructorKey) return;
        let active = true;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(true);
        setProfile(null);

        fetch(`/api/instructors?q=${encodeURIComponent(initialName ?? instructorKey)}`, {
            cache: "no-store",
        })
            .then(async (res) => {
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                return res.json();
            })
            .then((data: { instructors?: InstructorProfile[] }) => {
                if (!active) return;
                const matched =
                    data.instructors?.find((i) => i.key === instructorKey) ??
                    data.instructors?.[0] ??
                    null;
                setProfile(matched);
            })
            .catch(() => {
                if (!active) return;
                setProfile(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [instructorKey, initialName]);

    if (!instructorKey) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-xs text-neutral-500">教員プロフィール</p>
                        <h2 className="text-xl font-bold">{profile?.name ?? initialName ?? instructorKey}</h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded border px-2.5 py-1 text-sm"
                    >
                        閉じる
                    </button>
                </div>

                {loading ? (
                    <p className="mt-4 text-sm text-neutral-500">読み込み中...</p>
                ) : !profile ? (
                    <p className="mt-4 text-sm text-neutral-500">プロフィールが見つかりませんでした。</p>
                ) : (
                    <div className="mt-4 space-y-4">
                        <div className="grid grid-cols-3 gap-2 rounded-lg bg-neutral-50 p-3 text-center text-sm">
                            <div>
                                <div className="text-xs text-neutral-500">担当授業</div>
                                <div className="font-semibold">{profile.courseCount}</div>
                            </div>
                            <div>
                                <div className="text-xs text-neutral-500">口コミ数</div>
                                <div className="font-semibold">{profile.reviewCount}</div>
                            </div>
                            <div>
                                <div className="text-xs text-neutral-500">平均評価</div>
                                <div className="font-semibold">
                                    {profile.ratingAvg !== null ? profile.ratingAvg.toFixed(2) : "-"}
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="mb-2 text-sm font-semibold">担当授業一覧</h3>
                            <ul className="space-y-1.5">
                                {profile.courses.map((course) => (
                                    <li key={course.id}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onClose();
                                                onSelectCourse?.(course.id);
                                            }}
                                            className="flex w-full items-center justify-between rounded border px-3 py-2 text-left text-sm hover:bg-neutral-50"
                                        >
                                            <span>{course.title}</span>
                                            <span className="text-xs text-neutral-500">
                                                {course.ratingAvg !== null ? `★${course.ratingAvg}` : "未評価"} ({course.reviewCount})
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function CoursesPage() {
    const router = useRouter();
    const [authChecking, setAuthChecking] = useState(true);
    const [courses, setCourses] = useState<CourseSummary[]>([]);
    const [reviewsByCourse, setReviewsByCourse] = useState<Record<number, ReviewItem[]>>({});
    const [fetchedDetailIds, setFetchedDetailIds] = useState<number[]>([]);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [view, setView] = useState<ViewMode>("search");
    const [query, setQuery] = useState("");
    const [appliedQuery, setAppliedQuery] = useState("");
    const [sortMode, setSortMode] = useState<SortMode>("recommended");

    const [filterOpen, setFilterOpen] = useState(false);
    const [filterMode, setFilterMode] = useState("all");
    const [filterSemester, setFilterSemester] = useState("all");
    const [filterGrade, setFilterGrade] = useState("all");
    const [filterGroup, setFilterGroup] = useState("all");
    const [filterCredits, setFilterCredits] = useState("all");
    const [filterTeacher, setFilterTeacher] = useState("all");
    const [minRating, setMinRating] = useState(0);

    const [page, setPage] = useState(1);
    const pageSize = 10;

    const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
    const [selectedInstructor, setSelectedInstructor] = useState<{
        key: string;
        name: string;
    } | null>(null);
    const [postOpen, setPostOpen] = useState(false);
    const [postCourseId, setPostCourseId] = useState<number>(0);
    const [postLockedCourse, setPostLockedCourse] = useState(false);
    const [editTarget, setEditTarget] = useState<EditTarget | null>(null);

    const [authEmail, setAuthEmail] = useState<string | null>(null);
    const [authorKey, setAuthorKey] = useState<string>("");
    const [favorites, setFavorites] = useState<number[]>([]);
    const [likedReviews, setLikedReviews] = useState<number[]>([]);
    const [profileName, setProfileName] = useState("情報太郎");
    const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
    const [loggedOut, setLoggedOut] = useState(false);




    useEffect(() => {
        if (!authEmail) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
            setFavorites([]);
            setProfileName("ゲスト");
            setProfileAvatar(null);
            return;
        }
        const keys = getStorageKeys(authEmail);
        try {
            const favRaw = window.localStorage.getItem(keys.favorites);
            if (favRaw) {
                const parsed = JSON.parse(favRaw);
                if (Array.isArray(parsed)) {
                    setFavorites(parsed.map(Number).filter((n) => Number.isInteger(n) && n > 0));
                }
            } else {
                setFavorites([]);
            }
            const nameRaw = window.localStorage.getItem(keys.profileName);
            setProfileName(nameRaw && nameRaw.trim() ? nameRaw.trim() : "情報太郎");
            const avatarRaw = window.localStorage.getItem(keys.profileAvatar);
            setProfileAvatar(avatarRaw || null);
        } catch {
            // ignore storage errors
        }
    }, [authEmail]);

    useEffect(() => {
        if (loggedOut || !authEmail) return;
        const trimmedName = profileName.trim();
        if (!trimmedName || trimmedName === "ゲスト") return;

        let keysToSync: string[] = [];
        try {
            const globalKey = window.localStorage.getItem(AUTHOR_KEY_STORAGE)?.trim();
            const scoped = getStorageKeys(authEmail.trim().toLowerCase());
            const scopedKey = window.localStorage.getItem(scoped.authorKey)?.trim();
            const linkedRaw = window.localStorage.getItem(scoped.linkedAuthorKeys);
            const linked = linkedRaw ? JSON.parse(linkedRaw) : [];
            keysToSync = Array.from(
                new Set(
                    [
                        authorKey?.trim(),
                        globalKey,
                        scopedKey,
                        ...(Array.isArray(linked) ? linked : []),
                    ].filter((k): k is string => typeof k === "string" && k.length > 0)
                )
            );
        } catch {
            keysToSync = authorKey?.trim() ? [authorKey.trim()] : [];
        }

        if (keysToSync.length === 0) return;

        const timer = window.setTimeout(() => {
            for (const key of keysToSync) {
                void fetch("/api/profile", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        authorKey: key,
                        displayName: trimmedName,
                        avatarUrl: profileAvatar,
                    }),
                }).catch(() => {});
            }
        }, 250);

        return () => window.clearTimeout(timer);
    }, [authEmail, authorKey, loggedOut, profileAvatar, profileName]);

    const fetchCourseDetail = useCallback(async (courseId: number) => {
        try {
            const voterKey = (authEmail?.trim().toLowerCase() || authorKey.trim());
            const url = voterKey
                ? `/api/courses/${courseId}?voterKey=${encodeURIComponent(voterKey)}`
                : `/api/courses/${courseId}`;
            const res = await fetch(url, { cache: "no-store" });
            if (!res.ok) return;
            const data = await res.json();
            const course: CourseSummary | undefined = data.course;
            const reviews: ReviewItem[] = Array.isArray(data.reviews) ? data.reviews : [];
            const likedIds: number[] = Array.isArray(data.likedReviewIds)
                ? data.likedReviewIds.map((n: unknown) => Number(n)).filter((n: number) => Number.isFinite(n))
                : [];

            setFetchedDetailIds((prev) => (prev.includes(courseId) ? prev : [...prev, courseId]));
            setReviewsByCourse((prev) => ({ ...prev, [courseId]: reviews }));
            if (likedIds.length > 0) {
                setLikedReviews((prev) => Array.from(new Set([...prev, ...likedIds])));
            }
            if (course) {
                setCourses((prev) =>
                    prev.map((c) =>
                        c.id === courseId
                            ? {
                                  ...c,
                                  ...course,
                                  reviewCount: course.reviewCount ?? reviews.length,
                                  avgRating: course.avgRating ?? c.avgRating ?? null,
                              }
                            : c
                    )
                );
            }
        } catch {
            // ignore transient fetch error
        }
    }, []);

    const fetchCourses = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const res = await fetch("/api/courses", { cache: "no-store" });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "講義一覧の取得に失敗しました");
            }
            const list: CourseSummary[] = Array.isArray(data.courses) ? data.courses : [];
            setCourses(list);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "講義一覧の取得に失敗しました");
        } finally {
            setLoading(false);
        }
    }, []);

    const handleLogout = useCallback(async () => {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
            await supabase.auth.signOut();
        }
        setAuthEmail(null);
        setFavorites([]);
        setLikedReviews([]);
        setProfileName("ゲスト");
        setProfileAvatar(null);
        setLoggedOut(true);
        router.replace("/login");
        router.refresh();
    }, [router]);

    const resetToSearchTop = useCallback(() => {
        setView("search");
        setSelectedCourseId(null);
        setSelectedInstructor(null);
        setPostOpen(false);
        setEditTarget(null);
        setPage(1);
        if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    }, []);

    const goToSearchBar = useCallback(() => {
        setView("search");
        setSelectedCourseId(null);
        setSelectedInstructor(null);
        setPostOpen(false);
        setEditTarget(null);
        setQuery("");
        setAppliedQuery("");
        setFilterMode("all");
        setFilterSemester("all");
        setFilterGrade("all");
        setFilterGroup("all");
        setFilterCredits("all");
        setFilterTeacher("all");
        setMinRating(0);
        setPage(1);
        if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchCourses();
    }, [fetchCourses]);

    useEffect(() => {
        if (selectedCourseId) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
            fetchCourseDetail(selectedCourseId);
        }
    }, [selectedCourseId, fetchCourseDetail]);

    useEffect(() => {
        if (view !== "mypage" || authChecking || loggedOut || !authEmail) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
            setReviewsLoading(false);
            return;
        }

        let cancelled = false;
        setReviewsLoading(true);

        (async () => {
            try {
                const listRes = await fetch("/api/courses", { cache: "no-store" });
                if (!listRes.ok) return;
                const listData = await listRes.json();
                const latestCourses: CourseSummary[] = Array.isArray(listData.courses)
                    ? listData.courses
                    : [];
                if (cancelled) return;
                setCourses(latestCourses);

                const targets = latestCourses.filter((c) => (c.reviewCount ?? 0) > 0);
                await Promise.all(targets.map((c) => fetchCourseDetail(c.id)));
            } finally {
                if (!cancelled) setReviewsLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [view, authChecking, loggedOut, authEmail, fetchCourseDetail]);

    const handleExecuteSearch = () => {
        setAppliedQuery(query);
        setPage(1);
    };

    const toggleLikeReview = async (reviewId: number) => {
        const voterKey = (authEmail?.trim().toLowerCase() || authorKey.trim());
        const prevLiked = likedReviews.includes(reviewId);
        const prevCount = reviewsByCourse[selectedCourseId ?? -1]?.find((r) => r.id === reviewId)?.helpfulCount;

        setLikedReviews((prev) =>
            prev.includes(reviewId) ? prev.filter((id) => id !== reviewId) : [...prev, reviewId]
        );
        if (selectedCourseId != null) {
            setReviewsByCourse((prev) => {
                const list = prev[selectedCourseId] ?? [];
                return {
                    ...prev,
                    [selectedCourseId]: list.map((r) =>
                        r.id === reviewId
                            ? { ...r, helpfulCount: Math.max(0, (r.helpfulCount ?? 0) + (prevLiked ? -1 : 1)) }
                            : r
                    ),
                };
            });
        }

        if (!voterKey) return;

        try {
            const res = await fetch(`/api/reviews/${reviewId}/helpful`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ voterKey }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const serverLiked = Boolean(data.liked);
            const serverCount = typeof data.helpfulCount === "number" ? data.helpfulCount : undefined;

            setLikedReviews((prev) =>
                serverLiked
                    ? (prev.includes(reviewId) ? prev : [...prev, reviewId])
                    : prev.filter((id) => id !== reviewId)
            );
            if (typeof serverCount === "number") {
                setReviewsByCourse((prev) => {
                    const next: typeof prev = {};
                    for (const [cid, list] of Object.entries(prev)) {
                        next[Number(cid)] = list.map((r) =>
                            r.id === reviewId ? { ...r, helpfulCount: serverCount } : r
                        );
                    }
                    return next;
                });
            }
        } catch {
            setLikedReviews((prev) =>
                prevLiked
                    ? (prev.includes(reviewId) ? prev : [...prev, reviewId])
                    : prev.filter((id) => id !== reviewId)
            );
            if (selectedCourseId != null && typeof prevCount === "number") {
                setReviewsByCourse((prev) => {
                    const list = prev[selectedCourseId] ?? [];
                    return {
                        ...prev,
                        [selectedCourseId]: list.map((r) =>
                            r.id === reviewId ? { ...r, helpfulCount: prevCount } : r
                        ),
                    };
                });
            }
        }
    };

    const toggleFavorite = (courseId: number) => {
        setFavorites((prev) => {
            const next = prev.includes(courseId)
                ? prev.filter((id) => id !== courseId)
                : [...prev, courseId];
            try {
                window.localStorage.setItem(getStorageKeys(authEmail).favorites, JSON.stringify(next));
            } catch {
                // ignore
            }
            return next;
        });
    };

    const handleChangeProfileName = (name: string) => {
        setProfileName(name);
        try {
            window.localStorage.setItem(getStorageKeys(authEmail).profileName, name);
        } catch {
            // ignore
        }
    };

    const handleChangeProfileAvatar = (dataUrl: string | null) => {
        setProfileAvatar(dataUrl);
        try {
            if (dataUrl) {
                window.localStorage.setItem(getStorageKeys(authEmail).profileAvatar, dataUrl);
            } else {
                window.localStorage.removeItem(getStorageKeys(authEmail).profileAvatar);
            }
        } catch {
            // ignore
        }
    };

    const semesterOptions = useMemo(() => {
        const set = new Set<string>();
        for (const c of courses) {
            const s = cleanText(c.semester);
            if (s) set.add(s);
        }
        return Array.from(set).sort(
            (a, b) => semesterOrder(a) - semesterOrder(b) || a.localeCompare(b, "ja")
        );
    }, [courses]);

    const modeOptions = useMemo(() => {
        const set = new Set<string>();
        for (const c of courses) {
            const m = parseMetaBadges(c).mode;
            if (m) set.add(m);
        }
        return Array.from(set);
    }, [courses]);

    const creditsOptions = useMemo(() => {
        const set = new Set<string>();
        for (const c of courses) {
            const cr = parseMetaBadges(c).credits;
            if (cr) set.add(cr);
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b, "ja"));
    }, [courses]);

    const teacherOptions = useMemo(() => {
        const set = new Set<string>();
        for (const c of courses) {
            const t = cleanText(c.teacher);
            if (t) set.add(t);
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b, "ja"));
    }, [courses]);

    const filteredCourses = useMemo(() => {
        const q = normalizeText(appliedQuery);
        const list = courses.filter((c) => {
            if (q) {
                const hay = normalizeText(
                    `${c.title} ${c.teacher ?? ""} ${c.semester ?? ""} ${c.scheduleText ?? ""} ${c.syllabusSummary ?? ""}`
                );
                if (!hay.includes(q)) return false;
            }
            const badges = parseMetaBadges(c);
            if (filterMode !== "all" && (badges.mode ?? "") !== filterMode) {
                return false;
            }
            if (filterSemester !== "all" && cleanText(c.semester) !== filterSemester) {
                return false;
            }
            if (filterGrade !== "all" && !(c.scheduleText ?? "").includes(filterGrade)) {
                return false;
            }
            if (filterGroup !== "all") {
                const group = extractSubjectGroup(c);
                if (group !== filterGroup) return false;
            }
            if (filterCredits !== "all" && (badges.credits ?? "") !== filterCredits) {
                return false;
            }
            if (filterTeacher !== "all" && cleanText(c.teacher) !== filterTeacher) {
                return false;
            }
            if (minRating > 0) {
                const avg = c.avgRating ?? 0;
                if ((c.reviewCount ?? 0) === 0 || avg < minRating) return false;
            }
            return true;
        });

        if (sortMode === "rating_desc") {
            return [...list].sort(
                (a, b) =>
                    (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
                    (b.reviewCount ?? 0) - (a.reviewCount ?? 0) ||
                    a.id - b.id
            );
        }
        if (sortMode === "rating_asc") {
            return [...list].sort(
                (a, b) =>
                    (a.avgRating ?? 999) - (b.avgRating ?? 999) ||
                    (b.reviewCount ?? 0) - (a.reviewCount ?? 0) ||
                    a.id - b.id
            );
        }
        if (sortMode === "reviews_desc") {
            return [...list].sort(
                (a, b) =>
                    (b.reviewCount ?? 0) - (a.reviewCount ?? 0) ||
                    (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
                    a.id - b.id
            );
        }
        return list;
    }, [
        courses,
        appliedQuery,
        filterMode,
        filterSemester,
        filterGrade,
        filterGroup,
        filterCredits,
        filterTeacher,
        minRating,
        sortMode,
    ]);

    const totalPages = Math.max(1, Math.ceil(filteredCourses.length / pageSize));
    const pagedCourses = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filteredCourses.slice(start, start + pageSize);
    }, [filteredCourses, page]);

    const rankingCourses = useMemo(() => {
        return [...courses]
            .filter((c) => (c.reviewCount ?? 0) > 0)
            .sort(
                (a, b) =>
                    (b.avgRating ?? 0) - (a.avgRating ?? 0) ||
                    (b.reviewCount ?? 0) - (a.reviewCount ?? 0)
            )
            .slice(0, 30);
    }, [courses]);

    const favoriteCourses = useMemo(() => {
        const favSet = new Set(favorites);
        return courses.filter((c) => favSet.has(c.id));
    }, [courses, favorites]);

    const submittedReviews = useMemo<SubmittedReviewSummary[]>(() => {
        const normalizedAuthEmail = authEmail?.trim().toLowerCase() ?? "";
        if (!normalizedAuthEmail) return [];

        const linkedKeys = new Set<string>();
        if (authorKey?.trim()) linkedKeys.add(authorKey.trim());
        try {
            const keys = getStorageKeys(normalizedAuthEmail);
            const savedKey = window.localStorage.getItem(keys.authorKey)?.trim();
            if (savedKey) linkedKeys.add(savedKey);
            const rawList = window.localStorage.getItem(keys.linkedAuthorKeys);
            if (rawList) {
                const parsed = JSON.parse(rawList);
                if (Array.isArray(parsed)) {
                    for (const k of parsed) {
                        if (typeof k === "string" && k.trim()) linkedKeys.add(k.trim());
                    }
                }
            }
        } catch {
            // ignore storage errors
        }

        // 現在の authorKey もメール別リンクへ保存（再読込・別画面対策）
        try {
            if (authorKey?.trim()) {
                const keys = getStorageKeys(normalizedAuthEmail);
                window.localStorage.setItem(keys.authorKey, authorKey.trim());
                const prevList = JSON.parse(window.localStorage.getItem(keys.linkedAuthorKeys) || "[]");
                const nextList = Array.from(new Set([...(Array.isArray(prevList) ? prevList : []), authorKey.trim()]));
                window.localStorage.setItem(keys.linkedAuthorKeys, JSON.stringify(nextList));
            }
        } catch {
            // ignore storage errors
        }

        try {
            if (authorKey?.trim()) linkedKeys.add(authorKey.trim());
            const globalKey = window.localStorage.getItem(AUTHOR_KEY_STORAGE)?.trim();
            if (globalKey) linkedKeys.add(globalKey);
            const scopedKey = window.localStorage.getItem(getStorageKeys(normalizedAuthEmail).authorKey)?.trim();
            if (scopedKey) linkedKeys.add(scopedKey);
        } catch {
            // ignore storage errors
        }

        // 1パス目: 同一メールの過去タグから authorKey を先に収集
        for (const c of courses) {
            const revs = reviewsByCourse[c.id] ?? [];
            for (const r of revs) {
                const rawComment = r.comment ?? "";
                const parsedEmail = extractAuthorEmail(rawComment)?.trim().toLowerCase() ?? "";
                const parsedKey = extractAuthorKey(rawComment)?.trim() ?? "";
                if (parsedEmail && parsedEmail === normalizedAuthEmail && parsedKey) {
                    linkedKeys.add(parsedKey);
                }
            }
        }

        // 救済用: この端末で投稿/編集した reviewId の控え（キー無し過去投稿の救済）
        const savedReviewIds = new Set<number>();
        try {
            const myIdsKey = `kitbuild_my_review_ids_v1:${normalizedAuthEmail}`;
            const rawIds = window.localStorage.getItem(myIdsKey);
            const parsedIds = rawIds ? JSON.parse(rawIds) : [];
            if (Array.isArray(parsedIds)) {
                for (const id of parsedIds) {
                    const num = Number(id);
                    if (Number.isFinite(num)) savedReviewIds.add(num);
                }
            }
        } catch {
            // ignore storage errors
        }

        // 2パス目: リンク済み authorKey / メール / 控えID で抽出（メールタグは除去）
        const items: SubmittedReviewSummary[] = [];
        for (const c of courses) {
            const revs = reviewsByCourse[c.id] ?? [];
            for (const r of revs) {
                const rawComment = r.comment ?? "";
                const parsedEmail = extractAuthorEmail(rawComment)?.trim().toLowerCase() ?? "";
                const parsedKey = extractAuthorKey(rawComment)?.trim() ?? "";
                const cleanedComment = rawComment.replace(/\n?\[投稿者メール:[^\]]+\]\s*/g, "").trim();

                // 別メアドのタグが付いている投稿は常に除外
                if (parsedEmail && parsedEmail !== normalizedAuthEmail) {
                    continue;
                }

                const matchesEmail = parsedEmail === normalizedAuthEmail;
                const matchesLinkedKey = Boolean(parsedKey && linkedKeys.has(parsedKey));
                // タグ無し過去投稿の救済（このメールで控えたIDのみ。不要なら false にする）
                const matchesSavedId = !parsedEmail && !parsedKey && savedReviewIds.has(r.id);

                if (matchesEmail || matchesLinkedKey || matchesSavedId) {
                    items.push({
                        id: r.id,
                        courseId: c.id,
                        courseTitle: cleanText(c.title),
                        rating: r.rating,
                        comment: cleanedComment,
                        createdAt: r.createdAt,
                    });
                }
            }
        }
        return items.sort((a, b) => b.id - a.id);
    }, [courses, reviewsByCourse, authEmail, authorKey, profileName]);

    useEffect(() => {
        if (view !== "mypage" || loggedOut || !authEmail) return;
        const targets = courses
            .filter((c) => !reviewsByCourse[c.id])
            .slice(0, 100);
        if (targets.length === 0) return;
        let cancelled = false;
        (async () => {
            for (const c of targets) {
                if (cancelled) return;
                await fetchCourseDetail(c.id);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [view, loggedOut, authEmail, courses, reviewsByCourse, fetchCourseDetail]);

    const selectedCourse = useMemo(
        () => courses.find((c) => c.id === selectedCourseId) ?? null,
        [courses, selectedCourseId]
    );

    const navButtonClass = (active: boolean) =>
        `px-3.5 py-1.5 rounded-full text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${active
            ? "bg-stone-200/80 text-stone-900"
            : "text-stone-700 hover:bg-stone-100"
        }`;

    const navIconClass = (active: boolean) =>
        `w-6 h-6 rounded-full border flex items-center justify-center ${active ? "border-stone-300 bg-[#FAF9F7]" : "border-stone-300/80"
        }`;

    useEffect(() => {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
            router.replace("/login");
            return;
        }
        let active = true;

        const syncSession = async () => {
            const { data } = await supabase.auth.getSession();
            if (!active) return;
            const user = data.session?.user ?? null;
            if (!user) {
                router.replace("/login");
                return;
            }
            setAuthEmail(user.email?.trim().toLowerCase() ?? null);
            setAuthChecking(false);
        };

        syncSession();

        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!active) return;
            const user = session?.user ?? null;
            if (!user) {
                setAuthChecking(true);
                router.replace("/login");
                return;
            }
            setAuthEmail(user.email?.trim().toLowerCase() ?? null);
            setAuthChecking(false);
        });

        return () => {
            active = false;
            listener.subscription.unsubscribe();
        };
    }, [router]);

    if (authChecking) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F3F2EF] text-stone-600 text-sm">
                認証を確認中...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F3F2EF] text-stone-800">
            <header className="sticky top-0 z-30 h-16 bg-[#FAF9F7]/95 backdrop-blur border-b border-stone-200/90">
                <div className="w-full px-6 h-full flex items-center justify-between gap-4 overflow-x-auto">
                    <button
                        type="button"
                        onClick={resetToSearchTop}
                        className="flex items-center gap-2.5 font-extrabold text-xl text-stone-900 whitespace-nowrap shrink-0"
                    >
                        <span className="w-10 h-10 rounded-full bg-stone-100 border border-stone-200/90 text-slate-700 flex items-center justify-center">
                            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                <path d="M12 6.5c-2.2-1.4-5-1.6-7.5-1v12.2c2.5-.6 5.3-.4 7.5 1 2.2-1.4 5-1.6 7.5-1V5.5c-2.5-.6-5.3-.4-7.5 1Z" strokeLinejoin="round" />
                                <path d="M12 6.5v12.2" strokeLinecap="round" />
                            </svg>
                        </span>
                        <span>大学日記</span>
                    </button>

                    <nav className="flex items-center gap-2 shrink-0 ml-auto">
                        <button
                            type="button"
                            onClick={goToSearchBar}
                            className={navButtonClass(view === "search")}
                        >
                            <span className={navIconClass(view === "search")}>
                                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                    <circle cx="11" cy="11" r="6.5" />
                                    <path d="M16 16l4.5 4.5" strokeLinecap="round" />
                                </svg>
                            </span>
                            <span>授業を探す</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setView("ranking")}
                            className={navButtonClass(view === "ranking")}
                        >
                            <span className={navIconClass(view === "ranking")}>
                                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                    <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
                                    <path d="M8 6H5a2 2 0 0 0 2 3M16 6h3a2 2 0 0 1-2 3" strokeLinecap="round" />
                                    <path d="M12 13v4M8 20h8" strokeLinecap="round" />
                                </svg>
                            </span>
                            <span>ランキング</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEditTarget(null);
                                setPostLockedCourse(false);
                                if (courses.length > 0 && !postCourseId) {
                                    setPostCourseId(courses[0].id);
                                }
                                setPostOpen(true);
                            }}
                            className={navButtonClass(postOpen)}
                        >
                            <span className={navIconClass(postOpen)}>
                                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                    <path d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5" strokeLinecap="round" />
                                    <path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" strokeLinejoin="round" />
                                </svg>
                            </span>
                            <span>投稿</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setView("mypage")}
                            className={navButtonClass(view === "mypage")}
                        >
                            <span className={navIconClass(view === "mypage")}>
                                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                    <circle cx="12" cy="8.5" r="3.5" />
                                    <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" strokeLinecap="round" />
                                </svg>
                            </span>
                            <span>マイページ</span>
                        </button>
                    </nav>
                </div>
            </header>

            <main className="max-w-[1100px] mx-auto px-6 py-6 space-y-5">
                {errorMsg && (
                    <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 px-4 py-3 text-sm text-rose-800">
                        {errorMsg}
                    </div>
                )}

                {view === "search" && (
                    <>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <div className="relative flex-1 min-w-0">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.9"
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                                >
                                    <circle cx="11" cy="11" r="6.5" />
                                    <path d="M16 16l4.5 4.5" strokeLinecap="round" />
                                </svg>
                                <input
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleExecuteSearch();
                                        }
                                    }}
                                    placeholder="講義名・教員名・科目名などで検索..."
                                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-stone-300/90 text-sm text-stone-800 focus:outline-none focus:border-stone-500"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleExecuteSearch}
                                className="h-11 px-5 rounded-xl bg-slate-800 hover:bg-slate-900 text-stone-50 text-sm font-bold shrink-0 whitespace-nowrap transition-colors"
                            >
                                検索
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterOpen((prev) => !prev)}
                                aria-label="絞り込み"
                                title="絞り込み"
                                className={`h-11 w-11 rounded-xl border inline-flex items-center justify-center shrink-0 transition-colors ${filterOpen
                                    ? "border-stone-400 bg-stone-200/80 text-stone-900"
                                    : "border-stone-300/90 bg-white text-stone-700 hover:bg-stone-100"
                                    }`}
                            >
                                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                                    <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
                                </svg>
                            </button>
                        </div>

                        {filterOpen && (
                            <div className="bg-[#FAF9F7] border border-stone-200/90 rounded-2xl p-3.5 shadow-sm grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                                {[
                                    {
                                        key: "mode",
                                        value: filterMode,
                                        onChange: (v: string) => setFilterMode(v),
                                        options: [
                                            { value: "all", label: "授業形態：すべて" },
                                            ...modeOptions.map((m) => ({ value: m, label: m })),
                                        ],
                                    },
                                    {
                                        key: "semester",
                                        value: filterSemester,
                                        onChange: (v: string) => setFilterSemester(v),
                                        options: [
                                            { value: "all", label: "開講期：すべて" },
                                            ...semesterOptions.map((s) => ({ value: s, label: s })),
                                        ],
                                    },
                                    {
                                        key: "grade",
                                        value: filterGrade,
                                        onChange: (v: string) => setFilterGrade(v),
                                        options: [
                                            { value: "all", label: "学年：すべて" },
                                            ...["1年次", "2年次", "3年次", "4年次"].map((g) => ({ value: g, label: g })),
                                        ],
                                    },
                                    {
                                        key: "group",
                                        value: filterGroup,
                                        onChange: (v: string) => setFilterGroup(v),
                                        options: [
                                            { value: "all", label: "科目区分：すべて" },
                                            { value: "外国語", label: "外国語科目" },
                                            { value: "専門科目", label: "専門科目" },
                                            { value: "共通教養科目", label: "共通教養科目" },
                                        ],
                                    },
                                    {
                                        key: "credits",
                                        value: filterCredits,
                                        onChange: (v: string) => setFilterCredits(v),
                                        options: [
                                            { value: "all", label: "単位数：すべて" },
                                            ...creditsOptions.map((cr) => ({ value: cr, label: cr })),
                                        ],
                                    },
                                    {
                                        key: "teacher",
                                        value: filterTeacher,
                                        onChange: (v: string) => setFilterTeacher(v),
                                        options: [
                                            { value: "all", label: "教員名：すべて" },
                                            ...teacherOptions.map((t) => ({ value: t, label: t })),
                                        ],
                                    },
                                ].map((item) => (
                                    <div key={item.key} className="relative min-w-0">
                                        <select
                                            value={item.value}
                                            onChange={(e) => item.onChange(e.target.value)}
                                            className="h-10 w-full pl-3.5 pr-9 rounded-xl bg-white border border-stone-300/90 text-xs font-bold text-stone-800 appearance-none truncate focus:outline-none focus:border-stone-500"
                                        >
                                            {item.options.map((opt) => (
                                                <option key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </option>
                                            ))}
                                        </select>
                                        <SelectChevron />
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-bold text-stone-500">
                                {loading
                                    ? "読み込み中..."
                                    : `${filteredCourses.length} 件該当（${pagedCourses.length} 件表示）`}
                            </div>

                            <div className="flex items-center gap-2">
                                <div className="relative min-w-[148px]">
                                    <select
                                        value={String(minRating)}
                                        onChange={(e) => setMinRating(Number(e.target.value))}
                                        className="h-9 w-full pl-3 pr-9 rounded-xl bg-white border border-stone-300/90 text-xs font-bold text-stone-800 appearance-none truncate focus:outline-none focus:border-stone-500"
                                    >
                                        <option value="0">評価：すべて</option>
                                        <option value="4.5">★4.5以上</option>
                                        <option value="4">★4.0以上</option>
                                        <option value="3">★3.0以上</option>
                                    </select>
                                    <SelectChevron />
                                </div>

                                <div className="relative min-w-[164px]">
                                    <select
                                        value={sortMode}
                                        onChange={(e) => setSortMode(e.target.value as SortMode)}
                                        className="h-9 w-full pl-3 pr-9 rounded-xl bg-white border border-stone-300/90 text-xs font-bold text-stone-800 appearance-none truncate focus:outline-none focus:border-stone-500"
                                    >
                                        <option value="recommended">おすすめ順</option>
                                        <option value="rating_desc">評価が高い順</option>
                                        <option value="rating_asc">評価が低い順</option>
                                        <option value="reviews_desc">口コミ数順</option>
                                    </select>
                                    <SelectChevron />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {pagedCourses.map((course) => {
                                const badges = parseMetaBadges(course);
                                const subjectGroup = extractSubjectGroup(course);
                                const subjectGroupLabel = formatSubjectGroupLabel(subjectGroup);
                                const hasRating = (course.reviewCount ?? 0) > 0 && course.avgRating != null;
                                const metaTags = [badges.termBadge, badges.mode].filter(
                                    (t): t is string => Boolean(t)
                                );
                                const teacherLabel = cleanText(course.teacher);
                                return (
                                    <div
                                        key={course.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => setSelectedCourseId(course.id)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.preventDefault();
                                                setSelectedCourseId(course.id);
                                            }
                                        }}
                                        className="rounded-2xl bg-white border border-stone-200/90 p-5 cursor-pointer hover:border-stone-400 transition-colors space-y-2.5"
                                    >
                                        <div className="text-base font-extrabold text-stone-900">
                                            {cleanText(course.title)}
                                        </div>
                                        <div className="text-xs text-stone-500">
                                            {teacherLabel ? (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedInstructor({
                                                            key: normalizeCourseTitle(teacherLabel),
                                                            name: teacherLabel,
                                                        });
                                                    }}
                                                    className="underline hover:text-stone-800"
                                                >
                                                    {teacherLabel}
                                                </button>
                                            ) : (
                                                "教員未設定"
                                            )}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {badges.category && (
                                                <span
                                                    className={`h-6 px-2.5 inline-flex items-center rounded-md text-[11px] font-bold border opacity-85 ${getCategoryBadgeClass(badges.category)}`}
                                                >
                                                    {badges.category}
                                                </span>
                                            )}
                                            {subjectGroup && subjectGroupLabel && (
                                                <span
                                                    className={`h-6 px-2.5 inline-flex items-center rounded-md text-[11px] font-bold border opacity-85 ${getSubjectGroupClass(subjectGroup)}`}
                                                >
                                                    {subjectGroupLabel}
                                                </span>
                                            )}
                                            {metaTags.map((tag, i) => (
                                                <span
                                                    key={`${tag}-${i}`}
                                                    className="h-6 px-2.5 inline-flex items-center rounded-md border border-stone-200/80 bg-stone-100 text-stone-700 text-[11px] font-bold"
                                                >
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                        <div className="text-xs font-bold text-amber-600/90">
                                            {hasRating
                                                ? `★${Number(course.avgRating).toFixed(1)}（${course.reviewCount}件）`
                                                : "未評価"}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {totalPages > 1 && (
                            <div className="flex items-center justify-center gap-3 pt-2">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    className="px-3.5 py-1.5 rounded-lg border border-stone-300 bg-[#FAF9F7] text-xs font-bold text-stone-700 disabled:opacity-40"
                                >
                                    前へ
                                </button>
                                <span className="text-xs font-bold text-stone-600">
                                    {page} / {totalPages}
                                </span>
                                <button
                                    type="button"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    className="px-3.5 py-1.5 rounded-lg border border-stone-300 bg-[#FAF9F7] text-xs font-bold text-stone-700 disabled:opacity-40"
                                >
                                    次へ
                                </button>
                            </div>
                        )}
                    </>
                )}

                {view === "ranking" && (
                    <div className="space-y-3">
                        <h1 className="text-lg font-extrabold text-stone-900">評価ランキング</h1>
                        {rankingCourses.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-stone-200 bg-[#FAF9F7] p-8 text-center text-sm text-stone-400">
                                まだ評価データがありません
                            </div>
                        ) : (
                            rankingCourses.map((course, idx) => (
                                <div
                                    key={course.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setSelectedCourseId(course.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setSelectedCourseId(course.id);
                                        }
                                    }}
                                    className="rounded-2xl bg-white border border-stone-200/90 p-4 cursor-pointer hover:border-stone-400 flex items-center justify-between gap-4"
                                >
                                    <div>
                                        <div className="text-xs font-bold text-stone-600">
                                            #{idx + 1}
                                        </div>
                                        <div className="text-sm font-extrabold text-stone-900">
                                            {cleanText(course.title)}
                                        </div>
                                        <div className="text-xs text-stone-500">
                                            {cleanText(course.teacher) ? (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const teacherLabel = cleanText(course.teacher);
                                                        setSelectedInstructor({
                                                            key: normalizeCourseTitle(teacherLabel),
                                                            name: teacherLabel,
                                                        });
                                                    }}
                                                    className="underline hover:text-stone-800"
                                                >
                                                    {cleanText(course.teacher)}
                                                </button>
                                            ) : (
                                                "教員未設定"
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-sm font-extrabold text-amber-600/90">
                                            ★{Number(course.avgRating).toFixed(1)}
                                        </div>
                                        <div className="text-[11px] text-stone-400">
                                            {course.reviewCount ?? 0}件
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {view === "mypage" && (
                    <MyPageSection
                        key={`${loggedOut ? "out" : "in"}:${authEmail ?? "guest"}:${profileName}`}
                        userEmail={authEmail}
                        profileName={profileName}
                        onChangeProfileName={handleChangeProfileName}
                        profileAvatar={profileAvatar}
                        onChangeProfileAvatar={handleChangeProfileAvatar}
                        loggedOut={loggedOut || !authEmail}
                        onToggleLogout={() => {
                            if (loggedOut) {
                                router.replace("/login");
                                return;
                            }
                            void handleLogout();
                        }}
                        submittedReviews={loggedOut || !authEmail ? [] : submittedReviews}
                        reviewsLoading={loggedOut || !authEmail ? false : reviewsLoading}
                        authorKey={loggedOut || !authEmail ? null : authorKey}
                        onEditReview={(item) => {
                            setPostCourseId(item.courseId);
                            setPostLockedCourse(true);
                            setEditTarget({
                                reviewId: item.id,
                                rating: item.rating,
                                comment: item.comment,
                            });
                            setPostOpen(true);
                        }}
                        onReviewDeleted={async (courseId) => {
                            setFetchedDetailIds((prev) => prev.filter((id) => id !== courseId));
                            await fetchCourseDetail(courseId);
                            await fetchCourses();
                        }}
                        favoriteCourses={loggedOut || !authEmail ? [] : favoriteCourses}
                        onOpenCourse={(courseId) => setSelectedCourseId(courseId)}
                    />
                )}
            </main>

            <InstructorProfileModal
                instructorKey={selectedInstructor?.key ?? null}
                initialName={selectedInstructor?.name}
                onClose={() => setSelectedInstructor(null)}
                onSelectCourse={(courseId) => {
                    const numId = Number(courseId);
                    if (Number.isFinite(numId)) {
                        setSelectedCourseId(numId);
                    }
                }}
            />

            {selectedCourse && (
                <CourseDetailModal
                    course={selectedCourse}
                    reviews={reviewsByCourse[selectedCourse.id] ?? []}
                    loading={loading}
                    isFavorite={favorites.includes(selectedCourse.id)}
                    likedReviews={likedReviews}
                    profileName={loggedOut || !authEmail ? undefined : profileName}
                    currentAuthorKey={loggedOut || !authEmail ? null : authorKey}
                    linkedAuthorKeys={(() => {
                        if (loggedOut || !authEmail) return [];
                        try {
                            const keys = getStorageKeys(authEmail.trim().toLowerCase());
                            const raw = window.localStorage.getItem(keys.linkedAuthorKeys);
                            const parsed = raw ? JSON.parse(raw) : [];
                            return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
                        } catch {
                            return [];
                        }
                    })()}
                    onToggleFavorite={(id) => toggleFavorite(id)}
                    onToggleLikeReview={(id) => toggleLikeReview(id)}
                    onClose={() => setSelectedCourseId(null)}
                    onOpenPostModal={(courseId) => {
                        setEditTarget(null);
                        setPostCourseId(courseId);
                        setPostLockedCourse(true);
                        setPostOpen(true);
                    }}
                />
            )}

            {postOpen && (
                <ReviewPostModal
                        key={editTarget ? `edit-${editTarget.reviewId}` : `new-${postCourseId}`}
                    courses={courses}
                    reviewsByCourse={reviewsByCourse}
                    authEmail={loggedOut ? null : authEmail}
                    initialCourseId={postCourseId}
                    lockedCourse={postLockedCourse}
                    editTarget={editTarget}
                    profileName={profileName}
                    onClose={() => {
                        setPostOpen(false);
                        setEditTarget(null);
                    }}
                    onSubmitted={async (courseId: number) => {
                        setPostOpen(false);
                        setEditTarget(null);
                        try {
                            const emailKey = authEmail?.trim().toLowerCase();
                            const currentKey = window.localStorage.getItem(AUTHOR_KEY_STORAGE)?.trim();
                            if (emailKey && currentKey) {
                                const keys = getStorageKeys(emailKey);
                                window.localStorage.setItem(keys.authorKey, currentKey);
                                const rawList = window.localStorage.getItem(keys.linkedAuthorKeys);
                                const parsed = rawList ? JSON.parse(rawList) : [];
                                const list = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
                                if (!list.includes(currentKey)) {
                                    list.push(currentKey);
                                    window.localStorage.setItem(keys.linkedAuthorKeys, JSON.stringify(list));
                                }
                                setAuthorKey(currentKey);
                            }
                        } catch {
                            // ignore storage errors
                        }
                        await fetchCourseDetail(courseId);
                        await fetchCourses();
                        try {
                            const emailKey = authEmail?.trim().toLowerCase();
                            const currentKey = window.localStorage.getItem(AUTHOR_KEY_STORAGE)?.trim();
                            if (emailKey && currentKey) {
                                const res = await fetch(`/api/courses/${courseId}`, { cache: "no-store" });
                                if (res.ok) {
                                    const data = await res.json();
                                    const revs = Array.isArray(data.reviews) ? data.reviews : [];
                                    const mine = revs.filter(
                                        (r: { id?: number; comment?: string | null }) =>
                                            typeof r.id === "number" &&
                                            typeof r.comment === "string" &&
                                            r.comment.includes(`[投稿者キー:${currentKey}]`)
                                    );
                                    if (mine.length > 0) {
                                        const storageKey = `kitbuild_my_review_ids_v1:${emailKey}`;
                                        const prevRaw = window.localStorage.getItem(storageKey);
                                        const prevList = prevRaw ? JSON.parse(prevRaw) : [];
                                        const set = new Set<number>(
                                            Array.isArray(prevList) ? prevList.map(Number).filter(Number.isFinite) : []
                                        );
                                        for (const m of mine) set.add(m.id);
                                        window.localStorage.setItem(storageKey, JSON.stringify([...set]));
                                    }
                                }
                            }
                        } catch {
                            // ignore storage errors
                        }
                    }}
                />
            )}
        </div>
    );
}
