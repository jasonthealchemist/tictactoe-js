import { CONFIG, MODAL, PHASE, ROLE, SEAT, SERVER } from '../../config.js';

export class ControllerLobby {
  /** A slice of a UUID: unique, but short enough to share. */
  generateRoomCode() {
    return crypto
      .randomUUID()
      .replace(/-/g, '')
      .slice(0, CONFIG.ROOM_CODE_LENGTH)
      .toUpperCase();
  }

  async copyCode() {
    try {
      await navigator.clipboard.writeText(this.session.baseKey);
      this.app.notify('Room code copied', 'ok');
    } catch {
      this.app.notify('Select the code and copy it');
    }
  }

  // ==========================================================
  // LANDING ACTIONS (create, join, watch)
  // ==========================================================

  async createRoom() {
    const { app, api } = this;

    app.landing.setMessage('');

    const code = this.generateRoomCode();
    const mark = await api.createGame(code);

    if (mark !== SERVER.FIRST) {
      app.landing.setMessage('Could not create the room. Try again.');
      return;
    }

    this.beginSession(ROLE.PLAYER, code, SERVER.FIRST, PHASE.LOBBY, SEAT.HOST);
    app.modals.lobby.setCode(code);
    app.openModal(MODAL.LOBBY);
  }

  async joinRoom() {
    const { app, api } = this;
    const code = app.landing.getCode();

    if (!code) {
      app.landing.setMessage('Type the room code first.');
      return;
    }

    // Typing the code of a game we were already in means "reconnect", not "join".
    const saved = this.store.findByCode(code);

    if (saved) {
      await this.resumeSaved(saved.id);
      return;
    }

    const mark = await api.createGame(code);

    if (mark === SERVER.SECOND) {
      this.beginSession(ROLE.PLAYER, code, mark, PHASE.PLAYING, SEAT.GUEST);
      this.enterGame();
    } else if (mark === SERVER.FIRST) {
      // We accidentally created a new room, so remove it again.
      await api.reset(code);
      app.landing.setMessage('Room not found. Check the code or create a room.');
    } else {
      app.landing.setMessage('That room already has two players. Press Watch to spectate.');
    }
  }

  async watchRoom() {
    const { app, api } = this;
    const code = app.landing.getCode();

    if (!code) {
      app.landing.setMessage('Type the room code first.');
      return;
    }

    const started = await api.isStarted(code);

    if (!started) {
      app.landing.setMessage('No running game with that code.');
      return;
    }

    // Rooms of finished rounds stay on the server, so start at the newest round.
    const round = await this.latestRound(code);

    this.beginSession(ROLE.SPECTATOR, code, null, PHASE.PLAYING, null, round);
    this.enterGame();
  }

  async latestRound(code) {
    let round = 1;

    while (await this.api.isStarted(`${code}-${round + 1}`)) {
      round++;
    }

    return round;
  }

  // ==========================================================
  // POLLING (one loop per session, a different job in each phase)
  // ==========================================================

}
