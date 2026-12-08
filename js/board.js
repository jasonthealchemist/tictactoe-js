'use strict';
/* board.js – the retro pixel board: sprites, cells, marks */

/* ---------- 4. RETRO BOARD: pixel sprites are generated from simple shapes, then drawn with <svg><use> ---------- */
const SPRITE = { pixels: 16, xReach: 1.2, xMargin: 1, oOuter: 6.9, oInner: 3.7 };
const MS = { stamp: 450 };
const NEIGHBOURS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const PALETTE = {
  [SERVER.FIRST]:  { fill: '#ff3b30', hi: '#ff8a7a', lo: '#b3201a', line: '#3a0d0d' },
  [SERVER.SECOND]: { fill: '#2f8cf0', hi: '#7cc4ff', lo: '#1a5fb0', line: '#0b2a55' }
};
function isFill(mark, x, y) {                      // shape of the sprite: thick diagonals for X, a ring for O
  const last = SPRITE.pixels - 1, centre = last / 2;
  if (mark === SERVER.FIRST) {
    if (x < SPRITE.xMargin || y < SPRITE.xMargin || x > last - SPRITE.xMargin || y > last - SPRITE.xMargin) return false;
    return Math.abs(x - y) <= SPRITE.xReach || Math.abs(x + y - last) <= SPRITE.xReach;
  }
  const d = Math.hypot(x - centre, y - centre);
  return d <= SPRITE.oOuter && d >= SPRITE.oInner;
}
function buildSprites() {                          // fill -> dark outline -> light and shade
  [SERVER.FIRST, SERVER.SECOND].forEach(mark => {
    const p = PALETTE[mark], inside = (x, y) => isFill(mark, x, y);
    const symbol = svgEl('symbol', { id: `px-${mark}`, viewBox: `0 0 ${SPRITE.pixels} ${SPRITE.pixels}` }, $('symbols'));
    for (let y = 0; y < SPRITE.pixels; y++) for (let x = 0; x < SPRITE.pixels; x++) {
      let colour = null;
      if (inside(x, y)) colour = (!inside(x - 1, y) || !inside(x, y - 1)) ? p.hi : (!inside(x + 1, y) || !inside(x, y + 1)) ? p.lo : p.fill;
      else if (NEIGHBOURS.some(([dx, dy]) => inside(x + dx, y + dy))) colour = p.line;
      if (colour) svgEl('rect', { x, y, width: 1, height: 1, fill: colour }, symbol);
    }
  });
}
function spriteSvg(mark, cls) {
  const svg = svgEl('svg', { class: cls, viewBox: `0 0 ${SPRITE.pixels} ${SPRITE.pixels}`, 'aria-hidden': 'true' });
  svg.appendChild(svgEl('use', { href: `#px-${mark}` }));
  return svg;
}
const boardView = { cells: [], onCellClick: () => {} };   // named boardView so it is never hidden by a "board" parameter
function buildBoard() {
  buildSprites();
  const grid = $('board'), S = CONFIG.SIZE;
  grid.style.setProperty('--size', S);
  for (let i = 0; i < CELLS; i++) {
    const cell = document.createElement('button');
    cell.className = 'cell' + ((i + 1) % S === 0 ? ' last-col' : '') + (i >= S * (S - 1) ? ' last-row' : '');
    cell.setAttribute('aria-label', `Square ${i + 1}`);
    [SERVER.FIRST, SERVER.SECOND].forEach(mark => cell.appendChild(spriteSvg(mark, `ghost ${mark}`)));   // faint preview shown on hover
    cell.addEventListener('click', () => boardView.onCellClick(i));
    grid.appendChild(cell); boardView.cells.push(cell);
  }
}
boardView.placeMark = (i, mark) => { const cell = boardView.cells[i]; cell.classList.add('taken'); cell.appendChild(spriteSvg(mark, 'mark')); };
boardView.clear = () => { boardView.cells.forEach(c => { c.classList.remove('taken', 'win'); c.querySelectorAll('.mark').forEach(m => m.remove()); }); boardView.lock(false); boardView.setTurn(''); };
boardView.highlight = line => line.forEach(i => boardView.cells[i].classList.add('win'));
boardView.setTurn = mark => { $('board').dataset.turn = mark; };                  // decides which sprite the hover preview shows
boardView.lock = on => $('board').classList.toggle('locked', on);

