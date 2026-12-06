# 日本語組版 DOCX 変換サンプル

この文書は Pandoc 日本語組版用 Lua フィルターと postprocess スクリプトの検証用です。
ルビ、傍点、半角文字、改ページ・セクション区切り、リストスタイルの出力を確認できます。

## 見出しレベル2

### 見出しレベル3

本文中のルビ: ｜振《ふ》り｜仮名《がな》を変換します。
脚注内のルビも確認します[^ruby-note]。

日本語を含む **強調テキスト** は傍点に変換します。
日本語を含まない **strong text** は通常の強調のままです。

Ambiguous width の対象文字として §、3′、5″ を含めます。

平行記号は「直線AB∥CD」「AB∥CDである」「a ∥ b」のいずれでも半角幅で固定します。

ローマ数字は『イデーンⅠ』『間主観性の現象学Ⅱ』のように全角幅で固定します。

[^ruby-note]: 脚注内の｜注釈《ちゅうしゃく》ルビです。

## 和欧間アキ

半角英数字と和文の間に入る自動アキを確認します。プライム記号や括弧が隣接しても同じ幅で空くのが期待値です。

世界1において

世界1′において

世界1、という

世界1′、という

「世界1」

「世界1′」

（世界2）

（世界2′）

世界(2)において

これをP(P)と定義する

傍点の中でも同じアキになるか確認します。

**世界1において**

**世界1′において**

**これをP(P)と定義する**

脚注の中でも同じアキになるか確認します[^spacing-note]。

[^spacing-note]: 世界1′において。これをP(P)と定義する。

## 引用ブロック

引用内を空の `>` 行で区切ると別段落になります。reference.docx の設定により、引用内の段落間は詰めて表示し、本文との間は空けます。

> 引用の1行目です。
>
> 引用の2行目です。

空の `>` 行を挟まずに続けた行は、一つの段落につながります。

> 引用の1行目です。
> 引用の2行目です。

脚注の中の引用は、脚注の文字の大きさと行送りのまま、本文の引用と同じく2字下げます[^quote-note]。

[^quote-note]: 脚注の中の引用です。

    > 引用の1行目です。
    >
    > 引用の2行目です。

    引用の後の段落です。

## 表

表の罫線は reference.docx の Table スタイルで設定します。

| 項目 | 説明 |
|---|---|
| ルビ | ｜振《ふ》り｜仮名《がな》を変換します |
| 傍点 | **強調テキスト** を傍点にします |

## 数式

数式ブロック (`$$...$$`) は、postprocess で左揃えにし、行間を周りの行送りに揃えます。複数行の式は `aligned` の `&` で揃えます。iA Writer で表示できるよう、`$$` は `\begin{aligned}`、`\end{aligned}` と同じ行に書きます。

引用ブロックの中で、式の下にキャプションを置きます。2行目以降の `↔` には透明な添字を付けて、右辺の書き出しを1行目の `↔df` に揃えます。

> $$\begin{aligned}
> x \subset y &\leftrightarrow_{\mathrm{df}} x \subseteq y \land \neg(x = y) \\
>             &\leftrightarrow_{\phantom{\mathrm{df}}} \forall z(z \in x \to z \in y) \land \neg(x = y)
> \end{aligned}$$
>
> 真部分集合の定義

`∥` を含む式です。

> $$\begin{aligned}
> x \parallel y &\leftrightarrow_{\mathrm{df}} \neg(x \le y) \land \neg(y \le x) \\
>               &\leftrightarrow_{\phantom{\mathrm{df}}} \neg(x \le y \lor y \le x)
> \end{aligned}$$
>
> 比較不可能性の定義

キャプションの無い式です。複数文字の述語は `\mathrm` で立体にします。

> $$\begin{aligned}
> \mathrm{isEmpty}(x) &\leftrightarrow_{\mathrm{df}} \forall z \neg(z \in x) \\
>                     &\leftrightarrow_{\phantom{\mathrm{df}}} \neg\exists z(z \in x)
> \end{aligned}$$

リストの項目の後で、式から始まる引用ブロックを置きます。項目と式の間も1行空けます。

- 項目の本文です。

  > $$\begin{aligned}
  > x \in a \cup b &\leftrightarrow_{\mathrm{df}} x \in a \lor x \in b \\
  >                &\leftrightarrow_{\phantom{\mathrm{df}}} \neg(x \notin a \land x \notin b)
  > \end{aligned}$$
  >
  > 和集合の定義

1行の数式は、本文と同じ行送りになります。

$$\neg\neg p \leftrightarrow p$$

脚注の中の数式は、脚注の行送りに揃えます[^math-note]。

[^math-note]: 含意を書き換えると、

    $$\begin{aligned}
    p \to q &\leftrightarrow_{\mathrm{df}} \neg p \lor q \\
            &\leftrightarrow_{\phantom{\mathrm{df}}} \neg p \lor \neg\neg q &&\quad\text{（二重否定）} \\
            &\leftrightarrow_{\phantom{\mathrm{df}}} \neg(p \land \neg q) &&\quad\text{（ド・モルガンの法則）} \\
            &\leftrightarrow_{\phantom{\mathrm{df}}} \neg q \to \neg p &&\quad\text{（対偶）}
    \end{aligned}$$

    となります。

脚注が数式から始まると、pandoc は脚注番号を数式と同じ段落に置きます。この場合も同じく揃えます[^math-first]。

[^math-first]: $$\begin{aligned}
    p \lor q &\leftrightarrow \neg p \to q \\
             &\leftrightarrow \neg q \to p
    \end{aligned}$$

脚注の中の引用ブロックに置いた数式も、脚注の行送りに揃えます[^math-quote-note]。

[^math-quote-note]: 対偶は次のとおりです。

    > $$\begin{aligned}
    > p \to q &\leftrightarrow_{\mathrm{df}} \neg p \lor q \\
    >         &\leftrightarrow_{\phantom{\mathrm{df}}} \neg q \to \neg p
    > \end{aligned}$$
    >
    > 対偶

## リストと postprocess

番号付きリストは3階層まで確認します。

1. 第一項目
   1. 第一項目の小項目
      1. 第一項目の小小項目
2. 第二項目

箇条書きも3階層まで確認します。

- 箇条書き
  - 入れ子の箇条書き
    - さらに入れ子の箇条書き
- 箇条書き

::: {.page-break}
:::
