#!/bin/sh
# pandoc が生成した docx の word/ 以下の XML を後処理で書き換える
set -eu

input_path=${1:?Usage: $0 path/to/file.docx}
script_dir=$(dirname "$0")

tmp_dir=$(mktemp -d "$(dirname "$input_path")/.tmp.XXXXXX")
trap 'rm -rf "$tmp_dir"' EXIT
tmp_word_dir="$tmp_dir/word"
mkdir -p "$tmp_word_dir"

for file in numbering.xml document.xml footnotes.xml; do
  unzip -p "$input_path" "word/$file" > "$tmp_word_dir/$file" 2>/dev/null || rm -f "$tmp_word_dir/$file"
done

if [ -e "$tmp_word_dir/numbering.xml" ]; then
  node "$script_dir/numbering.mts" "$tmp_word_dir/numbering.xml"
fi
node "$script_dir/math.mts" "$tmp_word_dir"
# math.mts が数式の段落に書いた w:spacing に足すので、その後に実行する
node "$script_dir/table.mts" "$tmp_word_dir"

(cd "$tmp_dir" && zip -q "../$(basename "$input_path")" word/*.xml)
