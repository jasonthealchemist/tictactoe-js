import { Component } from './Component.js';
import { CONFIG, HOW_TO_PLAY } from '../config.js';

export class LandingScreen extends Component {

  initializeElements() {
    this.container = document.createElement('section');
    this.subtitle = document.createElement('h2');

    this.steps = document.createElement('ol');
    this.stepItems = HOW_TO_PLAY.map(() => document.createElement('li'));

    this.resumeBox = document.createElement('div');
    this.resumeTitle = document.createElement('h2');
    this.resumeList = document.createElement('div');
    this.resumeHandler = () => {};

    this.nameRow = document.createElement('div');
    this.nameActions = document.createElement('div');
    this.nameInput = document.createElement('input');
    this.saveNameButton = document.createElement('button');
    this.cancelNameButton = document.createElement('button');
    this.savedName = '';
    this.saveNameHandler = () => {};

    this.createButton = document.createElement('button');

    this.joinRow = document.createElement('div');
    this.codeInput = document.createElement('input');
    this.joinButton = document.createElement('button');
    this.watchButton = document.createElement('button');

    this.historyButton = document.createElement('button');

    this.message = document.createElement('p');
  }

  setAttributes() {
    this.container.id = 'view-landing';
    this.container.className = 'view landing';

    this.subtitle.className = 'sub';
    this.subtitle.textContent = 'HOW TO PLAY';

    this.steps.className = 'howto';
    this.fillSteps();

    this.resumeBox.id = 'resume-box';
    this.resumeBox.className = 'resume';
    this.resumeBox.hidden = true;

    this.resumeTitle.className = 'sub';
    this.resumeTitle.textContent = 'YOUR GAME IS WAITING';

    this.resumeList.className = 'resume-list';

    this.nameInput.id = 'player-name';
    this.nameInput.maxLength = 30;
    this.nameInput.placeholder = 'YOUR NAME';
    this.nameInput.autocomplete = 'off';
    this.nameInput.setAttribute('aria-label', 'Your player name');
    this.nameRow.className = 'player-name-row';
    this.nameActions.className = 'player-name-actions';
    this.saveNameButton.type = 'button';
    this.saveNameButton.className = 'btn alt';
    this.saveNameButton.textContent = 'SAVE';
    this.saveNameButton.addEventListener('click', () => this.saveNameHandler(this.nameInput.value.trim()));
    this.cancelNameButton.type = 'button';
    this.cancelNameButton.className = 'btn alt';
    this.cancelNameButton.textContent = 'CANCEL';
    this.cancelNameButton.addEventListener('click', () => this.setName(this.savedName));
    this.nameInput.addEventListener('input', () => this.updateNameActions());

    this.createButton.id = 'btn-create';
    this.createButton.className = 'btn';
    this.createButton.textContent = 'CREATE ROOM';

    this.joinRow.className = 'join';

    this.codeInput.id = 'join-key';
    this.codeInput.maxLength = CONFIG.ROOM_CODE_LENGTH;
    this.codeInput.placeholder = 'CODE';
    this.codeInput.autocomplete = 'off';
    this.codeInput.setAttribute('aria-label', 'Room code');

    this.joinButton.id = 'btn-join';
    this.joinButton.className = 'btn alt';
    this.joinButton.textContent = 'JOIN';

    this.watchButton.id = 'btn-watch';
    this.watchButton.className = 'btn alt';
    this.watchButton.textContent = 'WATCH';

    this.historyButton.id = 'btn-history';
    this.historyButton.className = 'btn alt';
    this.historyButton.textContent = 'HISTORY';

    this.message.id = 'landing-msg';
    this.message.className = 'msg';
    this.message.setAttribute('role', 'alert');
  }


  fillSteps() {
    this.stepItems.forEach((item, index) => {
      HOW_TO_PLAY[index].forEach(([text, bold]) => {
        if (bold) {
          const strong = document.createElement('b');
          strong.textContent = text;
          item.append(strong);
        } else {
          item.append(text);
        }
      });
    });
  }


  appendElements() {
    this.steps.append(...this.stepItems);
    this.appendNameRow();

    this.joinRow.append(
      this.codeInput,
      this.joinButton,
      this.watchButton
    );

    this.resumeBox.append(this.resumeTitle, this.resumeList);

    this.container.append(
      this.subtitle,
      this.steps,
      this.resumeBox,
      this.nameRow,
      this.createButton,
      this.joinRow,
      this.historyButton,
      this.message
    );
  }


  onName(handler) {
    this.saveNameHandler = handler;
  }

  getName() {
    return this.nameInput.value.trim();
  }

  setName(name) {
    this.savedName = name || '';
    this.nameInput.value = this.savedName;
    this.updateNameActions();
  }

  updateNameActions() {
    const dirty = this.nameInput.value.trim() !== this.savedName;
    this.saveNameButton.disabled = !dirty;
    this.cancelNameButton.disabled = !dirty;
  }

  commitName(name) {
    this.setName(name);
  }

  appendNameRow() {
    this.nameActions.append(this.saveNameButton, this.cancelNameButton);
    this.nameRow.append(this.nameInput, this.nameActions);
  }

  onCreate(handler) {
    this.createButton.addEventListener('click', handler);
  }

  onJoin(handler) {
    this.joinButton.addEventListener('click', handler);

    this.codeInput.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        handler();
      }
    });
  }

  onWatch(handler) {
    this.watchButton.addEventListener('click', handler);
  }

  onHistory(handler) {
    this.historyButton.addEventListener('click', handler);
  }

  onResume(handler) {
    this.resumeHandler = handler;
  }


  setResumeOffers(offers) {
    const buttons = offers.map(({ id, label }) => {
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'btn';
      button.textContent = label;
      button.addEventListener('click', () => this.resumeHandler(id));

      return button;
    });

    this.resumeList.replaceChildren(...buttons);
    this.resumeBox.hidden = buttons.length === 0;
  }

  getCode() {
    return this.codeInput.value.trim().toUpperCase();
  }

  setMessage(text) {
    this.message.textContent = text;
  }

}
