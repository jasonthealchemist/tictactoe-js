import { Component } from './Component.js';
import { PixelSprites } from './PixelSprites.js';
import { LandingScreen } from './LandingScreen.js';
import { HistoryScreen } from './HistoryScreen.js';
import { Board } from './Board.js';
import { Scoreboard } from './Scoreboard.js';
import { GameScreen } from './GameScreen.js';
import { Modal } from './Modal.js';
import { Toast } from './Toast.js';
import { MODAL, VIEW } from '../config.js';

const MODAL_DEFINITIONS = {

  [MODAL.LOBBY]: {
    id: 'm-lobby',
    title: 'LOBBY',
    withCode: true,
    text: 'Waiting for another player to join…',
    buttons: [
      { id: 'btn-lobby-copy', label: 'COPY CODE', variant: 'alt' },
      { id: 'btn-lobby-cancel', label: 'CANCEL' }
    ]
  },

  [MODAL.RESULT]: {
    id: 'm-result',
    buttons: [
      { id: 'btn-again', label: 'PLAY AGAIN' },
      { id: 'btn-result-quit', label: 'QUIT', variant: 'alt' }
    ]
  },

  [MODAL.REMATCH]: {
    id: 'm-rematch',
    title: 'WAITING…',
    text: 'The next round starts when your opponent presses PLAY AGAIN too.',
    buttons: [
      { id: 'btn-rematch-quit', label: 'QUIT', variant: 'alt' }
    ]
  },

  [MODAL.QUIT]: {
    id: 'm-quit',
    title: 'QUIT?',
    text: 'This ends the game for both players.',
    actionsClass: 'actions-inline',
    buttons: [
      { id: 'btn-quit-yes', label: 'YES, QUIT' },
      { id: 'btn-quit-no', label: 'KEEP PLAYING', variant: 'alt' }
    ]
  },

  [MODAL.LEFT]: {
    id: 'm-left',
    title: 'GAME ENDED',
    text: 'The other player left the game.',
    buttons: [
      { id: 'btn-left-home', label: 'BACK TO HOME' }
    ]
  }

};

export class App extends Component {

  initializeElements() {
    this.container = document.createElement('main');
    this.inner = document.createElement('div');

    this.header = document.createElement('header');
    this.rocket = document.createElement('span');
    this.ufo = document.createElement('span');
    this.title = document.createElement('h1');

    this.createComponents();
  }

  createComponents() {
    this.sprites = new PixelSprites();
    this.landing = new LandingScreen();
    this.historyView = new HistoryScreen({ sprites: this.sprites });
    this.board = new Board({ sprites: this.sprites });
    this.scoreboard = new Scoreboard();

    this.game = new GameScreen({
      board: this.board,
      scoreboard: this.scoreboard
    });

    this.modals = Object.fromEntries(
      Object.entries(MODAL_DEFINITIONS).map(([name, definition]) => [
        name,
        new Modal(definition)
      ])
    );

    this.toast = new Toast();
  }

  setAttributes() {
    this.container.className = 'screen';
    this.inner.className = 'inner';

    this.rocket.className = 'icon';
    this.rocket.setAttribute('aria-hidden', 'true');

    this.ufo.className = 'icon';
    this.ufo.setAttribute('aria-hidden', 'true');

    this.title.textContent = 'TIC-TAC-TOE';
  }

  appendElements() {
    this.appendHeader();
    this.appendScreens();
    this.container.append(this.inner);
    this.appendOverlays();
  }

  appendHeader() {
    this.header.append(this.rocket, this.title, this.ufo);
    this.inner.append(this.header);
  }

  appendScreens() {
    this.landing.render(this.inner);
    this.game.render(this.inner);
    this.historyView.render(this.inner);
  }

  appendOverlays() {
    this.sprites.render(this.container);

    Object.values(this.modals).forEach(modal => {
      modal.render(this.container);
    });

    this.toast.render(this.container);
  }

  showView(name) {
    this.landing.setVisible(name === VIEW.LANDING);
    this.game.setVisible(name === VIEW.GAME);
    this.historyView.setVisible(name === VIEW.HISTORY);
  }

  openModal(name) {
    const modal = this.modals[name];

    if (!modal) {
      console.warn(`Modal "${name}" does not exist.`);
      return;
    }

    this.closeModals();
    modal.open();
    this.inner.inert = true;
    modal.focus();
  }

  closeModals() {
    Object.values(this.modals).forEach(modal => {
      modal.close();
    });

    this.inner.inert = false;
  }

  notify(text, kind) {
    this.toast.show(text, kind);
  }

}
