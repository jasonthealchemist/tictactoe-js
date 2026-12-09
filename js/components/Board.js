'use strict';
/* Board – the 3 x 3 grid with its decorative frame. options: { sprites } (a PixelSprites instance) */
class Board extends Component {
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
    this.cells.forEach((cell, index) => {
      const isLastColumn = (index + 1) % CONFIG.SIZE === 0, isLastRow = index >= CELLS - CONFIG.SIZE;
      cell.type = 'button';
      cell.className = `cell${isLastColumn ? ' last-col' : ''}${isLastRow ? ' last-row' : ''}`;
      cell.setAttribute('aria-label', `Square ${index + 1}`);
      cell.addEventListener('click', () => this.clickHandler(index));
    });
  }
  appendElements() {
    this.container.append(this.boardFrame);
    this.boardFrame.append(this.grid);
    this.cells.forEach(cell => {
      this.grid.append(cell);
      [SERVER.FIRST, SERVER.SECOND].forEach(mark => cell.append(this.sprites.create(mark, `ghost ${mark}`)));   // faint preview shown on hover
    });
  }
  onCellClick(handler) { this.clickHandler = handler; }
  placeMark(index, mark) {
    this.cells[index].classList.add('taken');
    this.cells[index].append(this.sprites.create(mark, 'mark'));
  }
  clear() {
    this.cells.forEach(cell => { cell.classList.remove('taken', 'win'); cell.querySelectorAll('.mark').forEach(mark => mark.remove()); });
    this.lock(false);
    this.setTurn('');
  }
  highlight(line) { line.forEach(index => this.cells[index].classList.add('win')); }
  setTurn(mark) { this.grid.dataset.turn = mark; }            // decides which sprite the hover preview shows
  lock(locked) { this.grid.classList.toggle('locked', locked); }
}
