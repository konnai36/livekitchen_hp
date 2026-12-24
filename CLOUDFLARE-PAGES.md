# LiveKitchen Cloudflare Pages 運用・品質確認

更新: 2026-12-24

## 公開構成

| 環境 | URL | Gitブランチ | 検索登録 | GA4 |
|---|---|---|---|---|
| 本番 | https://livekitchen.tokyo/ | main | 可 | 同意時のみ |
| レビュー | https://preview.livekitchen.tokyo/ | preview | 不可 | 無効 |

静的サイトの編集対象は `docs/b/`（日本語・英語・簡体字中国語のトップと料金ページ）、共有JavaScriptは `docs/script.js`。旧A版や納品固定版、旧サーバー側の動的問い合わせシステムは通常変更しない。

Cloudflare Pages は `node build-pages.cjs` を実行し、`dist` を公開する。ビルド環境変数 `CF_PAGES_BRANCH=main` の場合のみ本番用URLをindex可能にし、GA4用設定とサイトマップを生成する。旧B版URLは同一内容を表示し、noindexと本番URLへのcanonicalを付ける。

## 2026-12-24 改善

- 項目名が折り返されないナビと、狭い幅でのメニュー表示。
- ブランドコンセプトのコピーを保持し、実際の盛り付け写真と料金・相談への導線をファーストビューに配置。
- 既存公開実績（20年以上・年100件以上・リピート率80%以上）をトップの下に移動。数値自体は変更していない。
- 出張シェフとケータリングを写真付きで区別し、サービス別の相談用メールリンクを追加。
- 相談から当日までの流れ、3言語で記入項目付きのメールリンク、コース別の相談リンク。
- 既存の4枚のケータリング写真を一覧用WebPに軽量化。拡大時は元のJPEGを使う。
- canonical、OG URL、hreflang、Organizationの構造化データ、sitemap.xml、robots.txt、404の見直し。
- CSS・JSのコンテンツハッシュによるキャッシュ更新、同意後のメール導線計測、同意ボタンの表示バランス。
- 既存の価格（Regular 13,000円、Premium 20,000円、Luxury 25,000円〜、最低48,000円〜）、料金条件、電話番号とメールアドレスは維持。

## ビルドと回帰確認

クリーンなチェックアウトを使用する。出力済みの `dist/` が存在する場合、必要な成果物を退避した上で削除する。

```sh
CF_PAGES_BRANCH=preview node build-pages.cjs
CF_PAGES_BRANCH=preview node scripts/check-pages.cjs
```

本番用ビルドも同様に新しい出力先で行う。

```sh
CF_PAGES_BRANCH=main node build-pages.cjs
CF_PAGES_BRANCH=main node scripts/check-pages.cjs
```

チェック対象は全13 HTMLルート、価格、hreflang、canonical、問い合わせリンク、GA4設定、検索登録制御、重複IDとページ内リンク。公開直前にレンダリング、主要画面のデスクトップ・スマートフォン表示、画像拡大、FAQ開閉、言語選択、電話・メールリンクの宛先を確認する。検証のため実際の問い合わせは送信しない。

## リリース

1. previewブランチへの変更とビルドの確認。
2. プレビュー環境の見た目・内容を確認。オーナーの承認を得る。
3. 明示的な本番反映の指示があった場合に限りmainへ反映。
4. 本番6ページ、プライバシーページ、robots.txtとsitemap.xmlを確認。
5. 同意した場合のみGA4が読み込まれることを確認。問い合わせクリックは成約やメールの送信成功ではないため、成約数と分けて扱う。

改善前のGitコミット: `bc77a58c839728462ec28e1b6e60b06971fa251e`。通常変更で納品版番号を上げない。
