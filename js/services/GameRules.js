import { CELLS, CONFIG, SERVER } from '../config.js';

export class GameRules {

  constructor() {
    this.winLines = this.buildWinLines();
  }

  buildWinLines() {
    const size = CONFIG.SIZE;
    const indexes = [...Array(size).keys()];
    const lines = [];

    indexes.forEach(a => {
      lines.push(indexes.map(b => a * size + b));   
      lines.push(indexes.map(b => b * size + a));   
    });

    lines.push(indexes.map(b => b * size + b));                 
    lines.push(indexes.map(b => b * size + (size - 1 - b)));    

    return lines;
  }

  emptyBoard() {
    return Array(CELLS).fill('');
  }

  countMark(board, mark) {
    return board.filter(cell => cell === mark).length;
  }

  nextMark(board) {
    const firstCount = this.countMark(board, SERVER.FIRST);
    const secondCount = this.countMark(board, SERVER.SECOND);

    return firstCount <= secondCount ? SERVER.FIRST : SERVER.SECOND;
  }

  evaluate(board) {
    for (const mark of [SERVER.FIRST, SERVER.SECOND]) {
      const line = this.winLines.find(candidate =>
        candidate.every(index => board[index] === mark)
      );

      if (line) {
        return { winner: mark, line };
      }
    }

    if (board.every(Boolean)) {
      return { winner: null, line: null };
    }

    return null;
  }

}