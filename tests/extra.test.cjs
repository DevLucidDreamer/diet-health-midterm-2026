const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EXTRA_QUESTIONS: extra, LOBES, EXTRA_TOPICS } = require('../extra-questions');
const { PAST_QUESTIONS: past } = require('../past-questions');
const banks = require('../question-banks');
const core = require('../core');

test('extra practice matches the four lobe pairs and grades exactly one answer', () => {
  assert.deepEqual(LOBES.map(([name])=>name),['전두엽','두정엽','측두엽','후두엽']);
  assert.equal(extra.length,30);
  assert.equal(extra.filter(q=>q.category==='측두엽·후두엽').length,6);
  assert.equal(banks.view('extra'),'extra');
  assert.deepEqual(banks.select([...extra,...past],'extra'),extra);
  assert.equal(new Set(extra.map(q=>q.id)).size,30);
  for(const q of extra) {
    assert.ok(q.id>600 && q.prompt && q.explanation);
    if(q.id<=612) assert.deepEqual(q.lectureRefs,[[8,6]]);
    assert.ok(q.lectureRefs.length || q.reference?.url.startsWith('https://'));
    assert.ok(q.lectureRefs.every(([lecture,page])=>lecture===q.lecture && page>0));
    assert.equal(q.options.filter((_,index)=>core.grade(q,[index])).length,1);
  }
  const answers=extra.map(q=>q.options[q.answer[0]]);
  assert.deepEqual(answers.slice(0,4),['측두엽',LOBES[3][1],'전두엽',LOBES[1][1]]);
  assert.deepEqual(answers.slice(8,11),['X · 틀리다','O · 맞다','대뇌']);
});

test('new topics keep existing answers and include six questions per new topic',()=>{
  const answer=id=>{const q=extra.find(item=>item.id===id);return q.options[q.answer[0]];};
  assert.deepEqual(EXTRA_TOPICS.map(t=>extra.filter(q=>q.lecture===t.lecture).length),[6,6,6,12]);
  assert.deepEqual(extra.map(q=>q.number),Array.from({length:30},(_,i)=>i+1));
  assert.deepEqual([613,614,615,619,620,623,625,626].map(answer),
    ['인슐린','글루카곤 · 알파세포','간','PTH · 부갑상샘','칼슘 증가 · 인산염 감소',
     '칼시토닌 · 갑상샘','수 증가 · 크기 증가','수 유지 · 크기 증가']);
  const before=core.restore(null,extra);
  for(const q of extra.slice(0,12))before.records[q.id]=core.record(q,q.answer);
  assert.deepEqual(core.restore(JSON.stringify(before),extra),before);
  assert.equal(core.stats(before.records).correct,12);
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
