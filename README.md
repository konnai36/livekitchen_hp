## GitHub Pages（静的公開）

A版は `docs/` の静的ファイルから公開します: https://konnai36.github.io/livekitchen_hp/ 。B案は `/b/`、英語は `/b/en/`、簡体字中国語は `/b/zh/` です。Aのルートページは変更せず、BはAのCSS・ロゴ・配色・タイポグラフィ・ページ構成を土台にした比較用ページです。Bでは2026/11/27に追加されたケータリング写真4枚を前半で紹介し、日本語・英語・簡体字中国語を切り替えられます。

問い合わせフォーム、Node.jsサーバー、問い合わせAPI、顧客データ保存は含みません。メール（`mailto:`）と電話（`tel:`）を連絡手段にします。レビュー用として `noindex` を設定し、GA4は読み込みません。

GitHub Pagesのデプロイは `.github/workflows/pages.yml` が `docs/` の変更を公開します。PagesのWebサイトはリポジトリがPrivateでも公開されます。PrivateリポジトリでPagesを使うにはGitHub Pro等の対象プランが必要です。

Cloudflare Pagesへの本番接続と、本番利用者をA/Bへ割り当てる実験機能は未設定です。Bを本番に出す場合はCloudflare Pages向けにURLパスと計測設定を切り替え、A/Bの割り当て・効果計測を別途設定してください。

# Livekitchen — 出張シェフ・ケータリング

公開サイト: https://livekitchen.tokyo/
リファクタリング確認: https://livekitchen.tokyo/preview/
一般向け料金ページ: https://livekitchen.tokyo/pricing/
案件管理: https://livekitchen.tokyo/cm/
ローカル確認: http://10.100.10.10:8234

Node.js標準ライブラリ + HTML/CSS/JavaScript。新しいnpm依存はありません。

## 今回の変更

既存の淡い色、余白、明朝見出し、青緑の器のトップ写真とレスポンシブ表示を維持。利用場面、4つの強み、ユーザー提供のプロフィール、料金カード、実績写真、FAQ、相談フォームを追加。

料金はどちらもお一人様・税込。
- 出張シェフ：8,000〜30,000円
- ケータリング：5,000〜20,000円
- 法人・大型イベント／完全オーダーメイド：個別提案

企業名・受賞・具体的な経歴年数などは創作していません。本人と確認できるポートレートが未提供のため、別人の写真は使っていません。`PHOTO-SELECTION.md` に採用写真の出典IDがあります。

## 編集箇所

`site.config.cjs` に電話、メールアドレス、FAQ、実際のご依頼例を集約。3コース・オプション・料金表示は `pricing-data.cjs` に集約し、TOPと `/pricing/` が同じデータを使用します。

## リファクタリング版のプレビュー

`refactor/livekitchen` ブランチは `/srv/livekitchen_hp_refactor` の別ワークツリーで管理します。`livekitchen-preview.service` が `127.0.0.1:8236` で起動し、公開サーバーが `/preview/` のみを中継します。プレビューの問い合わせは `/var/lib/livekitchen-preview/` に保存され、公開サイトの問い合わせとは分離されています。

プレビューにはHTMLのrobots指定とHTTPの `X-Robots-Tag: noindex, nofollow` の両方を付けています。2026/9/29に承認済みリファクタリング版を公開 `/` へ反映しました。

- `phone`: 正式な番号を設定するとトップ、問い合わせ欄、スマホ固定欄が `tel:` リンクになります。番号そのものは画面に表示せず「電話をかける」と案内します。未設定時は「番号掲載準備中・フォームをご利用ください」と表示。
- `contactEmail`: **livekitchen.co@gmail.com**。直接メールリンク、管理者向けフォーム通知、お客様向け自動返信の返信先。後から `site.config.cjs` で変更可能。
- `prices`: 旧料金カード描画用の互換設定。現在のホームページの料金表示には使われません。
- `faq`: 最少人数、地域、会場設備、書類、キャンセル等の正確な条件が決まったら更新。
- `examples`: 現在空配列。実データを追加すると「実際のご依頼例」カードを自動表示。`title / people / scope / total / note`。ダミー料金は表示しない。

