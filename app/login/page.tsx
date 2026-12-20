"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { BookOpen } from "lucide-react";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    "";

const supabase =
    supabaseUrl && supabaseKey
        ? createClient(supabaseUrl, supabaseKey)
        : null;

function isAcademicEmail(email: string): boolean {
    const normalized = email.trim().toLowerCase();
    return /^[a-z0-9._%+-]+@([a-z0-9-]+\.)*ac\.jp$/.test(normalized);
}

type AuthMode = "login" | "signup";

export default function LoginPage() {
    const router = useRouter();
    const [mode, setMode] = useState<AuthMode>("login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [emailSent, setEmailSent] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setNotice(null);

        if (!supabase) {
            setError("Supabase の環境変数が読み込めていません。");
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!isAcademicEmail(normalizedEmail)) {
            setError("大学メール（@〜.ac.jp）を入力してください。");
            return;
        }

        if (mode === "signup" && password.length < 6) {
            setError("パスワードは6文字以上で入力してください。");
            return;
        }

        setLoading(true);
        try {
            if (mode === "login") {
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email: normalizedEmail,
                    password,
                });
                if (signInError) {
                    setError(
                        signInError.message.toLowerCase().includes("email not confirmed")
                            ? "メール認証が完了していません。届いた確認メールのリンクを開いてください。"
                            : "メールアドレスまたはパスワードが正しくありません。"
                    );
                    return;
                }
                const { data: sessionData } = await supabase.auth.getSession();
                if (!sessionData.session) {
                    setError("サインイン応答は返りましたが、セッションがまだ保存されていません。");
                    return;
                }
                router.replace("/courses");
                router.refresh();

                return;
            }

            const redirectTo =
                typeof window !== "undefined"
                    ? `${window.location.origin}/login`
                    : undefined;

            const { data, error: signUpError } = await supabase.auth.signUp({
                email: normalizedEmail,
                password,
                options: {
                    emailRedirectTo: redirectTo,
                },
            });

            if (signUpError) {
                setError(`新規登録に失敗しました: ${signUpError.message}`);
                return;
            }

            if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
                setError("このメールアドレスはすでに登録されています。ログインをお試しください。");
                return;
            }

            if (data.session) {
                router.replace("/courses");
                router.refresh();
                return;
            }

            setEmailSent(true);
            setNotice(
                "確認メールを送信しました。メール内のリンクを開いて登録を完了してからログインしてください。"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async () => {
        setError(null);
        setNotice(null);

        if (!supabase) {
            setError("Supabase の環境変数が読み込めていません。");
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!isAcademicEmail(normalizedEmail)) {
            setError("再設定メールを送る大学メール（@〜.ac.jp）を入力してください。");
            return;
        }

        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
            normalizedEmail,
            {
                redirectTo:
                    typeof window !== "undefined"
                        ? `${window.location.origin}/login`
                        : undefined,
            }
        );
        if (resetError) {
            setError("再設定メールの送信に失敗しました。");
            return;
        }
        setNotice("パスワード再設定メールを送信しました。");
    };

    const hideSignupButton = mode === "signup" && emailSent;

    return (
        <div className="min-h-screen bg-[#F3F2EF] flex items-center justify-center p-6 text-stone-800">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-[440px] bg-[#FAF9F7] border border-stone-200/90 rounded-2xl shadow-sm px-10 py-11 space-y-5"
            >
                <div className="flex items-center justify-center gap-3 pb-1">
                    <div className="w-11 h-11 rounded-full bg-stone-100 border border-stone-200/90 text-slate-700 flex items-center justify-center shadow-xs">
                        <BookOpen className="w-5 h-5" />
                    </div>
                    <h1 className="text-2xl font-semibold text-stone-900 tracking-tight">
                        大学日記
                    </h1>
                </div>

                <div className="grid grid-cols-2 rounded-xl bg-stone-100 border border-stone-200/80 p-1 text-sm font-medium">
                    <button
                        type="button"
                        onClick={() => {
                            setMode("login");
                            setError(null);
                            setNotice(null);
                            setEmailSent(false);
                        }}
                        className={`py-2 rounded-lg transition-colors ${mode === "login"
                            ? "bg-white text-stone-900 font-bold shadow-xs"
                            : "text-stone-600 hover:text-stone-900"
                            }`}
                    >
                        ログイン
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode("signup");
                            setError(null);
                            setNotice(null);
                            setEmailSent(false);
                        }}
                        className={`py-2 rounded-lg transition-colors ${mode === "signup"
                            ? "bg-white text-stone-900 font-bold shadow-xs"
                            : "text-stone-600 hover:text-stone-900"
                            }`}
                    >
                        新規登録
                    </button>
                </div>

                <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                        setEmail(e.target.value);
                        setEmailSent(false);
                    }}
                    placeholder="大学メールアドレス（@〜.ac.jp）を入力してください"
                    className="w-full h-12 px-4 rounded-xl bg-white border border-stone-300/90 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-stone-500"
                />

                <div className="space-y-1.5">
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value);
                            setEmailSent(false);
                        }}
                        placeholder={
                            mode === "signup"
                                ? "パスワードを設定してください（6文字以上）"
                                : "パスワードを入力してください"
                        }
                        className="w-full h-12 px-4 rounded-xl bg-white border border-stone-300/90 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-stone-500"
                    />
                    {mode === "login" && (
                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={handleResetPassword}
                                className="text-xs font-bold text-stone-600 hover:text-stone-900 hover:underline"
                            >
                                パスワードを忘れた方はこちら
                            </button>
                        </div>
                    )}
                </div>

                {error && (
                    <p className="text-xs font-bold text-rose-800 bg-rose-50/80 border border-rose-300 rounded-xl px-3.5 py-2.5">
                        {error}
                    </p>
                )}
                {notice && (
                    <p className="text-xs font-medium text-stone-700 bg-stone-100 border border-stone-200/90 rounded-xl px-3.5 py-2.5">
                        {notice}
                    </p>
                )}

                {!hideSignupButton && (
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-12 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-stone-50 text-base font-medium transition-colors"
                    >
                        {loading
                            ? mode === "login"
                                ? "ログイン中..."
                                : "送信中..."
                            : mode === "login"
                                ? "ログイン"
                                : "確認メールを送信して登録"}
                    </button>
                )}
            </form>
        </div>
    );
}