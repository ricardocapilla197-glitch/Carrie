// docx_template.js — vocab-news-article 的 Word 生成模板
// 用法：复制本文件，只替换下方标记为 // === REPLACE: ... 的四个数据数组和标题，结构与样式不要改。
// 构建：python3 {kimi-word-skill}/scripts/docx.py build 本文件.js /abs/path/输出文件.docx

import fs from "node:fs";
import {
  AlignmentType, Document, Footer, Header, HeadingLevel, LevelFormat,
  PageBreak, Packer, PageNumber, Paragraph, TextRun, convertInchesToTwip,
} from "docx";

const outputPath = process.argv[2];
if (!outputPath) throw new Error("Usage: node create.js /absolute/path/output.docx");

const T = String.raw;
const palette = { dark: "263238", primary: "37474F", accent: "1F4E79", light: "78909C" };

const font = { ascii: "Times New Roman", hAnsi: "Times New Roman", cs: "Times New Roman", eastAsia: "SimSun" };
const run = (text, options = {}) => new TextRun({ text, font, size: 24, ...options });
const para = (children, options = {}) => new Paragraph({
  spacing: { after: 160, line: 320 },
  ...options,
  children: Array.isArray(children) ? children : [children],
});
const h1 = (text) => para(run(text, { bold: true, size: 30, color: palette.dark }), {
  heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 160 },
});
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

// "**word**" -> bold accent run (reading passage: target words bold + accent color)
const richRuns = (text) => {
  const runs = [];
  text.split("**").forEach((seg, i) => {
    if (!seg) return;
    runs.push(i % 2 === 1 ? run(seg, { bold: true, color: palette.accent }) : run(seg));
  });
  return runs;
};
const articlePara = (text) => para(richRuns(text), {
  indent: { firstLine: convertInchesToTwip(0.33) }, spacing: { after: 200, line: 340 },
});

// "**word**" -> numbered blank (cloze: blanks numbered in order of appearance)
let blankNo = 0;
const clozePara = (text) => {
  const replaced = text.replace(/\*\*[^*]+\*\*/g, () => {
    blankNo += 1;
    return "__________ (" + blankNo + ")";
  });
  return para(run(replaced), {
    indent: { firstLine: convertInchesToTwip(0.33) }, spacing: { after: 200, line: 340 },
  });
};

// === REPLACE: 标题（英文文章标题 + 中文副标题） ==========================
const titleText = T`The Long Defeat: George Russell's Season of 2026`;
const subtitleText = T`—— 基于真实 F1 新闻的英语词汇记忆阅读材料（40 个目标词 · 全文约 630 词）`;

// === REPLACE: 文章段落数组；目标词用 **word** 包裹；段落顺序即挖空编号顺序 ===
const articleParagraphs = [
  T`Paragraph one with a **target** word in context — appositive gloss after a dash.`,
  T`Paragraph two, and so on.`,
];

// === REPLACE: 词汇表 [单词, 词性, 中文释义, 英文释义]，顺序与词表一致 ==========
const vocab = [
  ["apparel", "n.", "服装；衣着（总称）", "clothing; garments collectively"],
];

// === REPLACE: Word Bank —— 全部目标词原形，顺序随机打乱 ======================
const wordBank = ["disinterested", "compress", "oaf"];

// === REPLACE: 参考答案，按空格出现顺序；词形变化的词标注原形 ================
const answers = ["expressly", "dispatched (dispatch)", "doused (douse)"];
// ============================================================================

const instructions = [
  T`第一遍阅读：先不看词汇表，直接读原文。每个目标词（深蓝色加粗）后面都附有同义解释或语境提示（如 utterly serene, calm and untroubled），请根据上下文大胆猜测词义。`,
  T`第二遍阅读：对照第三部分"词汇表"检验自己的猜测，把猜错或没猜出来的词做上记号，这些就是你的重点记忆词。`,
  T`词汇学习：逐词朗读英文释义与中文释义，然后回到原文，再读一遍该词所在的句子，把词义和新闻画面绑定记忆。`,
  T`挖空练习：完成第四部分的填空。每个词库单词只使用一次，注意根据句子调整词形（时态、单复数、大小写），全部做完后再对照答案。`,
  T`巩固复习：建议隔天把挖空练习重做一次；一周后能快速说出全部目标词的意思，即为掌握。`,
  T`背景说明：文章主干情节均基于真实近期新闻，个别细节为词汇教学需要做了文学化处理。`, // 按需补充具体新闻线索
];

const children = [];

// ---- Title ----
children.push(para(run(titleText, { bold: true, size: 40, color: palette.dark }), {
  heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { after: 120 },
}));
children.push(para(run(subtitleText, { size: 22, color: palette.light }), {
  alignment: AlignmentType.CENTER, spacing: { after: 400 },
}));

// ---- Section 1: Instructions ----
children.push(h1(T`一、使用说明`));
for (const item of instructions) {
  children.push(para(run(item), { numbering: { reference: "bullets", level: 0 }, spacing: { after: 120, line: 320 } }));
}

// ---- Section 2: Reading passage ----
children.push(h1(T`二、原文阅读`));
children.push(para(run(T`目标词以深蓝色加粗显示；词后的破折号或逗号内容即词义提示。`, { italics: true, color: palette.light, size: 20 }), { spacing: { after: 200 } }));
for (const p of articleParagraphs) children.push(articlePara(p));

// ---- Section 3: Vocabulary ----
children.push(pageBreak());
children.push(h1(T`三、词汇表（中英释义对照）`));
vocab.forEach(([w, pos, cn, en], i) => {
  children.push(para([
    run(`${i + 1}. `, { color: palette.light }),
    run(w, { bold: true, color: palette.accent }),
    run(`  ${pos}  ${cn}`),
    run(`  —  ${en}`, { italics: true, color: palette.primary }),
  ], { spacing: { after: 100, line: 300 } }));
});

// ---- Section 4: Cloze exercise ----
children.push(pageBreak());
children.push(h1(T`四、挖空练习`));
children.push(para(run(T`从下方词库中选词填空，每词限用一次。注意词形变化（时态、单复数、句首大写）。答案见文末。`, { italics: true, color: palette.light, size: 20 }), { spacing: { after: 200 } }));
children.push(para([
  run(T`Word Bank：`, { bold: true, color: palette.dark }),
  run(wordBank.join("  ·  "), { color: palette.primary }),
], { spacing: { after: 240, line: 320 } }));
for (const p of articleParagraphs) children.push(clozePara(p));

// ---- Answer key ----
children.push(pageBreak());
children.push(h1(T`参考答案`));
for (let i = 0; i < answers.length; i += 4) {
  const line = answers.slice(i, i + 4).map((a, j) => `${i + j + 1}. ${a}`).join("　　");
  children.push(para(run(line), { spacing: { after: 80 } }));
}

const doc = new Document({
  features: { updateFields: false },
  numbering: {
    config: [{
      reference: "bullets",
      levels: [{
        level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } },
      }],
    }],
  },
  sections: [{
    properties: { page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    headers: {
      default: new Header({ children: [para(
        run(T`词汇记忆材料`, { color: palette.primary, size: 18 }), // === REPLACE: 页眉标题 ===
        { alignment: AlignmentType.CENTER, spacing: { after: 80 } },
      )] }),
    },
    footers: {
      default: new Footer({ children: [para(
        new TextRun({ children: [PageNumber.CURRENT], font, size: 18 }),
        { alignment: AlignmentType.CENTER },
      )] }),
    },
    children,
  }],
});

fs.writeFileSync(outputPath, await Packer.toBuffer(doc));
