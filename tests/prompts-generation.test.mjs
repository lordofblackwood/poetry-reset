import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROMPTS, PROMPT_BY_ID, CATEGORIES, choosePrompt } from '../assets/js/prompts.js';
import { cleanGenerated, generationMessages, LocalGenerator } from '../assets/js/generation.js';

test('active library has distinct prompts across all six moods',()=>{
  const originals = PROMPTS.filter(p=>p.source==='library');
  assert.equal(originals.length,124);
  assert.equal(new Set(PROMPTS.map(p=>p.id)).size,PROMPTS.length);
  assert.equal(new Set(PROMPTS.map(p=>p.text)).size,PROMPTS.length);
  for(const category of Object.keys(CATEGORIES).filter(c=>c!=='all')) assert.ok(originals.some(p=>p.category===category));
  for(const prompt of originals){assert.ok(prompt.text.length>40 && prompt.text.length<700);assert.ok(prompt.followup);assert.ok(prompt.skill);}
});

test('published exercises retain their own identities and attribution', () => {
  const published = PROMPTS.filter(p => p.source === 'published');
  assert.equal(published.length, 25);
  assert.equal(PROMPTS[0].id, 'published-conversation-poems');
  assert.ok(published.some(p => p.id === 'published-curious-conversation'));
  for (const prompt of published) {
    assert.ok(prompt.credit && prompt.title && prompt.text);
    const pick = choosePrompt({ category: prompt.category, publishedOnly: true }, () => 0.99);
    assert.equal(pick.source, 'published');
    assert.equal(pick.category, prompt.category);
    assert.ok(prompt.category in CATEGORIES);
    assert.equal(new URL(prompt.url).protocol, 'https:');
    assert.equal(typeof prompt.excerpt, 'boolean');
  }
});

test('retired originals still resolve to the bookmarked wording outside the active library', () => {
  const activeIds = new Set(PROMPTS.map(prompt => prompt.id));
  const retired = [...PROMPT_BY_ID.values()].filter(prompt => !activeIds.has(prompt.id));
  assert.equal(retired.length, 20);
  assert.match(PROMPT_BY_ID.get('wonder-01').text, /clockmaker is retiring/);
  assert.ok(!activeIds.has('wonder-01'));
  assert.match(PROMPT_BY_ID.get('wonder-02').text, /railway station/);
});

test('every prompt is offered once before repeats, with no immediate category repetition while alternatives remain',()=>{
  const state={seen:[],recent:[],favorites:['wonder-01']};
  for(let i=0;i<PROMPTS.length;i++){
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
