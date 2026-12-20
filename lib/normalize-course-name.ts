export function normalizeCourseName(title: string): string {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s ・\-_／/()（）【】「」『』]/g, "")
    .trim();
}
