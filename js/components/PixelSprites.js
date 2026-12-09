'use strict';
/* PixelSprites – draws the pixel X and O once as <symbol>s; the board then reuses them with <use>.
   Each sprite is generated from a simple shape: fill -> dark outline -> light and shade. */
class PixelSprites extends Component {
  initializeElements() {
    this.container = svgElement('svg');
    this.defs = svgElement('defs');
  }
  setAttributes() {
    this.container.setAttribute('width', '0');
    this.container.setAttribute('height', '0');
    this.container.setAttribute('aria-hidden', 'true');
    this.container.style.position = 'absolute';
  }
  appendElements() {
    this.container.append(this.defs);
    [SERVER.FIRST, SERVER.SECOND].forEach(mark => this.defs.append(this.buildSymbol(mark)));
  }
  isFill(mark, x, y) {
    const last = SPRITE.pixels - 1, centre = last / 2;
    if (mark === SERVER.FIRST) {                       // X: two thick diagonals
      if (x < SPRITE.xMargin || y < SPRITE.xMargin || x > last - SPRITE.xMargin || y > last - SPRITE.xMargin) return false;
      return Math.abs(x - y) <= SPRITE.xReach || Math.abs(x + y - last) <= SPRITE.xReach;
    }
    const distance = Math.hypot(x - centre, y - centre);   // O: a ring
    return distance <= SPRITE.oOuter && distance >= SPRITE.oInner;
  }
  buildSymbol(mark) {
    const palette = PALETTE[mark], inside = (x, y) => this.isFill(mark, x, y);
    const symbol = svgElement('symbol', { id: `px-${mark}`, viewBox: `0 0 ${SPRITE.pixels} ${SPRITE.pixels}` });
    for (let y = 0; y < SPRITE.pixels; y++) for (let x = 0; x < SPRITE.pixels; x++) {
      let colour = null;
      if (inside(x, y)) colour = (!inside(x - 1, y) || !inside(x, y - 1)) ? palette.hi : (!inside(x + 1, y) || !inside(x, y + 1)) ? palette.lo : palette.fill;
      else if (NEIGHBOURS.some(([dx, dy]) => inside(x + dx, y + dy))) colour = palette.line;
      if (colour) symbol.append(svgElement('rect', { x, y, width: 1, height: 1, fill: colour }));
    }
    return symbol;
  }
  create(mark, className) {                            // a small <svg> that shows one sprite
    const svg = svgElement('svg', { class: className, viewBox: `0 0 ${SPRITE.pixels} ${SPRITE.pixels}`, 'aria-hidden': 'true' });
    svg.append(svgElement('use', { href: `#px-${mark}` }));
    return svg;
  }
}
