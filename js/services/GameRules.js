'use strict';
/* GameRules – the server does not check turns or wins, so the browser does (pure functions, no DOM) */
class GameRules {
  constructor() { this.winLines = this.buildWinLines(); }
  buildWinLines() {
    const size = CONFIG.SIZE, indexes = [...Array(size).keys()], lines = [];
    indexes.forEach(a => { lines.push(indexes.map(b => a * size + b)); lines.push(indexes.map(b => b * size + a)); });
    lines.push(indexes.map(b => b * size + b));
    lines.push(indexes.map(b => b * size + (size - 1 - b)));
    return lines;
  }
  emptyBoard() { return Array(CELLS).fill(''); }
  countMark(board, mark) { return board.filter(cell => cell === mark).length; }
  nextMark(board) {                                // X moves when both marks have been played the same number of times
    return this.countMark(board, SERVER.FIRST) <= this.countMark(board, SERVER.SECOND) ? SERVER.FIRST : SERVER.SECOND;
  }
  evaluate(board) {                                // null (keep playing) | { winner, line } | { winner: null } for a draw
    for (const mark of [SERVER.FIRST, SERVER.SECOND]) {
      const line = this.winLines.find(candidate => candidate.every(index => board[index] === mark));
      if (line) return { winner: mark, line };
    }
    return board.every(Boolean) ? { winner: null, line: null } : null;
  }
}
