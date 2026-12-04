import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSE_STRUCTURES, suggestVerse } from '../assets/js/verse.js';
import { IDBFactory } from 'fake-indexeddb';
import { openNotebook, saveEntry, readAll, parseBackup } from '../assets/js/storage.js';

test('suggestions rotate without repeating the current guide, and gentle prompts keep light constraints',()=>{
  for(const category of ['wonder','scene','voice','agency','play','gentle']) {
    const tried=[];
    for(let i=0;i<30;i++) {
      const form=suggestVerse({category,skill:'Imagery'},tried,()=>.42);
      assert.ok(form);
      assert.notEqual(form.id,tried.at(-1));
      if(category==='gentle')assert.equal(form.gentle,true);
      tried.push(form.id);
    }
  }
  const tried=[];
  for(let i=0;i<VERSE_STRUCTURES.length;i++){
    const form=suggestVerse({},tried,()=>.4);
    assert.ok(!tried.includes(form.id));tried.push(form.id);
  }
});

test('guide changes survive reopening and backup restore without changing any writing',async()=>{
  globalThis.indexedDB=new IDBFactory();
  let db=await openNotebook();
  const text='The clock opens its hands.\nThe room has time again.';
  let entry=await saveEntry(db,{id:'verse-piece',revision:0,text,prompt:{id:'test',text:'Describe a clock.'},verseStructure:'couplets',status:'draft',date:1234});
  entry=await saveEntry(db,{...entry,verseStructure:'list'});
  db.close();db=await openNotebook();
  const reopened=(await readAll(db))[0];
  assert.equal(reopened.text,text);assert.equal(reopened.verseStructure,'list');
  const restored=parseBackup({format:'poetry-reset-notebook',version:1,entries:[reopened],preferences:{verseGuidance:true}});
  assert.equal(restored.entries[0].verseStructure,'list');
  assert.equal(restored.entries[0].text,text);assert.equal(restored.preferences.verseGuidance,true);
  const off=await saveEntry(db,{...reopened,verseStructure:null});
  assert.equal(off.text,text);assert.equal(off.verseStructure,null);
  const unknown=parseBackup({format:'poetry-reset-notebook',version:1,entries:[{...off,verseStructure:'untrusted-form'}],preferences:{verseGuidance:'true'}});
  assert.equal(unknown.entries[0].verseStructure,null);
  assert.equal(unknown.preferences.verseGuidance,undefined);
  db.close();
});

test('the expanded library is searchable by family and explanation without losing legacy guide IDs', async()=>{
  const { VERSE_BY_ID, VERSE_GROUPS, filterVerse } = await import('../assets/js/verse.js');
  assert.equal(VERSE_STRUCTURES.length, 190);
  assert.equal(VERSE_BY_ID.size, 190);
  for(const form of VERSE_STRUCTURES) {
    assert.ok(VERSE_GROUPS[form.group], form.id);
    assert.ok(form.explanation && form.shape && form.outline.length >= 2, form.id);
    if (form.source) assert.equal(new URL(form.source).protocol, 'https:');
    else assert.equal(form.kind, 'Original writing pattern');
  }
  assert.ok(VERSE_BY_ID.has('couplets') && VERSE_BY_ID.has('haiku'));
  assert.ok(filterVerse('  SHAKESPEAREAN  ', 'sonnet').some(f => f.id === 'shakespearean-sonnet'));
  assert.equal(filterVerse('shakespearean', 'short').length, 0);
  assert.ok(filterVerse('refrain', 'repeat').length > 10);
  assert.deepEqual(filterVerse('not-a-real-guide'), []);
});

test('every selectable guide has an offline example and a reading note', async () => {
  const { VERSE_EXAMPLES } = await import('../assets/js/verse-examples.js');
  assert.deepEqual(Object.keys(VERSE_EXAMPLES).sort(), VERSE_STRUCTURES.map(form => form.id).sort());
  for (const [id, example] of Object.entries(VERSE_EXAMPLES)) {
    assert.ok(example.text.trim() && example.note.trim(), id);
    if (example.label?.startsWith('Published')) assert.ok(example.credits?.length, id);
    for (const work of example.credits || []) {
      assert.ok(work.author && work.title, id);
      assert.equal(new URL(work.url).protocol, 'https:');
    }
  }
  const [first, second] = VERSE_EXAMPLES.pantoum.text.split('\n\n').map(s => s.split('\n'));
  assert.equal(second[0], first[1]);
  assert.equal(second[2], first[3]);
});
