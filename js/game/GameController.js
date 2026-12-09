import { CONFIG, MODAL, PHASE, ROLE, SERVER, VIEW } from '../config.js';
import { sleep } from '../utils.js';

export class GameController {

  constructor(app, api, rules, session) {
    Object.assign(this, { app, api, rules, session });
  }

  start() {
    this.bindEvents();
    this.app.showView(VIEW.LANDING);
  }

  bindEvents() {
    this.bindLandingEvents();
    this.bindGameEvents();
    this.bindModalEvents();
  }

  bindLandingEvents() {
    const { landing } = this.app;

    landing.onCreate(() => this.safely(() => this.createRoom()));
    landing.onJoin(() => this.safely(() => this.joinRoom()));
    landing.onWatch(() => this.safely(() => this.watchRoom()));
  }

  bindGameEvents() {
    const { game } = this.app;

    game.board.onCellClick(index => this.handleCellClick(index));
    game.onCopy(() => this.copyCode());
    game.onQuit(() => this.askQuit());
  }

  bindModalEvents() {
    const { modals } = this.app;

    modals.lobby.onClick('btn-lobby-copy', () => this.copyCode());
    modals.lobby.onClick('btn-lobby-cancel', () => this.goHome());

    modals.result.onClick('btn-again', () => this.safely(() => this.playAgain()));
    modals.result.onClick('btn-result-quit', () => this.askQuit());

    modals.rematch.onClick('btn-rematch-quit', () => this.askQuit());

    modals.quit.onClick('btn-quit-yes', () => this.goHome());
    modals.quit.onClick('btn-quit-no', () => this.cancelQuit());

    modals.left.onClick('btn-left-home', () => this.goHome());
  }

  async safely(action) {
    try {
      await action();
    } catch {
      this.app.landing.setMessage('Cannot reach the server. Is Payara running?');
      this.app.notify('Cannot reach the server');
    }
  }

  generateRoomCode() {
    return crypto
      .randomUUID()
      .replace(/-/g, '')
      .slice(0, CONFIG.ROOM_CODE_LENGTH)
      .toUpperCase();
  }

  async copyCode() {
    try {
      await navigator.clipboard.writeText(this.session.baseKey);
      this.app.notify('Room code copied', 'ok');
    } catch {
      this.app.notify('Select the code and copy it');
    }
  }

  async createRoom() {
    const { app, api } = this;

    app.landing.setMessage('');

    const code = this.generateRoomCode();
    const mark = await api.createGame(code);

    if (mark !== SERVER.FIRST) {
      app.landing.setMessage('Could not create the room. Try again.');
      return;
    }

    this.beginSession(ROLE.PLAYER, code, SERVER.FIRST, PHASE.LOBBY);
    app.modals.lobby.setCode(code);
    app.openModal(MODAL.LOBBY);
  }

  async joinRoom() {
    const { app, api } = this;
    const code = app.landing.getCode();

    if (!code) {
      app.landing.setMessage('Type the room code first.');
      return;
    }

    const mark = await api.createGame(code);

    if (mark === SERVER.SECOND) {
      this.beginSession(ROLE.PLAYER, code, mark, PHASE.PLAYING);
      this.enterGame();
    } else if (mark === SERVER.FIRST) {
      await api.reset(code);
      app.landing.setMessage('Room not found. Check the code or create a room.');
    } else {
      app.landing.setMessage('That room already has two players. Press Watch to spectate.');
    }
  }

  async watchRoom() {
    const { app, api } = this;
    const code = app.landing.getCode();

    if (!code) {
      app.landing.setMessage('Type the room code first.');
      return;
    }

    const started = await api.isStarted(code);

    if (!started) {
      app.landing.setMessage('No running game with that code.');
      return;
    }

    this.beginSession(ROLE.SPECTATOR, code, null, PHASE.PLAYING);
    this.enterGame();
  }

