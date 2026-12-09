'use strict';

class GameController {
  constructor(app, api, rules, session) { Object.assign(this, { app, api, rules, session }); }

  start() { 
    this.bindEvents(); 
    this.app.showView('landing'); 
  }

  bindEvents() {
    const { landing, game, modals } = this.app;
    landing.onCreate(() => this.safely(() => this.createRoom()));
    landing.onJoin(() => this.safely(() => this.joinRoom()));
    landing.onWatch(() => this.safely(() => this.watchRoom()));
    game.board.onCellClick(index => this.handleCellClick(index));
    game.onCopy(() => this.copyCode());
    game.onQuit(() => this.askQuit());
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
    try { await action(); } catch { this.app.landing.setMessage('Cannot reach the server. Is Payara running?'); this.app.notify('Cannot reach the server'); }
  }
  generateRoomCode() { return crypto.randomUUID().replace(/-/g, '').slice(0, CONFIG.ROOM_CODE_LENGTH).toUpperCase(); }   // a slice of a UUID: unique, but short enough to share

  /* ----- landing actions ----- */
  async createRoom() {
    const { app, api } = this;
    app.landing.setMessage('');
    const code = this.generateRoomCode();
    if (await api.createGame(code) !== SERVER.FIRST) return app.landing.setMessage('Could not create the room. Try again.');
    this.beginSession(ROLE.PLAYER, code, SERVER.FIRST, PHASE.LOBBY);
    app.modals.lobby.setCode(code);
    app.openModal('lobby');
  }
  async joinRoom() {
    const { app, api } = this, code = app.landing.getCode();
    if (!code) return app.landing.setMessage('Type the room code first.');
    const mark = await api.createGame(code);
    if (mark === SERVER.SECOND) { this.beginSession(ROLE.PLAYER, code, mark, PHASE.PLAYING); this.enterGame(); }
    else if (mark === SERVER.FIRST) { await api.reset(code); app.landing.setMessage('Room not found. Check the code or create a room.'); }   // we accidentally created it, so remove it again
    else app.landing.setMessage('That room already has two players. Press Watch to spectate.');
  }
  async watchRoom() {
    const { app, api } = this, code = app.landing.getCode();
    if (!code) return app.landing.setMessage('Type the room code first.');
    if (!await api.isStarted(code)) return app.landing.setMessage('No running game with that code.');
    this.beginSession(ROLE.SPECTATOR, code, null, PHASE.PLAYING);
    this.enterGame();
  }
  async copyCode() {
    try { await navigator.clipboard.writeText(this.session.baseKey); this.app.notify('Room code copied', 'ok'); } catch { this.app.notify('Select the code and copy it'); }
  }

  /* ----- polling: one loop per session, a different job in each phase ----- */
  beginSession(role, code, mark, phase) {
    this.session.begin({ role, code, mark, phase, board: this.rules.emptyBoard() });
    this.runLoop(this.session.token);
  }
  async runLoop(token) {
    while (token === this.session.token) {
      try { await this.tick(token); } catch { this.app.notify('Cannot reach the server'); }
      await sleep(CONFIG.POLL_MS);
    }
  }
  async tick(token) {
    const { session, api } = this, { phase, key } = session;
    if (phase === PHASE.LOBBY) {
      if (await api.isStarted(key) && token === session.token) this.enterGame();
    } else if (phase === PHASE.PLAYING || phase === PHASE.OVER) {
      const board = await api.getBoard(key);
      if (token !== session.token || key !== session.key) return;
      if (board) this.applyBoard(board); else this.opponentLeft();      // a missing board means the other player quit
    } else if (phase === PHASE.REMATCH) {
      const next = session.roundKey(session.round + 1);
      const [started, board] = await Promise.all([api.isStarted(next), api.getBoard(key)]);
      if (token !== session.token || phase !== session.phase) return;
      if (!board) this.opponentLeft(); else if (started) this.startRound(next, SERVER.FIRST);
    }
  }

