import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const catalog = JSON.parse(readFileSync(join(ROOT, 'cases/catalog.json'), 'utf8'));
const checkOnly = process.argv.includes('--check');
const startMarker = '<!-- GENERATED_CASE_GALLERY_START -->';
const endMarker = '<!-- GENERATED_CASE_GALLERY_END -->';

const UTM = 'utm_source=github&utm_medium=referral&utm_campaign=awesome-opus-5-5-videos';
const GALLERY_EN = `https://beatapi.io/opus-5-5-videos?${UTM}`;
const GALLERY_ZH = `https://beatapi.io/zh/opus-5-5-videos?${UTM}`;
const API_EN = `https://beatapi.io/claude-opus-5-5-api?${UTM}`;
const API_ZH = `https://beatapi.io/zh/claude-opus-5-5-api?${UTM}`;

const categories = [
  { id: 'motion', en: 'Motion graphics', zh: '动态视觉' },
  { id: 'explainer', en: 'Explainers', zh: '讲解动画' },
  { id: '3d', en: '3D scenes', zh: '3D 场景' },
  { id: 'interactive', en: 'Games & interactive', zh: '游戏与交互' },
];

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function renderCard(item, locale) {
  const isZh = locale === 'zh';
  const detailHref = `./prompts/cases/${item.id}.md`;
  const watchUrl = item.externalWatchUrl ?? item.originalPostUrl;
  const watchLabel = item.externalWatchUrl
    ? (isZh ? '观看视频' : 'Video')
    : (isZh ? '原帖观看' : 'Original');
  const promptLabel = isZh ? '提示词' : 'Prompt';
  const webLabel = isZh ? '网页画廊' : 'Web Gallery';
  const galleryUrl = isZh ? GALLERY_ZH : GALLERY_EN;
  const mediaHtml = `<a href="${detailHref}"><img src="${item.externalPreviewUrl}" alt="${escapeHtml(item.title)}" width="100%" /></a>`;
  const tags = item.techTags.slice(0, 3).join(' / ');

  return [
    '    <td width="33%" valign="top">',
    `      ${mediaHtml}<br />`,
    `      <b><a href="${detailHref}">${escapeHtml(item.title)}</a></b><br />`,
    `      <a href="${item.originalPostUrl}">@${escapeHtml(item.creator)}</a> · <a href="${watchUrl}">${watchLabel}</a> · <a href="${item.sourcePromptUrl}">${promptLabel}</a><br />`,
    `      <sub>${escapeHtml(tags)} · <a href="${galleryUrl}">${webLabel}</a></sub>`,
    '    </td>',
  ].join('\n');
}

function renderGrid(items, locale) {
  const lines = ['<table>'];
  for (let i = 0; i < items.length; i += 3) {
    const chunk = items.slice(i, i + 3);
    lines.push('  <tr>');
    for (const item of chunk) {
      lines.push(renderCard(item, locale));
    }
    for (let pad = chunk.length; pad < 3; pad += 1) {
      lines.push('    <td width="33%" valign="top"></td>');
    }
    lines.push('  </tr>');
  }
  lines.push('</table>');
  return lines.join('\n');
}

function renderTextIndex(items, locale) {
  if (!items.length) return '';
  const isZh = locale === 'zh';
  const heading = isZh
    ? '**文字索引（无外部缩略图，直达原帖与提示词）：**'
    : '**Text-linked cases (no external preview image; open original post & prompt directly):**';
  const galleryUrl = isZh ? GALLERY_ZH : GALLERY_EN;
  const rows = items.map((item) => {
    const detailHref = `./prompts/cases/${item.id}.md`;
    const watchUrl = item.externalWatchUrl ?? item.originalPostUrl;
    const origLabel = isZh ? '原帖观看' : 'Original post';
    const promptLabel = isZh ? '提示词' : 'Prompt';
    const webLabel = isZh ? '网页画廊' : 'Web Gallery';
    const tags = item.techTags.slice(0, 3).join(' / ');
    return `- **[${item.title}](${detailHref})** — [@${item.creator}](${item.originalPostUrl}) · [${origLabel}](${watchUrl}) · [${promptLabel}](${item.sourcePromptUrl}) · ${tags} · [${webLabel}](${galleryUrl})`;
  });
  return `\n\n${heading}\n\n${rows.join('\n')}`;
}