設定変更後: `sudo systemctl restart italian-school.service`
本文・フォーム構造: `index.html`。外観: `style.css`。写真操作・送信UI: `script.js`。
HTML中の `{{...}}` はサーバーが設定から安全に描画します。ファイルを直接開く方式には対応していません。

## 問い合わせの受付と確認（稼働中）

同一サイトの `POST /api/inquiries` にJSON送信。検証後、非公開ディレクトリへ原子的に保存できた場合だけ受付番号を返します。電話連絡希望の場合は電話番号が必須で、任意の「電話連絡可能な時間」も保存・通知・連携対象になります。

保存場所: `/var/lib/italian-school/inquiries/<内部ID>.json`（受付番号とは別。管理コマンドは受付番号で検索可能）
フォルダ0700、ファイル0600、所有者www-data。URLでは公開されません。

管理者用コマンド（サーバー上で実行）:

```sh
sudo -u www-data node /srv/italian-school/inbox.cjs list
sudo -u www-data node /srv/italian-school/inbox.cjs show 受付番号
sudo -u www-data node /srv/italian-school/inbox.cjs reviewed 受付番号
```

一覧は受付番号・日時・状態・サービスのみ。詳細表示に氏名や連絡先が含まれます。問い合わせに対応する運営担当者が定期的に確認してください。不要になった個人情報の保管期間・削除は運営方針に従って管理してください。

## メール通知（送信環境の設定待ち）

**宛先は設定済みですが、自動メール通知はまだ有効ではありません。** 現状のホストではPostfixが停止、relayhostは `[]:25` の未設定状態です。既存ホスト全体のメール設定は変更していません。

メール送信は共通の `/cm/` 案件管理システムへ一本化しています。ホームページは問い合わせを保存・連携するだけで、SMTP設定を持ちません。`/cm/`が案件登録後に、該当テナントのオーナーへ概要通知、お客様へ受付確認を通知キューへ登録します。ホームページ側の `notify.cjs` は旧構成との互換用に残していますが、送信は常に無効です。

有効化には:
1. `/cm/`管理システムの `.env` にSMTPリレー、認証情報、`MAIL_FROM`、`MAIL_ENABLED=true`を設定する。認証情報はリポジトリに保存しない。
2. `livekitchen-system-notify.timer`を有効にし、`send_notifications`のログと送信先の受信結果を確認する。

`livekitchen-system-notify.timer` は毎分確認する設定です。SMTP未設定時は通知をDBキューに保持します。設定後は未通知分も処理し、失敗時は再試行します。通知状態は`/cm/`側のDBでテナント単位に管理します。

通知停止: `sudo systemctl stop livekitchen-system-notify.timer`

## /cm/ 案件システム連携

`system-sync.cjs` は保存済み問い合わせを共通のマルチテナント案件システムへ送るためのブリッジです。各ホームページはシングルテナントとして独立し、`CASE_SYSTEM_API_URL` は共通API、`CASE_SYSTEM_TENANT_SLUG` とサイトごとの `CASE_SYSTEM_API_KEY` で受け入れ先テナントを指定します。APIキーはブラウザへ出さず、root所有のEnvironmentFileにだけ置いてください。中央APIはAPIキーとテナント識別子の組み合わせを検証します。設定例は `.env.example` と `mail.env.example` にコメント付きで記載しています。連携データには受付番号、氏名、連絡先、電話連絡可能な時間、希望日、開催希望時間、場所、人数、予算、サービス、相談内容などが含まれます。

## 安全性・動作

サーバー側の型・文字数・日付・連絡先検証、本人同意、同一オリジン制限、署名付きCSRFトークンとHttpOnly/SameSite Cookie、非表示の迷惑投稿対策欄、短時間連投制限、32KB制限、タイムアウト、再送時の重複防止を実装。個人情報をアプリログへ出力しません。

送信失敗時は入力を保持。成功時はフォームをリセットし受付番号を表示。電話連絡を希望した場合のみ電話番号必須。希望日・人数等は未定のまま送信可能。

ギャラリーは6枚＋「もっと見る」5枚。拡大後の前後ボタン、左右キー、スワイプ、Esc、フォーカス復帰を維持。

## 配置・サービス

- `/etc/systemd/system/italian-school.service.d/contact.conf`: サーバー用StateDirectoryとUMask
- `/etc/systemd/system/italian-school-notify.service`: メール通知ワーカー
- `/etc/systemd/system/italian-school-notify.timer`: 毎分の通知チェック
- 前版コード: `previous/pre-sales/`（HTTPでは非公開）

