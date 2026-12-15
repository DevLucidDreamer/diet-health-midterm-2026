const {test}=require('node:test');
const assert=require('node:assert/strict');
const {MOCK_QUESTIONS:mock}=require('../mock-questions');
const all=[...mock,...require('../extra-questions').EXTRA_QUESTIONS,
  ...require('../past-questions').PAST_QUESTIONS,...require('../final-questions').FINAL_QUESTIONS,
  ...require('../questions').QUESTIONS,...require('../fresh-questions').FRESH_QUESTIONS,
  ...require('../lecture-questions').LECTURE_QUESTIONS];
const core=require('../core');
const banks=require('../question-banks');
test('mock includes 20 OX, 6 choice, 5 multi-blank problems in order',()=>{
  assert.equal(new Set(all.map(q=>q.id)).size,291);
  assert.equal(banks.view('mock'),'mock');
  assert.deepEqual(banks.select(all,'mock'),mock);
  assert.equal(mock.length,31);
  for(const [i,q] of mock.entries()){
    assert.equal(q.id,701+i);
    assert.equal(q.type,i<20?'ox':i<26?'single':'blanks');
    assert.ok(q.explanation && (q.reference || q.lectureRefs.length));
    if(q.type!=='blanks') assert.equal(q.options.filter((v,i)=>core.grade(q,[i])).length,1);
  }
  assert.equal(mock[20].options[mock[20].answer[0]],'18.5~24.9');
  assert.equal(core.grade(mock[0],[0]),true);
});
test('multi-blank accepts synonyms and spaces, grades each slot and rejects incomplete or reordered answers',()=>{
  for (const q of mock.slice(26)){
    const correct=q.slots.map(s=>s[0]);
    assert.ok(core.grade(q,correct));
    assert.ok(core.grade(q,q.slots.map(s=>s.at(-1))));
    assert.equal(core.grade(q,correct.slice(1)),false);
    assert.equal(core.grade(q,[...correct].reverse()),false);
    assert.equal(core.grade(q,null),false);
  }
  assert.ok(core.grade(mock[29],['축삭','신경집 세포','희소돌기 아교세포']));
  assert.ok(core.grade(mock[30],['α세포','글루카곤','상승']));
  assert.deepEqual(core.gradeSlots(mock[27],['두정엽','간뇌','뇌간']),[true,false,true]);
});
test('restoring wrong answers and retries never erases earlier quiz data',()=>{
  const state=core.restore(null,all), q=mock[26], old=all[31];
  state.records[q.id]=core.record(q,['전두엽','두정엽','후두엽']);
  state.records[old.id]=core.record(old,old.answer);
  const restore=s=>core.restore(JSON.stringify(s),all);
  assert.deepEqual(restore(state),state);
  state.records[q.id]=core.record(q,['전두엽','측두엽','후두엽'],state.records[q.id]);
  assert.equal(restore(state).records[q.id].wrongAttempts,1);
  assert.equal(restore(state).records[q.id].correct,true);
  assert.equal(restore(core.restart(state,mock)).records[q.id].pending,true);
  state.records[q.id].value=[1,2,3];
  assert.equal(restore(state).records[q.id],undefined);
  assert.deepEqual(restore(state).records[old.id],state.records[old.id]);
});
