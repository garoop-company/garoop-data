# garoop-data

株式会社Garoopで扱うJSONデータを公開するためのNext.jsプロジェクトです。

## 方針

- トップページ `/` は説明ページ兼データカタログです
- `public/` の中でフォルダを増やすと、そのままJSON公開URLの階層になります
- JSON本体は `/<folder>/<file>.json` で直接参照します
- `public/` に置いた既存の静的アセットも通常どおり直接参照できます

## 例

`public/master/company.json` を置くと、`/master/company.json` で公開されます。

## Hatch Pets

`hatch-pet-runs/` の完成済みペットは、公開用に整形して `public/hatch-pets/` へ同期します。

```bash
npm run publish:hatch-pets
```

- 一覧: `/hatch-pets/index.json`
- 各ペット: `/hatch-pets/<pet-id>/pet.json`
- スプライト: `/hatch-pets/<pet-id>/spritesheet.webp`
- 確認用シート: `/hatch-pets/<pet-id>/contact-sheet.webp`

## 開発

```bash
npm install
npm run dev
```

`dev` と `build` の前に公開JSONカタログを検査します。

## Daily Update

`public/data/` の日次更新は GitHub Actions で自動実行します。

- workflow: `.github/workflows/codex-daily-plan.yml`
- schedule: 毎日 JST 02:00 (`cron: 0 17 * * *`)
- outputs:
  - `public/data/personnel.json`
  - `public/data/schedule.json`
  - `public/data/daily/tasks/YYYY-MM-DD.json`
  - `public/data/daily/schedules/YYYY-MM-DD.json`

手動実行:

```bash
chmod +x scripts/codex/run-daily-plan.sh
export GROQ_API_KEY='your-groq-api-key'
export GROQ_MODEL='openai/gpt-oss-20b'
export GROQ_MODEL_CANDIDATES='openai/gpt-oss-20b,openai/gpt-oss-120b,qwen/qwen3.8-27b'
./scripts/codex/run-daily-plan.sh 2026-02-20
```

## Garoop の共有画像とサービス紹介画像

原稿は各サイトの `scripts/og-images.json`、共通の組版はこのリポジトリの `scripts/make-og-images.mjs`。macOS のヒラギノと Avenir Next、`npm ci` で入る sharp を使う。右側は `public/garuchan_stand.webp`。生成したファイルを各サイトに置くので、公開時のビルドで他のリポジトリは不要。

- Garoop Data の OG と法人サービスの紹介画像は `node scripts/make-og-images.mjs` で書き出す。
- 各サイトでは従来どおり `python3 -I scripts/make-og-images.py` を使える。garoop-data を同じ階層に置くか、`GAROOP_DATA` にその public ディレクトリの絶対パスを指定する。
- 事前確認には `node scripts/make-og-images.mjs ../garoop_land/scripts/og-images.json /tmp/land-preview` のように出力先を渡す。見出しは1行、説明は改行で最大3行。入りきらない原稿はエラーにする。
- 6サービスのホーム画像を更新したら、ここで `node scripts/make-og-images.mjs --banners` を実行する。同じ階層の kids_web、garoop_school、garoop_land、garoop_novel、garoop_baby、garoop-pay の `public/og/home.png` から、既存の公開パスに 1200×630 と 1024×500 の PNG・WebP を書き出す。
