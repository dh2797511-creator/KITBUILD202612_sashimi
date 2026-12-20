# 大学日記

Next.js（App Router）＋ TypeScript ＋ PostgreSQL（`pg` / Prisma 8 系）で構築された、大学向けの講義レビュー・シラバス検索Webアプリケーションです。大学メール（`@〜.ac.jp`）を用いた認証導線、講義検索・絞り込み・ランキング、口コミの投稿／修正／削除、マイページ管理を備えています。

## 主な機能

- **講義検索・絞り込み・ソート**: 講義名・教員名・科目名での検索に加え、授業形態・開講期・学年・科目区分・単位数・教員名・最低評価で絞り込み、おすすめ順／評価順／口コミ数順で並び替えが可能。
- **講義詳細・口コミ閲覧**: 総合評価、3軸スコア（楽単度・満足度・時間対効果）、直近年度の授業形式・課題／テスト回数、シラバス概要、口コミ一覧（新着／評価順、「参考になった」トグル）をモーダル表示。
- **口コミ投稿・修正・削除**: 対象講義の検索、履修年度・成績範囲・再履修フラグ・授業形式・課題／テスト回数・3軸評価・コメントの入力に対応。`[投稿者キー:...]` や `[投稿者:...]` 等のタグをコメント文字列に埋め込んで保存し、重複投稿の抑止（409）や本人の修正／削除を制御。
- **ランキング**: レビューが存在する講義を平均評価・口コミ数ベースで集計表示。
- **教員別ページ**: 担当講義数・レビュー総数・平均評価・担当講義一覧をサーバー側で集計表示。
- **認証・マイページ**: Supabase Auth による `@〜.ac.jp` 認証（ログイン／新規登録／パスワード再設定）。マイページでは表示名・アイコン画像・お気に入り授業を `localStorage` で管理し、投稿済み口コミの確認／修正／削除を実行可能。
- **シラバス取り込み**: HTMLテーブル（`<th>` / `<td>`）から科目情報を抽出し、一括インポートAPIへ送信するCLIスクリプトを提供。

## 技術スタック

- **フロントエンド**: Next.js 16.5.3 (App Router), React 19.3.1, Tailwind CSS 4.3.3 (`@tailwindcss/turbopack`), `lucide-react`
- **認証**: Supabase Auth (`@supabase/supabase-js`)
- **データベース / ORM**: PostgreSQL (`pg`), Prisma 8 系パッケージ群（`@prisma/orm-postgres` 等）＋ Contract 定義（`src/prisma/contract.prisma`）

## ディレクトリ構成と役割

- `app/layout.tsx`: ルートレイアウト。日本語・翻訳抑止・Geistフォント・共通枠組みを設定。
- `app/page.tsx`: ルートアクセス時に `/courses` へリダイレクト。
- `app/globals.css`: Tailwind v4 テーマ変数とライト／ダークモード配色の定義。
- `app/courses/page.tsx`: メイン画面。検索／絞り込み／ソート／ページネーション、ランキング、マイページ、各モーダルおよび Supabase 認証状態の統合。
- `app/courses/[id]/page.tsx`: 講義IDを受け取る最小プレースホルダーページ（現状はID表示のみ）。
- `app/instructors/[teacher]/page.tsx`: 教員ごとの担当講義一覧・レビュー集計ページ（Server Component）。
- `app/login/page.tsx`: 大学メール（`@〜.ac.jp`）制限付きのログイン／新規登録／パスワード再設定画面。
- `app/api/courses/route.ts`: 講義一覧取得（`GET`）および講義名正規化による重複チェック付き登録（`POST`）。
- `app/api/courses/[id]/route.ts`: 指定講義の詳細と口コミ一覧の取得（`GET`）。
- `app/api/courses/[id]/reviews/route.ts`: 口コミの登録（`POST`）、修正（`PATCH`）、削除（`DELETE`）と重複／所有者チェック。
- `app/api/courses/import/route.ts`: シラバス／講義データの一括取り込み（同一講義名＋教員なら更新、なければ追加）。
- `components/CourseDetailModal.tsx`: 講義詳細・3軸集計・シラバス・口コミ一覧モーダル。
- `components/ReviewPostModal.tsx`: 口コミ投稿／修正モーダル（同科目・同年度／再履修チェック、409時の修正切替対応）。
- `components/MyPageSection.tsx`: プロフィール編集、投稿済み口コミの横スクロール一覧と詳細モーダル、お気に入り一覧、ログアウト切替。
- `lib/normalize-course-name.ts`: 講義名のNFKC正規化・小文字化・記号空白除去。
- `lib/reviewMeta.ts`: レビューメタタグのエンコード／デコード、直近年度最頻値・平均算出、シラバス節抽出、バッジ判定。
- `src/prisma/contract.prisma`: Prisma 8 系コントラクト定義（`Course`, `Review`）。
- `src/prisma/db.ts`: コントラクトを用いたDBクライアント初期化。
- `src/prisma/contract.d.ts`, `src/prisma/contract.json`: `prisma contract emit` による自動生成ファイル（手動編集不可）。
- `prisma.config.ts`: Prisma 設定ファイル。
- `scripts/import-info-syllabus.mjs`: シラバスURLからHTMLを解析し、`POST /api/courses/import` へ送信するスクリプト。

