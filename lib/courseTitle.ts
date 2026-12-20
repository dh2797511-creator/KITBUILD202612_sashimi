export function normalizeCourseTitle(input: string): string {
  return input
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    // 記号・空白の揺れを吸収（必要なら大学の表記ルールに合わせて調整）
    .replace(/[\s\u3000]+/g, "")
    .replace(/[・･／/－—‐-～〜:：;；,，.。()（）\[\]【】]/g, "");
}
