/// <reference types="node" />
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/**
 * pandoc が生成した独立行の数式 (<m:oMathPara>) の段落を書き換える
 *
 * 本文 (document.xml) と脚注 (footnotes.xml) の両方が対象。
 *
 * - reference.docx の段落スタイルは行間が固定値 (lineRule="exact") のため、
 *   aligned などで複数行になった数式が 1 行分の高さで見切れる。
 *   行間を自動にすると、今度は文字グリッドで高さが行送りの整数倍に切り上がり、
 *   余りが数式の上に空く。そこで「最小値 = その段落スタイルの行送り」にする。
 *   最小値はグリッドに切り上がらないので、複数行の数式は実際の高さだけを取り、
 *   1 行の数式は周りの行と同じ行送りになる。
 * - 数式配列 (<m:eqArr>) の行間は既定では周りの行送りより詰まるので、
 *   その段落スタイルの行送りと同じ固定値にする。
 * - pandoc は数式を中央揃え (m:jc="center") で出力するが、引用ブロックの式と
 *   同じく左に寄せたいので左揃えにする。
 */

/** pPr の子要素のうち、スキーマ上 w:spacing より後に置くもの */
const AFTER_SPACING =
  /<w:(ind|contextualSpacing|mirrorIndents|suppressOverlap|jc|textDirection|textAlignment|textboxTightWrap|outlineLvl|divId|cnfStyle|rPr|sectPr|pPrChange)\b/;

function transformMathParagraph(paragraph: string, linePitch: string): string {
  const lineAttrs = `w:line="${linePitch}" w:lineRule="atLeast"`;
  const setLineSpacing = (pPr: string): string => {
    if (/<w:spacing\b/.test(pPr)) {
      return pPr.replace(/<w:spacing\b([^>]*?)\s*\/>/, (_, attrs: string) => {
        const rest = attrs.replace(/\s*w:(line|lineRule)="[^"]*"/g, '');
        return `<w:spacing${rest} ${lineAttrs} />`;
      });
    }
    const spacing = `<w:spacing ${lineAttrs} />`;
    const index = pPr.search(AFTER_SPACING);
    return index >= 0
      ? pPr.slice(0, index) + spacing + pPr.slice(index)
      : pPr.replace('</w:pPr>', `${spacing}</w:pPr>`);
  };
  const leftAligned = paragraph
    .replace(/(<m:oMathParaPr>\s*<m:jc m:val=")center(")/g, '$1left$2')
    // rSpRule 3 は固定値で、rSp の単位は twips
    .replace(
      /<m:eqArr>(?!\s*<m:eqArrPr>)/g,
      `$&<m:eqArrPr><m:rSpRule m:val="3" /><m:rSp m:val="${linePitch}" /></m:eqArrPr>`,
    );
  return /<w:pPr>/.test(leftAligned)
    ? leftAligned.replace(/<w:pPr>.*?<\/w:pPr>/s, setLineSpacing)
    : leftAligned.replace(
        /^<w:p\b[^>]*>/,
        `$&<w:pPr><w:spacing ${lineAttrs} /></w:pPr>`,
      );
}

const xmlDir = process.argv[2];
if (!xmlDir) throw new Error('Usage: math.mts path/to/xml_dir');

const stylesXML = readFileSync(`${xmlDir}/styles.xml`, 'utf8');
const documentXML = readFileSync(`${xmlDir}/document.xml`, 'utf8');

/** 文字グリッドの行送り (twips)。グリッドが無ければ 12pt */
const gridPitch =
  documentXML.match(/<w:docGrid\b[^>]*w:linePitch="(\d+)"/)?.[1] ?? '240';

const defaultStyleId = stylesXML.match(
  /<w:style\b(?=[^>]*w:type="paragraph")(?=[^>]*w:default="1")[^>]*w:styleId="([^"]+)"/,
)?.[1];

/** 段落スタイルの行送り (twips)。basedOn をたどり、固定値・最小値の指定が無ければグリッドの行送り */
function styleLinePitch(styleId: string | undefined): string {
  const style = styleId
    ? stylesXML.match(
        new RegExp(`<w:style\\b[^>]*w:styleId="${styleId}"[^>]*>.*?</w:style>`, 's'),
      )?.[0]
    : undefined;
  if (!style) return gridPitch;
  const spacing = style.match(/<w:pPr>.*?<w:spacing\b([^>]*)\/>/s)?.[1] ?? '';
  const line = spacing.match(/w:line="(\d+)"/)?.[1];
  if (line && /w:lineRule="(exact|atLeast)"/.test(spacing)) return line;
  return styleLinePitch(style.match(/<w:basedOn w:val="([^"]+)"/)?.[1]);
}

let mathCount = 0;
for (const file of ['document.xml', 'footnotes.xml']) {
  const path = `${xmlDir}/${file}`;
  if (!existsSync(path)) continue;
  const xml = file === 'document.xml' ? documentXML : readFileSync(path, 'utf8');
  writeFileSync(
    path,
    xml.replace(/<w:p\b(?:(?!<w:p\b).)*?<m:oMathPara>.*?<\/w:p>/gs, (paragraph) => {
      mathCount++;
      const styleId = paragraph.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? defaultStyleId;
      return transformMathParagraph(paragraph, styleLinePitch(styleId));
    }),
  );
}
if (mathCount > 0) console.log('postprocess: 独立行の数式');
