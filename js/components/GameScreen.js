'use strict';
/* GameScreen – room code, quit button, scoreboard, board and the turn indicator. options: { board, scoreboard } */
class GameScreen extends Component {
  initializeElements() {
    this.container = document.createElement('section');
    this.hud = document.createElement('div');
    this.room = document.createElement('div');
    this.roomCode = document.createElement('b');
    this.copyButton = document.createElement('button');
    this.quitButton = document.createElement('button');
    this.turnLabel = document.createElement('p');
    this.board = this.options.board;
    this.scoreboard = this.options.scoreboard;
  }
  setAttributes() {
    this.container.id = 'view-game';
    this.container.className = 'view';
    this.container.hidden = true;
    this.hud.className = 'hud';
    this.room.className = 'room';
    this.roomCode.id = 'room-code';
    this.copyButton.id = 'btn-copy';
    this.copyButton.className = 'btn mini';
    this.copyButton.textContent = 'COPY';
    this.quitButton.id = 'btn-quit';
    this.quitButton.className = 'btn mini';
    this.quitButton.textContent = 'QUIT';
    this.turnLabel.id = 'turn-label';
    this.turnLabel.className = 'turn';
    this.turnLabel.setAttribute('role', 'status');
    this.turnLabel.setAttribute('aria-live', 'polite');
  }
  appendElements() {
    this.room.append('ROOM ', this.roomCode, this.copyButton);
    this.hud.append(this.room, this.quitButton);
    this.container.append(this.hud);
    this.scoreboard.render(this.container);
    this.board.render(this.container);
    this.container.append(this.turnLabel);
  }
  setRoom(code) { this.roomCode.textContent = code; }
  setTurnLabel(text, className = '') { this.turnLabel.textContent = text; this.turnLabel.className = `turn ${className}`.trim(); }
  onCopy(handler) { this.copyButton.addEventListener('click', handler); }
  onQuit(handler) { this.quitButton.addEventListener('click', handler); }
}
