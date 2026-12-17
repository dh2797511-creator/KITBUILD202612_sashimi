# 大学日記 (University Diary)

情報学部の履修要項に掲載されている授業を対象とした、口コミ形式の授業評価・コメント共有プラットフォームです。

## 主な機能

- **大学メール限定認証**: `@〜.ac.jp` の大学メールアドレス限定ログインによる荒らし防止
- **授業検索・絞り込み**: 学年・コース、開講期、必修/選択、単位数、教員名、キーワードによる検索とおすすめ順ソート
- **授業詳細・口コミ閲覧**: 総合評価・楽単度・満足度・時間対効果、授業形態・課題・テスト情報、シラバス概要、受講生からの匿名口コミ一覧（教員別の他授業評価リンク・お気に入り登録含む）
- **口コミ投稿・AIモデレーション**: 評価・感想の匿名投稿と OpenAI Moderation API による不適切コメントの自動ブロック
- **マイページ**: 投稿した口コミ数、参考になった数、お気に入り授業数の確認およびログアウト

## 技術スタック

- **フレームワーク**: Next.js + TypeScript（画面と API / バックエンド処理を統合開発）
- **UI**: Tailwind CSS + shadcn/ui + Lucide React
- **DB・ORM**: Supabase (PostgreSQL) + Prisma（`Users` / `Courses` / `Reviews` の 3 テーブル構成）
- **認証**: Supabase Auth（`@〜.ac.jp` 限定）
- **AIモデレーション**: OpenAI Moderation API
- **データ収集**: Playwright（Webシラバス・履修要項からの自動抽出）
- **ホスティング**: Vercel

## ローカル開発の始め方

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:3000` を開いて確認できます。

## ディレクトリ構成

```text
.
├── .github/                  # GitHub用設定・テンプレート
│   ├── workflows/            # GitHub Actions (CI)
│   └── PULL_REQUEST_TEMPLATE.md
├── app/                      # Next.js App Router（画面・API）
├── components/               # 共通・UIコンポーネント
├── data/                     # 授業データ（履修要項）やサンプルデータ
│   ├── courses/              # 情報学部 履修要項データ
│   └── reviews/              # 口コミ関連データ
├── docs/                     # 要件定義・企画メモ・設計ドキュメント
│   ├── idea.md               # 企画メモ
│   └── requirements.md       # 要件定義・画面仕様
├── lib/                      # 共通ユーティリティ・ダミーデータ等
├── public/                   # 静的アセット
├── tests/                    # テストコード
├── .gitignore                # Git管理対象外の設定
└── README.md                 # 本ファイル
```

## Git運用ルール（目安）

- `main` ブランチは常に動作する状態を保つ
- 機能追加や修正は `feature/<機能名>` や `fix/<修正内容>` ブランチを切って作業し、Pull Request でマージする
- 機密情報（`.env` など）やビルド生成物・依存パッケージはコミットしない（`.gitignore` で除外済み）
