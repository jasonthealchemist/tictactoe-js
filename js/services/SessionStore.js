import { CONFIG, ROLE } from '../config.js';

const RECORD_PREFIX = `${CONFIG.STORAGE_KEY}.`;

export class SessionStore {

  constructor(local = window.localStorage, tab = window.sessionStorage) {
    this.local = local;
    this.tab = tab;
  }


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
    }
  }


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
    }
  }

  remove(id) {
    try {
      this.local.removeItem(RECORD_PREFIX + id);
    } catch {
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
    }

    return ids;
  }


  maxAge(snapshot) {
    return snapshot.role === ROLE.SPECTATOR
      ? CONFIG.SESSION_MAX_AGE_MS
      : CONFIG.RECONNECT_MS;
  }

  save(snapshot) {
    const now = Date.now();

    this.writeRecord(snapshot.id, { savedAt: now, lastSeen: now, snapshot });
    this.tabId = snapshot.id;
  }

  touch() {
    const id = this.tabId;
    const record = id && this.readRecord(id);

    if (record) {
      record.lastSeen = Date.now();
      delete record.closed;
      this.writeRecord(id, record);
    }
  }

  markClosed() {
    const id = this.tabId;
    const record = id && this.readRecord(id);

    if (record) {
      record.lastSeen = Date.now();
      record.closed = true;
      this.writeRecord(id, record);
    }
  }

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

  adopt(id) {
    const record = this.readRecord(id);

    if (!record) {
      return null;
    }

    this.tabId = id;
    return record.snapshot;
  }

  clear() {
    const id = this.tabId;

    if (id) {
      this.remove(id);
    }

    this.tabId = null;
  }

    async claimTab() {
    if (typeof BroadcastChannel === 'undefined') {
      return;
    }

    let token = null;

    try {
      token = this.tab.getItem(CONFIG.TAB_TOKEN_KEY);
    } catch {
    }

    this.channel = new BroadcastChannel(CONFIG.TAB_CHANNEL);
    window.addEventListener('pagehide', () => this.channel.close());

    if (token && await this.isTokenInUse(token)) {
      try {
        this.tab.clear();
      } catch {
      }
      token = null;
    }

    token = token || crypto.randomUUID();
    this.token = token;

    try {
      this.tab.setItem(CONFIG.TAB_TOKEN_KEY, token);
    } catch {
    }

    this.channel.onmessage = event => {
      if (event.data?.type === 'ask' && event.data.token === this.token) {
        this.channel.postMessage({ type: 'taken', token: event.data.token });
      }
    };
  }

  isTokenInUse(token) {
    return new Promise(resolve => {
      const timer = setTimeout(() => resolve(false), CONFIG.TAB_CHECK_MS);

      this.channel.onmessage = event => {
        if (event.data?.type === 'taken' && event.data.token === token) {
          clearTimeout(timer);
          resolve(true);
        }
      };

      this.channel.postMessage({ type: 'ask', token });
    });
  }

}