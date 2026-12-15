const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PAST_QUESTIONS: past } = require('../past-questions');
const { FINAL_QUESTIONS: final } = require('../final-questions');
const all = [...past, ...final, ...require('../questions').QUESTIONS,
  ...require('../fresh-questions').FRESH_QUESTIONS, ...require('../lecture-questions').LECTURE_QUESTIONS];
const banks = require('../question-banks');
const core = require('../core');

test('40 final recollections have unique numbers, one valid answer each, and sources', () => {
  assert.equal(new Set(all.map(q => q.id)).size, 230);
  assert.equal(past.length, 40);
  assert.equal(past.filter(q => q.type === 'ox').length, 10);
  assert.equal(new Set(past.map(q => q.prompt)).size, 40);
  assert.deepEqual(banks.select(all, 'past'), past);
  assert.equal(banks.view('past'), 'past');
  assert.equal(banks.label('past'), '기말 족보');
  const pages = {7: 44, 8: 34, 9: 61, 10: 30, 11: 21};
  for(const [i, q] of past.entries()){
    assert.equal(q.id, 501+i);
    assert.equal(q.number, i+1);
    assert.ok(q.category && q.explanation && q.lecture in pages);
    assert.ok(q.lectureRefs.length || q.reference);
    if(q.reference) assert.ok(q.reference.label && new URL(q.reference.url).protocol === 'https:');
    for (const [lecture,page] of q.lectureRefs) {
      assert.equal(lecture,q.lecture);
      assert.ok(page>=1 && page<=pages[lecture]);
    }
    assert.equal(new Set(q.options).size, q.type==='ox'?2:4);
    assert.equal(q.options.filter((_,j)=>core.grade(q,[j])).length,1);
  }
});

test('key corrections and exchange quantities are graded consistently', () => {
  const answer = n => past[n-1].options[past[n-1].answer[0]];
  assert.deepEqual([6,8,13,15,16,17,25,27,35,37,39].map(answer),
    ['5 g 미만','O · 맞다','항산화 작용','O · 맞다','칼슘 증가 · 인 감소',
      '칼슘 증가 · 인 증가','대뇌변연계','X · 틀리다','간뇌','글루카곤 · 간','지질과 포도당']);
});

test('retry, reload and restart preserve history and earlier exam progress', () => {
  const state = core.restore(null,all);
  const earlier=final[0];
  state.records[earlier.id]=core.record(earlier, earlier.answer);
  state.bookmarks.push(earlier.id,past[0].id);
  for (const q of past) {
    const wrong=core.record(q,[(q.answer[0]+1)%q.options.length]);
    assert.equal(wrong.correct,false);
    state.records[q.id]=core.record(q,q.answer,wrong);
  }
  assert.equal(core.stats(banks.records(state,past)).correct,40);
  const result=core.restore(JSON.stringify(core.restart(state,past)),all);
  assert.equal(core.stats(banks.records(result,past)).done,0);
  assert.deepEqual(result.records[earlier.id],state.records[earlier.id]);
  assert.deepEqual(result.bookmarks,state.bookmarks);
  assert.equal(result.records[past[0].id].wrongAttempts,1);
});
