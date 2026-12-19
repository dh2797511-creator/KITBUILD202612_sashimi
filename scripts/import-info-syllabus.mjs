const IMPORT_URL = process.env.IMPORT_URL || "http://localhost:3000/api/courses/import";

function stripTags(html) {
    return html
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function parseSyllabusHtml(html, syllabusUrl) {
    const map = new Map();

    // <th>ラベル</th><td>内容</td> 形式を抽出
    const rowRegex = /<tr[^>]*>[\s\S]*?<th[^>]*>([\s\S]*?)<\/th>[\s\S]*?<td[^>]*>([\s\S]*?)<\/td>[\s\S]*?<\/tr>/gi;
    for (const match of html.matchAll(rowRegex)) {
        const key = stripTags(match[1]).replace(/[\s:：]+/g, "");
        const val = stripTags(match[2]);
        if (key && val) map.set(key, val);
    }

    const findByKeys = (keys) => {
        for (const k of keys) {
            if (map.get(k)) return map.get(k);
        }
        for (const [rawKey, val] of map.entries()) {
            const norm = rawKey.replace(/[（）()・\s]/g, "");
            if (keys.some((k) => norm.includes(k))) return val;
        }
        return null;
    };

    const title = findByKeys(["科目名", "講義名", "授業科目名"]) || "";
    const teacher = findByKeys(["担当教員", "教員名", "担当者"]);
    const semester = findByKeys(["開講期", "学期"]);
    const scheduleText = findByKeys(["曜日・時限", "曜限", "時間割"]);
    const syllabusSummary = findByKeys(["授業概要", "概要", "授業内容"]);
    const gradingPolicy = findByKeys(["成績評価方法および基準", "成績評価", "評価方法"]);
    const textbook = findByKeys(["教科書", "テキスト", "参考書", "指定図書"]);

    return {
        title,
        teacher,
        semester,
        scheduleText,
        syllabusUrl,
        syllabusSummary,
        gradingPolicy,
        textbook,
    };
}

async function main() {
    const urls = process.argv.slice(2);
    if (urls.length === 0) {
        console.error("使い方: node scripts/import-info-syllabus.mjs <シラバスURL> [URL2...]");
        process.exit(1);
    }

    const courses = [];
    for (const syllabusUrl of urls) {
        const res = await fetch(syllabusUrl);
        if (!res.ok) {
            console.error(`取得失敗 (${res.status}): ${syllabusUrl}`);
            continue;
        }
        const html = await res.text();
        const parsed = parseSyllabusHtml(html, syllabusUrl);
        if (parsed.title) courses.push(parsed);
    }

    const importRes = await fetch(IMPORT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courses }),
    });
    const data = await importRes.json();
    console.log(importRes.status, JSON.stringify(data, null, 2));
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});