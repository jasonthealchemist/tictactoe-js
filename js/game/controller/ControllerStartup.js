import { CONFIG, VIEW } from '../../config.js';

export class ControllerStartup {

  async start() {
    this.bindEvents();
    this.app.showView(VIEW.LANDING);
    this.app.landing.setName(this.history.playerName());
    await this.restoreSession();
  }

  bindEvents() {
    this.bindLandingEvents();
    this.bindGameEvents();
    this.bindHistoryEvents();
    this.bindModalEvents();
  }

  bindLandingEvents() {
    const { landing } = this.app;

    landing.onCreate(() => this.safely(() => this.createRoom()));
    landing.onJoin(() => this.safely(() => this.joinRoom()));
    landing.onWatch(() => this.safely(() => this.watchRoom()));
    landing.onHistory(() => this.openHistory());
    landing.onName(name => this.history.setPlayerName(name));
    landing.onResume(id => this.safely(() => this.resumeSaved(id)));
  }

  bindGameEvents() {
    const { game } = this.app;

    game.board.onCellClick(index => this.handleCellClick(index));
    game.onCopy(() => this.copyCode());
    game.onQuit(() => this.askQuit());
  }

  bindHistoryEvents() {
    const { historyView } = this.app;

    historyView.onSelect(gameid => this.openGame(gameid));
    historyView.onSelectRoom(room => this.openRoom(room));
    historyView.onBack(() => this.backFromHistory());
    historyView.onReplay(() => this.replayGame());
    historyView.onMode(mode => this.openHistory(mode));
    historyView.onBackRooms(() => this.openHistory('room'));
    historyView.onBackList(() => {
      this.stopReplay();
      historyView.clearGame();
    });
    historyView.onPlayerChange(playerid => this.renderPlayerGames(playerid));
  }

  async openHistory(mode = 'player') {
    const { app } = this;

    this.stopReplay();
    this.historyMode = mode;
    this.historyRoom = null;
    this.gameMoves = {};
    this.historyRows = [];

    app.showView(VIEW.HISTORY);
    app.historyView.setMode(mode);
    app.historyView.setPlayerSelectVisible(mode === 'player');
    app.historyView.setRoomsBackVisible(false);
    app.historyView.clearGame();
    app.historyView.setMessage('');

    if (mode === 'room') {
      await this.openRoomList();
    } else {
      await this.openPlayerList();
    }
  }

  async openPlayerList() {
    const { app, history } = this;

    try {
      const games = await history.getAllGames();
      const mine = history.playerId();
      await this.loadGames(games.map(game => game.gameid));

      this.players = this.discoverPlayers();
      this.selectedPlayerId = this.players.some(p => p.playerid === mine)
        ? mine
        : (this.players[0]?.playerid || mine);
      app.historyView.showPlayers(this.players, this.selectedPlayerId);

      await this.renderPlayerGames(this.selectedPlayerId);
    } catch (error) {
      app.historyView.showGameRows([]);
      app.historyView.setSummary('');
      app.historyView.setMessage(error.message || 'Record not found.');
    }
  }

  async renderPlayerGames(playerid) {
    const { app, history } = this;

    this.stopReplay();
    this.selectedPlayerId = playerid;
    this.historyRoom = null;
    app.historyView.clearGame();
    app.historyView.setMessage('');
    app.historyView.setGamesTitle(this.selectedPlayerName());

    let won = 0;
    let lost = 0;
    let drawn = 0;

    try {
      const games = await history.getPlayerGames(playerid);
      const entries = await this.loadGames(games.map(game => game.gameid));

      const rows = entries.map((entry, index) => {
        const result = this.resultForPlayer(entry.moves, playerid);

        if (result.kind === 'win') won++;
        if (result.kind === 'loss') lost++;
        if (result.kind === 'draw') drawn++;

        return {
          gameid: entry.gameid,
          label: `GAME ${index + 1}`,
          room: history.roomFor(entry.gameid) || 'NO ROOM',
          opponent: result.opponent,
          resultLabel: result.label,
          resultKind: result.kind,
          date: entry.moves[0]?.datesave || '',
          movesCount: entry.moves.length
        };
      });

      this.historyRows = rows;
      app.historyView.setSummary(`PLAYED ${rows.length} · WON ${won} · LOST ${lost} · DRAW ${drawn}`);
      app.historyView.showGameRows(rows);

      if (rows.length === 0) {
        app.historyView.setMessage('No games yet.');
      }
    } catch (error) {
      this.historyRows = [];
      app.historyView.showGameRows([]);
      app.historyView.setSummary('PLAYED 0 · WON 0 · LOST 0 · DRAW 0');
      app.historyView.setMessage(error.message || 'Record not found.');
    }
  }

