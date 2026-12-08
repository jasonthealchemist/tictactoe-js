'use strict';
/* rules.js – pure game rules: turn, win lines, win/draw */

/* ---------- 3. RULES (the server does not check turns or wins, so we do) ---------- */
const WIN_LINES = buildWinLines();
function buildWinLines() {
  const idx = [...Array(CONFIG.SIZE).keys()], S = CONFIG.SIZE, lines = [];
  idx.forEach(a => { lines.push(idx.map(b => a * S + b)); lines.push(idx.map(b => b * S + a)); });
  lines.push(idx.map(b => b * S + b)); lines.push(idx.map(b => b * S + (S - 1 - b)));
  return lines;
}
const emptyBoard = () => Array(CELLS).fill('');
const countMark = (board, mark) => board.filter(c => c === mark).length;
const nextMark = board => (countMark(board, SERVER.FIRST) <= countMark(board, SERVER.SECOND) ? SERVER.FIRST : SERVER.SECOND);
function evaluate(board) {                        // -> null (keep playing) | {winner, line} | {winner:null} for a draw
  for (const mark of [SERVER.FIRST, SERVER.SECOND]) {
    const line = WIN_LINES.find(l => l.every(i => board[i] === mark));
    if (line) return { winner: mark, line };
  }
  return board.every(Boolean) ? { winner: null, line: null } : null;
}

