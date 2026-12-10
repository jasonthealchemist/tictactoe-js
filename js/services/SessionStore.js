/* ==========================================================
   SessionStore – saves games in the browser so they survive
   a reload AND a closed tab.

   - Every game is its own localStorage record (it outlives the tab).
   - sessionStorage remembers which record THIS tab owns, so a reload
     brings back the right game even when two windows share a browser.
   - After the tab was closed, the saved game is offered on the landing
     screen (listResumable) until the reconnect time runs out.
   ========================================================== */

import { CONFIG, ROLE } from '../config.js';

const RECORD_PREFIX = `${CONFIG.STORAGE_KEY}.`;

export class SessionStore {

  constructor(local = window.localStorage, tab = window.sessionStorage) {
    this.local = local;
    this.tab = tab;
  }

  // ---------- Tab ownership ----------

  get tabId() {
    try {
      return this.tab.getItem(CONFIG.TAB_KEY);
    } catch {
      return null;
    }
  }

  set tabId(id) {
    try {
      if (id) {
        this.tab.setItem(CONFIG.TAB_KEY, id);
      } else {
        this.tab.removeItem(CONFIG.TAB_KEY);
      }
    } catch {
      // Without sessionStorage a reload cannot find its game, but the landing offer still works.
    }
  }

  // ---------- Records ----------

  readRecord(id) {
    try {
      const record = JSON.parse(this.local.getItem(RECORD_PREFIX + id));
      const valid = record && record.snapshot && Array.isArray(record.snapshot.keys);

      return valid ? record : null;
    } catch {
      return null;
    }
  }

  writeRecord(id, record) {
    try {
      this.local.setItem(RECORD_PREFIX + id, JSON.stringify(record));
    } catch {
      // Storage is unavailable or full: the game still works, it just cannot be restored.
    }
  }

  remove(id) {
    try {
      this.local.removeItem(RECORD_PREFIX + id);
    } catch {
      // Nothing to remove.
    }
  }

  allIds() {
    const ids = [];

    try {
      for (let index = 0; index < this.local.length; index++) {
        const name = this.local.key(index);

        if (name && name.startsWith(RECORD_PREFIX)) {
          ids.push(name.slice(RECORD_PREFIX.length));
        }
      }
    } catch {
      // Storage is unavailable.
    }

    return ids;
  }

  /** Players must come back within the reconnect time, spectators may take longer. */
  maxAge(snapshot) {
    return snapshot.role === ROLE.SPECTATOR
      ? CONFIG.SESSION_MAX_AGE_MS
      : CONFIG.RECONNECT_MS;
  }

  // ---------- Saving ----------

  /** Saves the game and marks this tab as its owner. */
  save(snapshot) {
    const now = Date.now();

    this.writeRecord(snapshot.id, { savedAt: now, lastSeen: now, snapshot });
    this.tabId = snapshot.id;
  }

  /** "I am still here": lastSeen is also the moment the tab went away. */
  touch() {
    const id = this.tabId;
    const record = id && this.readRecord(id);

    if (record) {
      record.lastSeen = Date.now();
      delete record.closed;
      this.writeRecord(id, record);
    }
  }

  /** The page is closing: the game can be offered for reconnecting right away. */
  markClosed() {
    const id = this.tabId;
    const record = id && this.readRecord(id);

    if (record) {
      record.lastSeen = Date.now();
      record.closed = true;
      this.writeRecord(id, record);
    }
  }

  // ---------- Restoring ----------

  /** The game this tab owns (after a reload), or null. */
  loadForTab() {
    const id = this.tabId;

    if (!id) {
      return null;
    }

    const record = this.readRecord(id);
    const isTooOld = record && Date.now() - record.lastSeen > CONFIG.SESSION_MAX_AGE_MS;

    if (!record || isTooOld) {
      this.remove(id);
      this.tabId = null;
      return null;
    }

    return record.snapshot;
  }

  /** Games whose tab is gone and that can still be rejoined. */
  listResumable() {
    const now = Date.now();
    const found = [];

    this.allIds().forEach(id => {
      const record = this.readRecord(id);

      if (!record) {
        this.remove(id);
        return;
      }

      const age = now - record.lastSeen;

      if (age > Math.max(CONFIG.SESSION_MAX_AGE_MS, CONFIG.RECONNECT_MS)) {
        this.remove(id);
        return;
      }

      const isOpenElsewhere = !record.closed && age < CONFIG.LIVE_MS;
      const isExpired = age > this.maxAge(record.snapshot);

      if (id !== this.tabId && !isOpenElsewhere && !isExpired) {
        found.push(record.snapshot);
      }
    });

    return found;
  }

  findByCode(code) {
    return this.listResumable().find(saved =>
      saved.baseKey === code && saved.role === ROLE.PLAYER
    ) || null;
  }

  /** This tab takes over a saved game. */
  adopt(id) {
    const record = this.readRecord(id);

    if (!record) {
      return null;
    }

    this.tabId = id;
    return record.snapshot;
  }

  /** Forget this tab's game (quit, game ended). */
  clear() {
    const id = this.tabId;

    if (id) {
      this.remove(id);
    }

    this.tabId = null;
  }

}
