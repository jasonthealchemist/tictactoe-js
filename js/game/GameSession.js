import { AWAY_MARKER, PHASE, ROLE } from '../config.js';

const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 10);

export class GameSession {

  constructor() {
    this.token = 0;
    this.clear();
  }

  // ---------- Initialization ----------

  clear() {
    Object.assign(this, {
      id: '',
      role: ROLE.PLAYER,
      seat: null,
      baseKey: '',
      key: '',
      keys: [],
      round: 1,
      myMark: null,
      board: [],
      phase: PHASE.IDLE,
      sending: false,
      paused: false,
      awaySince: null,
      scores: { you: 0, opp: 0, draws: 0 }
    });
  }

  // ---------- Session management ----------

  /** A new room starts: the token changes so older polling loops stop. */
  begin({ role, seat = null, code, key = code, round = 1, mark, phase, board }) {
    this.token++;

    Object.assign(this, {
      id: newId(),
      role,
      seat,
      baseKey: code,
      key,
      keys: [key],
      round,
      myMark: mark,
      board,
      phase,
      sending: false,
      paused: false,
      awaySince: null,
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
    this.paused = false;
    this.awaySince = null;
  }

  // ---------- Saving and restoring ----------

  /** Everything needed to bring this game back after a reload. */
  snapshot() {
    return {
      id: this.id,
      role: this.role,
      seat: this.seat,
      baseKey: this.baseKey,
      key: this.key,
      keys: [...this.keys],
      round: this.round,
      myMark: this.myMark,
      phase: this.phase,
      scores: { ...this.scores }
    };
  }

  /** Loads a saved game. A new token stops any older polling loop. */
  restore(saved) {
    this.token++;

    const scores = saved.scores || {};

    Object.assign(this, {
      id: saved.id,
      role: saved.role === ROLE.SPECTATOR ? ROLE.SPECTATOR : ROLE.PLAYER,
      seat: saved.seat || null,
      baseKey: saved.baseKey,
      key: saved.key || saved.baseKey,
      keys: [...saved.keys],
      round: saved.round || 1,
      myMark: saved.myMark || null,
      board: [],
      phase: Object.values(PHASE).includes(saved.phase) ? saved.phase : PHASE.PLAYING,
      sending: false,
      paused: false,
      awaySince: null,
      scores: {
        you: scores.you || 0,
        opp: scores.opp || 0,
        draws: scores.draws || 0
      }
    });
  }

  get isSpectator() {
    return this.role === ROLE.SPECTATOR;
  }

  roundKey(round) {
    return `${this.baseKey}-${round}`;
  }

  /** The "this player's tab is gone" room of a seat. */
  awayKey(seat) {
    return `${this.baseKey}-${AWAY_MARKER}-${seat}`;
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
