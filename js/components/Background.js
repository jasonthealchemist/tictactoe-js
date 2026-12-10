import { Component } from './Component.js';
import { BACKGROUND } from '../config.js';
import { svgElement } from '../utils.js';

/** The animated arcade scene behind the game: stars, invaders, UFO, rockets. */
export class Background extends Component {

  initializeElements() {
    this.container = document.createElement('div');

    this.starsNear = this.layer('stars-a');
    this.starsFar = this.layer('stars-b');

    this.marching = BACKGROUND.marching.map(row => this.buildMarchingRow(row));
    this.ufo = this.buildFlyer('ufo', BACKGROUND.ufo);
    this.rockets = BACKGROUND.rockets.map(rocket => this.buildRocket(rocket));

    this.screenEffect = this.layer('bg-crt');
  }

  setAttributes() {
    this.container.className = 'bg';
    this.container.setAttribute('aria-hidden', 'true');
    this.container.style.setProperty('--bg-speed', BACKGROUND.speed);
    this.container.style.setProperty('--bg-accent', BACKGROUND.accent);
  }

  appendElements() {
    this.container.append(
      this.starsNear,
      this.starsFar,
      ...this.marching,
      this.ufo,
      ...this.rockets,
      this.screenEffect
    );
  }

  // ---------- Builders ----------

  layer(className) {
    const element = document.createElement('div');

    element.className = `bg-layer ${className}`;

    return element;
  }

  /** A pixel sprite drawn with SVG rectangles, coloured by the CSS `color`. */
  sprite(name) {
    const { rows, pixel } = BACKGROUND.sprites[name];
    const svg = svgElement('svg', {
      width: rows[0].length * pixel,
      height: rows.length * pixel,
      viewBox: `0 0 ${rows[0].length} ${rows.length}`,
      'shape-rendering': 'crispEdges'
    });

    rows.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell === '#') {
          svg.append(svgElement('rect', { x, y, width: 1, height: 1, fill: 'currentColor' }));
        }
      });
    });

    return svg;
  }

  buildMarchingRow({ top, colors }) {
    const row = document.createElement('div');

    row.className = 'bg-march march';
    row.style.top = top;

    colors.forEach(color => {
      const invader = document.createElement('div');

      invader.style.color = color;
      invader.append(this.sprite('invader'));
      row.append(invader);
    });

    return row;
  }

  buildFlyer(name, { top, color }) {
    const flyer = document.createElement('div');

    flyer.className = `bg-${name} ${name}`;
    flyer.style.top = top;
    flyer.style.color = color;
    flyer.append(this.sprite(name));

    return flyer;
  }

  buildRocket({ side, offset, bottom, color, delay }) {
    const rocket = document.createElement('div');

    rocket.className = 'bg-rocket rocket';
    rocket.style[side] = offset;
    rocket.style.bottom = bottom;
    rocket.style.color = color;
    rocket.style.animationDelay = delay;
    rocket.append(this.sprite('rocket'));

    return rocket;
  }

}