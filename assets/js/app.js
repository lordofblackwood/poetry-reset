import { pieceLines, workshopQuestions } from './workshop.js';
import { PROMPTS, PROMPT_BY_ID, CATEGORIES, choosePrompt } from './prompts.js';
import { openNotebook, readAll, getSetting, setSetting, saveEntry, migrateLegacy, uid, wordCount, parseBackup, importEntries } from './storage.js';
import { LocalGenerator, MODEL_INFO, generationMessages, cleanGenerated } from './generation.js';
import { composePrompt } from './composer.js';
import { VERSE_STRUCTURES, VERSE_BY_ID, VERSE_GROUPS, normalizeVerse, suggestVerse, filterVerse } from './verse.js';
import { COLLECTIONS, COLLECTION_BY_ID, CONNECTED_PROMPTS, CONNECTED_BY_ID, collectionFor, collectionPieces, nextCollectionPrompt, collectionText } from './collections.js';

const $ = id => document.getElementById(id);
const writing = $('writing');
const notes = $('notes');
const personalPage = { id: 'personal-poem', source: 'personal', text: 'Untitled poem', category: 'all' };
const hasMaterial = entry => Boolean(entry?.text.trim() || entry?.notes?.trim());
const appendLine = (text, line) => text && !text.endsWith('\n') ? text + '\n' + line : text + line;
$('main').inert = true;
document.querySelector('.bottom-nav').inert = true;
$('settings-open').disabled = true;
const defaults = { theme: 'light', minutes: 0, category: 'all', seen: [], recent: [], favorites: [], generated: [], model: 'balanced', verseHistory: [], lastVerse: null };
let prefs = { ...defaults }, db, active, collection = 'all', libraryLimit = 12, dirty = false;
let saveQueue = Promise.resolve(), transitioning = false, toastTimeout, installEvent, registration;
let timerEnd = 0, timerInterval, lastGenerated, batchRunning = false, generationStage = '', generationRun = 0;
let versePreview, verseTried = [];
let selectedCollection;
let workshopLine = '', workshopIndex = 0, workshopContext = null, workshopTimer;
function renderWorkshop() {
  clearTimeout(workshopTimer);
  const lines = pieceLines(notes.value, writing.value);
  const source = $('workshop-source');
  source.replaceChildren(...lines.map(line => {
    const option = node('option', line.label + ' · ' + line.text.slice(0, 80));
    option.value = line.key;
    return option;
  }));
  const line = lines.find(item => item.key === workshopLine) || lines.at(-1);
  if (line) source.value = line.key;
  const context = JSON.stringify([line?.key, line?.text, $('workshop-focus').value]);
  if (context !== workshopContext) workshopIndex = 0;
  workshopContext = context;
  $('workshop-source-label').hidden = !line;
  $('workshop-focus-label').hidden = !line;
  const questions = workshopQuestions(lines, line, $('workshop-focus').value);
  $('workshop-question').textContent = questions[workshopIndex % questions.length];
}
$('workshop-another').addEventListener('click', () => { workshopIndex++; renderWorkshop(); });
$('workshop-source').addEventListener('change', event => { workshopLine = event.target.value; renderWorkshop(); });
$('workshop-focus').addEventListener('change', renderWorkshop);
for (const field of [notes, writing]) {
  field.addEventListener('change', renderWorkshop);
  field.addEventListener('input', () => {
    clearTimeout(workshopTimer);
    workshopTimer = setTimeout(renderWorkshop, 700);
  });
}