## 検証

`node --test tests/*.test.cjs`
- 入力検証、CSRF、Origin、honeypot、制限、JSON／サイズエラー
- 独立した一時受信箱で保存・再送重複防止・保存失敗・私的ファイル非公開
- 設定による電話・料金・FAQ・実例の安全な描画
- 偽のローカルメールコマンドで管理者宛・お客様宛の通知内容、失敗、再試行、重複防止（実メール送信なし）

公開URLをPlaywrightで1440/768/390/360px確認: 横スクロールなし、全写真表示、ページ内リンク、料金、FAQ、スマホナビ。モックAPIで成功・失敗・入力保持・条件付き必須を確認。本番受信箱にテスト問い合わせは残していません。スクリーンショット: `/tmp/sales-{1440,768,390,360}.png`。

追加検証: 実ブラウザから独立した一時サーバーへ、トークン/Cookie取得→フォーム送信→ディスク保存→成功表示まで実通信で確認。テストディレクトリは削除済み。本番受信箱はテスト時点で空。公開サイトではCloudflareがメールアドレスを難読化しますが、ブラウザで mailto:livekitchen.co@gmail.com に復元され、リンクが動作することを確認しました。

## 受付番号
新規受付の表示番号は日本時間の `YYYYMMDD` ＋日別連番（01始まり）。例: `2026091501`、`2026091502`。日付が変わると01へ戻ります。100件目以降は3桁以上へ拡張し、受付を止めません。

番号予約は非公開の `/var/lib/italian-school/receipt-numbers/` に永続保存。内部IDと再送防止の仕組みは維持し、再送時は元の番号を返します。フォームの完了表示・通知メールの件名/本文・管理一覧を新番号に統一。過去の旧形式番号はそのまま有効です。番号予約ファイルを消すと過去番号の再利用につながるため、問い合わせ本文とは別に保持してください。

追加検証: 100件の同時受付、JST日付境界、再起動・日付をまたぐ再送、保存失敗からの回復、既存旧形式データとの互換性。

## バージョン管理・納品

このディレクトリはGitで管理しています。導入時点のサイトを最初のコミットに保存し、以降の変更は別コミットで記録します。導入前の履歴はありません。認証情報と問い合わせデータは含めません。

変更確認と記録:

```sh
git status --short
git diff
git add index.html style.css script.js
git commit -m "変更内容を記載"
git log --oneline
```

納品内容を確認してコミットした後、納品ごとに一意のタグを付けます。以下は今回の納品版からファイルを作成する例です。タグは重複して作成しないでください。

```sh
git tag -a v1.0 -m "ver.1.0 納品"
git archive --format=zip --output=/tmp/livekitchen-v1.0.zip v1.0
git bundle create /tmp/livekitchen-history.bundle --all
```

ZIPはその版のファイル一式、bundleはGitの変更履歴を含む引き継ぎ用ファイルです。納品時には両方を渡し、タグ名とコミットID（`git rev-parse v0.2^{commit}`）を記録します。環境変数や外部の問い合わせ保存領域、案件管理システムは別途引き継ぎが必要です。

過去の変更を戻す場合は `git log --oneline` で対象を確認し、`git revert <コミットID>` で取り消しも履歴に残します。リモートリポジトリは未設定です。

### 納品履歴ページと固定版

- `/` は最新版です。公開ページには版番号・納品日時・変更履歴・`/list/` 導線を表示しません。
- `/list/` は全納品版の一覧。`delivery-history.json` で記録を管理します。変更後はWebサービスを再起動します。
- `/v1-0/` はver.1.0の固定ページ。描画済みHTML・CSS・JavaScript・画像を `snapshots/v1-0/` に保存しています。公開設定もHTMLに展開済みなので、以降の設定変更で表示は変わりません。

ver.0.1はユーザー指定の2026/9/16 7:25と15項目を記録しています。当時のサイト一式は未保存のため、納品版へのリンクはありません。この記録は当時の変更内容として提示されたもので、現在の実装状況の検証結果ではありません。現行サイトをその日時の納品ページとして扱わないでください。

