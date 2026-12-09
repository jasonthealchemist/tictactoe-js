'use strict';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const svgElement = (tag, attributes = {}) => {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  return element;
};
