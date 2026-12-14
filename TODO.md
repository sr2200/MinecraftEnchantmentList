# TODO: エンチャント本収集チェッカー（PWA）

エンチャント一覧を表示し、エンチャント本を入手したらチェックを入れていくPWAを作る。
データ元は [docs/enchantments.md](docs/enchantments.md)（Java Edition 26.4、全43種）。

## 未決定事項

- [x] チェックの単位を決める
  - A. エンチャントごと（43個にチェック1つずつ）
  - B. レベルごと（例：ダメージ増加 I〜V に5つ）※最大レベルを取ったら行全体を「完了」表示
  - 採用：A（エンチャントごと）

## タスク

### 1. データ準備

- [x] `docs/enchantments.md` から `app/enchantments.json` を作る（ID、日本語名、英語名、最大Lv、カテゴリ、対象、競合、備考）

### 2. 画面とチェック機能

- [x] `app/index.html`：カテゴリ別リストとチェックボックス
- [x] `app/style.css`：スマホで見やすいレイアウト
- [x] `app/app.js`：一覧の表示と、チェック状態を `localStorage` に保存・読み込み
- [x] 進捗表示（例：「18 / 43 入手済み」）
- [x] 「未入手のみ表示」の切り替え
- [x] 名前での検索
- [x] JSONで書き出し／読み込み（バックアップ用）
- [x] ローカルで動作を確かめる
  - `enchantments.json` を `fetch` で読むため、`index.html` を直接開く（`file://`）と動かない。HTTPサーバー経由で開く（例：`npx serve app` または `python -m http.server -d app`）

### 3. PWA化

- [x] `app/manifest.webmanifest`（アプリ名、アイコン、`"display": "standalone"`）
- [x] `app/sw.js`（Service Workerで全ファイルをキャッシュし、オフラインで動かす）
  - アプリのファイルを変更したら `sw.js` の `CACHE_VERSION` を上げる（上げないと古いキャッシュが使われ続ける）
- [x] `app/icons/` に 192px と 512px のアイコンを置く
  - `tools/make_icons.py` で生成（iOS用の180pxも作る）
- [x] `index.html` に manifest の読み込みと Service Worker の登録を追加する

### 4. 公開

使う端末は iPad の想定。

- [x] GitHub Pages で試しに公開する（2026-12-14）
  - 公開元：`docs/enchantment-list` ブランチのルート（PR #1 がまだマージ前のため）
  - URL：<https://sr2200.github.io/MinecraftEnchantmentList/app/>
- [ ] iPad の Safari で開き、動作を確かめる
  - [ ] 一覧の表示、チェック、検索（ひらがな）、「未入手のみ表示」
  - [ ] 書き出し（Safari ではダウンロード）と読み込み（「ファイル」アプリから選ぶ）
- [ ] iPad で「ホーム画面に追加」し、ホーム画面のアプリとして確かめる
  - [ ] アイコンと名前、全画面（standalone）で開くか
  - [ ] 書き出しで共有シートが出て、「ファイル」に保存できるか
  - [ ] 機内モードでも起動し、チェックが保存されるか
  - 注意：ホーム画面のアプリと Safari は保存データが別々。Safari で付けたチェックは引き継がれないので、必要なら書き出し／読み込みで移す
- [ ] 確認で見つかった問題を直す
- [ ] PR #1 を main にマージする
- [ ] GitHub Pages の公開元を `main` ブランチに切り替える（Settings → Pages、または `gh api -X PUT repos/sr2200/MinecraftEnchantmentList/pages -f "source[branch]=main" -f "source[path]=/"`）
  - 切り替えたあと、`docs/enchantment-list` ブランチは消してよい
- [ ] 公開のときに `sw.js` の `CACHE_VERSION` を自動で変える（例：GitHub Actions でコミットのハッシュを入れる）。手で上げ忘れると、利用者にずっと古いファイルが届くため
- [ ] トップ（<https://sr2200.github.io/MinecraftEnchantmentList/>）を開いたときにアプリへ案内するか決める（今は README が表示されるだけ）