ver.0.2は2026/9/17の作業記録と現行ファイルを照合した29項目を記録しています。途中の試行と納品時の最終状態も区別しています。納品版のフォームは現在の `/api/`、案件管理リンクは現在の `/cm/` を利用します。バックエンドの過去版を複製する仕組みではありません。

次回小バージョン納品の手順（例: ver.1.1）:

1. `delivery-history.json` に `version`、ISO形式の `deliveredAt`、`changes`、`comment`、`snapshotUrl: null` を追加します。日時はタイムゾーンを含めて記録します。
2. `sudo systemctl restart italian-school.service` で表示を更新します。
3. `node scripts/create-delivery.cjs 1.1` で稼働サイトから固定版を作成します。既存の固定版は上書きできません。
4. 再びWebサービスを再起動し、`/v1-1/` と `/list/` を確認します。
5. 変更と固定版をGitにコミットし、`v1.1` タグを付けます。納品用ZIPと履歴bundleは、そのタグから作成します。

履歴にコメントを表示する機能はありますが、ブラウザからコメントを投稿・編集する管理画面はありません。

### 制作・納品の連絡ページ

`/list/` は合同会社おかゆからの制作・納品の連絡ページです。最下部に担当 近内の連絡先カードを掲載し、メール・電話のリンクから連絡できます。旧ver.0.3・ver.0.4の変更をver.0.2へ統合しました。

統合前の版は `archive/v0.3`、`archive/v0.4`、`v0.2-before-consolidation` のGitタグで保存しています。`v0.2` は統合後の納品版を指します。正式な `/v0-3/` と `/v0-4/` はそれぞれ固定版として発行済みです。最新版はver.1.0です。

### ver.0.3 料金案の掲載（2026/9/22）

公開向け料金案 `livekitchen_pricing_public_luxury.html` をもとに、ホームページの料金欄に3コース・オプション・個別相談を組み込みました。シェフ打合せ用資料 `livekitchen_pricing_owner_meeting.html` は `/list/` から `/pricing-owner-meeting/` で閲覧できます。資料には未確定の提案が含まれるため、検索エンジンには登録しない設定です。URLを知っている人は閲覧できます。

この依頼でver.0.3を発行しました。以降の通常の変更は版を上げず、ユーザーが「小バージョン上げて」「大バージョン上げて」と明示した場合にのみ、蓄積した変更をまとめて新しい固定版とGitタグを作成します。

### 提案一覧と素材アップロード（ver.0.3）

川上サイトと同じ運用として、`/proposals/` に提案一覧を追加しました。従来の `/list/` も同じ内容です。固定版は `/proposals/1/v3/` と `/v0-3/` で参照できます。将来のver.0.xも同様に `/proposals/1/vx/` を発行します。

`/list/` または `/proposals/` のフォームでMP4・JPEG・PNG・GIF・WebP・AVIF・ZIPをアップロードできます。1ファイル30MBまで。アップロードキーは `/etc/livekitchen-upload.env` の `LIVEKITCHEN_UPLOAD_TOKEN` に保存し、Gitには含めません。確認はサーバー上で `sudo cat /etc/livekitchen-upload.env`。変更した場合は `sudo systemctl restart italian-school.service` で反映します。アップロード先は非公開の `/var/lib/italian-school/uploads/` で、サイトにはファイルのURLと一覧のみ公開されます。アップロードされた素材は運営者が確認してからサイトへ採用します。

### ver.0.4 サイトリファクタリング（2026/9/29）

承認済みの `/preview/` を公開 `/` へ反映しました。一般向け `/pricing/`、共通料金データ、SEO修正、モバイルUI整理、MASASHIと料理を主役にした構成を公開し、固定版 `/v0-4/` とGitタグ `v0.4` を発行しました。公開ページ最下部の納品メタデータと履歴導線は削除し、履歴は `/list/` で継続管理します。

### ver.1.0 メジャーリリース（2026/9/29）

現行公開サイトをver.1.0として固定し、`/v1-0/` とGitタグ `v1.0` を発行しました。田村牛の紹介・写真、料理名の確認に伴う表記修正、iPhone 16でのHEROコピー表示、メニュー選択時のスライド、ホームページ制作・運営クレジットの削除を含みます。旧固定版 `/v0-2/`、`/v0-3/`、`/v0-4/` は変更していません。