function renderGallery(locale) {
  return categories
    .map((category) => {
      const items = catalog.cases.filter((item) => item.category === category.id);
      const visualItems = items.filter((item) => Boolean(item.externalPreviewUrl));
      const textOnlyItems = items.filter((item) => !item.externalPreviewUrl);
      const countLabel = textOnlyItems.length
        ? (locale === 'zh' ? `${items.length}：${visualItems.length} 视觉预览 + ${textOnlyItems.length} 原帖直链` : `${items.length}: ${visualItems.length} visual + ${textOnlyItems.length} original-post links`)
        : `${items.length}`;
      return `<a id="${category.id}"></a>\n\n### ${category[locale]} (${countLabel})\n\n${renderGrid(visualItems, locale)}${renderTextIndex(textOnlyItems, locale)}`;
    })
    .join('\n\n');
}

function renderCasePage(item) {
  const categoryObj = categories.find((c) => c.id === item.category);
  const watchUrl = item.externalWatchUrl ?? item.originalPostUrl;
  const previewBlock = item.externalPreviewUrl
    ? `<a href="${watchUrl}">\n  <img src="${item.externalPreviewUrl}" alt="External video preview: ${escapeHtml(item.title)}" width="720" />\n</a>\n\n`
    : `_No matching external preview is available; watch the creator's original post directly._\n\n`;
  const watchNote = item.externalWatchUrl
    ? `- **External watch page:** [Watch on Skillry](${item.externalWatchUrl}) (hosted externally; may include a remake)`
    : `- **Watch:** [Open creator post on X](${item.originalPostUrl})`;

  return [
    `# ${item.title}`,
    '',
    `[All Cases](../../README.md) · [Web Video Gallery](${GALLERY_EN}) · [Claude Opus 5.5 API](${API_EN})`,
    '',
    `${previewBlock}${item.summary}`,
    '',
    '## Case metadata',
    '',
    `- **Creator & original post:** [@${item.creator}](${item.originalPostUrl})`,
    `- **Category:** ${categoryObj ? categoryObj.en : item.category}`,
    `- **Tech stack:** ${item.techTags.join(', ')}`,
    `- **Production method:** ${item.productionMethod}`,
    `- **Evidence status:** \`${item.evidenceStatus}\``,
    `- **Upstream prompt source:** [View prompt file at upstream repository](${item.sourcePromptUrl})`,
    watchNote,
    '',
    '## Rights notice',
    '',
    'This repository does not host third-party videos, thumbnails, or prompt text. Third-party posts, prompts, and media retain their original creators’ rights. BeatAPI-authored metadata and summaries are CC BY 4.0.',
    '',
    `[Browse Web Gallery](${GALLERY_EN}) · [Claude Opus 5.5 API](${API_EN}) · [中文页面](${GALLERY_ZH}) · [中文 API](${API_ZH})`,
    '',
  ].join('\n');
}

let differs = false;

// 1. Sync / check individual case pages under prompts/cases/<id>.md
const casesDir = join(ROOT, 'prompts/cases');
const expectedCaseFiles = new Set(catalog.cases.map((item) => `${item.id}.md`));
if (existsSync(casesDir)) {
  for (const file of readdirSync(casesDir)) {
    if (file.endsWith('.md') && !expectedCaseFiles.has(file)) {
      if (checkOnly) {
        throw new Error(`Orphan case file detected: prompts/cases/${file}`);
      }
      unlinkSync(join(casesDir, file));
      differs = true;
    }
  }
} else if (!checkOnly) {
  mkdirSync(casesDir, { recursive: true });
}

for (const item of catalog.cases) {
  const filePath = join(casesDir, `${item.id}.md`);
  const expected = renderCasePage(item);
  const current = existsSync(filePath) ? readFileSync(filePath, 'utf8') : null;
  if (current !== expected) {
    differs = true;
    if (!checkOnly) {
      mkdirSync(casesDir, { recursive: true });
      writeFileSync(filePath, expected);
    }
  }
}

// 2. Sync / check README.md and README.zh-CN.md galleries
for (const [filename, locale] of [['README.md', 'en'], ['README.zh-CN.md', 'zh']]) {
  const filePath = join(ROOT, filename);
  const current = readFileSync(filePath, 'utf8');
  const start = current.indexOf(startMarker);
  const end = current.indexOf(endMarker);
  if (start < 0 || end < start || current.indexOf(startMarker, start + 1) >= 0 || current.indexOf(endMarker, end + 1) >= 0) {
    throw new Error(`${filename}: expected one ordered pair of gallery markers`);
  }
  const updated = `${current.slice(0, start + startMarker.length)}\n\n${renderGallery(locale)}\n\n${current.slice(end)}`;
  if (updated !== current) {
    differs = true;
    if (!checkOnly) writeFileSync(filePath, updated);
  }
}

if (checkOnly && differs) throw new Error('README galleries or case pages are out of date; run npm run gallery:sync');
console.log(checkOnly ? `README galleries and ${catalog.cases.length} case pages match catalog` : `README galleries and ${catalog.cases.length} case pages generated from catalog`);
