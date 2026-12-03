// LocalStorage data provider (default). Implements the same async interface as the API provider.
//
//   list(collection) · get(collection,id) · create(collection,data) · update(collection,id,patch)
//   remove(collection,id) · removeWhere(collection,predicate) · init() · reset()
//
// Data lives under "data:<collection>" keys. Missing or malformed data triggers a safe re-seed.
import { COLLECTIONS, ENTITY } from '../../utils/constants';
import { storage } from '../../utils/storage';
import { generateSeed } from '../../data/seed/generateSeed';

const META = 'data:meta';
const key = (c) => `data:${c}`;

function readAll() {
  const out = {};
  for (const c of COLLECTIONS) {
    const v = storage.get(key(c), undefined);
    if (!Array.isArray(v)) return null;
    out[c] = v.filter((r) => r && typeof r === 'object');
  }
  return out;
}

function writeAll(data) {
  for (const c of COLLECTIONS) {
    if (!storage.set(key(c), data[c] || [])) throw new Error('Could not save data: browser storage is full or unavailable.');
  }
}

let initPromise = null;

function seed(reason) {
  writeAll(generateSeed(new Date()));
  storage.set(META, { seeded: true, seededAt: new Date().toISOString(), version: 1, reason });
}

async function init() {
  const meta = storage.get(META, null);
  if (meta?.seeded && readAll()) return { status: 'ok' };
  const recovered = !!meta?.seeded; // had data before, but it is now unreadable
  seed(recovered ? 'recovered' : 'first-launch');
  return { status: recovered ? 'recovered' : 'seeded' };
}
const ensure = () => (initPromise ||= init());

function load(collection) {
  const v = storage.get(key(collection), []);
  return Array.isArray(v) ? v : [];
}
function save(collection, rows) {
  if (!storage.set(key(collection), rows)) throw new Error('Could not save data: browser storage is full or unavailable.');
}

export const localProvider = {
  mode: 'local',
  init: ensure,

  async reset() {
    await ensure();
    seed('manual-reset');
    return { status: 'reset' };
  },

  async list(collection) { await ensure(); return load(collection); },

  async get(collection, id) {
    await ensure();
    const f = ENTITY[collection].idField;
    return load(collection).find((r) => r[f] === Number(id)) || null;
  },

  async create(collection, data) {
    await ensure();
    const rows = load(collection);
    const f = ENTITY[collection].idField;
    const row = { ...data };
    if (f) row[f] = rows.reduce((m, r) => Math.max(m, Number(r[f]) || 0), 0) + 1;
    rows.push(row);
    save(collection, rows);
    return row;
  },

  async update(collection, id, patch) {
    await ensure();
    const f = ENTITY[collection].idField;
    const rows = load(collection);
    const i = rows.findIndex((r) => r[f] === Number(id));
    if (i < 0) throw new Error(`${collection} record ${id} was not found.`);
    rows[i] = { ...rows[i], ...patch, [f]: rows[i][f] };
    save(collection, rows);
    return rows[i];
  },

  async remove(collection, id) {
    await ensure();
    const f = ENTITY[collection].idField;
    const rows = load(collection);
    const next = rows.filter((r) => r[f] !== Number(id));
    if (next.length === rows.length) throw new Error(`${collection} record ${id} was not found.`);
    save(collection, next);
  },

  async removeWhere(collection, predicate) {
    await ensure();
    const rows = load(collection);
    const next = rows.filter((r) => !predicate(r));
    save(collection, next);
    return rows.length - next.length;
  },

  /** Approximate storage used by app data (bytes) — shown in Settings. */
  usage: () => storage.estimateBytes('data:'),
  /** Test helper: forget the in-memory init promise (e.g. after clearing localStorage). */
  _resetInit() { initPromise = null; },
};
