# AGENTS.md

- 応答は日本語で行う。

## このリポジトリの構成

- 公開 reusable workflow は `.github/workflows/docx.yml` である。
- リポジトリ内検証 workflow は `.github/workflows/_sample.yml` である。
- shared 側の Pandoc defaults はルートの `defaults.yml` である。`defaults/docx.yml` は使わない。
- fixture 入力は `sample/` に置く。変換対象 Markdown は `sample/[0-9]*.md` である。
- `sample/reference.docx` はルートの `reference.docx` のコピーである。ルートの `reference.docx` を更新したら、`sample/reference.docx` も同じものに置き換える。
- `postprocess/*.mts` の定数は、ルートの `reference.docx` に合わせてある。`reference.docx` を更新したら、定数も見直す。
- pandoc の版は、`mise.toml` と `.github/workflows/docx.yml` の `pandoc/core` のタグで固定している。版を変える時は、両方を揃える。版によって docx の出力が変わるので、後処理の前提も確かめる。

## スクリプトの役割

- `build.sh` はローカルと GitHub Actions の共通処理である。Pandoc 実行と `postprocess/postprocess.sh` の実行をここに集約する。
- `build.sh` の引数順は `input_pattern output_path [--defaults=path] [--no-postprocess]` である。`output_path` は必須であり、`defaults` は任意である。
- `--no-postprocess` を指定すると `postprocess/postprocess.sh` を実行しない。
- `postprocess/postprocess.sh` は docx から `word/` 以下の XML を一度取り出し、`postprocess/*.mts` の各後処理に渡して書き戻す。後処理を足す時は、この中に `.mts` の呼び出しを足す。
- workflow 側は呼び出し側リポジトリをワークスペース直下に、このリポジトリを `.pandoc-jp-docx/` に checkout する。`build.sh` と `defaults.yml` は、自分の置き場所を基準に共有側のファイルを参照する。
- `postprocess/pdf.mts` で、Microsoft Graph API を使って DOCX を PDF に変換する。
  - エラー時も best-effort で処理を継続し、生成できた PDF や、あるいは DOCX だけでも成果物ブランチへの公開を続行する。
- `get-refresh-token.sh` で PDF 変換用の初回のリフレッシュトークンを取得する。

## コード規約

- 一回しか使われない関数や変数は切り出さずにインラインで書けるか検討すること。
- 一行で書けるものは一行で書けないか検討すること。
- 命名規則
  - パスを表す名前には `path` を使う。`path = dir + file` である。
  - ディレクトリを表す名前には `dir` を使う。
  - ファイルを表す名前には `file` を使う。`file = name + ext` である。
  - 拡張子を含まない名前には `name` を使う。
  - 拡張子を表す名前には `ext` を使う。

## 検証

変更内容に応じて、以下を実行する。

```sh
mise exec -- actionlint .github/workflows/*.yml
git diff --check
mise exec -- ./build.sh 'sample/[0-9]*.md' dist/with-config.docx --defaults=sample/defaults.yml
mise exec -- ./build.sh 'sample/[0-9]*.md' dist/sample.docx
mise exec -- ./build.sh 'sample/[0-9]*.md' dist/no-postprocess.docx --no-postprocess
mise exec -- ./build.sh 'sample/1*.md sample/2*.md sample/9*.md' dist/multi-pattern.docx
unzip -t dist/with-config.docx
unzip -t dist/sample.docx
unzip -t dist/multi-pattern.docx
```

### Word での描画の確認

見た目に関わる変更は、Word の描画で確かめる。LibreOffice は数式などの描画が Word と違う。

- ホストで起動中の Word に、WSL から `powershell.exe` で COM 接続 (`GetActiveObject('Word.Application')`) し、docx を非表示・読み取り専用で開いて `ExportAsFixedFormat` で PDF に書き出す。揃いや間隔は `pdftotext -bbox` の座標で測る。
- WSL からは Word を起動できない。Word が起動していなければ、ユーザーに起動を頼む。
- 接続できても `Documents` が null になる時は、起動に失敗した `/Automation -Embedding` の WINWORD が残っている。それだけを止め、ユーザーの Word は止めない。
- pandoc が目次のフィールドに付ける `w:dirty="true"` があると、Word がフィールドの更新を尋ねるダイアログを出して変換が止まる。Word に渡すコピーからは外す。

### Word for the web での描画の確認

CI の PDF は Microsoft Graph で変換するので、Word for the web の描画になる。デスクトップ版の Word と描画が違う事があるので、PDF の見た目に関わる変更はこちらでも確かめる。

- `.env` の `MS_CLIENT_ID` と `MS_REFRESH_TOKEN` を環境変数に読み込み、`postprocess/pdf.mts` を実行する。`MS_REFRESH_TOKEN_OUTPUT_PATH` には一時ファイルを渡す。
- 実行のたびに、一時ファイルに書き出された新しいリフレッシュトークンで、`.env` の `MS_REFRESH_TOKEN=` の行だけを書き換える。`.env` の中身は表示しない。
