"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, PenSquare, User } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 全画面共通ヘッダー（認証画面 /login を除く）
 * サイトアイコン + タイトル、投稿・マイページへの導線を提供する
 */
export function SiteHeader() {
  const pathname = usePathname();

  if (pathname === "/login") {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 font-bold text-slate-900 transition-opacity hover:opacity-80"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-blue-50 text-blue-600">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="text-xl tracking-tight">大学日記</span>
        </Link>

        <nav aria-label="メインナビゲーション" className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/reviews/new"
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              pathname.startsWith("/reviews/new")
                ? "bg-blue-50 text-blue-700"
                : "text-slate-700 hover:bg-slate-100",
            )}
          >
            <span>投稿</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-slate-50">
              <PenSquare className="h-3.5 w-3.5 text-slate-700" />
            </span>
          </Link>

          <Link
            href="/mypage"
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              pathname.startsWith("/mypage")
                ? "bg-blue-50 text-blue-700"
                : "text-slate-700 hover:bg-slate-100",
            )}
          >
            <span>マイページ</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-slate-50">
              <User className="h-3.5 w-3.5 text-slate-700" />
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
