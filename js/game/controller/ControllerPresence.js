import { CONFIG, MODAL, PHASE, SEAT } from '../../config.js';
import { sleep } from '../../utils.js';

export class ControllerPresence {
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
    const { api, session } = this;

    if (session.phase === PHASE.IDLE) {
      return;
    }

    const spectator = session.isSpectator;
    const keys = spectator ? [] : this.roomKeys();

    this.stopPauseTimer();
    session.end();
    this.store.clear();

    this.showFinalScore(
      spectator ? 'GAME ENDED' : 'OPPONENT LEFT',
      spectator
        ? 'The players did not reconnect in time.'
        : 'Your opponent did not reconnect within 5 minutes.'
    );

    await Promise.allSettled(keys.map(key => api.reset(key)));
  }

  /** Every room this game left on the server: the rounds and the two marker rooms. */
}
