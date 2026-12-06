# 表の前後の余白

`postprocess/table.mts` は、表の前の段落に下余白を、表の後の段落に上余白を、Block Text と同じ1行分足す。

- reference.docx だけでは直せない。表のスタイルは表の外に余白を持てない。表の前の段落はふつうの本文の段落で、表の後の段落に付く First Paragraph は見出しやリストの後にも付く
- 表の前後に空の段落を挟む方法は採らない。ページの頭や末尾にも空行が残る
- Word は前の段落の下余白と次の段落の上余白の大きいほうを取るので、見出しなどの余白と重なっても足し算にならない
- 表題 (Table Caption) は表の前にあるので、表題の前を空ける
- 表の後が数式の段落の時は空けない。Word for the web で数式が下にずれる ([postprocess-math.md](postprocess-math.md) ★4)
