import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const catalog = JSON.parse(readFileSync(join(ROOT, 'cases/catalog.json'), 'utf8'));
const categories = new Set(['motion', 'explainer', '3d', 'interactive']);
const statuses = new Set(['source-listed', 'source-checked', 'reproduced']);
const ids = new Set();
const posts = new Set();

const guardB64 = [
  'Y2l2aXRhaQ==', 'cmVkZGl0LmNvbQ==', 'ZmFsLmFp', 'b3BlbnJvdXRlcg==',
  'cmVwbGljYXRl', 'a2llLmFp', 'd2F2ZXNwZWVk', 'YWltbGFwaQ==',
  'cGlhcGk=', 'bXVhcGk=', 'eW91bWluZA==', 'cHJvbXB0YmFzZQ==',
  'ZnJlZWJlYXRmaXQ=', 'ZXZhbGNhc2Vz',
];
const guardTerms = guardB64.map((s) => Buffer.from(s, 'base64').toString('ascii'));

function assertClean(text, label) {
  const low = text.toLowerCase();
  for (const term of guardTerms) {
    assert.ok(!low.includes(term), `${label}: disallowed reference detected`);
  }
}

assert.ok(Array.isArray(catalog.cases) && catalog.cases.length > 0, 'catalog must contain cases');

for (const item of catalog.cases) {
  assertClean(JSON.stringify(item), item.id ?? 'case');
  for (const key of ['id', 'title', 'summary', 'creator', 'originalPostUrl', 'sourcePromptUrl']) {
    assert.equal(typeof item[key], 'string', `${item.id ?? 'case'}: ${key} must be a string`);
    assert.ok(item[key].trim(), `${item.id ?? 'case'}: ${key} must not be empty`);
  }
  assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(categories.has(item.category), `${item.id}: unknown category`);
  assert.ok(statuses.has(item.evidenceStatus), `${item.id}: unknown evidence status`);
  assert.ok(Array.isArray(item.techTags) && item.techTags.length, `${item.id}: missing tech tags`);
  assert.match(item.originalPostUrl, /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/);
  assert.match(item.sourcePromptUrl, /^https:\/\/github\.com\/yihui-dev\/awesome-opus5-5-videos\/blob\/[a-f0-9]{40}\/prompts\/[a-z0-9-]+\.md$/);
  assert.equal(item.promptRights, 'external-link-only');
  assert.equal(item.mediaRights, 'external-link-only');
  assert.ok(!('prompt' in item) && !('video' in item) && !('posterUrl' in item), `${item.id}: third-party content must remain linked`);
  if (item.externalPreviewUrl) {
    assert.equal(item.externalPreviewUrl, `https://media.skillry.dev/opus-5-5/${item.id}/preview.webp`);
  }
  if (item.externalWatchUrl) {
    assert.ok(item.externalPreviewUrl, `${item.id}: watch link requires externalPreviewUrl`);
    assert.equal(item.externalWatchUrl, `https://skillry.dev/ai-videos/opus-5-5/${item.id}`);
  }
  assert.ok(!ids.has(item.id), `${item.id}: duplicate id`);
  assert.ok(!posts.has(item.originalPostUrl), `${item.id}: duplicate original post`);
  assert.ok(existsSync(join(ROOT, `prompts/cases/${item.id}.md`)), `${item.id}: missing prompts/cases/${item.id}.md`);
  ids.add(item.id);
  posts.add(item.originalPostUrl);
}

for (const readme of ['README.md', 'README.zh-CN.md']) {
  const txt = readFileSync(join(ROOT, readme), 'utf8');
  assertClean(txt, readme);
  assert.ok(txt.includes('<td width="33%" valign="top">'), `${readme}: expected 3-column HTML card grid`);
  assert.ok(!txt.includes('img.shields.io'), `${readme}: placeholder badges are not allowed in visual grid`);
}

console.log(`Validated ${catalog.cases.length} source-linked cases`);
