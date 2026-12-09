export class Component {

  constructor(options = {}) {
    this.options = options;

    this.initializeElements();
    this.setAttributes();
    this.appendElements();
  }

  initializeElements() {
    this.container = document.createElement('div');
  }

  setAttributes() {}

  appendElements() {}

  render(target) {
    const parent = typeof target === 'string'
      ? document.getElementById(target)
      : target;

    if (!parent) {
      console.error('Target element not found');
      return this;
    }

    parent.append(this.container);
    return this;
  }

  setVisible(visible) {
    this.container.hidden = !visible;
  }

}
