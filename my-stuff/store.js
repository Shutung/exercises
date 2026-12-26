// On-device storage (IndexedDB): items, settings and photos.
// Exposes window.store = { open, db, photos, importAll, exportPhotos }.
{
const NAME = 'my-stuff', KINDS = ['items', 'settings'];
let idb = null;
const urls = new Map();   // photo id -> object URL
const subs = new Set();   // live listeners
const chan = 'BroadcastChannel' in window ? new BroadcastChannel(NAME) : null;

const newId = () => Date.now().toString(36) + '-' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
// Resolves only once the transaction has committed, so "saved" means saved.
function write(stores, fn) {
  return new Promise((ok, no) => {
    const t = idb.transaction(stores, 'readwrite');
    t.oncomplete = () => ok();
    t.onabort = t.onerror = () => no(t.error || new Error('aborted'));
    try { fn(t) } catch (e) { t.abort(); no(e) }
  });
}
const read = (store, fn) => req(fn(idb.transaction(store).objectStore(store)));

async function loadUrls() {
  for (const id of await read('photos', s => s.getAllKeys())) {
    if (urls.has(id)) continue;
    const p = await read('photos', s => s.get(id));
    if (p && !urls.has(id)) urls.set(id, URL.createObjectURL(p.blob));
  }
}

// Emits run one after another so an older read can never overwrite a newer one.
let queue = Promise.resolve();
const emit = kind => queue = queue.then(async () => {
  if (kind === 'items') await loadUrls();
  for (const s of subs) if (s.kind === kind) s.cb(await s.read());
}).catch(e => { for (const s of subs) if (s.kind === kind) s.err?.(e) });
const changed = kind => { chan?.postMessage(kind); return emit(kind) };
if (chan) chan.onmessage = e => { if (idb) emit(e.data) };

const listen = (kind, get, cb, err) => {
  const s = { kind, read: get, cb, err };
  subs.add(s);
  emit(kind);
  return () => subs.delete(s);
};

const doc = (kind, id) => ({
  id,
  async set(data) { await write([kind], t => t.objectStore(kind).put({ ...data, id })); await changed(kind) },
  async update(part) {
    await write([kind], t => {
      const s = t.objectStore(kind), g = s.get(id);
      g.onsuccess = () => { if (g.result) s.put({ ...g.result, ...part, id }) };
    });
    await changed(kind);
  },
  async delete() { await write([kind], t => t.objectStore(kind).delete(id)); await changed(kind) },
  onSnapshot: (cb, err) => listen(kind, () => read(kind, s => s.get(id)), cb, err)
});

const photos = {
  url: id => urls.get(id) || '',
  async upload(blob) {
    const id = newId();
    await write(['photos'], t => t.objectStore('photos').put({ id, blob, at: Date.now() }));
    urls.set(id, URL.createObjectURL(blob));
    return { id };
  },
  async delete(id) {
    await write(['photos'], t => t.objectStore('photos').delete(id));
    if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id) }
  }
};

// Photos picked for an item that was never saved are cleared a day later.
async function sweep() {
  const used = new Set((await read('items', s => s.getAll())).map(x => x.photo).filter(Boolean));
  for (const id of await read('photos', s => s.getAllKeys())) {
    if (used.has(id)) continue;
    const p = await read('photos', s => s.get(id));
    if (p && Date.now() - p.at > 864e5) await photos.delete(id);
  }
}

window.store = {
  newId,
  photos,
  db: {
    doc: path => doc(...path.split('/')),
    collection: kind => ({
      doc: () => doc(kind, newId()),
      onSnapshot: (cb, err) => listen(kind, () => read(kind, s => s.getAll()), cb, err)
    })
  },
  async open() {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => { for (const k of [...KINDS, 'photos']) r.result.createObjectStore(k, { keyPath: 'id' }) };
    idb = await req(r);
    idb.onversionchange = () => idb.close();
    navigator.storage?.persist?.().catch(() => {});
    sweep().catch(() => {});
  },
  // All or nothing: a failed import leaves the existing list as it was.
  async importAll({ items, photos: pics = [], currency }) {
    await write(['items', 'photos', 'settings'], t => {
      for (const p of pics) t.objectStore('photos').put({ ...p, at: Date.now() });
      for (const x of items) t.objectStore('items').put(x);
      if (currency) t.objectStore('settings').put({ id: 'main', currency });
    });
    await changed('settings');
    await changed('items');
  },
  exportPhotos: () => read('photos', s => s.getAll())
};
}
