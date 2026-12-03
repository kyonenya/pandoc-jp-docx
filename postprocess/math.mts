/// <reference types="node" />
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/**
 * pandoc が生成した数式ブロック ($$...$$) を左揃えにし、行間を周りの行送りに揃える
 */

/** reference.docx の段落スタイルの行送り。単位は twips */
const LINE_PITCH = {
  'document.xml': 398, // 標準 19.9pt
  'footnotes.xml': 340, // 脚注文字列 17.0pt
};

/** reference.docx の引用ブロックのスタイル */
const BLOCK_TEXT = {
  styleId: 'ab',
  before: 100, // beforeLines が優先される
  beforeLines: 100, // 1行分
};

const mathParagraphRegex =
  /<w:p><w:pPr><w:pStyle [^>]*\/><\/w:pPr>(?:(?!<\/w:p>).)*?<m:oMathPara>.*?<\/w:p>/gs;
// ->
// <w:p>
//   <w:pPr>
//     <w:pStyle w:val="ab" />
//     <w:spacing w:before="0" w:beforeLines="0" w:line="398" w:lineRule="atLeast" /><!-- ★1 段落の前の空きを消し、行高を「最小値」モードで指定 -->
//   </w:pPr>
//   <w:r>…<w:footnoteRef />…</w:r><!-- 脚注が数式から始まる時だけ、脚注番号の run が入る -->
//   <m:oMathPara>
//     <m:oMathParaPr><m:jc m:val="center" /></m:oMathParaPr><!-- ★2 left にして左揃えにする -->
//     <m:oMath>
//       <m:eqArr>
//         <m:eqArrPr><m:rSpRule m:val="3" /><m:rSp m:val="398" /></m:eqArrPr><!-- ★3 数式内の行間隔を指定 -->
//         <m:e>…</m:e>
//         <m:e>…</m:e>
//       </m:eqArr>
//     </m:oMath>
//   </m:oMathPara>
// </w:p>

const quoteFirstMathRegex = new RegExp(
  String.raw`(<w:p><w:pPr>(?:<w:pStyle w:val="(?!${BLOCK_TEXT.styleId}")[^"]*" />)?(?:<w:numPr>(?:(?!</w:pPr>).)*?</w:numPr>)?)((?:<w:ind [^>]*/>)?</w:pPr>(?:(?!<w:p>).)*?</w:p>\s*<w:p><w:pPr><w:pStyle w:val="${BLOCK_TEXT.styleId}" /><w:spacing w:before="0")`,
  'gs',
);
// ->
// <w:p>
//   <w:pPr>
//     <w:pStyle w:val="a2" />
//     <w:spacing w:after="100" w:afterLines="100" /><!-- ★4 ★1で消した数式段落の上余白を前段落の下余白に付け替える -->
//     <w:ind w:left="720" w:firstLine="0" /><!-- pandoc 3.14 がリスト項目の後段落にだけ付ける字下げ -->
//   </w:pPr>
//   …
// </w:p>
// <w:p>
//   <w:pPr>
//     <w:pStyle w:val="ab" /><!-- reference.docx の Block Text -->
//     <w:spacing w:before="0" … /><!-- ★1 -->

function transformMathXML(s: string, linePitch: number): string {
  return s
    .replace(mathParagraphRegex, (paragraph) =>
      paragraph
        .replace(
          '</w:pPr>',
          `<w:spacing w:before="0" w:beforeLines="0" w:line="${linePitch}" w:lineRule="atLeast" /></w:pPr>`,
        )
        .replace('<m:jc m:val="center" />', '<m:jc m:val="left" />')
        .replaceAll(
          '<m:eqArr>',
          `<m:eqArr><m:eqArrPr><m:rSpRule m:val="3" /><m:rSp m:val="${linePitch}" /></m:eqArrPr>`,
        ),
    )
    .replace(
      quoteFirstMathRegex,
      `$1<w:spacing w:after="${BLOCK_TEXT.before}" w:afterLines="${BLOCK_TEXT.beforeLines}" />$2`,
    );
}

function main(dir: string): void {
  for (const [file, linePitch] of Object.entries(LINE_PITCH)) {
    const path = `${dir}/${file}`;
    if (!existsSync(path)) continue;
    const xml = readFileSync(path, 'utf-8');
    const total = xml.split('<m:oMathPara>').length - 1;
    if (total === 0) continue;
    const transformed = transformMathXML(xml, linePitch);
    const done = transformed.split('<m:jc m:val="left" />').length - 1;
    console.log(
      `${done < total ? '::warning::' : ''}postprocess: 数式ブロック ${done}/${total} 件 (${file})`,
    );
    writeFileSync(path, transformed, 'utf-8');
  }
}

const args = process.argv.slice(2);
if (args.length !== 1) {
  console.error(`Usage: node ${process.argv[1]} path/to/word_dir`);
  process.exit(2);
}
main(args[0]);
