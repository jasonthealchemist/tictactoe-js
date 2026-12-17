import { PHASE, ROLE } from '../config.js';

const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 10);

const gameIdFor = key => {
  let state = 0x811c9dc5;
  const input = String(key || '');

  for (let i = 0; i < input.length; i++) {
    state ^= input.charCodeAt(i);
    state = Math.imul(state, 0x01000193) >>> 0;
  }

  state = state || 1;

  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };

  const block = () => next().toString(16).padStart(8, '0');
  const a = block();
  const b = block();
  const c = block();
  const d = block();
  const e = block();
  const variant = ((parseInt(c[0], 16) & 3) | 8).toString(16);

  return `${a}-${b.slice(0, 4)}-4${b.slice(5)}-${variant}${c.slice(1, 4)}-${d}${e.slice(0, 4)}`;
};

export class GameSession {

  constructor() {
    this.token = 0;
    this.clear();
  }


  clear() {
    Object.assign(this, {
      id: '',
      role: ROLE.PLAYER,
      seat: null,
      baseKey: '',
      key: '',
      gameId: '',
      keys: [],
      round: 1,
      myMark: null,
      board: [],
      phase: PHASE.IDLE,
      sending: false,
      scores: { you: 0, opp: 0, draws: 0 }
    });
  }



  begin({ role, seat = null, code, key = code, round = 1, mark, phase, board }) {
    this.token++;

    Object.assign(this, {
      id: newId(),
      role,
      seat,
      baseKey: code,
      key,
      gameId: gameIdFor(key),
      keys: [key],
      round,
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
      gameId: gameIdFor(key),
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



  snapshot() {
    return {
      id: this.id,
      role: this.role,
      seat: this.seat,
      baseKey: this.baseKey,
      key: this.key,
      gameId: this.gameId,
      keys: [...this.keys],
      round: this.round,
      myMark: this.myMark,
      phase: this.phase,
      scores: { ...this.scores }
    };
  }


  restore(saved) {
    this.token++;

    const scores = saved.scores || {};

    Object.assign(this, {
      id: saved.id,
      role: saved.role === ROLE.SPECTATOR ? ROLE.SPECTATOR : ROLE.PLAYER,
      seat: saved.seat || null,
      baseKey: saved.baseKey,
      key: saved.key || saved.baseKey,
      gameId: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(saved.gameId || '')
        ? saved.gameId
        : gameIdFor(saved.key || saved.baseKey),
      keys: [...saved.keys],
      round: saved.round || 1,
      myMark: saved.myMark || null,
      board: [],
      phase: Object.values(PHASE).includes(saved.phase) ? saved.phase : PHASE.PLAYING,
      sending: false,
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