  discoverPlayers() {
    const { history } = this;
    const byId = new Map();

    Object.values(this.gameMoves || {}).forEach(moves => {
      moves.forEach(move => {
        if (move.playerid && !byId.has(move.playerid)) {
          byId.set(move.playerid, {
            playerid: move.playerid,
            name: move.playerName || `Player ${move.symbol}`
          });
        }
      });
    });

    const mine = history.playerId();
    const myName = history.playerName();

    if (!byId.has(mine) && myName) {
      byId.set(mine, { playerid: mine, name: myName });
    }

    const players = [...byId.values()];

    players.sort((a, b) =>
      Number(b.playerid === mine) - Number(a.playerid === mine) || a.name.localeCompare(b.name));

    return players;
  }

  selectedPlayerName() {
    const { history } = this;
    const found = (this.players || []).find(player => player.playerid === this.selectedPlayerId);

    if (found && found.playerid !== history.playerId()) {
      return found.name;
    }

    return history.playerName();
  }

  async openRoomList() {
    const { app, history } = this;

    app.historyView.setTitle('MATCH HISTORY');

    try {
      const games = await history.getAllGames();
      const entries = await this.loadGames(games.map(game => game.gameid));

      this.rooms = this.groupByRoom(entries);

      const rows = this.rooms.map(room => ({
        room: room.room,
        games: room.games.length,
        playerX: room.playerX,
        playerO: room.playerO
      }));

      app.historyView.setSummary(`${rows.length} ROOMS · ${entries.length} GAMES PLAYED`);
      app.historyView.showRooms(rows);

      if (rows.length === 0) {
        app.historyView.setMessage('No games yet.');
      }
    } catch (error) {
      app.historyView.showRooms([]);
      app.historyView.setSummary('');
      app.historyView.setMessage(error.message || 'Record not found.');
    }
  }

  openRoom(room) {
    const { app } = this;
    const group = (this.rooms || []).find(entry => entry.room === room);

    if (!group) {
      return;
    }

    this.stopReplay();
    this.historyRoom = room;

    app.historyView.clearGame();
    app.historyView.setMessage('');
    app.historyView.setTitle(this.roomTitle(room));
    app.historyView.setSummary(`${this.roomTitle(room)} · ${group.games.length} GAMES PLAYED`);
    app.historyView.setRoomsBackVisible(true);

    const rows = group.games.map((entry, index) => {
      const result = this.resultAbsolute(entry.moves);

      return {
        gameid: entry.gameid,
        label: `GAME ${index + 1}`,
        room: group.room,
        opponent: `${this.nameOf(entry.moves, 'X')} vs ${this.nameOf(entry.moves, 'O')}`,
        resultLabel: result.label,
        resultKind: result.kind,
        date: entry.moves[0]?.datesave || '',
        movesCount: entry.moves.length
      };
    });

    this.historyRows = rows;
    app.historyView.showGameRows(rows);
  }

  async openGame(gameid) {
    const { app, history } = this;

    this.stopReplay();

    try {
      const moves = this.gameMoves[gameid] || await history.getGame(gameid);
      this.gameMoves[gameid] = moves;
      this.replayMoves = moves;

      const row = (this.historyRows || []).find(entry => entry.gameid === gameid);
      const label = row ? row.label : 'GAME';
      let heading;
      let outcome;

      if (this.historyMode === 'room') {
        const room = this.historyRoom || history.roomFor(gameid) || 'NO ROOM';
        const result = this.rules.evaluate(this.finalBoard(moves));

        heading = `${this.roomTitle(room)} · ${label}`;
        outcome = !result
          ? { text: `INCOMPLETE — NEXT TURN: ${this.nextTurnName(moves)}`, kind: 'playing' }
          : !result.winner
            ? { text: 'DRAW', kind: 'draw' }
            : { text: `${this.nameOf(moves, result.winner)} (${result.winner}) WON`, kind: 'win' };
      } else {
        const selectedId = this.selectedPlayerId || history.playerId();
        const isMe = selectedId === history.playerId();
        const result = this.resultForPlayer(moves, selectedId);
        const mine = moves.find(move => move.playerid === selectedId);
        const selectedName = mine ? this.nameOf(moves, mine.symbol) : 'YOU';

        heading = `${label} · ${this.roomTitle(history.roomFor(gameid) || 'NO ROOM')}`;
        outcome = {
          text: result.kind === 'playing'
              ? `INCOMPLETE — NEXT TURN: ${this.nextTurnName(moves)}`
              : result.kind === 'draw'
                ? 'DRAW'
                : result.kind === 'win'
                  ? (isMe ? 'YOU WIN!' : `${selectedName} WON`)
                  : (isMe ? 'YOU LOST' : `${selectedName} LOST`),
          kind: result.kind
        };
      }

      app.historyView.setMessage('');
      app.historyView.showGame(moves, heading, outcome);
    } catch (error) {
      app.historyView.setMessage(error.message || 'Record not found.');
    }
  }

  backFromHistory() {
    this.stopReplay();
    this.app.showView(VIEW.LANDING);
  }