  /* ----- rounds ----- */
  enterGame() {
    const { app, session } = this;
    session.phase = PHASE.PLAYING;
    session.board = this.rules.emptyBoard();
    app.showView('game');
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
    const { session } = this;
    this.app.scoreboard.update({ spectator: session.isSpectator, myMark: session.myMark, scores: session.scores });
  }
  refreshTurn() {
    const { app, session, rules } = this, next = rules.nextMark(session.board), mine = next === session.myMark;
    const text = session.isSpectator ? `${next}’s turn [${next}]` : mine ? `Your turn [${next}]` : `Opponent’s turn [${next}]`;
    app.game.setTurnLabel(text, `m${next}`);
    app.board.setTurn(!session.isSpectator && mine ? session.myMark : '');
  }
  applyBoard(board) {
    const { app, session, rules } = this;
    board.forEach((mark, index) => { if (mark && mark !== session.board[index]) app.board.placeMark(index, mark); });
    session.board = board;
    if (session.phase !== PHASE.PLAYING) return;
    const result = rules.evaluate(board);
    if (result) this.finishGame(result); else this.refreshTurn();
  }
  async finishGame({ winner, line }) {
    const { app, session } = this, token = session.token;
    session.phase = PHASE.OVER;
    app.board.lock(true);
    session.recordResult(winner);
    this.renderScoreboard();
    app.game.setTurnLabel(winner ? `${winner} wins!` : 'It’s a draw', winner ? `m${winner}` : '');
    if (line) { app.board.highlight(line); await sleep(CONFIG.STAMP_MS); }
    await sleep(CONFIG.END_DELAY_MS);
    if (token === session.token && session.phase === PHASE.OVER) this.openResult(winner);
  }
  openResult(winner) {
    const { app, session } = this, result = app.modals.result, spectator = session.isSpectator;
    result.setTitle(!winner ? 'DRAW!' : spectator ? `${winner} WINS` : winner === session.myMark ? 'YOU WIN!' : 'YOU LOST');
    result.setText(!winner ? 'The board is full and nobody got three in a row.' : `Three ${winner} in a row.`);
    result.setButtonVisible('btn-again', !spectator);
    result.setButtonLabel('btn-result-quit', spectator ? 'STOP WATCHING' : 'QUIT');
    app.openModal('result');
  }

  /* ----- player actions ----- */
  async handleCellClick(index) {
    const { app, api, session, rules } = this;
    if (session.phase !== PHASE.PLAYING) return;
    if (session.isSpectator) return app.notify('You are watching this game');
    if (rules.nextMark(session.board) !== session.myMark) return app.notify('Wait for your opponent’s move');
    if (session.board[index] || session.sending) return app.notify('That square is taken');
    session.sending = true;
    try {
      const board = await api.move(session.key, session.myMark, Math.floor(index / CONFIG.SIZE), index % CONFIG.SIZE);
      if (board) this.applyBoard(board); else app.notify('That square is taken');
    } catch { app.notify('Cannot reach the server'); }
    session.sending = false;
  }
  async playAgain() {
    const { app, api, session } = this, next = session.roundKey(session.round + 1);
    const mark = await api.createGame(next);       // the first to press becomes X and waits; the second one starts the round
    session.keys.push(next);
    if (mark === SERVER.SECOND) this.startRound(next, mark);
    else if (mark === SERVER.FIRST) { session.phase = PHASE.REMATCH; app.openModal('rematch'); }
    else app.notify('Could not start a new round');
  }
  askQuit() {
    this.app.modals.quit.setText(this.session.isSpectator ? 'You will stop watching this game.' : 'This ends the game for both players.');
    this.app.openModal('quit');
  }
  cancelQuit() {                                   // go back to whatever was on screen before the quit question
    const { app, session } = this;
    if (session.phase === PHASE.OVER) app.openModal('result');
    else if (session.phase === PHASE.REMATCH) app.openModal('rematch');
    else app.closeModals();
  }
  opponentLeft() {
    const { app, session } = this;
    if (session.phase === PHASE.IDLE) return;
    session.end();
    app.modals.left.setTitle(session.isSpectator ? 'GAME ENDED' : 'OPPONENT LEFT');
    app.modals.left.setText(session.isSpectator ? 'The players left the game.' : 'The other player left, so the game has ended.');
    app.openModal('left');
  }
  async goHome() {                                 // players remove their rooms from the server; spectators just leave
    const { app, api, session } = this, keys = session.isSpectator ? [] : [...session.keys];
    session.end();
    session.keys = [];
    app.showView('landing');
    app.closeModals();
    app.board.clear();
    await Promise.allSettled(keys.map(key => api.reset(key)));
  }
}
