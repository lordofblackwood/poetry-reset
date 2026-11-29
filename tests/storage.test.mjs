import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { openNotebook, saveEntry, readAll, getSetting, migrateLegacy, parseBackup, importEntries, legacyEntries } from '../assets/js/storage.js';

beforeEach(() => { globalThis.indexedDB = new IDBFactory(); });
const prompt = { id: 'test', text: 'A door refuses to close. Who is it waiting for?', category: 'wonder' };
const entry = (text = 'The hinges remember summer.') => ({id:'piece', revision:0, text, prompt, status:'draft', date:1234, updatedAt:1234});

test('first draft and reopen pointer commit together', async () => {
  const db = await openNotebook();
  const saved = await saveEntry(db, entry());
  assert.equal(await getSetting(db, 'active-entry'), saved.id);
  db.close();
  const reopened = await openNotebook();
  assert.equal((await readAll(reopened))[0].text, entry().text);
  assert.equal(await getSetting(reopened, 'active-entry'), saved.id);
  reopened.close();
});

test('two tabs editing one revision preserve both pieces', async () => {
  const db = await openNotebook();
  const original = await saveEntry(db, entry());
  const first = await saveEntry(db, {...original, text:'First tab, new ending.'});
  const second = await saveEntry(db, {...original, text:'Second tab, another ending.'});
  assert.notEqual(first.id, second.id);
  assert.equal(second.conflictOf, first.id);
  assert.deepEqual(new Set((await readAll(db)).map(e=>e.text)), new Set([first.text,second.text]));
  assert.equal(await getSetting(db,'active-entry'),second.id);
  db.close();
});

test('failed transaction keeps the previously saved text and active pointer', async () => {
  const db = await openNotebook();
  const original = await saveEntry(db,entry());
  const failing = {transaction(...args) {
    const tx = db.transaction(...args);
    const originalStore = tx.objectStore.bind(tx);
    tx.objectStore = name => {
      const store = originalStore(name);
      if(name === 'entries') store.put = () => tx.abort();
      return store;
    };
    return tx;
  }};
  await assert.rejects(saveEntry(failing,{...original,text:'Do not lose the earlier save.'}));
  assert.equal((await readAll(db))[0].text,original.text);
  assert.equal(await getSetting(db,'active-entry'),original.id);
  db.close();
});

test('legacy migration recovers all keys, every draft, and the current draft exactly once', async () => {
  const db = await openNotebook();
  const raw = {currentDay:8,entries:[{text:'Finished piece.',prompt:'The old prompt.',date:'2025-07-20',day:1}],drafts:{2:'Older unfinished draft.',8:'Current draft.'},prompts:{8:{prompt:'A different beginning.',followup:'Look again.'}}};
  const values = new Map([['mica-poetry-reset-v4',JSON.stringify(raw)],['poetry_reset_v3_state',JSON.stringify(raw)],['poetryResetDraft','Loose draft.']]);
  const storage = {getItem:key=>values.get(key)};
  assert.equal(await migrateLegacy(db,storage),4);
  assert.equal(await migrateLegacy(db,storage),0);
  const entries = await readAll(db);
  const current = entries.find(e=>e.text==='Current draft.');
  assert.equal(await getSetting(db,'active-entry'),current.id);
  assert.equal(current.prompt.text,'A different beginning.');
  assert.equal(current.prompt.followup,'Look again.');
  assert.equal((await getSetting(db,'legacy-sources')).length,2);
  assert.equal(values.get('mica-poetry-reset-v4'),JSON.stringify(raw));
  db.close();
});

test('new backups restore long text, settings and provenance without trusting original IDs', async () => {
  const raw = {format:'poetry-reset-notebook', version:1, entries:[entry('word '.repeat(11000))],prompts:[prompt], favorites:['test'],preferences:{theme:'dark',minutes:2,seen:['test'],recent:['test'],unexpected:'ignored'},legacy:[{key:'old',raw:{entries:[]}}]};
  const result = parseBackup(raw);
  assert.equal(result.entries[0].text,raw.entries[0].text);
  assert.notEqual(result.entries[0].id,raw.entries[0].id);
  assert.deepEqual(result.preferences,{theme:'dark',minutes:2,seen:['test'],recent:['test']});
  assert.deepEqual(result.legacy,raw.legacy);
  assert.equal(result.entries[0].date,1234);
  assert.throws(()=>parseBackup({...raw,entries:[entry(),{text:42}]}),/invalid entry/);
  assert.throws(()=>parseBackup({...raw,version:99}),/not supported/);
  assert.throws(()=>parseBackup({hello:'world'}),/history or drafts/);
});

test('restoring a backup twice is additive and does not duplicate pieces', async () => {
  const db = await openNotebook();
  await saveEntry(db,entry());
  const raw={format:'poetry-reset-notebook',version:1,entries:[entry(),entry('Another piece.')]};
  assert.equal(await importEntries(db,parseBackup(raw).entries),1);
  assert.equal(await importEntries(db,parseBackup(raw).entries),0);
  assert.equal((await readAll(db)).length,2);
  db.close();
});

test('legacy history supports numeric dates and does not duplicate a matching draft',()=>{
  const entries=legacyEntries({history:[{text:'Same words.',prompt:'Prompt',day:4,date:1234}],drafts:{4:'Same words.',5:'Other words.'}});
  assert.equal(entries.length,2); assert.equal(entries[0].date,1234);
});

test('notes-only ideas survive backups, distinct notes and concurrent edits', async () => {
  const db = await openNotebook();
  const idea = { ...entry(''), notes: 'The sugar tin on the top shelf.' };
  const saved = await saveEntry(db, idea);
  await saveEntry(db, { ...saved, notes: 'The dent in the sugar tin.' });
  const parallel = await saveEntry(db, { ...saved, notes: 'The tin still smells of coffee.' });
  assert.equal(parallel.conflictOf, saved.id);
  const backup = { format: 'poetry-reset-notebook', version: 1, entries: [idea] };
  const restored = parseBackup(backup).entries;
  assert.equal(restored[0].notes, idea.notes);
  assert.equal(await importEntries(db, restored), 1);
  assert.equal(await importEntries(db, restored), 0);
  db.close();
});
