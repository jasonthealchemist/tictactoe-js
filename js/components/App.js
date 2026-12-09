'use strict';
/* App – the retro CRT screen. It builds every component, renders them and exposes simple helpers
   (showView, openModal, notify) so the game logic never touches HTML details. */
const MODAL_DEFINITIONS = {
  lobby:   { id: 'm-lobby', title: 'LOBBY', text: 'Waiting for another player to join…', withCode: true,
             buttons: [{ id: 'btn-lobby-copy', label: 'COPY CODE', variant: 'alt' }, { id: 'btn-lobby-cancel', label: 'CANCEL' }] },
  result:  { id: 'm-result', buttons: [{ id: 'btn-again', label: 'PLAY AGAIN' }, { id: 'btn-result-quit', label: 'QUIT', variant: 'alt' }] },
  rematch: { id: 'm-rematch', title: 'WAITING…', text: 'The next round starts when your opponent presses PLAY AGAIN too.',
             buttons: [{ id: 'btn-rematch-quit', label: 'QUIT', variant: 'alt' }] },
  quit:    { id: 'm-quit', title: 'QUIT?', text: 'This ends the game for both players.',
             buttons: [{ id: 'btn-quit-yes', label: 'YES, QUIT' }, { id: 'btn-quit-no', label: 'KEEP PLAYING', variant: 'alt' }] },
  left:    { id: 'm-left', title: 'GAME ENDED', text: 'The other player left the game.', buttons: [{ id: 'btn-left-home', label: 'BACK TO HOME' }] }
};

class App extends Component {
  initializeElements() {
    this.container = document.createElement('main');
    this.inner = document.createElement('div');
    this.header = document.createElement('header');
    this.rocket = document.createElement('span');
    this.title = document.createElement('h1');
    this.ufo = document.createElement('span');
    this.sprites = new PixelSprites();
    this.landing = new LandingScreen();
    this.board = new Board({ sprites: this.sprites });
    this.scoreboard = new Scoreboard();
    this.game = new GameScreen({ board: this.board, scoreboard: this.scoreboard });
    this.modals = Object.fromEntries(Object.entries(MODAL_DEFINITIONS).map(([name, definition]) => [name, new Modal(definition)]));
    this.toast = new Toast();
  }
  setAttributes() {
    this.container.className = 'screen';
    this.inner.className = 'inner';
    this.rocket.className = 'icon';
    this.rocket.textContent = '🚀';
    this.ufo.className = 'icon';
    this.ufo.textContent = '🛸';
    [this.rocket, this.ufo].forEach(icon => icon.setAttribute('aria-hidden', 'true'));
    this.title.textContent = 'TIC-TAC-TOE';
  }
  appendElements() {
    this.header.append(this.rocket, this.title, this.ufo);
    this.inner.append(this.header);
    this.landing.render(this.inner);
    this.game.render(this.inner);
    this.container.append(this.inner);
    this.sprites.render(this.container);
    Object.values(this.modals).forEach(modal => modal.render(this.container));
    this.toast.render(this.container);
  }
  showView(name) { this.landing.setVisible(name === 'landing'); this.game.setVisible(name === 'game'); }
  openModal(name) { this.closeModals(); this.modals[name].open(); }
  closeModals() { Object.values(this.modals).forEach(modal => modal.close()); }
  notify(text, kind) { this.toast.show(text, kind); }
}
