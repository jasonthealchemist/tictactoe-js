import { CELLS, CONFIG, ENDPOINT, SERVER } from '../config.js';

export class ApiClient {

  constructor(baseUrl = CONFIG.BASE_URL) {
    this.baseUrl = baseUrl;
  }

  async call(endpoint, params) {
    const query = new URLSearchParams(params);
    const url = `${this.baseUrl}/${endpoint}?${query}`;

    const response = await fetch(url, { cache: 'no-store' });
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

}
