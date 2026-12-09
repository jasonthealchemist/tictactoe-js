import { SVG_NS } from '../config.js';

/** Wait for a number of milliseconds (use with await). */
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Create an SVG element with its attributes. */
export const svgElement = (tag, attributes = {}) => {
  const element = document.createElementNS(SVG_NS, tag);

  Object.entries(attributes).forEach(([name, value]) => {
    element.setAttribute(name, value);
  });

  return element;
};
