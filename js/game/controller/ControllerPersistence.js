import { MODAL, PHASE, ROLE, SEAT, VIEW } from '../../config.js';
import { sleep } from '../../utils.js';

export class ControllerPersistence {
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

}