  async loadGames(gameids) {
    const { history } = this;

    return Promise.all(gameids.map(async gameid => {
      if (this.gameMoves[gameid]) {
        return { gameid, moves: this.gameMoves[gameid] };
      }

      try {
        const moves = await history.getGame(gameid);
        this.gameMoves[gameid] = moves;
        return { gameid, moves };
      } catch {
        this.gameMoves[gameid] = [];
        return { gameid, moves: [] };
      }
    }));
  }

  groupByRoom(entries) {
    const byRoom = new Map();

    entries.forEach(entry => {
      const room = this.history.roomFor(entry.gameid) || 'NO ROOM';

      if (!byRoom.has(room)) {
        byRoom.set(room, { room, games: [], playerX: 'Player X', playerO: 'Player O' });
      }

      const group = byRoom.get(room);
      group.games.push(entry);

      const xMove = entry.moves.find(move => move.symbol === 'X');
      const oMove = entry.moves.find(move => move.symbol === 'O');

      if (xMove?.playerName) group.playerX = xMove.playerName;
      if (oMove?.playerName) group.playerO = oMove.playerName;
    });

    const rooms = [...byRoom.values()];

    rooms.sort((a, b) =>
      Number(a.room === 'NO ROOM') - Number(b.room === 'NO ROOM') || a.room.localeCompare(b.room));

    rooms.forEach(room => {
      room.games.sort((a, b) =>
        (a.moves[0]?.datesave || '').localeCompare(b.moves[0]?.datesave || ''));
    });

    return rooms;
  }

  roomTitle(room) {
    return room === 'NO ROOM' ? 'NO ROOM' : `ROOM ${room}`;
  }

  finalBoard(moves) {
    const board = Array(9).fill('');

    (moves || []).forEach(move => {
      board[move.location] = move.symbol;
    });

    return board;
  }

  nameOf(moves, symbol) {
    const move = (moves || []).find(entry => entry.symbol === symbol);

    return move?.playerName || `Player ${symbol}`;
  }

  opponentOf(moves, playerid) {
    const mine = (moves || []).find(move => move.playerid === playerid);

    if (!mine) {
      return '—';
    }

    return this.nameOf(moves, mine.symbol === 'X' ? 'O' : 'X');
  }

  nextTurnName(moves) {
    const list = moves || [];
    const xs = list.filter(move => move.symbol === 'X').length;
    const os = list.filter(move => move.symbol === 'O').length;
    const symbol = xs <= os ? 'X' : 'O';

    return `${this.nameOf(list, symbol)} (${symbol})`;
  }

  resultForPlayer(moves, playerid) {
    const result = this.rules.evaluate(this.finalBoard(moves));
    const opponent = this.opponentOf(moves, playerid);

    if (!result) {
      return { kind: 'playing', label: 'INCOMPLETE', opponent };
    }

    if (!result.winner) {
      return { kind: 'draw', label: `DRAW VS ${opponent}`, opponent };
    }

    const mine = (moves || []).find(move => move.playerid === playerid);
    const won = mine && mine.symbol === result.winner;

    return won
      ? { kind: 'win', label: `WIN VS ${opponent}`, opponent }
      : { kind: 'loss', label: `LOST TO ${opponent}`, opponent };
  }

  resultAbsolute(moves) {
    const result = this.rules.evaluate(this.finalBoard(moves));

    if (!result) {
      return { kind: 'playing', label: 'INCOMPLETE' };
    }

    if (!result.winner) {
      return { kind: 'draw', label: 'DRAW' };
    }

    return { kind: 'win', label: `${this.nameOf(moves, result.winner)} WON` };
  }

  replayGame() {
    const { app } = this;
    const moves = this.replayMoves || [];

    this.stopReplay();
    app.historyView.clearReplayBoard();

    if (moves.length === 0) {
      return;
    }

    app.historyView.setReplayPlaying(true);

    let index = 0;
    const step = () => {
      if (index >= moves.length) {
        this.replayTimer = null;
        app.historyView.setReplayPlaying(false);
        return;
      }

      const move = moves[index++];
      app.historyView.placeReplayMark(move.location, move.symbol);

      if (index >= moves.length) {
        this.replayTimer = null;
        app.historyView.setReplayPlaying(false);
        this.highlightReplayFinish();
        return;
      }

      this.replayTimer = setTimeout(step, CONFIG.REPLAY_MS);
    };

    step();
  }

  highlightReplayFinish() {
    const result = this.rules.evaluate(this.finalBoard(this.replayMoves));

    if (result && result.line) {
      this.app.historyView.highlightReplay(result.line);
    }
  }

  stopReplay() {
    if (this.replayTimer) {
      clearTimeout(this.replayTimer);
      this.replayTimer = null;
    }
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
  }

  async safely(action) {
    try {
      await action();
    } catch {
      this.app.landing.setMessage('Cannot reach the server. Is Payara running?');
      this.app.notify('Cannot reach the server');
    }
  }

}
