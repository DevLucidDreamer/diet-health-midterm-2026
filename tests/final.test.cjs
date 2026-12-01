const { test } = require('node:test');
const assert = require('node:assert/strict');
const { QUESTIONS } = require('../questions.js');
const { LECTURE_QUESTIONS } = require('../lecture-questions.js');
const { FRESH_QUESTIONS } = require('../fresh-questions.js');
const { FINAL_QUESTIONS } = require('../final-questions.js');
const banks = require('../question-banks.js');
const core = require('../core.js');

const earlierQuestions = [...QUESTIONS, ...LECTURE_QUESTIONS, ...FRESH_QUESTIONS];
const all = [...earlierQuestions, ...FINAL_QUESTIONS];

test('the final bank covers lectures 6–10 with 30 traceable O/X questions', () => {
  assert.equal(FINAL_QUESTIONS.length, 30);
  assert.equal(new Set(all.map(q => q.id)).size, all.length);
  assert.equal(new Set(FINAL_QUESTIONS.map(q => q.prompt)).size, 30);
  assert.equal(banks.select(all, 'final').length, 30);
  assert.equal(banks.view('final'), 'final');
  assert.equal(banks.code(FINAL_QUESTIONS[0]), '기말 01');
  const pageLimits = { 6: 35, 7: 44, 8: 34, 9: 61, 10: 30 };
  const counts = {};
  FINAL_QUESTIONS.forEach((q, index) => {
    assert.equal(q.id, 401 + index);
    assert.equal(q.number, index + 1);
    assert.equal(q.type, 'ox');
    assert.ok(q.category && q.lectureRefs.length && q.explanation);
    for (const [lecture, page] of q.lectureRefs) {
      assert.equal(lecture, q.lecture);
      assert.ok(Number.isInteger(page) && page >= 1 && page <= pageLimits[lecture]);
    }
    assert.equal(core.grade(q, q.answer), true);
    assert.equal(core.grade(q, [1 - q.answer[0]]), false);
    counts[q.lecture] = (counts[q.lecture] || 0) + 1;
  });
  assert.deepEqual(counts, { 6: 6, 7: 6, 8: 5, 9: 7, 10: 6 });
});

test('existing study state survives the update and restarting final practice', () => {
  const earlier = [QUESTIONS[0], LECTURE_QUESTIONS[0], FRESH_QUESTIONS[0]];
  const oldState = {
    version: 1,
    records: Object.fromEntries(earlier.map(q => [q.id, core.record(q, q.answer)])),
    bookmarks: earlier.map(q => q.id),
  };
  const restored = core.restore(JSON.stringify(oldState), all);
  assert.deepEqual(restored, oldState);
  const q = FINAL_QUESTIONS[0];
  restored.records[q.id] = core.record(q, [1 - q.answer[0]]);
  restored.bookmarks.push(q.id);

  const restarted = core.restore(JSON.stringify(core.restart(restored, FINAL_QUESTIONS)), all);
  for (const earlierQuestion of earlier) {
    assert.deepEqual(restarted.records[earlierQuestion.id], oldState.records[earlierQuestion.id]);
  }
  assert.deepEqual(restarted.bookmarks, restored.bookmarks);
  assert.equal(restarted.records[q.id].pending, true);
  assert.equal(restarted.records[q.id].wrongAttempts, 1);
});
