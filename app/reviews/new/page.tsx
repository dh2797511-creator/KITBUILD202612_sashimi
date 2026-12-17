import { Suspense } from "react";
import { ReviewFormClient } from "@/components/review-form-client";

export default function NewReviewPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-slate-500">
          投稿フォームを読み込み中...
        </div>
      }
    >
      <ReviewFormClient />
    </Suspense>
  );
}
