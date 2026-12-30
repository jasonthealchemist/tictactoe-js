import { Component } from './Component.js';
import { NEIGHBOURS, PALETTE, SERVER, SPRITE } from '../config.js';
import { svgElement } from '../utils.js';

export class PixelSprites extends Component {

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

    [SERVER.FIRST, SERVER.SECOND].forEach(mark => {
      this.defs.append(this.buildSymbol(mark));
    });
  }

  isFill(mark, x, y) {
    const last = SPRITE.pixels - 1;
    const centre = last / 2;

    if (mark === SERVER.FIRST) {
      return this.isInsideX(x, y, last);
    }

    return this.isInsideRing(x, y, centre);
  }

  isInsideX(x, y, last) {
    const outsideMargin =
      x < SPRITE.xMargin ||
      y < SPRITE.xMargin ||
      x > last - SPRITE.xMargin ||
      y > last - SPRITE.xMargin;

    if (outsideMargin) {
      return false;
    }

    const onFirstDiagonal = Math.abs(x - y) <= SPRITE.xReach;
    const onSecondDiagonal = Math.abs(x + y - last) <= SPRITE.xReach;

    return onFirstDiagonal || onSecondDiagonal;
  }

  isInsideRing(x, y, centre) {
    const distance = Math.hypot(x - centre, y - centre);

    return distance <= SPRITE.oOuter && distance >= SPRITE.oInner;
  }

  getPixelColour(mark, x, y) {
    const palette = PALETTE[mark];
    const isInside = (pixelX, pixelY) => this.isFill(mark, pixelX, pixelY);

    if (isInside(x, y)) {
      const onLightEdge = !isInside(x - 1, y) || !isInside(x, y - 1);
      const onShadeEdge = !isInside(x + 1, y) || !isInside(x, y + 1);

      if (onLightEdge) {
        return palette.hi;
      }

      if (onShadeEdge) {
        return palette.lo;
      }

      return palette.fill;
    }

    const touchesShape = NEIGHBOURS.some(([dx, dy]) => isInside(x + dx, y + dy));

    return touchesShape ? palette.line : null;
  }

  buildSymbol(mark) {
    const symbol = svgElement('symbol', {
      id: `px-${mark}`,
      viewBox: `0 0 ${SPRITE.pixels} ${SPRITE.pixels}`
    });

    for (let y = 0; y < SPRITE.pixels; y++) {
      for (let x = 0; x < SPRITE.pixels; x++) {
        const colour = this.getPixelColour(mark, x, y);

        if (colour) {
          symbol.append(svgElement('rect', { x, y, width: 1, height: 1, fill: colour }));
        }
      }
    }

    return symbol;
  }

  create(mark, className) {
    const svg = svgElement('svg', {
      class: className,
      viewBox: `0 0 ${SPRITE.pixels} ${SPRITE.pixels}`,
      'aria-hidden': 'true'
    });

    svg.append(svgElement('use', { href: `#px-${mark}` }));

    return svg;
  }

}
