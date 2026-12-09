'use strict';
/* Component – base class. Every UI piece is built in the same three steps, then rendered into a target:
   1 initializeElements()  create the elements and variables
   2 setAttributes()       set ids, classes, texts and listeners
   3 appendElements()      put the elements together
   render(target)          add the finished component to the page */
class Component {
  constructor(options = {}) {
    this.options = options;
    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }
  initializeElements() { this.container = document.createElement('div'); }
  setAttributes() {}
  appendElements() {}
  render(target) {
    const parent = typeof target === 'string' ? document.getElementById(target) : target;
    if (!parent) { console.error('Target element not found'); return this; }
    parent.append(this.container);
    return this;
  }
  setVisible(visible) { this.container.hidden = !visible; }
}