  beginSession(role, code, mark, phase) {
    this.session.begin({
      role,
      code,
      mark,
      phase,
      board: this.rules.emptyBoard()
    });

    this.runLoop(this.session.token);
  }

  async runLoop(token) {
    while (token === this.session.token) {
      try {
        await this.tick(token);
      } catch {
        this.app.notify('Cannot reach the server');
      }

      await sleep(CONFIG.POLL_MS);
    }
  }

  async tick(token) {
    const { phase } = this.session;

    if (phase === PHASE.LOBBY) {
      await this.tickLobby(token);
    } else if (phase === PHASE.PLAYING || phase === PHASE.OVER) {
      await this.tickGame(token);
    } else if (phase === PHASE.REMATCH) {
      await this.tickRematch(token);
    }
  }

  /** Waiting in the lobby: has the second player arrived? */
  async tickLobby(token) {
    const { session, api } = this;
    const started = await api.isStarted(session.key);

    if (started && token === session.token) {
      this.enterGame();
    }
  }

  async tickGame(token) {
    const { session, api } = this;
    const key = session.key;
    const board = await api.getBoard(key);

    if (token !== session.token || key !== session.key) {
      return;
    }

    if (board) {
      this.applyBoard(board);
    } else {
      this.opponentLeft();
    }
  }

  async tickRematch(token) {
    const { session, api } = this;
    const nextKey = session.roundKey(session.round + 1);

    const [started, board] = await Promise.all([
      api.isStarted(nextKey),
      api.getBoard(session.key)
    ]);

    if (token !== session.token || session.phase !== PHASE.REMATCH) {
      return;
    }

    if (!board) {
      this.opponentLeft();
    } else if (started) {
      this.startRound(nextKey, SERVER.FIRST);
    }
  }

  enterGame() {
    const { app, session } = this;

    session.phase = PHASE.PLAYING;
    session.board = this.rules.emptyBoard();

    app.showView(VIEW.GAME);
    app.closeModals();
    app.game.setRoom(session.baseKey);
    app.board.clear();

    this.renderScoreboard();
    this.refreshTurn();
  }

  startRound(key, mark) {
    this.session.startRound(key, mark, this.rules.emptyBoard());

    this.app.closeModals();
    this.app.board.clear();

    this.renderScoreboard();
    this.refreshTurn();
  }

  renderScoreboard() {
    const { app, session } = this;

    app.scoreboard.update({
      spectator: session.isSpectator,
      myMark: session.myMark,
      scores: session.scores
    });
  }

  refreshTurn() {
    const { app, session, rules } = this;

    const next = rules.nextMark(session.board);
    const isMyTurn = next === session.myMark;

    app.game.setTurnLabel(this.turnText(next, isMyTurn), `m${next}`);
    app.board.setTurn(!session.isSpectator && isMyTurn ? session.myMark : '');
  }

  turnText(next, isMyTurn) {
    if (this.session.isSpectator) {
      return `${next}’s turn [${next}]`;
    }

    return isMyTurn
      ? `Your turn [${next}]`
      : `Opponent’s turn [${next}]`;
  }

  applyBoard(board) {
    const { app, session, rules } = this;

    board.forEach((mark, index) => {
      if (mark && mark !== session.board[index]) {
        app.board.placeMark(index, mark);
      }
    });

    session.board = board;

    if (session.phase !== PHASE.PLAYING) {
      return;
    }

    const result = rules.evaluate(board);

    if (result) {
      this.finishGame(result);
    } else {
      this.refreshTurn();
    }
  }

  async finishGame({ winner, line }) {
    const { app, session } = this;
    const token = session.token;

    session.phase = PHASE.OVER;
    app.board.lock(true);
    session.recordResult(winner);
    this.renderScoreboard();

    app.game.setTurnLabel(
      winner ? `${winner} wins!` : 'It’s a draw',
      winner ? `m${winner}` : ''
    );

    if (line) {
      app.board.highlight(line);
      await sleep(CONFIG.STAMP_MS);
    }

    await sleep(CONFIG.END_DELAY_MS);

    if (token === session.token && session.phase === PHASE.OVER) {
      this.openResult(winner);
    }
  }

