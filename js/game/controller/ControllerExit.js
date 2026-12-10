import { MODAL, PHASE, VIEW } from '../../config.js';

export class ControllerExit {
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
    const { session } = this;

    if (session.phase === PHASE.IDLE) {
      return;
    }

    this.stopPauseTimer();
    session.end();
    this.store.clear();

    this.showFinalScore(
      session.isSpectator ? 'GAME ENDED' : 'OPPONENT LEFT',
      session.isSpectator
        ? 'The players left the game.'
        : 'The other player left.'
    );
  }

  /** Show the reason and the match score before the players return home. */
  showFinalScore(title, reason) {
    const { app, session } = this;
    const left = app.modals.left;
    const { you, opp, draws } = session.scores;

    left.setTitle(title);
    if (session.isSpectator) {
      left.setText(reason);
    } else {
      left.setHighlightedText(
        reason,
        `FINAL SCORE\nYOU ${you} - ${opp} OPP\nDRAWS ${draws}`
      );
    }

    app.openModal(MODAL.LEFT);
  }

  /** Players see the final tally after confirming that they want to quit. */
  async confirmQuit() {
    const { api, session } = this;
    const livePhases = [PHASE.PLAYING, PHASE.OVER, PHASE.REMATCH];

    if (session.isSpectator || !livePhases.includes(session.phase)) {
      await this.goHome();
      return;
    }

    const keys = this.roomKeys();

    this.stopPauseTimer();
    session.end();
    this.store.clear();

    this.showFinalScore('YOU QUIT', 'You left the game.');
    await Promise.allSettled(keys.map(key => api.reset(key)));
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
