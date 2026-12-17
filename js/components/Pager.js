import { Component } from './Component.js';

export class Pager extends Component {

  initializeElements() {
    this.container = document.createElement('div');
    this.previousButton = document.createElement('button');
    this.label = document.createElement('span');
    this.nextButton = document.createElement('button');

    this.wrap = this.options.wrap;
    this.body = this.options.body;

    this.rows = [];
    this.starts = [0];
    this.page = 0;
    this.frame = 0;

    this.watchSize();
  }

  setAttributes() {
    this.container.className = 'pager';
    this.container.hidden = true;

    this.previousButton.type = 'button';
    this.previousButton.className = 'btn alt mini';
    this.previousButton.textContent = '< PREV';
    this.previousButton.addEventListener('click', () => this.go(-1));

    this.label.className = 'pager-label';
    this.label.setAttribute('aria-live', 'polite');

    this.nextButton.type = 'button';
    this.nextButton.className = 'btn alt mini';
    this.nextButton.textContent = 'NEXT >';
    this.nextButton.addEventListener('click', () => this.go(1));
  }

  appendElements() {
    this.container.append(this.previousButton, this.label, this.nextButton);
  }

  watchSize() {
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(() => this.refresh());
    });

    observer.observe(this.wrap);
  }

  setRows(rows) {
    this.rows = rows;
    this.page = 0;
    this.refresh();
  }

  refresh() {
    if (this.wrap.clientHeight === 0) {
      return;
    }

    this.container.hidden = false;
    this.starts = this.measure();

    if (this.starts.length === 1 && !this.options.alwaysShow) {
      this.container.hidden = true;
      this.starts = this.measure();
    }

    this.page = Math.min(this.page, this.starts.length - 1);
    this.show();
  }

  fits() {
    return this.wrap.scrollHeight <= this.wrap.clientHeight;
  }

  measure() {
    const starts = [];

    if (this.wrap.clientHeight === 0) {
      return [0];
    }

    let start = 0;

    while (start < this.rows.length) {
      starts.push(start);
      this.body.replaceChildren(this.rows[start]);

      let end = start + 1;

      while (end < this.rows.length) {
        this.body.append(this.rows[end]);

        if (!this.fits()) {
          this.rows[end].remove();
          break;
        }

        end++;
      }

      start = end;
    }

    return starts.length > 0 ? starts : [0];
  }

  show() {
    const first = this.starts[this.page];
    const last = this.starts[this.page + 1] ?? this.rows.length;

    this.body.replaceChildren(...this.rows.slice(first, last));

    this.label.textContent = `${this.page + 1} / ${this.starts.length}`;
    this.previousButton.disabled = this.page === 0;
    this.nextButton.disabled = this.page >= this.starts.length - 1;
  }

  go(step) {
    this.page = Math.max(0, Math.min(this.page + step, this.starts.length - 1));
    this.show();
  }

}
