// Repositories: a thin, uniform layer over the data provider. Also the place where legacy data quirks
// are normalised on read (e.g. inconsistent room-status spelling).
import { provider } from "./provider";
import { COLLECTIONS, normalizeRoomStatus } from "../utils/constants";

const readMappers = {
  rooms: (r) => ({ ...r, room_status: normalizeRoomStatus(r.room_status) }),
};

function makeRepo(name) {
  const out = readMappers[name] || ((x) => x);
  return {
    list: async () => (await provider.list(name)).map(out),
    get: async (id) => {
      const r = await provider.get(name, id);
      return r ? out(r) : null;
    },
    create: async (data) => out(await provider.create(name, data)),
    update: async (id, patch) => out(await provider.update(name, id, patch)),
    remove: (id) => provider.remove(name, id),
    removeWhere: (predicate) => provider.removeWhere(name, predicate),
  };
}

export const repos = Object.fromEntries(
  COLLECTIONS.map((n) => [n, makeRepo(n)]),
);

/** Load every collection (used by the DataContext and by domain services for validation). */
export async function snapshot() {
  const entries = await Promise.all(
    COLLECTIONS.map(async (n) => [n, await repos[n].list()]),
  );
  return Object.fromEntries(entries);
}

export const initData = () => provider.init();
export const resetData = () => provider.reset();
export { provider };
