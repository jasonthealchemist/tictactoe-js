'use strict';
/* ApiClient – the only class that talks to the servlets */
class ApiClient {
  constructor(baseUrl = CONFIG.BASE_URL) { this.baseUrl = baseUrl; }
  async call(endpoint, params) {
    const response = await fetch(`${this.baseUrl}/${endpoint}?${new URLSearchParams(params)}`, { cache: 'no-store' });
    return (await response.text()).trim();
  }
  static parseBoard(text) {                       // "X:::O::::" -> ['X','','','O',...]; messages like "[...]" mean "no board"
    if (!text || text.startsWith('[')) return null;
    const cells = text.split(SERVER.CELL_SEPARATOR).slice(0, CELLS);
    return cells.length === CELLS ? cells : null;
  }
  createGame(key) { return this.call(ENDPOINT.CREATE, { key }); }                       // 'X' = you made it, 'O' = you joined, or a "[...]" message
  async isStarted(key) { return (await this.call(ENDPOINT.CHECK, { key })) === SERVER.TRUE; }
  async getBoard(key) { return ApiClient.parseBoard(await this.call(ENDPOINT.BOARD, { key })); }   // null when the game is missing or not started
  async move(key, tile, row, column) { return ApiClient.parseBoard(await this.call(ENDPOINT.MOVE, { key, tile, y: row, x: column })); }
  reset(key) { return this.call(ENDPOINT.RESET, { key }); }                              // removes the game
}
