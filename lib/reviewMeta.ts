export type ReviewItem = {
    id: number;
    courseId: number;
    rating: number;
    comment: string | null;
    createdAt: string;
    updatedAt?: string;
};

export type SyllabusPayload = {
    overview?: string | null;
    grading?: string | null;
    textbook?: string | null;
    url?: string | null;
    rawText?: string | null;
};

export type CourseItem = {
    id: number;
    title: string;
    teacher: string | null;
    semester?: string | null;
    scheduleText?: string | null;
    syllabusSummary?: string | null;
    gradingPolicy?: string | null;
    textbook?: string | null;
    syllabusUrl?: string | null;
    syllabus?: SyllabusPayload | null;
    reviewCount: number;
    avgRating: number | null;
};

export type CourseSummary = CourseItem & {
    createdAt?: string;
    updatedAt?: string;
};

export type MediaFormat = "オンデマンド" | "Zoom";

export type ParsedReviewMeta = {
    userName: string;
    courseYear: string | null;
    retake: boolean;
    scoreRange: string | null;
    format: MediaFormat | null;
    assignmentCount: string | null;
    examCount: string | null;
    easyRating: number | null;
    satisfactionRating: number | null;
    timeValueRating: number | null;
    body: string;
};

const UNREGISTERED_TEXT = "シラバスデータ未登録";
const MISSING_TEXTBOOK_LABEL = "記載なし（シラバスをご確認ください）";

