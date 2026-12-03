import { normalizeVerse, VERSE_STRUCTURES } from './verse.js';
import { CONNECTED_BY_ID } from './collections.js';

export const DB_NAME = "poetry-reset-notebook";
export const LEGACY_KEYS = ["mica-poetry-reset-v4", "poetry_reset_v3_state", "poetryResetState"];
export const uid = () => crypto.randomUUID();
export const wordCount = text => (text.trim().match(/\S+/gu) || []).length;

export function openNotebook() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("entries", { keyPath: "id" });
      request.result.createObjectStore("settings", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close another Poetry Reset tab and try again."));
  });
}

export function readAll(db, store = "entries") {
  return new Promise((resolve, reject) => {
    const request = db.transaction(store).objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export function getSetting(db, key) {
  return new Promise((resolve, reject) => {
    const request = db.transaction("settings").objectStore("settings").get(key);
    request.onsuccess = () => resolve(request.result?.value);
    request.onerror = () => reject(request.error);
  });
}
export function setSetting(db, key, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("settings", "readwrite");
    tx.objectStore("settings").put({ key, value });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

// Revision checks preserve both versions when two tabs edit the same piece.
export function saveEntry(db, entry) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["entries", "settings"], "readwrite");
    const store = tx.objectStore("entries");
    const request = store.get(entry.id);
    let saved;
    request.onsuccess = () => {
      const previous = request.result;
      const conflict = previous && previous.revision !== entry.revision && (previous.text !== entry.text || (previous.notes || '') !== (entry.notes || ''));
      saved = { ...entry, id: conflict ? uid() : entry.id,
        revision: conflict ? 1 : (previous?.revision || 0) + 1, updatedAt: Date.now() };
      if (conflict) saved.conflictOf = entry.id;
      store.put(saved);
      // The draft and the pointer used to reopen it commit together.
      tx.objectStore("settings").put({ key: "active-entry", value: saved.id });
    };
    tx.oncomplete = () => resolve(saved);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

const string = (value, fallback = "") => typeof value === "string" ? value : fallback;
const validDate = value => Number.isFinite(value) && Math.abs(value) <= 8640000000000000;
const dateNumber = value => validDate(value) ? value : Number.isFinite(Date.parse(value)) ? Date.parse(value) : Date.now();
export function normalizePrompt(raw) {
  const value = typeof raw === "string" ? { text: raw } : raw;
  if (!value || typeof value !== "object") return null;
  const text = string(value.text || value.prompt).trim();
  if (!text || text.length > 4000) return null;
  const connected = CONNECTED_BY_ID.get(value.id);
  return { id: string(value.id, `saved-${uid()}`), text, followup: string(value.followup),
    category: string(value.category, "all"), skill: string(value.skill), source: string(value.source, "saved"),
    ...(connected ? { collectionId: connected.collectionId, part: connected.part, title: connected.title } : {}) };
}

export function legacyEntries(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("This is not a Poetry Reset backup.");
  const history = raw.entries || raw.history;
  if (!Array.isArray(history) && !raw.drafts) throw new Error("This file has no writing history or drafts.");
  const result = [];
  for (const item of history || []) {
    if (!item || !string(item.text).trim()) continue;
    result.push({ id: uid(), revision: 0, text: item.text,
      prompt: normalizePrompt(item.prompt) || { id: uid(), text: "An earlier writing session", source: "saved", category: "all" },
      status: item.status === "draft" ? "draft" : "complete", date: dateNumber(item.date),
      updatedAt: dateNumber(item.date), day: item.day });
  }
  for (const [day, text] of Object.entries(raw.drafts || {})) {
    if (!string(text).trim() || result.some(e => e.day == day && e.text === text)) continue;
    result.push({ id: uid(), revision: 0, text, prompt: normalizePrompt(raw.prompts?.[day]) ||
      { id: uid(), text: `Writing from day ${day}`, source: "saved", category: "all" },
      status: "draft", date: Date.now(), updatedAt: Date.now(), day: Number(day) });
  }
  return result;
}

export async function migrateLegacy(db, storage = localStorage) {
  if (await getSetting(db, "legacy-migrated")) return 0;
  const sources = [];
  for (const key of LEGACY_KEYS) {
    try { const value = storage.getItem(key); if (value) sources.push({ key, raw: JSON.parse(value) }); }
    catch { /* Other recoverable legacy copies remain eligible. */ }
  }
  let looseDraft = "";
  try { looseDraft = storage.getItem("poetryResetDraft") || ""; } catch { /* Restricted storage. */ }
  const entries = [];
  for (const source of sources) {
    try {
      for (const entry of legacyEntries(source.raw)) {
        if (!entries.some(e => e.text === entry.text && e.prompt.text === entry.prompt.text)) entries.push(entry);
      }
    } catch { /* Preserve invalid source verbatim below for recovery. */ }
  }
  if (looseDraft.trim() && !entries.some(e => e.text === looseDraft)) entries.push({ id: uid(), revision: 0,
    text: looseDraft, status: "draft", date: Date.now(), updatedAt: Date.now(),
    prompt: { id: uid(), text: "An earlier draft", source: "saved", category: "all" } });
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["entries", "settings"], "readwrite");
    const settings = tx.objectStore("settings");
    const check = settings.get("legacy-migrated");
    let count = 0;
    check.onsuccess = () => {
      if (check.result) return;
      for (const entry of entries) tx.objectStore("entries").put(entry);
      settings.put({ key: "legacy-sources", value: sources });
      settings.put({ key: "legacy-migrated", value: true });
      const draft = entries.find(e => e.status === "draft" && e.day === sources[0]?.raw?.currentDay) || entries.find(e => e.status === "draft");
      if (draft) settings.put({ key: "active-entry", value: draft.id });
      count = entries.length;
    };
    tx.oncomplete = () => resolve(count);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function parseBackup(raw) {
  if (raw?.format !== "poetry-reset-notebook") return { entries: legacyEntries(raw), prompts: [] };
  if (raw.version !== 1 || !Array.isArray(raw.entries) || raw.entries.length > 10000) throw new Error("This backup format is not supported.");
  const entries = raw.entries.map(item => {
    const prompt = normalizePrompt(item?.prompt);
    if (!item || typeof item.text !== "string" || !prompt) throw new Error("The backup contains an invalid entry. Nothing was imported.");
    return { id: uid(), revision: 0, text: item.text, notes: string(item.notes), prompt, verseStructure: normalizeVerse(item.verseStructure),
      status: item.status === "complete" ? "complete" : "draft",
      date: validDate(item.date) ? item.date : Date.now(), updatedAt: validDate(item.updatedAt) ? item.updatedAt : Date.now() };
  });
  const prompts = (Array.isArray(raw.prompts) ? raw.prompts : []).map(normalizePrompt).filter(Boolean);
  const preferences = {};
  if (['light', 'dark', 'system'].includes(raw.preferences?.theme)) preferences.theme = raw.preferences.theme;
  if ([0, 1, 2, 3].includes(raw.preferences?.minutes)) preferences.minutes = raw.preferences.minutes;
  if (typeof raw.preferences?.verseGuidance === 'boolean') preferences.verseGuidance = raw.preferences.verseGuidance;
  if (Array.isArray(raw.preferences?.verseHistory)) preferences.verseHistory = raw.preferences.verseHistory.map(normalizeVerse).filter(Boolean).slice(-VERSE_STRUCTURES.length);
  for (const key of ['seen', 'recent']) if (Array.isArray(raw.preferences?.[key])) preferences[key] = raw.preferences[key].filter(x => typeof x === 'string');
  return { entries, prompts, preferences, legacy: Array.isArray(raw.legacy) ? raw.legacy : [], favorites: Array.isArray(raw.favorites) ? raw.favorites.filter(x => typeof x === "string") : [] };
}

export async function importEntries(db, entries) {
  const existing = await readAll(db);
  const signatures = new Set(existing.map(e => JSON.stringify([e.text, e.notes || '', e.prompt.text])));
  const unique = entries.filter(e => {
    const signature = JSON.stringify([e.text, e.notes || '', e.prompt.text]);
    if (signatures.has(signature)) return false;
    signatures.add(signature); return true;
  });
  return new Promise((resolve, reject) => {
    const tx = db.transaction("entries", "readwrite");
    unique.forEach(e => tx.objectStore("entries").put(e));
    tx.oncomplete = () => resolve(unique.length);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
