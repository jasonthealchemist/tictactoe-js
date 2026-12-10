import { CONFIG, PHASE, SERVER } from '../../config.js';
import { sleep } from '../../utils.js';

export class ControllerSession {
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

  async followRematch(token) {
    const { app, session, api } = this;
    const nextKey = session.roundKey(session.round + 1);
    const started = await api.isStarted(nextKey);

    if (started && token === session.token && session.phase === PHASE.OVER) {
      this.startRound(nextKey, null);
      app.notify('A new round started', 'ok');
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
    } else {
      await this.checkPresence(token);
    }
  }

}
