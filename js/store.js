// =========================================================================
// СЛОЙ ДАННЫХ (Store)
// Приложение работает с данными ТОЛЬКО через объект Store. Есть две реализации:
//   LocalStore — IndexedDB в браузере (сейчас);
//   ApiStore   — REST API на сервере (после переезда, контракт в docs/API.md).
// Переключение — APP_CONFIG.storageMode в js/config.js.
// =========================================================================
(function () {
  const cfg = window.APP_CONFIG || {};
  const NS = cfg.storageNamespace || 'glavnaya_detal'; // у тестовой копии свои данные
  const SESSION_KEY = NS + '_session_v2';
  const TOKEN_KEY = NS + '_token_v1';

  // ---------------------------------------------------------------------
  // SHA-256 (WebCrypto, с запасной реализацией на JS для file:// и старых браузеров)
  // ---------------------------------------------------------------------
  function sha256Fallback(ascii) {
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const K = [];
    const H = [];
    let p = 0;
    for (let c = 2; p < 64; c++) {
      let prime = true;
      for (let d = 2; d * d <= c; d++) if (c % d === 0) { prime = false; break; }
      if (prime) {
        if (p < 8) H[p] = (Math.pow(c, 0.5) * 4294967296) | 0;
        K[p++] = (Math.pow(c, 1 / 3) * 4294967296) | 0;
      }
    }
    const bytes = Array.from(new TextEncoder().encode(ascii));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
    const h = H.slice();
    for (let off = 0; off < bytes.length; off += 64) {
      const w = [];
      for (let i = 0; i < 16; i++) {
        w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
        const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
    }
    return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  async function sha256Hex(text) {
    if (window.crypto && crypto.subtle && window.isSecureContext) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return sha256Fallback(text);
  }

  function randomId(prefix = '') {
    if (window.crypto && crypto.randomUUID) return prefix + crypto.randomUUID();
    const rnd = () => Math.random().toString(16).slice(2, 10);
    return prefix + rnd() + rnd() + '-' + Date.now().toString(16);
  }

  async function hashPin(pin, salt) {
    return sha256Hex(`${salt}:${pin}:glavnaya-detal`);
  }

  // Публичные (безопасные) поля сотрудника — без хеша и соли
  function publicStaff(s) {
    if (!s) return null;
    const { pinHash, pinSalt, ...rest } = s;
    return rest;
  }

  // ---------------------------------------------------------------------
  // IndexedDB helpers
  // ---------------------------------------------------------------------
  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(NS, 3);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('orders')) db.createObjectStore('orders', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
        // Журнал событий: приняли / выдали / запросы на изменение / правки актов
        if (!db.objectStoreNames.contains('events')) db.createObjectStore('events', { keyPath: 'id' });
        // Записи модулей «Команда»: график, табель, задачи, посты, зарплата, профили (поле kind)
        if (!db.objectStoreNames.contains('records')) {
          const st = db.createObjectStore('records', { keyPath: 'id' });
          st.createIndex('kind', 'kind');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idb(db, storeName, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let result;
      const r = fn(store);
      if (r && 'onsuccess' in r) r.onsuccess = () => (result = r.result);
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
  }

  // ---------------------------------------------------------------------
  // LocalStore — данные на этом устройстве
  // ---------------------------------------------------------------------
  const LocalStore = {
    mode: 'local',
    db: null,

    async init() {
      this.db = await openDb();
      // Просим браузер не удалять данные при нехватке места
      if (navigator.storage && navigator.storage.persist) {
        try { await navigator.storage.persist(); } catch (e) {}
      }
    },

    async _kvGet(key, fallback = null) {
      const row = await idb(this.db, 'kv', 'readonly', (s) => s.get(key));
      return row ? row.value : fallback;
    },
    async _kvSet(key, value) {
      await idb(this.db, 'kv', 'readwrite', (s) => s.put({ key, value }));
    },
    async _rawStaff() {
      return (await this._kvGet('staff', [])) || [];
    },

    // ----- Сотрудники и вход -----
    async listStaff() {
      return (await this._rawStaff()).map(publicStaff);
    },

    async isPinTaken(pin, exceptId = null) {
      for (const s of await this._rawStaff()) {
        if (s.id === exceptId || !s.pinHash) continue;
        if ((await hashPin(pin, s.pinSalt)) === s.pinHash) return s;
      }
      return null;
    },

    // member: {id?, name, position, role, active, mustChangePin}; newPin — строка или null (не менять)
    async saveStaffMember(member, newPin = null) {
      const list = await this._rawStaff();
      if (newPin) {
        const taken = await this.isPinTaken(newPin, member.id || null);
        if (taken) {
          const err = new Error('PIN_TAKEN');
          err.ownerName = taken.name;
          throw err;
        }
      }
      let row = member.id ? list.find((s) => s.id === member.id) : null;
      if (!row) {
        row = { id: member.id || randomId('stf_'), createdAt: new Date().toISOString() };
        list.push(row);
      }
      Object.assign(row, {
        name: member.name,
        position: member.position,
        role: member.role,
        active: member.active !== false,
        mustChangePin: Boolean(member.mustChangePin),
        updatedAt: new Date().toISOString(),
      });
      if (newPin) {
        row.pinSalt = randomId();
        row.pinHash = await hashPin(newPin, row.pinSalt);
      }
      await this._kvSet('staff', list);
      return publicStaff(row);
    },

    async deleteStaffMember(id) {
      const list = (await this._rawStaff()).filter((s) => s.id !== id);
      await this._kvSet('staff', list);
    },

    async login(pin) {
      const found = await this.isPinTaken(pin, null);
      if (!found || !found.active) return null;
      localStorage.setItem(SESSION_KEY, found.id);
      return publicStaff(found);
    },

    async restoreSession() {
      const id = localStorage.getItem(SESSION_KEY);
      if (!id) return null;
      const s = (await this._rawStaff()).find((x) => x.id === id && x.active);
      if (!s) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return publicStaff(s);
    },

    async logout() {
      localStorage.removeItem(SESSION_KEY);
    },

    // ----- Акты (заказы) -----
    async listOrders() {
      const rows = (await idb(this.db, 'orders', 'readonly', (s) => s.getAll())) || [];
      return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    },

    // Новый акт: присваиваем сквозной номер ГД-000001
    async createOrder(order) {
      const seq = Number(await this._kvGet('actSeq', 0)) + 1;
      await this._kvSet('actSeq', seq);
      order.number = (cfg.actNumberPrefix || '') + String(seq).padStart(6, '0');
      order.updatedAt = new Date().toISOString();
      await idb(this.db, 'orders', 'readwrite', (s) => s.put(order));
      return order;
    },

    async updateOrder(order) {
      order.updatedAt = new Date().toISOString();
      await idb(this.db, 'orders', 'readwrite', (s) => s.put(order));
      return order;
    },

    // ----- Журнал событий (лента для директора / админа) -----
    // event: {type, orderId, orderNumber, plate, carModel, byId, byName, text}
    async addEvent(event) {
      const row = { id: randomId('evt_'), at: new Date().toISOString(), readBy: [], ...event };
      await idb(this.db, 'events', 'readwrite', (s) => s.put(row));
      return row;
    },

    async listEvents(limit = 300) {
      const rows = (await idb(this.db, 'events', 'readonly', (s) => s.getAll())) || [];
      return rows.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, limit);
    },

    async markEventsRead(userId, ids) {
      const wanted = new Set(ids);
      const rows = (await idb(this.db, 'events', 'readonly', (s) => s.getAll())) || [];
      const changed = rows.filter((e) => wanted.has(e.id) && !(e.readBy || []).includes(userId));
      for (const e of changed) {
        e.readBy = [...(e.readBy || []), userId];
        await idb(this.db, 'events', 'readwrite', (s) => s.put(e));
      }
    },

    // ----- Записи модулей «Команда» -----
    // id уникален в пределах вида записи; в базе хранится как «вид:id»
    async listRecords(kind) {
      const rows = await idb(this.db, 'records', 'readonly', (s) => s.index('kind').getAll(kind));
      return (rows || []).map((r) => r.data);
    },
    async saveRecord(kind, rec) {
      const data = { ...rec, id: rec.id || randomId(kind.slice(0, 3) + '_'), updatedAt: new Date().toISOString() };
      await idb(this.db, 'records', 'readwrite', (s) => s.put({ id: `${kind}:${data.id}`, kind, data }));
      return data;
    },
    async deleteRecord(kind, id) {
      await idb(this.db, 'records', 'readwrite', (s) => s.delete(`${kind}:${id}`));
    },
    async getSetting(key, fallback = null) {
      return this._kvGet('setting:' + key, fallback);
    },
    async setSetting(key, value) {
      await this._kvSet('setting:' + key, value);
      return value;
    },
    async _allRecords() {
      return (await idb(this.db, 'records', 'readonly', (s) => s.getAll())) || [];
    },
    async _allSettings() {
      const rows = (await idb(this.db, 'kv', 'readonly', (s) => s.getAll())) || [];
      return Object.fromEntries(rows.filter((r) => r.key.startsWith('setting:')).map((r) => [r.key.slice(8), r.value]));
    },

    // ----- Резервная копия / перенос на сервер -----
    async exportAll() {
      return {
        format: 'glavnaya-detal-backup',
        version: 3,
        records: (await this._allRecords()).map((r) => ({ kind: r.kind, data: r.data })),
        settings: await this._allSettings(),
        exportedAt: new Date().toISOString(),
        actSeq: Number(await this._kvGet('actSeq', 0)),
        staff: await this._rawStaff(),
        orders: await this.listOrders(),
        events: await this.listEvents(100000),
      };
    },

    // Слияние: акты и сотрудники с тем же id перезаписываются, остальные добавляются
    async importAll(data) {
      if (!data || data.format !== 'glavnaya-detal-backup') throw new Error('BAD_FORMAT');
      const staff = await this._rawStaff();
      (data.staff || []).forEach((s) => {
        const i = staff.findIndex((x) => x.id === s.id);
        if (i > -1) staff[i] = s;
        else staff.push(s);
      });
      await this._kvSet('staff', staff);
      const seq = Math.max(Number(await this._kvGet('actSeq', 0)), Number(data.actSeq || 0));
      await this._kvSet('actSeq', seq);
      for (const o of data.orders || []) {
        await idb(this.db, 'orders', 'readwrite', (s) => s.put(o));
      }
      for (const e of data.events || []) {
        await idb(this.db, 'events', 'readwrite', (s) => s.put(e));
      }
      for (const r of data.records || []) {
        if (r && r.kind && r.data && r.data.id) await this.saveRecord(r.kind, r.data);
      }
      for (const [k, v] of Object.entries(data.settings || {})) await this.setSetting(k, v);
      return { staff: (data.staff || []).length, orders: (data.orders || []).length };
    },

    // Полная очистка базы на устройстве (используется для сброса демо-данных)
    async clearAll() {
      for (const name of ['orders', 'kv', 'events', 'records']) {
        await idb(this.db, name, 'readwrite', (s) => s.clear());
      }
      localStorage.removeItem(SESSION_KEY);
    },

    async storageInfo() {
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
        return { usage: est.usage || 0, quota: est.quota || 0, persisted };
      }
      return null;
    },

    // Импорт сотрудников из старой версии (PIN открытым текстом) — один раз
    async _importLegacyStaff(legacyList, mustChangePin = true) {
      const list = await this._rawStaff();
      for (const s of legacyList) {
        if (list.some((x) => x.id === s.id)) continue;
        const salt = randomId();
        list.push({
          id: s.id,
          name: s.name,
          position: s.position,
          role: s.role,
          active: s.active !== false,
          // PIN старой версии были видны всем на экране входа — требуем смену
          mustChangePin,
          pinSalt: salt,
          pinHash: await hashPin(String(s.pin), salt),
          createdAt: new Date().toISOString(),
        });
      }
      await this._kvSet('staff', list);
    },
  };

  // ---------------------------------------------------------------------
  // ApiStore — данные на сервере (контракт: docs/API.md)
  // ---------------------------------------------------------------------
  const ApiStore = {
    mode: 'api',
    base: (cfg.apiBase || '/api').replace(/\/$/, ''),

    async _req(method, path, body) {
      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(this.base + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        throw new Error('UNAUTHORIZED');
      }
      const data = res.status === 204 ? null : await res.json().catch(() => null);
      if (!res.ok) {
        const err = new Error((data && data.error) || `HTTP_${res.status}`);
        if (data && data.ownerName) err.ownerName = data.ownerName;
        throw err;
      }
      return data;
    },

    async init() {},
    async listStaff() { return this._req('GET', '/staff'); },
    async isPinTaken() { return null; }, // проверяет сервер при сохранении
    async saveStaffMember(member, newPin = null) {
      return member.id
        ? this._req('PUT', `/staff/${encodeURIComponent(member.id)}`, { ...member, newPin })
        : this._req('POST', '/staff', { ...member, newPin });
    },
    async deleteStaffMember(id) { return this._req('DELETE', `/staff/${encodeURIComponent(id)}`); },
    async login(pin) {
      try {
        const r = await this._req('POST', '/auth/login', { pin });
        localStorage.setItem(TOKEN_KEY, r.token);
        return r.user;
      } catch (e) {
        if (e.message === 'INVALID_PIN' || e.message === 'UNAUTHORIZED') return null;
        throw e;
      }
    },
    async restoreSession() {
      if (!localStorage.getItem(TOKEN_KEY)) return null;
      try { return await this._req('GET', '/auth/me'); } catch (e) { return null; }
    },
    async logout() {
      try { await this._req('POST', '/auth/logout'); } catch (e) {}
      localStorage.removeItem(TOKEN_KEY);
    },
    async listOrders() { return this._req('GET', '/orders'); },
    async createOrder(order) { return this._req('POST', '/orders', order); },
    async updateOrder(order) { return this._req('PUT', `/orders/${encodeURIComponent(order.id)}`, order); },
    async addEvent(event) { return this._req('POST', '/events', event); },
    async listEvents(limit = 300) { return this._req('GET', `/events?limit=${limit}`); },
    async markEventsRead(userId, ids) { return this._req('POST', '/events/read', { ids }); },
    async exportAll() { return this._req('GET', '/export'); },
    async importAll(data) { return this._req('POST', '/import', data); },
    async listRecords(kind) { return this._req('GET', `/records/${encodeURIComponent(kind)}`); },
    async saveRecord(kind, rec) {
      return rec.id
        ? this._req('PUT', `/records/${encodeURIComponent(kind)}/${encodeURIComponent(rec.id)}`, rec)
        : this._req('POST', `/records/${encodeURIComponent(kind)}`, rec);
    },
    async deleteRecord(kind, id) { return this._req('DELETE', `/records/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`); },
    async getSetting(key, fallback = null) {
      try { const r = await this._req('GET', `/settings/${encodeURIComponent(key)}`); return r == null ? fallback : r.value; } catch (e) { return fallback; }
    },
    async setSetting(key, value) { await this._req('PUT', `/settings/${encodeURIComponent(key)}`, { value }); return value; },
    async storageInfo() { return null; },
    async clearAll() { throw new Error('NOT_SUPPORTED'); },
  };

  window.Store = cfg.storageMode === 'api' ? ApiStore : LocalStore;
  window.StoreUtils = { randomId, sha256Hex };
})();
