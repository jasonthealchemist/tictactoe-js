'use strict';
/* api.js – the only file that talks to the servlets */

/* ---------- 2. API ---------- */
async function callServer(endpoint, params) {
  const response = await fetch(`${CONFIG.BASE_URL}/${endpoint}?${new URLSearchParams(params)}`, { cache: 'no-store' });
  return (await response.text()).trim();
}
function parseBoard(text) {                       // "X:::O:::::" -> ['X','','','O',...]; messages like "[...]" mean "no board"
  if (!text || text.startsWith('[')) return null;
  const cells = text.split(SERVER.CELL_SEPARATOR).slice(0, CELLS);
  return cells.length === CELLS ? cells : null;
}
const api = {
  createGame: key => callServer(ENDPOINT.CREATE, { key }),                       // 'X' = you made it, 'O' = you joined, or a "[...]" message
  isStarted: async key => (await callServer(ENDPOINT.CHECK, { key })) === SERVER.TRUE,
  getBoard: async key => parseBoard(await callServer(ENDPOINT.BOARD, { key })),   // null when the game is missing or not started
  move: async (key, tile, row, col) => parseBoard(await callServer(ENDPOINT.MOVE, { key, tile, y: row, x: col })),
  reset: key => callServer(ENDPOINT.RESET, { key })                               // removes the game
};

