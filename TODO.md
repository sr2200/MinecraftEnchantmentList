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
- [x] 保存データを消すボタン（確認してから localStorage のチェック状態と控えを消す）
- [x] 名前を付けた複数のデータを保存し、切り替える（2026-12-16）
  - 新規作成・名前を変更・削除ができる。全部のデータを `minecraft-enchantment-profiles` の1つのキーにまとめて保存する
  - 以前の版のチェック状態（`minecraft-enchantment-checks`）は、初めて開いたときに「データ1」として引き継ぐ
  - 書き出しと「保存データを消す」は、「今のデータだけ」か「全部」かを選べる（データが1つなら、書き出しは聞かずに今のデータを書き出す）
  - 読み込みは、ファイルの中身で決まる：1つ分のファイルは今のデータを置き換え、全部のファイルはデータをすべて置き換える
- [ ] 複数データを iPad（Safari とホーム画面のアプリ）で確かめる（データ選択欄、名前の入力、選ぶダイアログ、共有シートでの書き出し）
- [x] ローカルで動作を確かめる
  - `enchantments.json` を `fetch` で読むため、`index.html` を直接開く（`file://`）と動かない。HTTPサーバー経由で開く（例：`npx serve app` または `python -m http.server -d app`）

### 3. PWA化

- [x] `app/manifest.webmanifest`（アプリ名、アイコン、`"display": "standalone"`）
- [x] `app/sw.js`（Service Workerで全ファイルをキャッシュし、オフラインで動かす）
  - `sw.js` の `CACHE_VERSION` は公開のときに自動で書き換わる（タスク4を参照）。手で上げなくてよい
- [x] `app/icons/` に 192px と 512px のアイコンを置く
  - `tools/make_icons.py` で生成（iOS用の180pxも作る）
- [x] `index.html` に manifest の読み込みと Service Worker の登録を追加する

### 4. 公開

使う端末は iPad の想定。

- [x] GitHub Pages で試しに公開する（2026-12-14）
  - 公開元：`docs/enchantment-list` ブランチ（PR #1 がまだマージ前のため）。2026-12-15 からは GitHub Actions で公開している
  - URL：<https://sr2200.github.io/MinecraftEnchantmentList/app/>
- [x] iPad の Safari で開き、動作を確かめる（2026-12-15）
  - [x] 一覧の表示、チェック、検索（ひらがな）、「未入手のみ表示」
  - [x] 書き出し（Safari ではダウンロード）と読み込み（「ファイル」アプリから選ぶ）
- [x] iPad で「ホーム画面に追加」し、ホーム画面のアプリとして確かめる（2026-12-15）
  - [x] アイコンと名前、全画面（standalone）で開くか
  - [x] 書き出しで共有シートが出て、「ファイル」に保存できるか
  - [x] 機内モードでも起動し、チェックが保存されるか
  - 注意：ホーム画面のアプリと Safari は保存データが別々。Safari で付けたチェックは引き継がれないので、必要なら書き出し／読み込みで移す
- [x] 確認で見つかった問題を直す（2026-12-15：保存データを消すボタンを追加）
- [x] PR #1 を main にマージする（2026-12-15）
- [x] マージしたら、`main` から公開されたか確かめる（2026-12-16：PR #2 のマージで公開された）
  - [x] `pages.yml` の `branches` と、公開してよいブランチ（github-pages 環境）から `docs/enchantment-list` を外す（2026-12-16）
  - [x] `docs/enchantment-list` ブランチを消す（2026-12-16）
- [x] 公開のときに `sw.js` の `CACHE_VERSION` を自動で変える（2026-12-15）
  - `.github/workflows/pages.yml` が Jekyll で組み立て、`CACHE_VERSION` をコミットのハッシュ（12文字）に書き換えてから公開する
  - GitHub Pages の公開元は「GitHub Actions」（Settings → Pages → Source）
  - 公開してよいブランチ（Settings → Environments → github-pages）：`main` と `gh-pages`（`gh-pages` は使っていない）
- [ ] トップ（<https://sr2200.github.io/MinecraftEnchantmentList/>）を開いたときにアプリへ案内するか決める（今は README が表示されるだけ）
