import { PHASE, ROLE } from '../config.js';

export class GameSession {

  constructor() {
    this.token = 0;
    this.clear();
  }

  // ---------- Initialization ----------

  clear() {
    Object.assign(this, {
      role: ROLE.PLAYER,
      baseKey: '',
      key: '',
      keys: [],
      round: 1,
      myMark: null,
      board: [],
      phase: PHASE.IDLE,
      sending: false,
      scores: { you: 0, opp: 0, draws: 0 }
    });
  }

  // ---------- Session management ----------

  /** A new room starts: the token changes so older polling loops stop. */
  begin({ role, code, mark, phase, board }) {
    this.token++;

    Object.assign(this, {
      role,
      baseKey: code,
      key: code,
      keys: [code],
      round: 1,
      myMark: mark,
      board,
      phase,
      sending: false,
      scores: { you: 0, opp: 0, draws: 0 }
    });
  }

  startRound(key, mark, board) {
    Object.assign(this, {
      key,
      myMark: mark,
      round: this.round + 1,
      board,
      phase: PHASE.PLAYING
    });
  }

  end() {
    this.token++;
    this.phase = PHASE.IDLE;
  }

  get isSpectator() {
    return this.role === ROLE.SPECTATOR;
  }

  roundKey(round) {
    return `${this.baseKey}-${round}`;
  }

  recordResult(winner) {
    if (this.isSpectator) {
      return;
    }

    if (!winner) {
      this.scores.draws++;
    } else if (winner === this.myMark) {
      this.scores.you++;
    } else {
      this.scores.opp++;
    }
  }

}
