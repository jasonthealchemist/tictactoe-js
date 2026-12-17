import { Component } from './Component.js';

export class Modal extends Component {

  initializeElements() {
    this.container = document.createElement('div');
    this.card = document.createElement('div');
    this.titleElement = document.createElement('h2');
    this.textElement = document.createElement('p');
    this.codeElement = document.createElement('p');
    this.actions = document.createElement('div');

    this.buttons = new Map(
      this.options.buttons.map(definition => [
        definition.id,
        document.createElement('button')
      ])
    );
  }

  setAttributes() {
    const { id, title = '', text = '', withCode = false } = this.options;

    this.container.id = id;
    this.container.className = 'overlay';
    this.container.hidden = true;

    this.card.className = 'card';
    this.card.setAttribute('role', 'dialog');
    this.card.setAttribute('aria-modal', 'true');
    this.card.tabIndex = -1;
    this.card.setAttribute('aria-labelledby', `${id}-title`);

    this.titleElement.id = `${id}-title`;
    this.titleElement.textContent = title;

    this.textElement.textContent = text;

    this.codeElement.id = `${id}-code`;
    this.codeElement.className = 'code';
    this.codeElement.hidden = !withCode;

    this.actions.className = [
      'actions',
      this.options.actionsClass
    ].filter(Boolean).join(' ');

    this.setButtonAttributes();
  }

  setButtonAttributes() {
    this.options.buttons.forEach(definition => {
      const button = this.buttons.get(definition.id);

      button.id = definition.id;
      button.type = 'button';
      button.className = `btn ${definition.variant || ''}`.trim();
      button.textContent = definition.label;
    });
  }

  appendElements() {
    this.container.append(this.card);

    this.card.append(
      this.titleElement,
      this.textElement,
      this.codeElement,
      this.actions
    );

    this.buttons.forEach(button => {
      this.actions.append(button);
    });
  }


  open() {
    this.setVisible(true);
  }

  focus() {
    this.card.focus({ preventScroll: true });
  }

  close() {
    this.setVisible(false);
  }

  setTitle(text) {
    this.titleElement.textContent = text;
  }

  setText(text) {
    this.textElement.textContent = text;
  }

  setHighlightedText(text, highlight) {
    const highlighted = document.createElement('strong');

    highlighted.className = 'final-score';
    highlighted.textContent = highlight;
    this.textElement.replaceChildren(
      document.createTextNode(text),
      document.createElement('br'),
      document.createElement('br'),
      highlighted
    );
  }

  setCode(text) {
    this.codeElement.textContent = text;
  }

  setButtonLabel(id, label) {
    this.buttons.get(id).textContent = label;
  }

  setButtonVisible(id, visible) {
    this.buttons.get(id).hidden = !visible;
  }

  onClick(id, handler) {
    this.buttons.get(id).addEventListener('click', handler);
  }

}
