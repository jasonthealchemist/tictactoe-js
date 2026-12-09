'use strict';
/* Toast – a short message at the bottom of the screen (invalid move, "wait for your turn", errors) */
class Toast extends Component {
  initializeElements() { this.container = document.createElement('p'); this.timer = null; }
  setAttributes() {
    this.container.id = 'toast';
    this.container.className = 'toast';
    this.container.setAttribute('role', 'status');
    this.container.setAttribute('aria-live', 'polite');
    this.container.hidden = true;
  }
  show(text, kind = '') {
    this.container.textContent = text;
    this.container.className = `toast ${kind}`.trim();
    this.container.hidden = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.setVisible(false), CONFIG.TOAST_MS);
  }
}