  openResult(winner) {
    const { app, session } = this;
    const result = app.modals.result;
    const spectator = session.isSpectator;

    result.setTitle(this.resultTitle(winner));
    result.setText(this.resultText(winner));
    result.setButtonVisible('btn-again', !spectator);
    result.setButtonLabel('btn-result-quit', spectator ? 'STOP WATCHING' : 'QUIT');

    app.openModal(MODAL.RESULT);
  }

  resultTitle(winner) {
    if (!winner) {
      return 'DRAW!';
    }

    if (this.session.isSpectator) {
      return `${winner} WINS`;
    }

    return winner === this.session.myMark ? 'YOU WIN!' : 'YOU LOST';
  }

  resultText(winner) {
    if (!winner) {
      return 'The board is full and nobody got three in a row.';
    }

    return `Three ${winner} in a row.`;
  }

  async handleCellClick(index) {
    const { app, session, rules } = this;

    if (session.phase !== PHASE.PLAYING) {
      return;
    }

    if (session.isSpectator) {
      app.notify('You are watching this game');
      return;
    }

    if (rules.nextMark(session.board) !== session.myMark) {
      app.notify('Wait for your opponent’s move');
      return;
    }

    if (session.board[index] || session.sending) {
      app.notify('That square is taken');
      return;
    }

    await this.sendMove(index);
  }

  async sendMove(index) {
    const { app, api, session } = this;
    const row = Math.floor(index / CONFIG.SIZE);
    const column = index % CONFIG.SIZE;

    session.sending = true;

    try {
      const board = await api.move(session.key, session.myMark, row, column);

      if (board) {
        this.applyBoard(board);
      } else {
        app.notify('That square is taken');
      }
    } catch {
      app.notify('Cannot reach the server');
    }

    session.sending = false;
  }

  async playAgain() {
    const { app, api, session } = this;
    const nextKey = session.roundKey(session.round + 1);

    const mark = await api.createGame(nextKey);
    session.keys.push(nextKey);

    if (mark === SERVER.SECOND) {
      this.startRound(nextKey, mark);
    } else if (mark === SERVER.FIRST) {
      session.phase = PHASE.REMATCH;
      app.openModal(MODAL.REMATCH);
    } else {
      app.notify('Could not start a new round');
    }
  }

  askQuit() {
    const { app, session } = this;

    app.modals.quit.setText(
      session.isSpectator
        ? 'You will stop watching this game.'
        : 'This ends the game for both players.'
    );

    app.openModal(MODAL.QUIT);
  }

  cancelQuit() {
    const { app, session } = this;

    if (session.phase === PHASE.OVER) {
      app.openModal(MODAL.RESULT);
    } else if (session.phase === PHASE.REMATCH) {
      app.openModal(MODAL.REMATCH);
    } else {
      app.closeModals();
    }
  }

  opponentLeft() {
    const { app, session } = this;
    const left = app.modals.left;

    if (session.phase === PHASE.IDLE) {
      return;
    }

    session.end();

    left.setTitle(session.isSpectator ? 'GAME ENDED' : 'OPPONENT LEFT');
    left.setText(
      session.isSpectator
        ? 'The players left the game.'
        : 'The other player left, so the game has ended.'
    );

    app.openModal(MODAL.LEFT);
  }

  async goHome() {
    const { app, api, session } = this;
    const keys = session.isSpectator ? [] : [...session.keys];

    session.end();
    session.keys = [];

    app.showView(VIEW.LANDING);
    app.closeModals();
    app.board.clear();

    await Promise.allSettled(keys.map(key => api.reset(key)));
  }
}