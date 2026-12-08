'use strict';
/* config.js – every constant lives here (server address, polling speed, board size, server messages) */

/* ---------- 1. CONFIG ---------- */
const CONFIG = { BASE_URL: 'http://localhost:8080/tictactoe/tictactoeserver', POLL_MS: 800, ROOM_CODE_LENGTH: 8, SIZE: 3, END_DELAY_MS: 900, TOAST_MS: 1800 };
const ENDPOINT = { CREATE: 'createGame', CHECK: 'check', MOVE: 'move', BOARD: 'board', RESET: 'reset' };
const SERVER = { FIRST: 'X', SECOND: 'O', TRUE: 'true', FULL: '[GAME ALREADY STARTED]', TAKEN: '[TAKEN]', CELL_SEPARATOR: ':' };
const CELLS = CONFIG.SIZE * CONFIG.SIZE;

