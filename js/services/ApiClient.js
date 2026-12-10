import { CELLS, CONFIG, ENDPOINT, SERVER } from '../config.js';

export class ApiClient {

  constructor(baseUrl = CONFIG.BASE_URL) {
    this.baseUrl = baseUrl;
  }

  buildUrl(endpoint, params) {
    return `${this.baseUrl}/${endpoint}?${new URLSearchParams(params)}`;
  }

  async call(endpoint, params) {
    const response = await fetch(this.buildUrl(endpoint, params), { cache: 'no-store' });
    const text = await response.text();

    return text.trim();
  }

  static parseBoard(text) {
    if (!text || text.startsWith('[')) {
      return null;
    }

    const cells = text.split(SERVER.CELL_SEPARATOR).slice(0, CELLS);

    return cells.length === CELLS ? cells : null;
  }

  createGame(key) {
    return this.call(ENDPOINT.CREATE, { key });
  }

  async isStarted(key) {
    const answer = await this.call(ENDPOINT.CHECK, { key });

    return answer === SERVER.TRUE;
  }

  async getBoard(key) {
    const answer = await this.call(ENDPOINT.BOARD, { key });

    return ApiClient.parseBoard(answer);
  }

  /** The new board, or null when the square is taken. */
  async move(key, tile, row, column) {
    const answer = await this.call(ENDPOINT.MOVE, { key, tile, y: row, x: column });

    return ApiClient.parseBoard(answer);
  }

  reset(key) {
    return this.call(ENDPOINT.RESET, { key });
  }

  // ---------- Presence ----------
  // The server has no "who is online" feature, so a player who goes away
  // leaves a marker room behind: createGame twice makes a room with two
  // players, which is exactly what `check` reports as true.

  /** Fire-and-forget calls that still go out while the page is closing. */
  sendWhileLeaving(endpoint, params) {
    try {
      fetch(this.buildUrl(endpoint, params), { cache: 'no-store', keepalive: true })
        .catch(() => {});
    } catch {
      // The browser refused the request: nothing more can be done while leaving.
    }
  }

  raiseFlag(key) {
    this.sendWhileLeaving(ENDPOINT.CREATE, { key });
    this.sendWhileLeaving(ENDPOINT.CREATE, { key });
  }

  isFlagRaised(key) {
    return this.isStarted(key);
  }

  lowerFlag(key) {
    return this.reset(key);
  }

}
