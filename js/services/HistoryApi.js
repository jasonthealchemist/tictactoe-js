import { CONFIG } from '../config.js';

const pad = value => String(value).padStart(2, '0');

export const formatDateSave = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
  `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

export class HistoryApi {

  constructor(baseUrl = CONFIG.WS_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  playerName() {
    return sessionStorage.getItem(CONFIG.NAME_KEY) || '';
  }

  setPlayerName(name) {
    const clean = String(name || '').replace(/[,\r\n]/g, '').trim().slice(0, 50);

    if (clean) {
      sessionStorage.setItem(CONFIG.NAME_KEY, clean);
    } else {
      sessionStorage.removeItem(CONFIG.NAME_KEY);
    }

    return clean;
  }

  playerId() {
    let id = sessionStorage.getItem(CONFIG.PLAYER_KEY);

    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(CONFIG.PLAYER_KEY, id);
    }

    return id;
  }

  async request(path, options = {}) {
    const { headers, ...rest } = options;
    let response;

    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        headers: { Accept: 'application/json', ...headers },
        ...rest
      });
    } catch {
      throw new Error('Cannot reach the server');
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(data?.msg || 'The server ran into an unexpected exception.');
    }

    return data;
  }

  recordRoom(gameid, room) {
    let rooms = {};

    try {
      rooms = JSON.parse(localStorage.getItem(CONFIG.ROOMS_KEY) || '{}');
    } catch {
      rooms = {};
    }

    if (gameid && room) {
      rooms[gameid] = room;
      localStorage.setItem(CONFIG.ROOMS_KEY, JSON.stringify(rooms));
    }
  }

  roomFor(gameid) {
    try {
      const rooms = JSON.parse(localStorage.getItem(CONFIG.ROOMS_KEY) || '{}');
      return rooms[gameid] || '';
    } catch {
      return '';
    }
  }

  saveMove(move) {
    const name = this.playerName() || `Player ${move.symbol}`;
    this.registerPlayer(move.playerid, name).catch(() => {});
    const body = {
      gameid: move.gameid,
      playerid: move.playerid,
      symbol: move.symbol,
      location: move.location,
      datesave: move.datesave
    };
    return this.request('/games/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async registerPlayer(playerid = this.playerId(), name = this.playerName()) {
    if (!name.trim()) return;
    await this.request('/players/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerid, name: name.trim() })
    });
  }

  async getPlayers() {
    return this.request('/players');
  }

  async getAllGames() {
    const data = await this.request('/games');
    return data.list || [];
  }

  async getPlayerGames(playerid = this.playerId()) {
    const data = await this.request(`/players/${playerid}/games`);

    return data.list || [];
  }

  async getGame(gameid) {
    const data = await this.request(`/games/${gameid}`);
    const moves = data.list || [];

    return moves.sort((a, b) => a.datesave.localeCompare(b.datesave));
  }

}