export const cleanText = (val?: string | null) =>
    (val ?? "")
        .replace(/&ensp;|&#8194;|&emsp;|&#8195;|&thinsp;|&#8201;/g, " ")
        .replace(/\s+/g, " ")
        .trim();

export const cleanMultilineText = (val?: string | null) =>
    (val ?? "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/\r\n?/g, "\n")
        .replace(/&ensp;|&#8194;|&emsp;|&#8195;|&thinsp;|&#8201;/g, " ")
        .replace(/[ \t\f\v]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

const stripParens = (val: string) =>
    val
        .replace(/（[^）]*）/g, "")
        .replace(/\([^)]*\)/g, "")
        .replace(/（.*$/g, "")
        .replace(/\(.*$/g, "")
        .trim();

const extractLabeledSection = (source: string, labels: string[]): string | null => {
    if (!source) return null;
    for (const label of labels) {
        const re = new RegExp(`${label}[\\s:：]+([^\\n]+)`, "i");
        const match = source.match(re);
        if (match?.[1]) return cleanMultilineText(match[1]);
    }
    return null;
};

export const parseMetaBadges = (course: CourseItem) => {
    const parts = cleanText(course.scheduleText)
        .split(/[・／/]/)
        .map((s) => s.trim())
        .filter(Boolean);

    const categoryRaw = parts.find((p) => p.includes("必修") || p.includes("選択")) ?? null;
    const category = categoryRaw ? stripParens(categoryRaw).replace(/科目$/, "") : null;

    const creditsRaw = parts.find((p) => p.includes("単位")) ?? null;
    const credits = creditsRaw ? stripParens(creditsRaw) : null;

    const modeRaw =
        parts.find(
            (p) => p.includes("対面") || p.includes("オンデマンド") || p.includes("メディア")
        ) ?? null;
    const mode = modeRaw
        ? modeRaw.includes("対面")
            ? "対面"
            : modeRaw.includes("メディア")
                ? "メディア授業"
                : stripParens(modeRaw)
        : null;

    const gradeRaw = parts.find((p) => p.includes("年次")) ?? null;
    const grade = gradeRaw ? stripParens(gradeRaw) : null;

    const term = cleanText(course.semester) || null;
    const termBadge = [grade, term].filter(Boolean).join("") || term;

    return { category, termBadge, credits, mode };
};

export const getCategoryBadgeClass = (category: string | null) => {
    if (!category) return "bg-slate-100 text-slate-700 border-slate-200";
    if (category.includes("必修")) return "bg-amber-50 text-amber-800 border-amber-300";
    if (category.includes("選択")) return "bg-sky-50 text-blue-700 border-sky-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
};

export const extractSyllabusSections = (course: CourseItem) => {
    const s = course.syllabus ?? {};
    const rawText = cleanMultilineText(s.rawText);

    const rawOverview =
        cleanMultilineText(s.overview) ||
        cleanMultilineText(course.syllabusSummary) ||
        extractLabeledSection(rawText, ["授業概要", "概要", "授業内容"]) ||
        UNREGISTERED_TEXT;

    const evalMatch = rawOverview.match(/(?:^|\n|\s)\/\s*評価\s*[:：]\s*([\s\S]*)$/);
    const overview = evalMatch
        ? rawOverview.slice(0, evalMatch.index).trim() || UNREGISTERED_TEXT
        : rawOverview;

    const gradingRaw =
        cleanMultilineText(s.grading) ||
        cleanMultilineText(course.gradingPolicy) ||
        extractLabeledSection(rawText, ["成績評価方法および基準", "成績評価", "評価方法"]) ||
        (evalMatch ? evalMatch[1].trim() : "") ||
        UNREGISTERED_TEXT;

    const textbookRaw =
        cleanMultilineText(s.textbook) ||
        cleanMultilineText(course.textbook) ||
        extractLabeledSection(rawText, ["教科書", "テキスト", "参考書"]) ||
        UNREGISTERED_TEXT;

    const textbook =
        !textbookRaw || textbookRaw === UNREGISTERED_TEXT
            ? MISSING_TEXTBOOK_LABEL
            : textbookRaw;

    const url =
        cleanText(s.url) ||
        cleanText(course.syllabusUrl) ||
        `https://syllabus.itp.kindai.ac.jp/customer/Form/SY01010.aspx?q=${encodeURIComponent(
            cleanText(course.title)
        )}`;

    return { overview, grading: gradingRaw, textbook, url };
};

export const encodeReviewMeta = (
    body: string,
    meta: {
        userName: string;
        courseYear: string;
        retake: boolean;
        scoreRange: string;
        format: MediaFormat | null;
        assignmentCount: string;
        examCount: string;
        easyRating: number;
        satisfactionRating: number;
        timeValueRating: number;
    }
) => {
    const tags: string[] = [];
    tags.push(`投稿者:${meta.userName.trim() || "情報太郎"}`);
    if (meta.courseYear.trim()) tags.push(`年度:${meta.courseYear.trim()}`);
    if (meta.retake) tags.push("再履修:あり");
    if (meta.scoreRange.trim()) tags.push(`点数:${meta.scoreRange.trim()}`);
    if (meta.format) tags.push(`形式:${meta.format}`);
    if (meta.assignmentCount.trim()) tags.push(`課題:${meta.assignmentCount.trim()}`);
    if (meta.examCount.trim()) tags.push(`テスト:${meta.examCount.trim()}`);
    tags.push(`楽単:${meta.easyRating}`);
    tags.push(`満足:${meta.satisfactionRating}`);
    tags.push(`タイパ:${meta.timeValueRating}`);
    return `[${tags.join("][")}] ${body}`;
};

export const decodeReviewMeta = (comment: string | null): ParsedReviewMeta => {
    const raw = comment ?? "";
    let rest = raw;
    let userName = "情報太郎";
    let courseYear: string | null = null;
    let retake = false;
    let scoreRange: string | null = null;
    let format: MediaFormat | null = null;
    let assignmentCount: string | null = null;
    let examCount: string | null = null;
    let easyRating: number | null = null;
    let satisfactionRating: number | null = null;
    let timeValueRating: number | null = null;

    const tagRegex = /^\[([^\]]+)\]\s*/;
    while (true) {
        const m = rest.match(tagRegex);
        if (!m) break;
        const inner = m[1];
        if (inner.startsWith("投稿者キー:")) {
            // 投稿者キーは表示に出さず除去
        } else if (inner.startsWith("投稿者:")) userName = inner.slice(4).trim() || "情報太郎";
        else if (inner.startsWith("年度:")) courseYear = inner.slice(3).trim() || null;
        else if (inner === "再履修:あり") retake = true;
        else if (inner.startsWith("点数:")) scoreRange = inner.slice(3).trim() || null;
        else if (inner.startsWith("成績:")) scoreRange = inner.slice(3).trim() || null;
        else if (inner === "形式:オンデマンド") format = "オンデマンド";
        else if (inner === "形式:Zoom") format = "Zoom";
        else if (inner.startsWith("課題:")) assignmentCount = inner.slice(3).trim() || null;
        else if (inner.startsWith("テスト:")) examCount = inner.slice(4).trim() || null;
        else if (inner.startsWith("楽単:")) easyRating = Number(inner.slice(3)) || null;
        else if (inner.startsWith("満足:")) satisfactionRating = Number(inner.slice(3)) || null;
        else if (inner.startsWith("タイパ:")) timeValueRating = Number(inner.slice(4)) || null;
        else break;
        rest = rest.slice(m[0].length);
    }

    return {
        userName,
        courseYear,
        retake,
        scoreRange,
        format,
        assignmentCount,
        examCount,
        easyRating,
        satisfactionRating,
        timeValueRating,
        body: rest,
    };
};

export const computeLatestYearMode = (
    reviews: ReviewItem[],
    selector: (meta: ParsedReviewMeta) => string | null
): string | null => {
    const parsed = reviews
        .map((r) => {
            const meta = decodeReviewMeta(r.comment);
            const yearNum = meta.courseYear
                ? Number(meta.courseYear.replace(/\D/g, ""))
                : new Date(r.createdAt).getFullYear();
            return {
                year: Number.isNaN(yearNum) ? new Date(r.createdAt).getFullYear() : yearNum,
                id: r.id,
                val: selector(meta),
            };
        })
        .filter((x): x is { year: number; id: number; val: string } => Boolean(x.val));

    if (parsed.length === 0) return null;
    const latestYear = Math.max(...parsed.map((p) => p.year));
    const latestPool = parsed.filter((p) => p.year === latestYear);

    const counts = new Map<string, { count: number; latestId: number }>();
    for (const item of latestPool) {
        const prev = counts.get(item.val);
        if (!prev) counts.set(item.val, { count: 1, latestId: item.id });
        else counts.set(item.val, { count: prev.count + 1, latestId: Math.max(prev.latestId, item.id) });
    }

    let bestVal: string | null = null;
    let bestCount = -1;
    let bestId = -1;
    counts.forEach((stat, key) => {
        if (stat.count > bestCount || (stat.count === bestCount && stat.latestId > bestId)) {
            bestVal = key;
            bestCount = stat.count;
            bestId = stat.latestId;
        }
    });
    return bestVal;
};

export const computeAverage = (values: Array<number | null>): number | null => {
    const valid = values.filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
    if (valid.length === 0) return null;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
};

export type SubjectGroup = "外国語" | "専門科目" | "共通教養科目" | null;

export const formatSubjectGroupLabel = (group: SubjectGroup): string | null => {
    if (!group) return null;
    return group === "外国語" ? "外国語科目" : group;
};

export const extractSubjectGroup = (course: CourseItem): SubjectGroup => {
    const summary = cleanMultilineText(course.syllabusSummary);
    const tagMatch = summary.match(/\[科目区分:\s*([^\]]+)\]/);
    const tagValue = tagMatch?.[1]?.trim() ?? "";

    if (tagValue.includes("外国語")) return "外国語";
    if (tagValue.includes("専門")) return "専門科目";
    if (tagValue.includes("共通教養") || tagValue.includes("教養")) return "共通教養科目";

    const raw = [course.syllabus?.rawText, summary, course.scheduleText]
        .filter(Boolean)
        .join(" ");
    const labeled = raw.match(/(?:科目区分|開講区分|授業区分)[:：\s]*([^\n/／・]+)/);
    const labelText = labeled?.[1] ?? "";
    if (/外国語/.test(labelText)) return "外国語";
    if (/共通教養|基盤教育|教養/.test(labelText)) return "共通教養科目";
    if (/専門/.test(labelText)) return "専門科目";

    return null;
};

export const getSubjectGroupClass = (group: SubjectGroup) => {
    switch (group) {
        case "外国語":
            return "bg-indigo-50 text-indigo-700 border-indigo-200";
        case "専門科目":
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "共通教養科目":
            return "bg-cyan-50 text-cyan-700 border-cyan-200";
        default:
            return "bg-slate-100 text-slate-600 border-slate-200";
    }
};