## セットアップ

```bash
npm install
npm run dev

```

## 主な npm スクリプト

- `npm run dev`: 開発サーバー起動
- `npm run build`: 本番ビルド
- `npm run start`: 本番サーバー起動
- `npm run lint`: ESLint 実行
- `npm run contract:emit`: Prisma コントラクト再生成

## 運用上の注意点（現状の実装メモ）

- APIルート群は主に `pg` の生SQLで `Course` / `Review` を操作しており、コントラクト定義とカラム前提（`semester`, `scheduleText`, `syllabusSummary`, `textbook`, `syllabusUrl`, `gradingPolicy` 等）の整合確認が必要。
- 口コミのメタデータ（投稿者キー・投稿者名・年度・評価軸等）は `Review.comment` 内の角括弧タグ文字列として格納・復元される。
- フロント側の Supabase 公開キー参照は環境変数名の揺れ（`NEXT_PUBLIC_SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`）があるため、デプロイ環境と合わせる必要がある。

### 2. AIに渡すためのコンテキスト（コピペ用）

次のプロンプトにコードを貼る際は、このブロックを先頭に置いてください。

```yaml
project_summary:
  name: kitbuild-v2 (大学日記)
  framework: Next.js 16.5.3 App Router, React 19.3.1, TypeScript, Tailwind CSS 4.3.3
  auth: Supabase Auth (@supabase/supabase-js), academic email restriction (@*.ac.jp)
  db_access: Primarily raw SQL via pg Pool in API/Server routes; contract files exist under src/prisma/
  ignore_files:
    - node_modules/
    - .next/
    - .git/
    - "**/.DS_Store"
    - tsconfig.tsbuildinfo
    - src/prisma/contract.d.ts
    - src/prisma/contract.json
    - .env
    - .env.local
    - package-lock.json

key_data_contracts:
  review_comment_encoding: "Tags embedded in Review.comment e.g. [投稿者キー:...][投稿者:...][年度:...][再履修:あり][点数:...][形式:...][課題:...][テスト:...][楽単:...][満足:...][タイパ:...] <body?>"
  duplicate_rules:
    course_post: "Normalized title match via lib/normalize-course-name.ts -> 409"
    review_post: "Same courseId + authorKey (or authorName fallback) -> 409 with existingReviewId"
    client_same_title_check: "Same normalized title & year without retake warns before submit"
  client_storage_keys:
    - kitbuild_author_key_v1
    - kitbuild_favorites_v1
    - kitbuild_profile_name_v1
    - kitbuild_profile_avatar_v1

known_watchouts:
  - "app/courses/[id]/page.tsx is currently a stub; detail UI is modal-based in app/courses/page.tsx"
  - "API routes query optional Course columns (semester, scheduleText, syllabusSummary, textbook, syllabusUrl, gradingPolicy) via pg; verify DB/contract drift before schema changes"
  - "Supabase public key env var differs slightly between login page (PUBLISHABLE/ANON) and courses page (ANON)"

paste_rule: "Always label each code block with its exact repo-relative path (e.g. // app/api/courses/[id]/reviews/route.ts)."

### 3. 「routeがとてもややこしい」点についての補足

貼っていただいた `route.ts` 群（`courses`, `courses/[id]`, `courses/[id]/reviews`, `courses/import`）が複雑に見える主因は次の3点です。

- **DBアクセスとメタ情報の二重構造**: 構造上は Prisma 8 系のコントラクトを持っていますが、実働APIは `pg` の生SQLを使い、さらに `Review` の属性を別カラムではなく `comment` 文字列のタグで扱っています。
- **認可・重複判定のフォールバック**: `authorKey` が無いケースや過去データ向けに `authorName` での照合が残っており、`POST` / `PATCH` / `DELETE` ごとに条件分岐が分散しています。
- **インポート時の段階的更新**: `import/route.ts` は既存レコードの `COALESCE` 更新に加え、`gradingPolicy` を別クエリで握りつぶし（`.catch(() => {})`）つつ更新しています。
