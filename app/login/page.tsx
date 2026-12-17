"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResetNotice(false);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail.endsWith(".ac.jp") || !trimmedEmail.includes("@")) {
      setError("大学メールアドレス（@〜.ac.jp）を入力してください。");
      return;
    }

    if (password.trim().length < 6) {
      setError("パスワードは6文字以上で入力してください。");
      return;
    }

    setError(null);
    router.push("/");
  };

  const fillDemoAccount = () => {
    setEmail("student@example.ac.jp");
    setPassword("demo-password");
    setError(null);
    setResetNotice(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <Card className="w-full max-w-md border-slate-300 bg-white shadow-sm">
        <CardContent className="p-8 sm:p-10">
          <div className="mb-8 flex items-center justify-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-300 bg-blue-50 text-blue-600">
              <BookOpen className="h-6 w-6" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              大学日記
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="sr-only">
                大学メールアドレス
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="メールアドレスを入力してください（@〜.ac.jp）"
                className="h-11 bg-slate-50"
                autoComplete="email"
              />
            </div>

            <div>
              <label htmlFor="password" className="sr-only">
                パスワード
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="パスワードを入力してください"
                className="h-11 bg-slate-50"
                autoComplete="current-password"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setResetNotice((prev) => !prev)}
                className="text-xs text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline cursor-pointer"
              >
                パスワードを忘れた方はこちら
              </button>
            </div>

            {resetNotice && (
              <p className="rounded-md bg-blue-50 p-3 text-xs text-blue-800">
                Supabase Auth 連携後に大学メールアドレス宛の再設定リンク送信機能を有効化します。
              </p>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" className="h-11 w-full text-sm font-semibold">
              ログイン
            </Button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4 text-center">
            <p className="mb-2 text-xs text-slate-500">
              UI確認用プロトタイプ（学内メール `@〜.ac.jp` 限定）
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fillDemoAccount}
              className="w-full"
            >
              デモ用メールアドレスを入力
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
