# 脚注の中の引用ブロック (Footnote Block Text)

pandoc は脚注の中の引用に `FootnoteBlockText` スタイルを付ける。reference.docx では、脚注文字列 (`ac`) を継いで2字下げ、地の文との間を前後とも脚注の1行分 (17pt) 空け、引用の段落どうしは `contextualSpacing` で詰める。

- `beforeLines`・`afterLines` の単位は本文の行送り (19.9pt) なので、twips で `w:before="340" w:after="340"` と書く
- `ac` から継ぐ `w:afterLines="50"` が `w:after` より優先されるので、`w:afterLines="0"` で打ち消す
- Word は、前の段落の後の空きと次の段落の前の空きを足さず、大きいほうを取る
- 引用が数式から始まると、`postprocess/math.mts` の ★1 で前の空きが消え、0.5行になる (★4 の付け替えは Block Text だけが対象)
