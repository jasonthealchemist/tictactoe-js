import { SVG_NS } from './config.js';


export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));


export const svgElement = (tag, attributes = {}) => {
  const element = document.createElementNS(SVG_NS, tag);

  Object.entries(attributes).forEach(([name, value]) => {
    element.setAttribute(name, value);
  });

  return element;
};
