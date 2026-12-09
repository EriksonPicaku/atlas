/* Atlas — databaza lokale në telefon (IndexedDB).
   Të dhënat ruhen vetëm në këtë pajisje, brenda browser-it. */
'use strict';

const DB = (() => {
  const NAME = 'atlas';
  const VERSION = 2;
  const STORES = ['customers', 'jobs', 'payments', 'quotes', 'settings', 'parts'];
  let db = null;

  function open() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('Ky browser nuk ka databazë lokale (IndexedDB).'));
        return;
      }
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        for (const s of STORES) {
          if (!d.objectStoreNames.contains(s)) {
            d.createObjectStore(s, s === 'settings'
              ? { keyPath: 'key' }
              : { keyPath: 'id', autoIncrement: true });
          }
        }
      };
      req.onsuccess = () => {
        db = req.result;
        // Nëse hapet një version i ri i app-it në një tab tjetër, mbyll lidhjen e vjetër
        db.onversionchange = () => db.close();
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Databaza është e hapur në një dritare tjetër. Mbyll dritaret e tjera të Atlas.'));
    });
  }

  function run(store, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      let result;
      if (req) req.onsuccess = () => { result = req.result; };
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaksioni u ndërpre'));
    });
  }

  return {
    STORES,
    open,
    all: (store) => run(store, 'readonly', s => s.getAll()),
    get: (store, key) => run(store, 'readonly', s => s.get(key)),
    put: (store, obj) => run(store, 'readwrite', s => s.put(obj)),
    del: (store, key) => run(store, 'readwrite', s => s.delete(key)),

    /* Zëvendëson të gjitha të dhënat në një transaksion të vetëm (për Restore).
       Nëse diçka dështon, asgjë nuk ndryshon. */
    replaceAll(data) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORES, 'readwrite');
        for (const name of STORES) {
          const st = tx.objectStore(name);
          st.clear();
          for (const obj of (data[name] || [])) st.put(obj);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Restore u ndërpre'));
      });
    },
  };
})();
