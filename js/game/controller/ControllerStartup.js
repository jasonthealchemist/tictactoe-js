import { VIEW } from '../../config.js';

export class ControllerStartup {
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

    modals.quit.onClick('btn-quit-yes', () => this.confirmQuit());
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

}
