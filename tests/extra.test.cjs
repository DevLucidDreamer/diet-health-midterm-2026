const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EXTRA_QUESTIONS: extra, LOBES } = require('../extra-questions');
const { PAST_QUESTIONS: past } = require('../past-questions');
const banks = require('../question-banks');
const core = require('../core');

test('extra practice matches the four lobe pairs and grades exactly one answer', () => {
  assert.deepEqual(LOBES.map(([name])=>name),['전두엽','두정엽','측두엽','후두엽']);
  assert.equal(extra.length,12);
  assert.equal(extra.filter(q=>q.category==='측두엽·후두엽').length,6);
  assert.equal(banks.view('extra'),'extra');
  assert.deepEqual(banks.select([...extra,...past],'extra'),extra);
  assert.equal(new Set(extra.map(q=>q.id)).size,12);
  for(const q of extra) {
    assert.ok(q.id>600 && q.prompt && q.explanation);
    assert.deepEqual(q.lectureRefs,[[8,6]]);
    assert.equal(q.options.filter((_,index)=>core.grade(q,[index])).length,1);
  }
  const answers=extra.map(q=>q.options[q.answer[0]]);
  assert.deepEqual(answers.slice(0,4),['측두엽',LOBES[3][1],'전두엽',LOBES[1][1]]);
  assert.deepEqual(answers.slice(8,11),['X · 틀리다','O · 맞다','대뇌']);
});

test('extra retry is independent from the existing final recall bank', () => {
  const state=core.restore(null,[...past,...extra]);
  state.records[501]=core.record(past[0],past[0].answer);
  state.records[601]=core.record(extra[0],[0]);
  const restored=core.restore(JSON.stringify(core.restart(state,extra)),[...past,...extra]);
  assert.equal(restored.records[601].wrongAttempts,1);
  assert.equal(restored.records[601].pending,true);
  assert.deepEqual(restored.records[501],state.records[501]);
});
