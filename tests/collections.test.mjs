import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { COLLECTIONS, CONNECTED_PROMPTS, collectionFor, collectionPieces, nextCollectionPrompt, collectionText } from '../assets/js/collections.js';
import { openNotebook, saveEntry, readAll, parseBackup, importEntries } from '../assets/js/storage.js';

test('connected invitations form complete, uniquely addressable collections', () => {
  assert.equal(CONNECTED_PROMPTS.length, 48);
  assert.equal(new Set(CONNECTED_PROMPTS.map(p => p.id)).size, 48);
  for (const series of COLLECTIONS) {
    assert.equal(series.prompts.length, 16);
    assert.ok(series.thread);
    for (const [index, prompt] of series.prompts.entries()) {
      assert.equal(prompt.part, index + 1);
      assert.equal(collectionFor(prompt).id, series.id);
      assert.ok(prompt.title && prompt.text && prompt.followup && prompt.skill);
    }
  }
});

test('collection progression handles skipped parts, unfinished drafts and multiple versions without losing writing', () => {
  const series = COLLECTIONS[0], [first, second, third] = series.prompts;
  const entries = [
    { prompt: third, text: 'Three\nlines remain\nhere.', date: 3, status: 'draft' },
    { prompt: first, text: 'A first version.', date: 1 },
    { prompt: first, text: 'Another version.', date: 2 },
    { prompt: second, text: '   ', date: 4 },
    { prompt: { id: 'standalone', collectionId: series.id }, text: 'Unrelated.', date: 5 },
  ];
  assert.equal(nextCollectionPrompt(series.id, entries).id, second.id);
  assert.deepEqual(collectionPieces(entries, series.id).map(e => e.text), ['A first version.', 'Another version.', 'Three\nlines remain\nhere.']);
  const exported = collectionText(series.id, entries);
  assert.ok(exported.includes('Three\nlines remain\nhere.'));
  assert.ok(exported.indexOf('A first version.') < exported.indexOf('Another version.'));
  assert.ok(!exported.includes('Unrelated.'));
  assert.equal(nextCollectionPrompt(series.id, series.prompts.map(prompt => ({ prompt, text: 'A piece.' }))), null);
});

test('collection membership and verse guides survive notebook reopening and additive backup restore', async () => {
  globalThis.indexedDB = new IDBFactory();
  let db = await openNotebook();
  const prompt = COLLECTIONS[1].prompts[6], text = 'The cup asks the key\nwhere the door has gone.';
  await saveEntry(db, { id: 'collected-draft', revision: 0, prompt, text, verseStructure: 'duplex', date: 42, status: 'draft' });
  db.close(); db = await openNotebook();
  const entries = await readAll(db);
  const parsed = parseBackup({ format: 'poetry-reset-notebook', version: 1, entries, preferences: { verseHistory: ['duplex', 'not-a-form'] } });
  assert.equal(parsed.entries[0].text, text);
  assert.equal(parsed.entries[0].verseStructure, 'duplex');
  assert.equal(collectionFor(parsed.entries[0].prompt).id, COLLECTIONS[1].id);
  assert.equal(parsed.entries[0].prompt.part, 7);
  assert.deepEqual(parsed.preferences.verseHistory, ['duplex']);
  assert.equal(await importEntries(db, parsed.entries), 0);
  assert.equal((await readAll(db)).length, 1);
  db.close();
});
