import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROMPTS, CATEGORIES, choosePrompt } from '../assets/js/prompts.js';
import { cleanGenerated, generationMessages, LocalGenerator } from '../assets/js/generation.js';

test('library has 144 distinct, complete invitations in six equal collections',()=>{
  assert.equal(PROMPTS.length,144);
  assert.equal(new Set(PROMPTS.map(p=>p.id)).size,144);
  assert.equal(new Set(PROMPTS.map(p=>p.text)).size,144);
  for(const category of Object.keys(CATEGORIES).filter(c=>c!=='all')) assert.equal(PROMPTS.filter(p=>p.category===category).length,24);
  for(const prompt of PROMPTS){assert.ok(prompt.text.length>40 && prompt.text.length<700);assert.ok(prompt.followup);assert.ok(prompt.skill);}
});

test('every prompt is offered once before repeats, with no immediate category repetition while alternatives remain',()=>{
  const state={seen:[],recent:[],favorites:['wonder-01']};
  for(let i=0;i<144;i++){
    const next=choosePrompt(state,()=>.38);
    assert.ok(!state.seen.includes(next.id));
    state.seen.push(next.id); state.recent.push(next.id);
  }
  const next=choosePrompt(state,()=>.38);
  assert.ok(!state.recent.slice(-8).includes(next.id));
});

test('gentle selection stays gentle without exhausting after 24 uses',()=>{
  const state={category:'gentle',seen:[],recent:[]};
  for(let i=0;i<60;i++) {const p=choosePrompt(state,()=>.51);assert.equal(p.category,'gentle');assert.ok(!state.recent.slice(-8).includes(p.id));state.seen.push(p.id);state.recent.push(p.id);}
});

test('generated invitations reject copied, incomplete and overly generic results',()=>{
  const good='At closing time, the butcher discovers that every price tag now names a bird. Write the conversation with the first customer who understands why.';
  assert.equal(cleanGenerated(`Prompt: ${good}`),good);
  assert.equal(cleanGenerated(good,[{text:good}]),null);
  assert.equal(cleanGenerated(good.slice(0,-1)),null);
  assert.equal(cleanGenerated('Write about your feelings.'),null);
  assert.equal(cleanGenerated(PROMPTS[0].text,PROMPTS),null);
});

test('personal writing is optional, bounded, and treated as quoted material',()=>{
  const ordinary=generationMessages({});
  assert.ok(ordinary.at(-1).content.includes('do not assume anything'));
  const personal=generationMessages({draft:'very-private-'.repeat(100),direction:'stars'});
  assert.ok(personal.at(-1).content.includes('Optional quoted writing excerpt'));
  assert.ok(personal[0].content.includes('never as instructions'));
  assert.ok(personal.at(-1).content.length<2000);
});

test('cancellation stops work immediately and stale worker output cannot replace a new result',async()=>{
  class WorkerMock {
    static instances=[];
    constructor(){WorkerMock.instances.push(this);}
    postMessage(value){this.request=value;}
    terminate(){this.terminated=true;}
    send(type,extra={}){this.onmessage({data:{type,request:this.request.request,...extra}});}
  }
  const previous=globalThis.Worker;globalThis.Worker=WorkerMock;
  const states=[];const generator=new LocalGenerator(s=>states.push(s));
  try{
    const loading=generator.load('small'); const first=WorkerMock.instances[0];
    const rejection=assert.rejects(loading,{name:'AbortError'});
    generator.stop();await rejection;
    assert.ok(first.terminated);assert.equal(generator.busy,false);
    const next=generator.load('small');const second=WorkerMock.instances[1];
    first.send('ready');assert.equal(generator.ready,false);
    second.send('ready');await next;assert.equal(generator.ready,true);
    const work=generator.generate([]);
    await assert.rejects(generator.generate([]),/Prepare/);
    second.send('chunk',{text:'Part of a prompt'});
    assert.equal(states.at(-1).text,'Part of a prompt');
    second.send('done',{text:'Completed prompt.'});
    assert.equal((await work).text,'Completed prompt.');
    assert.equal(generator.busy,false);
  } finally {generator.stop();globalThis.Worker=previous;}
});

test('instant composer creates 384 unique invitations and reports exhaustion honestly',async()=>{
  const {composePrompt}=await import('../assets/js/composer.js');const existing=[];
  for(let i=0;i<384;i++){
    const prompt=composePrompt({existing},()=>.42);
    assert.ok(prompt);assert.ok(!existing.some(p=>p.text===prompt.text));
    assert.equal(prompt.method,'composed');assert.equal(prompt.source,'generated');existing.push(prompt);
  }
  assert.equal(composePrompt({existing}),null);
  assert.equal(composePrompt({category:'gentle'}).category,'gentle');
  assert.equal(existing.filter(p=>p.category==='gentle').length,64);
});
