import { CONFIG, MODAL, PHASE, SERVER, VIEW } from '../../config.js';
import { formatDateSave } from '../../services/HistoryApi.js';
import { sleep } from '../../utils.js';

export class ControllerGameplay {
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
    this.history.recordRoom(this.session.gameId, this.session.baseKey);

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

    if (token === session.token && session.phase === PHASE.OVER) {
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

  async handleCellClick(index) {
    const { session, rules } = this;

    if (session.phase !== PHASE.PLAYING) {
      return;
    }

    if (session.isSpectator) {
      this.app.notify('You are watching this game');
      return;
    }

    if (rules.nextMark(session.board) !== session.myMark) {
      this.app.notify('Wait for your opponent’s move');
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
        await this.saveRecord(index);
      } else {
        this.app.notify('That square is taken');
      }
    } catch {
      app.notify('Cannot reach the server');
    }

    session.sending = false;
  }

  async saveRecord(index) {
    const { app, history, session } = this;

    try {
      history.recordRoom(session.gameId, session.baseKey);
      await history.saveMove({
        gameid: session.gameId,
        playerid: history.playerId(),
        playerName: history.playerName() || `Player ${session.myMark}`,
        symbol: session.myMark,
        location: index,
        datesave: formatDateSave()
      });
    } catch (error) {
      app.notify(error.message || 'Record could not be saved.');
    }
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
      this.persist();
      app.openModal(MODAL.REMATCH);
    } else {
      app.notify('Could not start a new round');
    }
  }

}
