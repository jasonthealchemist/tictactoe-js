/* ==========================================================
   GameController – the game flow.
   It connects the UI (App), the server (ApiClient), the rules
   (GameRules) and the state (GameSession).
   ========================================================== */

import { CONFIG, MODAL, PHASE, ROLE, SEAT, SERVER, VIEW } from '../config.js';
import { sleep } from '../utils.js';

export class GameController {

  constructor(app, api, rules, session, store) {
    Object.assign(this, { app, api, rules, session, store });
  }

  // ==========================================================
  // START-UP
  // ==========================================================

  async start() {
    this.bindEvents();
    this.bindLifecycleEvents();
    this.app.showView(VIEW.LANDING);
    await this.restoreSession();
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
    landing.onResume(id => this.safely(() => this.resumeSaved(id)));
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

    modals.pause.onClick('btn-pause-quit', () => this.askQuit());
  }

  /** Closing, reloading or returning to the tab tells the opponent. */
  bindLifecycleEvents() {
    window.addEventListener('pagehide', () => this.handlePageHide());

    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        this.announceBack();
      }
    });
  }

  // ==========================================================
  // HELPERS
  // ==========================================================

  /** Runs an action and shows a friendly message if the server is unreachable. */
  async safely(action) {
    try {
      await action();
    } catch {
      this.app.landing.setMessage('Cannot reach the server. Is Payara running?');
      this.app.notify('Cannot reach the server');
    }
  }

  /** A slice of a UUID: unique, but short enough to share. */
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

  // ==========================================================
  // LANDING ACTIONS (create, join, watch)
  // ==========================================================

  async createRoom() {
    const { app, api } = this;

    app.landing.setMessage('');

    const code = this.generateRoomCode();
    const mark = await api.createGame(code);

    if (mark !== SERVER.FIRST) {
      app.landing.setMessage('Could not create the room. Try again.');
      return;
    }

    this.beginSession(ROLE.PLAYER, code, SERVER.FIRST, PHASE.LOBBY, SEAT.HOST);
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

    // Typing the code of a game we were already in means "reconnect", not "join".
    const saved = this.store.findByCode(code);

    if (saved) {
      await this.resumeSaved(saved.id);
      return;
    }

    const mark = await api.createGame(code);

    if (mark === SERVER.SECOND) {
      this.beginSession(ROLE.PLAYER, code, mark, PHASE.PLAYING, SEAT.GUEST);
      this.enterGame();
    } else if (mark === SERVER.FIRST) {
      // We accidentally created a new room, so remove it again.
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

    // Rooms of finished rounds stay on the server, so start at the newest round.
    const round = await this.latestRound(code);

    this.beginSession(ROLE.SPECTATOR, code, null, PHASE.PLAYING, null, round);
    this.enterGame();
  }

  async latestRound(code) {
    let round = 1;

    while (await this.api.isStarted(`${code}-${round + 1}`)) {
      round++;
    }

    return round;
  }

  // ==========================================================
  // POLLING (one loop per session, a different job in each phase)
  // ==========================================================

  beginSession(role, code, mark, phase, seat = null, round = 1) {
    this.session.begin({
      role,
      seat,
      code,
      key: round > 1 ? `${code}-${round}` : code,
      round,
      mark,
      phase,
      board: this.rules.emptyBoard()
    });

    this.persist();
    this.runLoop(this.session.token);
  }

  async runLoop(token) {
    while (token === this.session.token) {
      try {
        await this.tick(token);
      } catch {
        this.app.notify('Cannot reach the server');
      }

      if (token === this.session.token && this.session.phase !== PHASE.IDLE) {
        this.store.touch();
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

  /** Playing or looking at the result: fetch the board and draw new marks. */
  async tickGame(token) {
    const { session, api } = this;
    const key = session.key;
    const board = await api.getBoard(key);

    if (token !== session.token || key !== session.key) {
      return;
    }

    if (!board) {
      this.opponentLeft();
      return;
    }

    this.applyBoard(board);

    await this.checkPresence(token);

    if (session.isSpectator && session.phase === PHASE.OVER && token === session.token) {
      await this.followRematch(token);
    }
  }

  /** Spectators move on by themselves when the players start a new round. */
  async followRematch(token) {
    const { app, session, api } = this;
    const nextKey = session.roundKey(session.round + 1);
    const started = await api.isStarted(nextKey);

    if (started && token === session.token && session.phase === PHASE.OVER) {
      this.startRound(nextKey, null);
      app.notify('A new round started', 'ok');
    }
  }

  /** Waiting for a rematch: has the opponent pressed "Play again" too? */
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
    } else {
      await this.checkPresence(token);
    }
  }

  // ==========================================================
  // PRESENCE (pause the game while a player's tab is gone)
  // ==========================================================

  isPlayingRole() {
    return !this.session.isSpectator && Boolean(this.session.seat);
  }

  /** The tab is closing or reloading: leave a marker room so the opponent knows. */
  handlePageHide() {
    const { session, store, api } = this;
    const live = [PHASE.LOBBY, PHASE.PLAYING, PHASE.OVER, PHASE.REMATCH];

    if (session.phase === PHASE.IDLE) {
      return;
    }

    store.markClosed();

    if (!this.isPlayingRole() || !live.includes(session.phase)) {
      return;
    }

    api.raiseFlag(session.awayKey(session.seat));
  }

  /**
   * This tab is back: remove our own marker room. It is removed again a bit
   * later in case the "leaving" request of the old page reached the server late.
   */
  announceBack() {
    const { session, api } = this;

    if (session.phase === PHASE.IDLE) {
      return;
    }

    this.store.touch();

    if (!this.isPlayingRole()) {
      return;
    }

    const token = session.token;
    const key = session.awayKey(session.seat);
    const lower = () => {
      if (token === session.token) {
        api.lowerFlag(key).catch(() => {});
      }
    };

    lower();
    [1500, 4000].forEach(delay => setTimeout(lower, delay));
  }

  /** Players watch the opponent's marker room, spectators watch both. */
  async checkPresence(token) {
    const { session, api } = this;

    if (session.phase === PHASE.IDLE) {
      return;
    }

    const seats = session.isSpectator
      ? [SEAT.HOST, SEAT.GUEST]
      : [session.seat === SEAT.HOST ? SEAT.GUEST : SEAT.HOST];

    const flags = await Promise.all(
      seats.map(seat => api.isFlagRaised(session.awayKey(seat)))
    );

    if (token !== session.token) {
      return;
    }

    this.updatePresence(flags.some(Boolean));
  }

  updatePresence(isAway) {
    const { session } = this;

    if (!isAway) {
      session.awaySince = null;

      if (session.paused) {
        this.resumeFromPause();
      }

      return;
    }

    if (!session.awaySince) {
      session.awaySince = Date.now();
    }

    // A reload only takes a moment, so the pause starts after a short grace time.
    const away = Date.now() - session.awaySince;

    if (!session.paused && away >= CONFIG.AWAY_GRACE_MS) {
      this.pauseGame();
    }
  }

  pauseGame() {
    const { app, session } = this;
    const pause = app.modals.pause;
    const spectator = session.isSpectator;

    session.paused = true;
    app.board.lock(true);

    pause.setText(spectator
      ? 'A player lost connection. Waiting for them to reconnect…'
      : 'Your opponent lost connection. Waiting for them to reconnect…');
    pause.setButtonLabel('btn-pause-quit', spectator ? 'STOP WATCHING' : 'QUIT');

    app.game.setTurnLabel('Game paused');
    app.openModal(MODAL.PAUSE);

    this.renderPauseTimer();
    clearInterval(this.pauseTimer);
    this.pauseTimer = setInterval(() => this.renderPauseTimer(), CONFIG.PAUSE_TICK_MS);
  }

  renderPauseTimer() {
    const { app, session } = this;

    if (!session.paused || !session.awaySince) {
      return;
    }

    const left = CONFIG.RECONNECT_MS - (Date.now() - session.awaySince);

    if (left <= 0) {
      this.reconnectExpired();
      return;
    }

    const seconds = Math.ceil(left / 1000);
    const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

    app.modals.pause.setCode(clock);
  }

  stopPauseTimer() {
    clearInterval(this.pauseTimer);
    this.pauseTimer = null;
  }

  /** The other player is back: show whatever was on screen before the pause. */
  resumeFromPause() {
    const { app, session, rules } = this;

    this.stopPauseTimer();
    session.paused = false;
    session.awaySince = null;

    if (session.phase === PHASE.PLAYING) {
      app.closeModals();
      app.board.lock(false);
      this.refreshTurn();
    } else if (session.phase === PHASE.REMATCH) {
      app.openModal(MODAL.REMATCH);
    } else if (session.phase === PHASE.OVER) {
      const result = rules.evaluate(session.board);

      if (result) {
        this.setResultLabel(result.winner);
        this.openResult(result.winner);
      } else {
        app.closeModals();
      }
    }

    app.notify(session.isSpectator ? 'The players are back' : 'Your opponent is back', 'ok');
  }

  /** The reconnect time ran out: the game is over and the rooms are removed. */
  async reconnectExpired() {
    const { app, api, session } = this;

    if (session.phase === PHASE.IDLE) {
      return;
    }

    const spectator = session.isSpectator;
    const keys = spectator ? [] : this.roomKeys();

    this.stopPauseTimer();
    session.end();
    this.store.clear();

    const left = app.modals.left;

    left.setTitle(spectator ? 'GAME ENDED' : 'OPPONENT LEFT');
    left.setText(spectator
      ? 'The players did not reconnect in time.'
      : 'Your opponent did not reconnect within 5 minutes, so the game has ended.');
    app.openModal(MODAL.LEFT);

    await Promise.allSettled(keys.map(key => api.reset(key)));
  }

  /** Every room this game left on the server: the rounds and the two marker rooms. */
  roomKeys() {
    const { session } = this;

    return [
      ...session.keys,
      session.awayKey(SEAT.HOST),
      session.awayKey(SEAT.GUEST)
    ];
  }

  // ==========================================================
  // ROUNDS
  // ==========================================================

  // ==========================================================
  // SAVING AND RESTORING (a reload or a closed tab must not reset the game)
  // ==========================================================

  persist() {
    this.store.save(this.session.snapshot());
  }

  async restoreSession() {
    const saved = this.store.loadForTab();

    if (saved) {
      await this.tryResume(saved);
    } else {
      await this.refreshResumeOffers();
    }
  }

  /** The tab was closed: list the games that can still be rejoined. */
  async refreshResumeOffers() {
    const { app, api, store } = this;

    try {
      const checked = await Promise.all(store.listResumable().map(async saved => {
        if (saved.phase === PHASE.LOBBY) {
          return saved;
        }

        const board = await api.getBoard(saved.key).catch(() => undefined);

        if (board === null) {
          store.remove(saved.id);
          return null;
        }

        return saved;
      }));

      app.landing.setResumeOffers(
        checked.filter(Boolean).map(saved => ({
          id: saved.id,
          label: saved.role === ROLE.SPECTATOR
            ? `KEEP WATCHING ${saved.baseKey}`
            : `RECONNECT ${saved.baseKey}`
        }))
      );
    } catch {
      app.landing.setResumeOffers([]);
    }
  }

  async resumeSaved(id) {
    const { app } = this;
    const saved = this.store.adopt(id);

    if (!saved) {
      app.landing.setMessage('That game is no longer available.');
      await this.refreshResumeOffers();
      return;
    }

    await this.tryResume(saved);
  }

  async tryResume(saved) {
    const { app } = this;

    try {
      const resumed = await this.resume(saved);

      if (!resumed) {
        this.store.clear();
        app.landing.setMessage('Your previous game has ended.');
        await this.refreshResumeOffers();
      }
    } catch {
      app.landing.setMessage('Cannot reach the server. Reload to continue your game.');
    }
  }

  /** Brings back a saved game. Returns false when the game no longer exists on the server. */
  async resume(saved) {
    const { app, api, session } = this;

    if (saved.phase === PHASE.LOBBY) {
      session.restore(saved);
      app.landing.setResumeOffers([]);
      app.modals.lobby.setCode(saved.baseKey);
      app.openModal(MODAL.LOBBY);
    } else {
      const board = await api.getBoard(saved.key);

      if (!board) {
        return false;
      }

      session.restore(saved);
      app.landing.setResumeOffers([]);
      this.showRestoredBoard(board);
    }

    this.persist();
    this.announceBack();
    this.runLoop(session.token);
    return true;
  }

  showRestoredBoard(board) {
    const { app, session, rules } = this;
    const wasPlaying = session.phase === PHASE.PLAYING;

    app.showView(VIEW.GAME);
    app.closeModals();
    app.game.setRoom(session.baseKey);
    app.board.clear();
    this.renderScoreboard();

    session.board = rules.emptyBoard();
    this.applyBoard(board);

    if (wasPlaying) {
      // applyBoard already showed the turn, or finished the game and counted it once.
      return;
    }

    const result = rules.evaluate(board);

    if (!result) {
      session.phase = PHASE.PLAYING;
      this.refreshTurn();
      return;
    }

    // The game was already over: its result is in the saved scores, so it is not counted again.
    app.board.lock(true);

    if (result.line) {
      app.board.highlight(result.line);
    }

    this.setResultLabel(result.winner);

    if (session.phase === PHASE.REMATCH) {
      app.openModal(MODAL.REMATCH);
    } else {
      this.openResult(result.winner);
    }
  }

  // ==========================================================
  // ROUNDS
  // ==========================================================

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
    this.persist();
  }

  startRound(key, mark) {
    this.session.startRound(key, mark, this.rules.emptyBoard());

    this.app.closeModals();
    this.app.board.clear();

    this.renderScoreboard();
    this.refreshTurn();
    this.persist();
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

  // ==========================================================
  // BOARD UPDATES AND RESULTS
  // ==========================================================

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
    this.persist();

    this.setResultLabel(winner);

    if (line) {
      app.board.highlight(line);
      await sleep(CONFIG.STAMP_MS);
    }

    await sleep(CONFIG.END_DELAY_MS);

    if (token === session.token && session.phase === PHASE.OVER && !session.paused) {
      this.openResult(winner);
    }
  }

  setResultLabel(winner) {
    this.app.game.setTurnLabel(
      winner ? `${winner} wins!` : 'It’s a draw',
      winner ? `m${winner}` : ''
    );
  }

  openResult(winner) {
    const { app, session } = this;
    const result = app.modals.result;
    const spectator = session.isSpectator;

    result.setTitle(this.resultTitle(winner));
    result.setText(spectator
      ? `${this.resultText(winner)} Waiting to see if the players go again…`
      : this.resultText(winner));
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

  // ==========================================================
  // PLAYER ACTIONS
  // ==========================================================

  async handleCellClick(index) {
    const { app, session, rules } = this;

    if (session.phase !== PHASE.PLAYING) {
      return;
    }

    if (session.isSpectator) {
      app.notify('You are watching this game');
      return;
    }

    if (session.paused) {
      app.notify('Game paused: waiting for your opponent');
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

  /** The first player to press becomes X and waits; the second one starts the round. */
  async playAgain() {
    const { app, api, session } = this;
    const nextKey = session.roundKey(session.round + 1);

    const mark = await api.createGame(nextKey);
    session.keys.push(nextKey);

    if (mark === SERVER.SECOND) {
      this.startRound(nextKey, mark);
    } else if (mark === SERVER.FIRST) {
      session.phase = PHASE.REMATCH;
      this.persist();
      app.openModal(MODAL.REMATCH);
    } else {
      app.notify('Could not start a new round');
    }
  }

  // ==========================================================
  // QUITTING
  // ==========================================================

  askQuit() {
    const { app, session } = this;

    app.modals.quit.setText(
      session.isSpectator
        ? 'You will stop watching this game.'
        : 'This ends the game for both players.'
    );

    app.openModal(MODAL.QUIT);
  }

  /** Go back to whatever was on screen before the quit question. */
  cancelQuit() {
    const { app, session } = this;

    if (session.paused) {
      app.openModal(MODAL.PAUSE);
    } else if (session.phase === PHASE.OVER) {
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

    this.stopPauseTimer();
    session.end();
    this.store.clear();

    left.setTitle(session.isSpectator ? 'GAME ENDED' : 'OPPONENT LEFT');
    left.setText(
      session.isSpectator
        ? 'The players left the game.'
        : 'The other player left, so the game has ended.'
    );

    app.openModal(MODAL.LEFT);
  }

  /** Players remove their rooms from the server; spectators just leave. */
  async goHome() {
    const { app, api, session } = this;
    const keys = session.isSpectator ? [] : this.roomKeys();

    this.stopPauseTimer();
    session.end();
    this.store.clear();
    session.keys = [];

    app.showView(VIEW.LANDING);
    app.closeModals();
    app.board.clear();

    await Promise.allSettled(keys.map(key => api.reset(key)));
    await this.refreshResumeOffers();
  }

}