const generator = new LocalGenerator(renderGeneration);
const systemTheme = matchMedia('(prefers-color-scheme: dark)');

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${name}`); svg.append(use); return svg;
}
function toast(message) {
  clearTimeout(toastTimeout); $('toast').textContent = message; $('toast').hidden = false;
  toastTimeout = setTimeout(() => { $('toast').hidden = true; }, 4500);
}
function storageWarning(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = !message;
}
function showError(error) {
  toast(error?.message || 'That did not finish. Your current writing is still here.');
}
async function persistPrefs() {
  if (!db) return;
  try { await setSetting(db, 'preferences', prefs); }
  catch { storageWarning('Browser storage is full or unavailable. Back up your writing in Settings.'); }
}
function newEntry(prompt = personalPage) {
  const verseStructure = prompt.source === 'personal' ? null : suggestVerse(prompt, prefs.verseHistory).id;
  if (verseStructure) rememberVerse(verseStructure);
  return { id: uid(), prompt, verseStructure, text: '', notes: '', status: 'draft', revision: 0, date: Date.now(), updatedAt: Date.now() };
}
function rememberVerse(id) {
  prefs.lastVerse = id;
  prefs.verseHistory = [...prefs.verseHistory.filter(previous => previous !== id), id].slice(-VERSE_STRUCTURES.length);
}
function allPrompts() { return [...PROMPTS, ...CONNECTED_PROMPTS, ...prefs.generated.filter(p => !CONNECTED_BY_ID.has(p.id))]; }
function findPrompt(id) { return PROMPT_BY_ID.get(id) || CONNECTED_BY_ID.get(id) || prefs.generated.find(p => p.id === id); }
function markSeen(prompt) {
  if (prompt.source === 'personal') return;
  if (!prefs.seen.includes(prompt.id)) prefs.seen.push(prompt.id);
  prefs.recent = [...prefs.recent, prompt.id].slice(-30);
  persistPrefs();
}
function renderEditor() {
  $('current-prompt').textContent = active.prompt.text;
  $('prompt-reference').hidden = active.prompt.source === 'personal';
  $('prompt-reference').open = false;
  notes.value = active.notes || '';
  writing.value = active.text;
  workshopLine = ''; workshopContext = null;
  $('workshop-focus').value = 'develop';
  renderWorkshop();
  $('work-line').disabled = !hasMaterial(active);
  $('word-count').textContent = `${wordCount(active.text)} words`;
  $('save-status').textContent = active.revision ? 'Saved on this device' : 'Your words stay on this device';
  renderBookmark();
  $('finish').disabled = !active.text.trim();
  const series = collectionFor(active.prompt);
  $('piece-collection').hidden = !series;
  $('piece-collection').textContent = series ? `${series.title} · ${CONNECTED_BY_ID.get(active.prompt.id).part} of ${series.prompts.length}` : '';
  renderVerseGuide();
}
function renderVerseGuide() {
  const form = VERSE_BY_ID.get(active.verseStructure);
  $('verse-open').textContent = form ? `Verse · ${form.name}` : 'Verse guide';
  $('verse-open').setAttribute('aria-label', form ? `Explain or change verse structure: ${form.name}` : 'Choose an optional verse structure');
  $('verse-cue').textContent = form?.shape || '';
  $('verse-cue').hidden = !form;
}
function renderVersePreview() {
  const form = VERSE_BY_ID.get(versePreview);
  $('verse-choice').value = form.id;
  $('verse-shape').textContent = form.shape;
  $('verse-kind').textContent = `${VERSE_GROUPS[form.group]} · ${form.kind}`;
  $('verse-explanation').textContent = form.explanation;
  $('verse-fit').textContent = form.why;
  $('verse-outline').replaceChildren(...form.outline.map(line => node('li', line)));
  $('verse-tip').textContent = form.tip;
  $('verse-source').hidden = !form.source;
  if (form.source) $('verse-source').href = form.source; else $('verse-source').removeAttribute('href');
  $('verse-apply').textContent = active.verseStructure === form.id ? 'Keep this structure' : 'Use this structure';
}
function renderVerseChoices() {
  const forms = filterVerse($('verse-search').value, $('verse-group').value);
  $('verse-choice').replaceChildren();
  for (const [key, label] of Object.entries(VERSE_GROUPS)) {
    const matching = forms.filter(form => form.group === key).sort((a, b) => a.name.localeCompare(b.name));
    if (!matching.length) continue;
    const group = node('optgroup'); group.label = label;
    for (const form of matching) { const option = node('option', form.name); option.value = form.id; group.append(option); }
    $('verse-choice').append(group);
  }
  $('verse-count').textContent = forms.length ? `${forms.length} of ${VERSE_STRUCTURES.length} guides` : 'No matching guides. Try another word or family.';
  $('verse-choice').disabled = !forms.length; $('verse-apply').disabled = !forms.length;
  $('verse-panel').hidden = !forms.length;
  if (!forms.length) return;
  if (!forms.some(form => form.id === versePreview)) versePreview = forms[0].id;
  renderVersePreview();
}
function openVerseGuide() {
  versePreview = normalizeVerse(active.verseStructure) || suggestVerse(active.prompt, prefs.verseHistory).id;
  verseTried = [versePreview];
  $('verse-search').value = ''; $('verse-group').value = 'all'; $('verse-browser').open = false;
  renderVerseChoices(); openDialog('verse-dialog');
}
async function applyVerse(id) {
  await transition(async () => {
    active.verseStructure = normalizeVerse(id); dirty = true;
    await queueSave();
    if (id) rememberVerse(id);
    await persistPrefs(); renderVerseGuide(); $('verse-dialog').close();
    toast(id ? `${VERSE_BY_ID.get(id).name} guide saved with this piece.` : 'Verse guidance off. Your words are still yours.');
  });
}
function queueSave() {
  if (!active || !dirty) return saveQueue;
  saveQueue = saveQueue.catch(() => {}).then(async () => {
    if (!dirty) return;
    if (!db) throw new Error('Your browser could not open storage. Copy or export your writing before leaving.');
    const id = active.id;
    const text = writing.value;
    const snapshot = { ...active, text, notes: notes.value };
    const saved = await saveEntry(db, snapshot);
    if (active.id !== id) return;
    const latestText = writing.value;
    active = { ...saved, text: latestText, notes: notes.value };
    dirty = latestText !== text || snapshot.notes !== notes.value;
    if (saved.id !== id) {
      toast('Another tab edited this piece. Both versions were kept.');
    }
    $('save-status').textContent = dirty ? 'Saving…' : 'Saved on this device';
    storageWarning('');
  });
  saveQueue.catch(() => {
    $('save-status').textContent = 'Not saved — keep this page open';
    storageWarning('Could not save. Your writing is still on this page. Use Settings → Back up everything before leaving.');
  });
  return saveQueue;
}
async function flush() { await queueSave(); if (dirty) await queueSave(); }
async function transition(action) {
  if (transitioning) return;
  transitioning = true; notes.readOnly = writing.readOnly = true;
  try { await flush(); await action(); }
  catch (error) { showError(error); }
  finally { transitioning = false; notes.readOnly = writing.readOnly = false; }
}
async function switchPrompt(prompt, resume = false) {
  await transition(async () => {
    const kept = hasMaterial(active);
    const existing = resume ? (await entriesNow()).filter(entry => entry.prompt.id === prompt.id).sort((a, b) => b.updatedAt - a.updatedAt)[0] : null;
    stopTimer(); active = existing || newEntry(prompt); dirty = !existing;
    renderEditor();
    $('prompt-reference').open = prompt.source !== 'personal';
    markSeen(prompt); await queueSave();
    if (db) await setSetting(db, 'active-entry', active.id);
    closeDialogs(); location.hash = 'write'; renderPage(); window.scrollTo(0, 0);
    if (kept) toast('Your previous writing is in Notebook.');
  });
}
function another(category = prefs.category) { return switchPrompt(choosePrompt({ ...prefs, category })); }
function toggleFavorite(prompt) {
  const index = prefs.favorites.indexOf(prompt.id);
  if (index < 0) {
    prefs.favorites.push(prompt.id);
    if (!PROMPT_BY_ID.has(prompt.id) && !CONNECTED_BY_ID.has(prompt.id) && !prefs.generated.some(p => p.id === prompt.id)) prefs.generated.push(prompt);
  } else prefs.favorites.splice(index, 1);
  persistPrefs(); renderFavorites();
  toast(index < 0 ? 'Prompt saved. Find it in Prompts → Saved.' : 'Prompt removed from Saved.');
}
function renderBookmark() {
  const liked = prefs.favorites.includes(active.prompt.id);
  $('favorite-current').setAttribute('aria-pressed', String(liked));
  $('favorite-current').textContent = liked ? 'Remove bookmark' : 'Bookmark prompt';
}
function renderFavorites() {
  renderBookmark();
  if (!$('prompts-page').hidden) renderLibrary();
}
function route() { return ['write', 'notebook', 'prompts'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'write'; }
async function renderPage() {
  const page = route();
  for (const name of ['write', 'notebook', 'prompts']) $(name + '-page').hidden = page !== name;
  document.querySelectorAll('.bottom-nav a').forEach(a => {
    if (a.hash === '#' + page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (page === 'notebook') await renderNotebook();
  if (page === 'prompts') renderLibrary();
}
function dateLabel(value) { return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(value); }
async function entriesNow() {
  const entries = db ? await readAll(db) : [];
  if (hasMaterial(active)) {
    const index = entries.findIndex(e => e.id === active.id);
    if (index >= 0) entries[index] = { ...active, text: writing.value }; else entries.push({ ...active, text: writing.value });
  }
  return entries.filter(hasMaterial);
}
async function renderNotebook() {
  try {
    const all = await entriesNow();
    const filter = $('notebook-filter').value, query = $('notebook-search').value.toLowerCase();
    const seriesId = $('notebook-collection').value;
    const entries = all.filter(e => (seriesId === 'all' || collectionFor(e.prompt)?.id === seriesId) && (filter === 'all' || e.status === filter) && `${e.text} ${e.notes || ''} ${e.prompt.source === 'personal' ? '' : e.prompt.text}`.toLowerCase().includes(query)).sort((a, b) => seriesId === 'all' ? b.updatedAt - a.updatedAt : CONNECTED_BY_ID.get(a.prompt.id).part - CONNECTED_BY_ID.get(b.prompt.id).part || a.date - b.date);
    $('read-collection').hidden = seriesId === 'all';
    $('notebook-count').textContent = `${entries.length} ${entries.length === 1 ? 'piece' : 'pieces'} · ${entries.reduce((sum, e) => sum + wordCount(e.text), 0).toLocaleString()} words`;
    const list = $('entries'); list.replaceChildren();
    if (!entries.length) list.append(node('p', query ? 'No writing matches those words.' : 'Your notebook starts with a few words. Drafts and finished pieces will be here when you return.', 'empty'));
    for (const entry of entries) {
      const row = node('article', undefined, 'entry-row');
      const button = node('button', undefined, 'entry-open');
      const meta = node('span', undefined, 'entry-meta');
      meta.append(node('span', dateLabel(entry.date)), node('span', entry.status === 'complete' ? 'Finished' : entry.text.trim() ? 'Draft' : 'Idea'));
      const preview = entry.text.trim() || entry.notes;
      button.append(meta, node('p', preview.length > 220 ? preview.slice(0, 220) + '…' : preview));
      if (entry.prompt.source !== 'personal') button.append(node('span', entry.prompt.text.slice(0, 120), 'entry-prompt'));
      const series = collectionFor(entry.prompt);
      if (series) button.append(node('span', `${series.title} · ${CONNECTED_BY_ID.get(entry.prompt.id).part}`, 'small muted entry-series'));
      button.addEventListener('click', () => transition(async () => {
        active = entry; dirty = false; renderEditor(); stopTimer();
        if (db) await setSetting(db, 'active-entry', active.id);
        location.hash = 'write'; await renderPage(); window.scrollTo(0, 0);
      }));
      row.append(button); list.append(row);
    }
  } catch (error) { showError(error); }
}
function renderLibrary() {
  const connected = collection === 'connected';
  $('standalone-controls').hidden = connected; $('connected-open').hidden = connected;
  if (connected) {
    $('library-count').textContent = '48 connected invitations · 3 possible larger works';
    $('more-prompts').hidden = true;
    const list = $('prompt-list'); list.replaceChildren();
    for (const series of COLLECTIONS) {
      const card = node('article', undefined, 'collection-card');
      card.append(node('p', series.kind, 'small muted'), node('h2', series.title), node('p', series.description));
      const button = node('button', 'Explore this collection', 'text-button');
      button.setAttribute('aria-label', `Explore ${series.title}`);
      button.addEventListener('click', () => openCollection(series.id)); card.append(button); list.append(card);
    }
    return;
  }
  let prompts = allPrompts().filter(p => prefs.category === 'all' || p.category === prefs.category);
  if (collection === 'favorites') prompts = prompts.filter(p => prefs.favorites.includes(p.id));
  if (collection === 'generated') prompts = prompts.filter(p => p.source === 'generated');
  $('library-count').textContent = `${prompts.length} ${prompts.length === 1 ? 'prompt' : 'prompts'}${collection === 'all' ? ' · included on your device' : ''}`;
  const list = $('prompt-list'); list.replaceChildren();
  if (!prompts.length) list.append(node('p', collection === 'favorites' ? 'Save a prompt with the bookmark button and find it here.' : collection === 'generated' ? 'Prompts you make locally will be kept here for offline use.' : 'No prompts in this collection yet.', 'empty'));
  for (const prompt of prompts.slice(0, libraryLimit)) {
    const row = node('article', undefined, 'prompt-row'); row.append(node('p', prompt.text));
    const footer = node('div', undefined, 'prompt-row-footer');
    const series = collectionFor(prompt);
    footer.append(node('span', series ? `${series.title} · ${CONNECTED_BY_ID.get(prompt.id).part}` : prompt.skill || 'A new invitation', 'small muted'));
    const use = node('button', 'Write', 'text-button'); use.addEventListener('click', () => switchPrompt(prompt, Boolean(series)));
    const save = node('button', undefined, 'icon-button');
    const liked = prefs.favorites.includes(prompt.id);
    save.setAttribute('aria-label', liked ? 'Unsave this prompt' : 'Save this prompt'); save.setAttribute('aria-pressed', String(liked));
    save.append(icon('bookmark')); save.addEventListener('click', () => toggleFavorite(prompt));
    footer.append(use, save); row.append(footer); list.append(row);
  }
  $('more-prompts').hidden = libraryLimit >= prompts.length;
}
async function openCollection(id) {
  try {
    await flush();
    const series = COLLECTION_BY_ID.get(id); if (!series) return;
    const entries = await entriesNow(), pieces = collectionPieces(entries, id);
    selectedCollection = id;
    $('collection-heading').textContent = series.title;
    $('collection-description').textContent = series.description;
    $('collection-thread').textContent = series.thread;
    const written = new Set(pieces.map(e => e.prompt.id));
    $('collection-progress').textContent = `${written.size} of ${series.prompts.length} invitations have a piece · ${pieces.reduce((sum, e) => sum + wordCount(e.text), 0)} words gathered`;
    const next = nextCollectionPrompt(id, entries);
    $('collection-continue').disabled = !next;
    $('collection-continue').textContent = next ? written.size ? 'Write the next piece' : 'Begin this collection' : 'Every invitation has a piece';
    $('collection-read').disabled = !pieces.length;
    const list = $('collection-prompts'); list.replaceChildren();
    for (const prompt of series.prompts) {
      const row = node('article', undefined, 'prompt-row');
      row.append(node('h3', `${prompt.part}. ${prompt.title}`), node('p', prompt.text));
      const use = node('button', written.has(prompt.id) ? 'Reopen your piece' : 'Write this piece', 'text-button');
      use.setAttribute('aria-label', `${written.has(prompt.id) ? 'Reopen' : 'Write'} ${prompt.title}`);
      use.addEventListener('click', () => switchPrompt(prompt, true)); row.append(use); list.append(row);
    }
    closeDialogs(); openDialog('collection-dialog'); $('collection-dialog').scrollTop = 0;
  } catch (error) { showError(error); }
}
async function readCollection(id) {
  try {
    await flush();
    const series = COLLECTION_BY_ID.get(id); if (!series) return;
    selectedCollection = id;
    const pieces = collectionPieces(await entriesNow(), id);
    $('reader-heading').textContent = series.title;
    $('reader-count').textContent = `${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'} · in collection order`;
    $('collection-export').disabled = !pieces.length;
    const list = $('collected-pieces'); list.replaceChildren();
    if (!pieces.length) list.append(node('p', 'Your pieces will gather here as you write.', 'empty'));
    for (const entry of pieces) {
      const prompt = CONNECTED_BY_ID.get(entry.prompt.id), section = node('article', undefined, 'collected-piece');
      section.append(node('h3', `${prompt.part}. ${prompt.title}`), node('p', entry.text, 'collected-text')); list.append(section);
    }
    closeDialogs(); openDialog('collection-reader'); $('collection-reader').scrollTop = 0;
  } catch (error) { showError(error); }
}
async function continueCollection(id) {
  try { await flush(); const next = nextCollectionPrompt(id, await entriesNow()); if (next) await switchPrompt(next, true); else await readCollection(id); }
  catch (error) { showError(error); }
}
function applyTheme() {
  const theme = prefs.theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : prefs.theme;
  document.documentElement.dataset.theme = theme;
  $('theme-color').content = theme === 'dark' ? '#171d1b' : '#f7f5ef';
}
function openDialog(id) { const dialog = $(id); if (!dialog.open) dialog.showModal(); }
function closeDialogs() { document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close()); }
function setTimerPreference() {
  $('timer-toggle').hidden = !prefs.minutes;
  $('timer-toggle').textContent = `Start ${prefs.minutes} min`;
}
function stopTimer() { timerEnd = 0; clearInterval(timerInterval); $('timer-row').hidden = true; setTimerPreference(); }
function startTimer() {
  if (!prefs.minutes) return;
  timerEnd = Date.now() + prefs.minutes * 60000;
  $('timer-row').hidden = false; $('timer-toggle').hidden = true;
  const tick = () => {
    const remaining = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
    $('timer-readout').textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
    if (!remaining) { stopTimer(); toast('Time is yours again. Keep writing, or finish here.'); }
  };
  tick(); timerInterval = setInterval(tick, 250);
}
async function finishWriting() {
  if (!writing.value.trim()) { writing.focus(); return; }
  await transition(async () => {
    active.status = 'complete'; dirty = true; await queueSave(); stopTimer();
    $('finish-followup').hidden = active.prompt.source === 'personal';
    $('craft-focus').textContent = active.prompt.skill ? `A little further · ${active.prompt.skill}` : 'A little further';
    $('followup-text').textContent = active.prompt.followup || 'Choose one line worth keeping. Try giving it a different ending.';
    $('continue-collection').hidden = !collectionFor(active.prompt);
    openDialog('finish-dialog');
  });
}
function download(name, value, type) {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const link = node('a'); link.href = url; link.download = name; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function exportBackup() {
  try {
    try { await flush(); } catch { /* Export is also the storage-failure recovery path. */ }
    let entries, legacy = [], partial = false;
    try { entries = await entriesNow(); }
    catch { entries = active ? [{ ...active, text: writing.value }] : []; partial = true; }
    try { legacy = db ? await getSetting(db, 'legacy-sources') : []; } catch { partial = true; }
    download(`poetry-reset-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ format: 'poetry-reset-notebook', version: 1, exportedAt: new Date().toISOString(), entries, prompts: prefs.generated, favorites: prefs.favorites, preferences: prefs, legacy }, null, 2), 'application/json');
    toast(partial ? 'Current piece exported. The stored notebook could not be read, so this backup is partial.' : 'Backup downloaded. Keep it somewhere safe.');
  } catch (error) { showError(error); }
}
async function exportWritings() {
  try {
    const entries = (await entriesNow()).sort((a, b) => a.date - b.date);
    if (!entries.length) return toast('Your notebook is empty so far.');
    download('poetry-reset-writings.txt', entries.map(e => `${dateLabel(e.date)} · ${e.status}\n${e.prompt.source === 'personal' ? 'Poem' : e.prompt.text}${e.notes ? '\nWorking notes\n' + e.notes + '\n\nDraft' : ''}${VERSE_BY_ID.has(e.verseStructure) ? '\nVerse structure: ' + VERSE_BY_ID.get(e.verseStructure).name : ''}\n\n${e.text}`).join('\n\n———\n\n'), 'text/plain');
  } catch (error) { showError(error); }
}
async function restoreFile(file) {
  if (!file) return;
  try {
    if (file.size > 20 * 1024 * 1024) throw new Error('Choose a backup smaller than 20 MB.');
    const parsed = parseBackup(JSON.parse(await file.text()));
    if (!db) throw new Error('Browser storage must be available before restoring a backup.');
    await flush();
    const count = await importEntries(db, parsed.entries);
    for (const prompt of parsed.prompts) if (!prefs.generated.some(p => p.id === prompt.id || p.text === prompt.text)) prefs.generated.push(prompt);
    prefs.favorites = [...new Set([...prefs.favorites, ...(parsed.favorites || [])])];
    const restoredPrefs = parsed.preferences || {};
    prefs.seen = [...new Set([...prefs.seen, ...(restoredPrefs.seen || [])])];
    prefs.recent = [...(restoredPrefs.recent || []), ...prefs.recent].slice(-30);
    if (restoredPrefs.theme) prefs.theme = restoredPrefs.theme;
    if (restoredPrefs.minutes !== undefined) prefs.minutes = restoredPrefs.minutes;
    if (restoredPrefs.verseHistory) prefs.verseHistory = [...new Set([...prefs.verseHistory, ...restoredPrefs.verseHistory])].slice(-VERSE_STRUCTURES.length);
    if (parsed.legacy?.length) {
      const sources = (await getSetting(db, 'legacy-sources')) || [];
      const existing = new Set(sources.map(source => JSON.stringify(source)));
      await setSetting(db, 'legacy-sources', [...sources, ...parsed.legacy.filter(source => !existing.has(JSON.stringify(source)))]);
    }
    applyTheme(); $('theme').value = prefs.theme; $('timer-minutes').value = String(prefs.minutes); stopTimer();
    await persistPrefs(); closeDialogs(); location.hash = 'notebook'; await renderPage();
    toast(`${count} ${count === 1 ? 'piece restored' : 'pieces restored'}. Existing writing was kept.`);
  } catch (error) { showError(error instanceof SyntaxError ? new Error('This file is not a valid JSON backup. Nothing was imported.') : error); }
  finally { $('import-file').value = ''; }
}
function updateModelDescription() { $('model-description').textContent = MODEL_INFO[$('model-choice').value].description; }
async function makeInstant() {
  const prompt = composePrompt({ category: prefs.category, existing: allPrompts() });
  if (!prompt) { $('instant-message').textContent = 'You have explored every combination in this collection. Try another mood, or revisit Made for you.'; return; }
  lastGenerated = prompt; prefs.generated.push(prompt);
  $('result-text').textContent = prompt.text; $('generation-result').hidden = false;
  $('instant-message').textContent = 'Ready offline. Kept in Prompts → Made for you.';
  await persistPrefs(); renderLibrary();
}
function renderGeneration(state) {
  const busy = state.busy || batchRunning;
  $('instant-generate').disabled = busy;
  $('load-model').disabled = busy;
  $('model-choice').disabled = busy || state.ready;
  $('generate').disabled = !state.ready || busy;
  $('generate-batch').disabled = !state.ready || busy;
  $('cancel-generation').hidden = !busy;
  $('load-model').hidden = state.ready;
  if (state.stage === 'tick') {
    $('generation-time').textContent = `${state.elapsed}s`;
    if (generationStage === 'generating' && state.elapsed >= 20) $('generation-detail').textContent = 'Still working locally. You can cancel at any time.';
    return;
  }
  if (state.stage === 'loading' || state.stage === 'generating') {
    generationStage = state.stage;
    $('generation-progress').hidden = false;
    $('generation-status').textContent = state.stage === 'loading' ? 'Preparing local model' : 'Making your prompt';
    const progress = $('model-progress');
    if (state.stage === 'loading' && Number.isFinite(state.progress)) { progress.value = state.progress; progress.hidden = false; }
    else { progress.removeAttribute('value'); progress.hidden = state.stage === 'generating'; }
    if (state.detail) $('generation-detail').textContent = state.detail;
    if (state.text !== undefined) $('generation-preview').textContent = state.text;
    if (state.elapsed === 0) { $('generation-time').textContent = '0s'; $('generation-message').textContent = ''; $('generation-result').hidden = true; $('generation-detail').textContent = state.stage === 'loading' ? 'First preparation needs an internet connection. Downloads are reused on later visits.' : 'Starting a short invitation…'; }
  }
  if (state.stage === 'ready') {
    $('generation-progress').hidden = true;
    $('generation-message').textContent = 'Ready on this device. Make one prompt, or a few for later.';
  }
  if (state.stage === 'done') {
    $('generation-progress').hidden = true;
    $('generation-message').textContent = `Made locally in ${state.seconds}s.`;
  }
  if (state.stage === 'error' || state.stage === 'stopped') {
    $('generation-progress').hidden = true;
    $('generation-message').textContent = state.message || 'Model stopped. Saved prompts are still available.';
    generationStage = '';
  }
}
async function loadModel() {
  $('generation-result').hidden = true;
  try {
    prefs.model = $('model-choice').value; await persistPrefs();
    await generator.load(prefs.model);
  } catch (error) { if (error.name !== 'AbortError') $('generation-message').textContent = error.message; }
}
async function generate(count = 1) {
  if (!generator.ready || generator.busy || batchRunning) return;
  batchRunning = count > 1;
  const run = ++generationRun;
  let made = 0;
  try {
    for (let i = 0; i < count; i++) {
      if (run !== generationRun) throw new DOMException('Generation cancelled', 'AbortError');
      const recent = prefs.recent.map(findPrompt).filter(Boolean).concat(prefs.generated.slice(-10));
      const response = await generator.generate(generationMessages({ category: prefs.category,
        direction: $('generation-direction').value, draft: $('use-draft').checked ? writing.value : '',
        recent, favorites: prefs.favorites }));
      const text = cleanGenerated(response.text, [...PROMPTS, ...prefs.generated]);
      if (!text) {
        $('generation-message').textContent = 'That result was incomplete or too similar to an existing prompt. Try again or choose a library prompt.';
        break;
      }
      lastGenerated = { id: `generated-${uid()}`, text, source: 'generated', category: prefs.category,
        skill: '', followup: '', seconds: response.seconds };
      prefs.generated.push(lastGenerated); await persistPrefs(); made++;
      $('result-text').textContent = text; $('generation-result').hidden = false;
      $('generation-message').textContent = count > 1 ? `${made} of ${count} prompts saved for later.` : `Made locally in ${response.seconds}s. Kept in Prompts → Made for you.`;
    }
    if (made) { renderLibrary(); if (!$('generator-dialog').open) toast(`${made} new ${made === 1 ? 'prompt is' : 'prompts are'} ready in Prompts.`); }
  } catch (error) {
    if (error.name !== 'AbortError') $('generation-message').textContent = error.message;
    else $('generation-message').textContent = made ? `Cancelled. ${made} completed ${made === 1 ? 'prompt was' : 'prompts were'} kept.` : 'Cancelled. Your current writing has not changed.';
  } finally {
    batchRunning = false;
    $('cancel-generation').hidden = true;
    $('generate').disabled = !generator.ready;
    $('generate-batch').disabled = !generator.ready;
    $('load-model').disabled = false;
    $('model-choice').disabled = generator.ready;
    $('instant-generate').disabled = false;
  }
}
async function setupPWA() {
  if (!('serviceWorker' in navigator) || !isSecureContext) {
    $('offline-status').textContent = 'Offline installation needs HTTPS or localhost.'; return;
  }
  try {
    registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    const check = () => {
      if (registration.waiting && navigator.serviceWorker.controller) $('update-notice').hidden = false;
    };
    check(); registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed') check(); });
    });
    await navigator.serviceWorker.ready;
    $('offline-status').textContent = `Ready offline · ${PROMPTS.length + CONNECTED_PROMPTS.length} prompts, ${VERSE_STRUCTURES.length} guides and your notebook.`;
  } catch { $('offline-status').textContent = 'Offline setup did not finish. Reopen once online to try again.'; }
}
let updating = false;
navigator.serviceWorker?.addEventListener('controllerchange', () => { if (updating) location.reload(); });
$('update-now').addEventListener('click', () => transition(async () => {
  if (!registration?.waiting) return;
  updating = true; registration.waiting.postMessage({ type: 'SKIP_WAITING' });
}));
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installEvent = event; });
window.addEventListener('appinstalled', () => { installEvent = null; $('install').textContent = 'Installed'; toast('Poetry Reset is on your home screen.'); });
$('install').addEventListener('click', async () => {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) { $('install-help').textContent = 'You are already using the installed app.'; }
  else if (installEvent) {
    await installEvent.prompt(); await installEvent.userChoice; installEvent = null; return;
  } else {
    $('install-help').textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? 'In Safari, tap Share, then Add to Home Screen. Open the app once online to prepare offline use.'
      : 'Open your browser’s menu and choose Install app or Add to Home Screen. If it is not offered, this browser may not support installation.';
  }
  $('install-help').hidden = false;
});
$('persist-storage').addEventListener('click', async () => {
  try {
    const persistent = await navigator.storage?.persist?.();
    $('storage-detail').textContent = persistent ? 'Browser protection is enabled. Keep a separate backup too.' : 'This browser did not grant storage protection. Export a backup to keep your work safe.';
  } catch { $('storage-detail').textContent = 'Storage protection is unavailable here. Backups still work.'; }
});

function startPoem() {
  if (!hasMaterial(active) && active.prompt.source === 'personal') { notes.focus(); return; }
  return switchPrompt(personalPage).then(() => notes.focus());
}
$('new-poem').addEventListener('click', startPoem);
$('browse-prompts').addEventListener('click', closeDialogs);

function previewLine() {
  const option = $('line-choice').selectedOptions[0];
  const fromDraft = option.dataset.source === 'draft';
  $('line-version').value = option.textContent;
  $('line-apply').textContent = fromDraft ? 'Replace in draft' : 'Add to draft';
  $('line-hint').textContent = fromDraft ? 'The original line will stay in your working notes.' : 'This line will go at the end of your draft. Your note stays here.';
  $('line-apply').disabled = fromDraft;
}
$('work-line').addEventListener('click', () => {
  const choice = $('line-choice');
  choice.replaceChildren();
  for (const [source, field, label] of [['notes', notes, 'Working notes'], ['draft', writing, 'Draft']]) {
    const group = node('optgroup'); group.label = label;
    field.value.split('\n').forEach((line, index) => {
      if (!line.trim()) return;
      const option = node('option', line); option.value = String(index); option.dataset.source = source;
      group.append(option);
    });
    if (group.children.length) choice.append(group);
  }
  if (choice.options.length) { previewLine(); openDialog('line-dialog'); }
});
$('line-choice').addEventListener('change', previewLine);
$('line-version').addEventListener('input', () => {
  const option = $('line-choice').selectedOptions[0];
  const value = $('line-version').value;
  $('line-apply').disabled = !value.trim() || (option.dataset.source === 'draft' && value === option.textContent);
});
$('line-apply').addEventListener('click', () => {
  const option = $('line-choice').selectedOptions[0];
  const version = $('line-version').value;
  if (option.dataset.source === 'draft') {
    const lines = writing.value.split('\n');
    notes.value = appendLine(notes.value, lines[option.value]);
    lines[option.value] = version;
    writing.value = lines.join('\n');
  } else {
    writing.value = appendLine(writing.value, version);
  }
  recordEdit();
  renderWorkshop();
  $('line-dialog').close();
  writing.focus();
});
$('favorite-current').addEventListener('click', () => toggleFavorite(active.prompt));
$('verse-open').addEventListener('click', openVerseGuide);
$('verse-choice').addEventListener('change', event => {
  versePreview = event.target.value; verseTried.push(versePreview); renderVersePreview();
});
$('verse-another').addEventListener('click', () => {
  versePreview = suggestVerse(active.prompt, verseTried).id;
  verseTried.push(versePreview); $('verse-search').value = ''; $('verse-group').value = 'all'; renderVerseChoices();
});
$('verse-search').addEventListener('input', renderVerseChoices);
$('verse-group').addEventListener('change', renderVerseChoices);
$('verse-apply').addEventListener('click', () => applyVerse(versePreview));
$('verse-off').addEventListener('click', () => applyVerse(null));
$('connected-open').addEventListener('click', () => {
  collection = 'connected';
  document.querySelectorAll('[data-collection]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.collection === collection)));
  renderLibrary();
});
$('piece-collection').addEventListener('click', () => openCollection(collectionFor(active.prompt)?.id));
$('collection-continue').addEventListener('click', () => continueCollection(selectedCollection));
$('collection-read').addEventListener('click', () => readCollection(selectedCollection));
$('read-collection').addEventListener('click', () => readCollection($('notebook-collection').value));
$('continue-collection').addEventListener('click', () => continueCollection(collectionFor(active.prompt)?.id));
$('collection-export').addEventListener('click', async () => {
  try {
    await flush();
    download(`poetry-reset-${selectedCollection}.txt`, collectionText(selectedCollection, await entriesNow()), 'text/plain');
  } catch (error) { showError(error); }
});
function recordEdit() {
  active.text = writing.value; active.notes = notes.value; active.status = 'draft'; dirty = true;
  $('work-line').disabled = !hasMaterial(active);
  $('word-count').textContent = `${wordCount(active.text)} words`;
  $('save-status').textContent = 'Saving…'; $('finish').disabled = !active.text.trim();
  queueSave();
}
notes.addEventListener('input', recordEdit);
writing.addEventListener('input', recordEdit);
$('finish').addEventListener('click', finishWriting);
$('keep-writing').addEventListener('click', () => { closeDialogs(); writing.focus(); });
$('next-session').addEventListener('click', startPoem);
$('view-notebook').addEventListener('click', () => { closeDialogs(); location.hash = 'notebook'; });
$('settings-open').addEventListener('click', async () => {
  openDialog('settings-dialog');
  try {
    const entries = await entriesNow(), complete = entries.filter(e => e.status === 'complete');
    $('practice-summary').textContent = `${complete.length} finished ${complete.length === 1 ? 'piece' : 'pieces'} · ${entries.reduce((s, e) => s + wordCount(e.text), 0).toLocaleString()} words. Your earlier sessions are included.`;
  } catch { $('practice-summary').textContent = 'Your current writing is still on this page.'; }
});
document.querySelectorAll('.close-dialog').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$('theme').addEventListener('change', event => { prefs.theme = event.target.value; applyTheme(); persistPrefs(); });
systemTheme.addEventListener('change', applyTheme);
$('timer-minutes').addEventListener('change', event => { prefs.minutes = Number(event.target.value); stopTimer(); persistPrefs(); });
$('timer-toggle').addEventListener('click', startTimer); $('timer-stop').addEventListener('click', stopTimer);
$('notebook-filter').addEventListener('change', renderNotebook); $('notebook-search').addEventListener('input', renderNotebook);
$('notebook-collection').addEventListener('change', renderNotebook);
$('category').addEventListener('change', event => { prefs.category = event.target.value; libraryLimit = 12; persistPrefs(); renderLibrary(); });
$('pick-category').addEventListener('click', () => another());
document.querySelectorAll('[data-collection]').forEach(button => button.addEventListener('click', () => {
  collection = button.dataset.collection; libraryLimit = 12;
  document.querySelectorAll('[data-collection]').forEach(b => b.setAttribute('aria-pressed', String(b === button))); renderLibrary();
}));
$('more-prompts').addEventListener('click', () => { libraryLimit += 12; renderLibrary(); });
$('export-data').addEventListener('click', exportBackup); $('export-writings').addEventListener('click', exportWritings);
$('import-data').addEventListener('click', () => $('import-file').click());
$('import-file').addEventListener('change', event => restoreFile(event.target.files[0]));
$('generator-open').addEventListener('click', () => {
  const busy = generator.busy || batchRunning;
  $('local-ai').open = busy; openDialog('generator-dialog');
  if (!busy) makeInstant();
});
$('instant-generate').addEventListener('click', makeInstant);
$('model-choice').addEventListener('change', updateModelDescription);
$('load-model').addEventListener('click', loadModel);
$('generate').addEventListener('click', () => generate());
$('generate-batch').addEventListener('click', () => generate(3));
$('cancel-generation').addEventListener('click', () => { generationRun++; generator.stop(); });
$('unload-model').addEventListener('click', () => generator.stop());
$('use-generated').addEventListener('click', () => { if (lastGenerated) switchPrompt(lastGenerated); });
window.addEventListener('hashchange', () => { renderPage(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (document.hidden) queueSave(); });
window.addEventListener('pagehide', () => { queueSave(); generator.stop(); });
window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
function keyboardLayout() {
  const keyboard = [writing, notes].includes(document.activeElement) && window.visualViewport && window.visualViewport.height < window.innerHeight * .78;
  document.body.classList.toggle('keyboard-open', Boolean(keyboard));
}
window.visualViewport?.addEventListener('resize', keyboardLayout);
for (const field of [writing, notes]) {
  field.addEventListener('focus', keyboardLayout);
  field.addEventListener('blur', () => document.body.classList.remove('keyboard-open'));
}

async function init() {
  try {
    db = await openNotebook(); db.onversionchange = () => db.close();
    const migrated = await migrateLegacy(db);
    const savedPrefs = await getSetting(db, 'preferences');
    if (savedPrefs && typeof savedPrefs === 'object') {
      prefs = { ...defaults, ...savedPrefs };
      for (const key of ['seen', 'recent', 'favorites', 'generated', 'verseHistory']) if (!Array.isArray(prefs[key])) prefs[key] = [];
      if (!(prefs.category in CATEGORIES)) prefs.category = 'all';
      if (!['light', 'dark', 'system'].includes(prefs.theme)) prefs.theme = 'light';
      if (!(prefs.model in MODEL_INFO)) prefs.model = 'balanced';
      prefs.lastVerse = normalizeVerse(prefs.lastVerse);
      prefs.verseHistory = prefs.verseHistory.map(normalizeVerse).filter(Boolean).slice(-VERSE_STRUCTURES.length);
      if (!prefs.verseHistory.length && prefs.lastVerse) prefs.verseHistory = [prefs.lastVerse];
    }
    const entries = await readAll(db), activeId = await getSetting(db, 'active-entry');
    active = entries.find(e => e.id === activeId) || newEntry();
    if (migrated) toast(`${migrated} earlier ${migrated === 1 ? 'piece' : 'pieces'} recovered in your notebook.`);
  } catch {
    active = newEntry();
    storageWarning('Browser storage is unavailable. You can write here, but copy or export your words before leaving.');
  }
  applyTheme(); $('theme').value = prefs.theme; $('timer-minutes').value = String(prefs.minutes);
  $('category').value = prefs.category; $('model-choice').value = prefs.model;
  for (const [id, label] of Object.entries(VERSE_GROUPS)) {
    const option = node('option', label); option.value = id; $('verse-group').append(option);
  }
  for (const series of COLLECTIONS) {
    const option = node('option', series.title); option.value = series.id; $('notebook-collection').append(option);
  }
  setTimerPreference(); updateModelDescription(); markSeen(active.prompt); renderEditor();
  notes.disabled = writing.disabled = false; $('main').inert = false; document.querySelector('.bottom-nav').inert = false;
  $('settings-open').disabled = false; await renderPage(); setupPWA();
}
init();
