import { Component } from './Component.js';
import { CELLS, CONFIG, SERVER } from '../config.js';

export class Board extends Component {

  initializeElements() {
    this.container = document.createElement('div');
    this.boardFrame = document.createElement('div');
    this.grid = document.createElement('div');
    this.cells = Array.from({ length: CELLS }, () => document.createElement('button'));

    this.sprites = this.options.sprites;
    this.clickHandler = () => {};
  }

  setAttributes() {
    this.container.className = 'frame';
    this.boardFrame.className = 'board-frame';

    this.grid.id = 'board';
    this.grid.className = 'board';
    this.grid.setAttribute('role', 'grid');
    this.grid.setAttribute('aria-label', 'Tic-tac-toe board');
    this.grid.style.setProperty('--size', CONFIG.SIZE);

    this.cells.forEach((cell, index) => this.setCellAttributes(cell, index));
  }

  setCellAttributes(cell, index) {
    const isLastColumn = (index + 1) % CONFIG.SIZE === 0;
    const isLastRow = index >= CELLS - CONFIG.SIZE;

    cell.type = 'button';
    cell.className = `cell${isLastColumn ? ' last-col' : ''}${isLastRow ? ' last-row' : ''}`;
    cell.setAttribute('aria-label', `Square ${index + 1}`);
    cell.addEventListener('click', () => this.clickHandler(index));
  }

  appendElements() {
    this.container.append(this.boardFrame);
    this.boardFrame.append(this.grid);

    this.cells.forEach(cell => {
      this.grid.append(cell);
      this.appendGhosts(cell);
    });
  }

  appendGhosts(cell) {
    [SERVER.FIRST, SERVER.SECOND].forEach(mark => {
      cell.append(this.sprites.create(mark, `ghost ${mark}`));
    });
  }

  // ---------- Events ----------

  onCellClick(handler) {
    this.clickHandler = handler;
  }


  placeMark(index, mark) {
    this.cells[index].classList.add('taken');
    this.cells[index].append(this.sprites.create(mark, 'mark'));
  }

  clear() {
    this.cells.forEach(cell => {
      cell.classList.remove('taken', 'win');
      cell.querySelectorAll('.mark').forEach(mark => mark.remove());
    });

    this.lock(false);
    this.setTurn('');
  }

  highlight(line) {
    line.forEach(index => this.cells[index].classList.add('win'));
  }

  setTurn(mark) {
    this.grid.dataset.turn = mark;
  }

  lock(locked) {
    this.grid.classList.toggle('locked', locked);
  }

}
