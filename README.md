# 大学日記

[`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app) で作成された [Next.js](https://nextjs.org) プロジェクトです。講義レビュー・シラバス検索、評価ランキング、口コミの投稿・修正、マイページ、大学メール（`@〜.ac.jp`）認証などの機能を備えています。

## はじめに

まず、開発サーバーを起動します。

```bash
npm run dev
# または
yarn dev
# または
pnpm dev
# または
bun dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開くと結果を確認できます。

`app/page.tsx` を編集するとページを書き換えられます。ファイルを保存するとページは自動更新されます。

このプロジェクトでは [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) を使用しており、Vercel の新しいフォントファミリーである [Geist](https://vercel.com/font) を自動で最適化・読み込みします。

## 関連リンク

Next.js についてさらに学ぶには、以下のリソースを参照してください。

* [Next.js ドキュメント](https://nextjs.org/docs) - Next.js の機能や API について確認できます。
* [Learn Next.js](https://nextjs.org/learn) - インタラクティブな Next.js チュートリアルです。

[Next.js の GitHub リポジトリ](https://github.com/vercel/next.js) もぜひチェックしてみてください。フィードバックやコントリビューションを歓迎します！

## Vercel へのデプロイ

Next.js アプリをデプロイする最も簡単な方法は、[Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme)（Next.js の作成元）を使うことです。

詳しくは [Next.js デプロイメントドキュメント](https://nextjs.org/docs/app/building-your-application/deploying) をご覧ください。