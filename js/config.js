'use strict';
/* config.js – every constant lives here: server address, timings, board size, sprite shapes, texts */
const CONFIG = { BASE_URL: 'http://localhost:8080/TicTacToeServer/tictactoeserver', POLL_MS: 800, ROOM_CODE_LENGTH: 8, SIZE: 3, END_DELAY_MS: 900, STAMP_MS: 450, TOAST_MS: 1800 };
const CELLS = CONFIG.SIZE * CONFIG.SIZE;
const ENDPOINT = { CREATE: 'createGame', CHECK: 'check', MOVE: 'move', BOARD: 'board', RESET: 'reset' };
const SERVER = { FIRST: 'X', SECOND: 'O', TRUE: 'true', FULL: '[GAME ALREADY STARTED]', TAKEN: '[TAKEN]', CELL_SEPARATOR: ':' };
const PHASE = { IDLE: 'idle', LOBBY: 'lobby', PLAYING: 'playing', OVER: 'over', REMATCH: 'rematch' };
const ROLE = { PLAYER: 'player', SPECTATOR: 'spectator' };
const SVG_NS = 'http://www.w3.org/2000/svg';
const SPRITE = { pixels: 16, xReach: 1.2, xMargin: 1, oOuter: 6.9, oInner: 3.7 };
const NEIGHBOURS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const PALETTE = {
  [SERVER.FIRST]:  { fill: '#ff3b30', hi: '#ff8a7a', lo: '#b3201a', line: '#3a0d0d' },
  [SERVER.SECOND]: { fill: '#2f8cf0', hi: '#7cc4ff', lo: '#1a5fb0', line: '#0b2a55' }
};
/* How to play: each line is a list of [text, isBold] pieces */
const HOW_TO_PLAY = [
  [['Press '], ['CREATE ROOM', true], [' and share the code, or type a friend’s code and press '], ['JOIN', true], ['.']],
  [['The game starts when two players are in. Player 1 is '], ['X', true], [', Player 2 is '], ['O', true], ['.']],
  [['Take turns tapping a square. '], ['Three in a row', true], [' wins!']],
  [['Press '], ['WATCH', true], [' with a code to spectate.']]
];
