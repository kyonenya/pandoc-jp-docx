/// <reference types="node" />
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/**
 * 表の前後の段落に余白を足し、本文と表の間を空ける
 */

/** 余白の大きさ */
const SPACING = 100; // 1行分

/** 余白を足さない段落。セクション区切りと、reference.docx の見出し1〜9 (styleId 1〜9) */
const skippedParagraphRegex = /<w:sectPr|<w:pStyle w:val="[1-9]" \/>/;

const paragraphBeforeTableRegex =
  /<w:p>(?:(?!<w:p>).)*?<\/w:p>(?=\s*<w:tbl>)/gs;
const paragraphAfterTableRegex = /(?<=<\/w:tbl>\s*)<w:p>.*?<\/w:p>/gs;
// ->
// <w:p>
//   <w:pPr>
//     <w:pStyle w:val="a2" />
//     <w:spacing w:afterLines="100" w:after="100" /><!-- 表の前の段落に下余白を足す -->
//   </w:pPr>
//   …
// </w:p>
// <w:tbl>…</w:tbl>
// <w:p>
//   <w:pPr>
//     <w:pStyle w:val="FirstParagraph" />
//     <w:spacing w:beforeLines="100" w:before="100" /><!-- 表の後の段落に上余白を足す -->
//   </w:pPr>
//   …
// </w:p>

/** 段落の w:spacing に余白を足す */
function addSpacing(paragraph: string, side: 'before' | 'after'): string {
  const attrs = `w:${side}Lines="${SPACING}" w:${side}="${SPACING}"`;
  if (!paragraph.startsWith('<w:p><w:pPr>')) {
    return paragraph.replace(
      '<w:p>',
      `<w:p><w:pPr><w:spacing ${attrs} /></w:pPr>`,
    );
  }
  return paragraph.replace(/^<w:p><w:pPr>.*?<\/w:pPr>/s, (pPr) =>
    // w:val を持つ w:spacing は段落記号の文字間隔なので対象外
    /<w:spacing (?![^>]*w:val=)/.test(pPr)
      ? pPr.replace(
          /<w:spacing ((?:(?!w:val=)[^>])*?)\s*\/>/,
          (_, rest: string) =>
            `<w:spacing ${rest.replace(new RegExp(String.raw`\s*w:${side}(?:Lines)?="[^"]*"`, 'g'), '')} ${attrs} />`,
        )
      : pPr.replace(
          /<w:(?:ind|contextualSpacing|jc|rPr|sectPr)\b|<\/w:pPr>/,
          `<w:spacing ${attrs} />$&`,
        ),
  );
}

function transformTableXML(s: string): string {
  return s
    .replace(paragraphAfterTableRegex, (paragraph) =>
      // 数式の段落も除く: Word for the web では上余白の分だけ数式が下にずれるため (docs/postprocess-math.md ★4)
      /<m:oMathPara>/.test(paragraph) || skippedParagraphRegex.test(paragraph)
        ? paragraph
        : addSpacing(paragraph, 'before'),
    )
    .replace(paragraphBeforeTableRegex, (paragraph) =>
      skippedParagraphRegex.test(paragraph)
        ? paragraph
        : addSpacing(
            paragraph,
            // 表題がある場合は下余白ではなく上余白を足す
            paragraph.includes('<w:pStyle w:val="TableCaption" />')
              ? 'before'
              : 'after',
          ),
    );
}

function main(dir: string): void {
  const path = `${dir}/document.xml`;
  if (!existsSync(path)) return;
  const xml = readFileSync(path, 'utf-8');
  const total = xml.split('<w:tbl>').length - 1;
  if (total === 0) return;
  writeFileSync(path, transformTableXML(xml), 'utf-8');
  console.log(`postprocess: 表の余白 ${total} 件`);
}

const args = process.argv.slice(2);
if (args.length !== 1) {
  console.error(`Usage: node ${process.argv[1]} path/to/word_dir`);
  process.exit(2);
}
main(args[0]);
