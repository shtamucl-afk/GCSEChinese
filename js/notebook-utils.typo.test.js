'use strict';

const test = require('node:test');
const assert = require('node:assert');
const NotebookUtils = require('./notebook-utils.js');

const findings = {
  nb_sophie_31_討輪問題: {
    pageId: '31', word: '討輪問題', suggestion: '討論問題',
    message: '輪 is the wheel character.', status: 'flagged'
  },
  nb_sophie_33_減少源消耗: {
    pageId: '33', word: '減少源消耗', suggestion: '減少資源消耗',
    message: '資源 is the word for resources.', status: 'flagged'
  },
  nb_sophie_05_鄰裏關係和睦: {
    pageId: '05', word: '鄰裏關係和睦', suggestion: '鄰里關係和睦',
    message: 'A regional form the student accepted.', status: 'suppressed'
  }
};

test('typoVisibleItems excludes suppressed findings', () => {
  const visible = NotebookUtils.typoVisibleItems(findings);
  assert.strictEqual(visible.length, 2);
  assert.ok(visible.every(it => it.wordId.indexOf('05') === -1));
});

test('typoVisibleItems tolerates a missing map', () => {
  assert.deepStrictEqual(NotebookUtils.typoVisibleItems(null), []);
  assert.deepStrictEqual(NotebookUtils.typoVisibleItems(undefined), []);
});

test('typoCountsByPage counts only visible findings, grouped by page', () => {
  assert.deepStrictEqual(NotebookUtils.typoCountsByPage(findings), { '31': 1, '33': 1 });
});

test('typoCountsByPage returns {} for an empty notebook', () => {
  assert.deepStrictEqual(NotebookUtils.typoCountsByPage({}), {});
});

test('typoCountsByPage defaults a finding with no pageId to page 01', () => {
  const counts = NotebookUtils.typoCountsByPage({
    nb_x_01_蘋果: { word: '蘋果', status: 'flagged' }
  });
  assert.deepStrictEqual(counts, { '01': 1 });
});

test('typoCountsByPage ignores entries with an unknown status', () => {
  assert.deepStrictEqual(NotebookUtils.typoCountsByPage({
    nb_x_01_蘋果: { word: '蘋果', status: 'something-else' }
  }), {});
});

test('typoCountsByPage hides findings whose page no longer exists', () => {
  assert.deepStrictEqual(NotebookUtils.typoCountsByPage(findings, ['31']), { '31': 1 });
});

test('typoCountsByPage accepts a page map as well as an array', () => {
  assert.deepStrictEqual(
    NotebookUtils.typoCountsByPage(findings, { '31': { title: 'A' }, '33': { title: 'B' } }),
    { '31': 1, '33': 1 });
});

test('typoGroupByPage groups by page, ordered, using page titles', () => {
  const groups = NotebookUtils.typoGroupByPage(findings, {
    '31': { title: 'Exam Prep' }, '33': { title: 'Food' }, '05': { title: 'Old' }
  });
  assert.deepStrictEqual(groups.map(g => g.pageId), ['31', '33']);
  assert.strictEqual(groups[0].title, 'Exam Prep');
  assert.strictEqual(groups[0].items.length, 1);
});

test('typoGroupByPage hides findings for pages that no longer exist', () => {
  const groups = NotebookUtils.typoGroupByPage(findings, { '31': { title: 'Exam Prep' } });
  assert.deepStrictEqual(groups.map(g => g.pageId), ['31']);
});

test('typoGroupByPage falls back to Page NN when titles are unavailable', () => {
  const groups = NotebookUtils.typoGroupByPage(findings, null);
  assert.deepStrictEqual(groups.map(g => g.pageId), ['31', '33']);
  assert.strictEqual(groups[0].title, 'Page 31');
});

test('typoFixDiff removes the typo and adds the correction', () => {
  assert.deepStrictEqual(
    NotebookUtils.typoFixDiff(['蘋果', '討輪問題'], '討輪問題', '討論問題'),
    { added: ['討論問題'], removed: ['討輪問題'] });
});

test('typoFixDiff does not duplicate a word already on the page', () => {
  assert.deepStrictEqual(
    NotebookUtils.typoFixDiff(['討論問題', '討輪問題'], '討輪問題', '討論問題'),
    { added: [], removed: ['討輪問題'] });
});

test('typoFixDiff tolerates a missing word list', () => {
  assert.deepStrictEqual(
    NotebookUtils.typoFixDiff(null, 'a', 'b'), { added: ['b'], removed: ['a'] });
});

test('typoItemSentence carries suggestion, page id, page name and typed word', () => {
  const sentence = NotebookUtils.typoItemSentence(
    { pageId: '31', suggestion: '討論問題', word: '討輪問題', message: 'because' },
    'Exam Prep');
  ['討論問題', 'Page 31', 'Exam Prep', '討輪問題', 'because'].forEach(part => {
    assert.ok(sentence.indexOf(part) !== -1, 'missing: ' + part);
  });
});
