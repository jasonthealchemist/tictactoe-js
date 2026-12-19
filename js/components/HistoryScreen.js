import { Component } from './Component.js';
import { Pager } from './Pager.js';

export class HistoryScreen extends Component {

  initializeElements() {
    this.container = document.createElement('section');
    this.title = document.createElement('h2');

    this.modeRow = document.createElement('div');
    this.playerModeButton = document.createElement('button');
    this.roomModeButton = document.createElement('button');

    this.playerRow = document.createElement('div');
    this.playerSelect = document.createElement('select');

    this.summary = document.createElement('p');

    this.gamesWrap = document.createElement('div');
    this.gamesTable = document.createElement('table');
    this.gamesHead = document.createElement('thead');
    this.gamesBody = document.createElement('tbody');
    this.gamesPager = new Pager({ wrap: this.gamesWrap, body: this.gamesBody });

    this.roomsBackButton = document.createElement('button');

    this.movesBox = document.createElement('div');
    this.movesTitle = document.createElement('h2');
    this.outcome = document.createElement('p');
    this.movesWrap = document.createElement('div');
    this.movesTable = document.createElement('table');
    this.movesHead = document.createElement('thead');
    this.movesBody = document.createElement('tbody');
    this.movesPager = new Pager({ wrap: this.movesWrap, body: this.movesBody, alwaysShow: true });
    
    this.replayBox = document.createElement('div');
    this.replayGrid = document.createElement('div');
    this.replayCells = [...Array(9)].map(() => document.createElement('div'));
    this.replayButton = document.createElement('button');

    this.message = document.createElement('p');
    this.listButton = document.createElement('button');
    this.backButton = document.createElement('button');

    this.sprites = this.options.sprites;

    this.selectHandler = () => {};
    this.selectRoomHandler = () => {};
    this.backHandler = () => {};
    this.replayHandler = () => {};
    this.modeHandler = () => {};
    this.roomsBackHandler = () => {};
    this.playerChangeHandler = () => {};
    this.listHandler = () => {};
  }

  setAttributes() {
    this.container.id = 'view-history';
    this.container.className = 'view history';
    this.container.hidden = true;

    this.title.className = 'sub';
    this.title.textContent = 'YOUR GAMES';

    this.modeRow.className = 'mode-row';
    this.playerModeButton.type = 'button';
    this.playerModeButton.className = 'btn';
    this.playerModeButton.textContent = 'BY PLAYER';
    this.playerModeButton.addEventListener('click', () => this.modeHandler('player'));

    this.roomModeButton.type = 'button';
    this.roomModeButton.className = 'btn alt';
    this.roomModeButton.textContent = 'BY ROOM';
    this.roomModeButton.addEventListener('click', () => this.modeHandler('room'));

    this.playerRow.className = 'mode-row';
    this.playerRow.hidden = true;

    this.playerSelect.id = 'player-select';
    this.playerSelect.className = 'player-select';
    this.playerSelect.setAttribute('aria-label', 'Choose a player');
    this.playerSelect.addEventListener('change', event => this.playerChangeHandler(event.target.value));

    this.summary.className = 'history-summary';

    this.gamesWrap.className = 'table-wrap';
    this.gamesTable.className = 'history-table';
    this.gamesTable.setAttribute('aria-label', 'Match history');

    this.roomsBackButton.id = 'btn-rooms-back';
    this.roomsBackButton.type = 'button';
    this.roomsBackButton.className = 'btn alt';
    this.roomsBackButton.textContent = 'BACK TO ROOMS';
    this.roomsBackButton.hidden = true;
    this.roomsBackButton.addEventListener('click', () => this.roomsBackHandler());

    this.movesBox.className = 'moves-box';
    this.movesBox.hidden = true;

    this.movesTitle.className = 'sub';
    this.movesTitle.textContent = 'GAME MOVES';

    this.outcome.className = 'outcome';
    this.outcome.hidden = true;

    this.movesWrap.className = 'table-wrap';
    this.movesTable.className = 'history-table moves';
    this.movesTable.setAttribute('aria-label', 'Moves of the selected game');
    this.fillHead(this.movesHead, ['PLAYER NAME', 'SYMBOL', 'CELL', 'DATE SAVED']);

    this.replayBox.className = 'replay-box';
    this.replayGrid.className = 'replay-grid';
    this.replayGrid.setAttribute('aria-label', 'Replay of the selected game');
    this.replayCells.forEach(cell => {
      cell.className = 'replay-cell';
      this.replayGrid.append(cell);
    });

    this.replayButton.id = 'btn-replay';
    this.replayButton.type = 'button';
    this.replayButton.className = 'btn alt';
    this.replayButton.textContent = 'REPLAY';
    this.replayButton.addEventListener('click', () => this.replayHandler());

    this.listButton.id = 'btn-games-back';
    this.listButton.type = 'button';
    this.listButton.className = 'btn alt';
    this.listButton.textContent = 'BACK TO LIST';
    this.listButton.addEventListener('click', () => this.listHandler());

    this.message.className = 'msg';
    this.message.setAttribute('role', 'alert');

    this.backButton.id = 'btn-history-back';
    this.backButton.type = 'button';
    this.backButton.className = 'btn alt';
    this.backButton.textContent = 'BACK';
    this.backButton.addEventListener('click', () => this.backHandler());
  }

  fillHead(head, labels) {
    const row = document.createElement('tr');

    labels.forEach(label => {
      const cell = document.createElement('th');
      cell.textContent = label;
      row.append(cell);
    });

    head.replaceChildren(row);
  }

  appendElements() {
    this.modeRow.append(this.playerModeButton, this.roomModeButton);
    this.playerRow.append(this.playerSelect);
    this.gamesTable.append(this.gamesHead, this.gamesBody);
    this.gamesWrap.append(this.gamesTable);
    this.movesTable.append(this.movesHead, this.movesBody);
    this.movesWrap.append(this.movesTable);
    this.replayBox.append(this.replayGrid, this.replayButton);
    this.movesBox.append(
      this.movesTitle,
      this.outcome,
      this.movesWrap,
      this.movesPager.container,
      this.replayBox,
      this.listButton
    );

    this.container.append(
      this.title,
      this.modeRow,
      this.playerRow,
      this.summary,
      this.gamesWrap,
      this.gamesPager.container,
      this.roomsBackButton,
      this.movesBox,
      this.message,
      this.backButton
    );
  }

  onSelect(handler) {
    this.selectHandler = handler;
  }

  onSelectRoom(handler) {
    this.selectRoomHandler = handler;
  }

  onBack(handler) {
    this.backHandler = handler;
  }

  onReplay(handler) {
    this.replayHandler = handler;
  }

  onMode(handler) {
    this.modeHandler = handler;
  }

  onBackRooms(handler) {
    this.roomsBackHandler = handler;
  }

  onBackList(handler) {
    this.listHandler = handler;
  }

  onPlayerChange(handler) {
    this.playerChangeHandler = handler;
  }

  showPlayers(players, selectedId) {
    const options = players.map(player => {
      const option = document.createElement('option');

      option.value = player.playerid;
      option.textContent = player.name;
      option.selected = player.playerid === selectedId;

      return option;
    });

    this.playerSelect.replaceChildren(...options);
  }

  setPlayerSelectVisible(visible) {
    this.playerRow.hidden = !visible;
  }

  setTitle(text) {
    this.title.textContent = text;
  }

  setGamesTitle(name) {
    this.title.textContent = name ? `${name}’S GAMES` : 'YOUR GAMES';
  }

  setMode(mode) {
    this.playerModeButton.className = mode === 'player' ? 'btn' : 'btn alt';
    this.roomModeButton.className = mode === 'room' ? 'btn' : 'btn alt';
  }

  setSummary(text) {
    this.summary.textContent = text || '';
  }

    setRoomsBackVisible(visible) {
    this.roomsBackButton.hidden = !visible;
    this.backButton.hidden = visible;
  }

  cell(text, className = '') {
    const cell = document.createElement('td');

    cell.textContent = text;

    if (className) {
      cell.className = className;
    }

    return cell;
  }

  actionCell(label, handler) {
    const cell = document.createElement('td');
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'btn alt mini';
    button.textContent = label;
    button.addEventListener('click', handler);
    cell.append(button);

    return cell;
  }

  showGameRows(games) {
    this.fillHead(this.gamesHead, ['GAME', 'ROOM', 'X PLAYER', 'O PLAYER', 'OPPONENT', 'RESULT', 'DATE', 'MOVES', '']);

    const rows = games.map(game => {
      const row = document.createElement('tr');

      row.append(
        this.cell(game.label),
        this.cell(game.room),
        this.cell(game.playerX),
        this.cell(game.playerO),
        this.cell(game.opponent),
        this.cell(game.resultLabel, `result-${game.resultKind}`),
        this.cell(game.date),
        this.cell(game.movesCount),
        this.actionCell('VIEW', () => this.selectHandler(game.gameid))
      );

      return row;
    });

    this.gamesTable.className = 'history-table games';
    this.gamesPager.setRows(rows);
  }

  showRooms(rooms) {
    this.fillHead(this.gamesHead, ['ROOM', 'GAMES', 'X PLAYER', 'O PLAYER', '']);

    const rows = rooms.map(room => {
      const row = document.createElement('tr');

      row.append(
        this.cell(room.room),
        this.cell(room.games),
        this.cell(room.playerX),
        this.cell(room.playerO),
        this.actionCell('VIEW ROOM', () => this.selectRoomHandler(room.room))
      );

      return row;
    });

    this.gamesTable.className = 'history-table rooms';
    this.gamesPager.setRows(rows);
  }

  showGame(moves, heading, outcome) {
    const rows = moves.map(move => {
      const row = document.createElement('tr');

      row.append(
        this.cell(move.playerName || move.playerid),
        this.cell(move.symbol),
        this.cell(move.location),
        this.cell(move.datesave)
      );

      return row;
    });

    this.movesBox.hidden = false;
    this.movesPager.setRows(rows);
    this.movesTitle.textContent = heading || 'GAME MOVES';

    if (outcome) {
      this.outcome.textContent = outcome.text;
      this.outcome.className = `outcome outcome-${outcome.kind}`;
      this.outcome.hidden = false;
    } else {
      this.outcome.hidden = true;
    }

    this.clearReplayBoard();
  }

  clearGame() {
    this.movesPager.setRows([]);
    this.movesBox.hidden = true;
    this.outcome.hidden = true;
    this.clearReplayBoard();
    this.gamesPager.refresh();
  }

  placeReplayMark(location, symbol) {
    const cell = this.replayCells[location];

    if (!cell) {
      return;
    }

    cell.replaceChildren();

    if (this.sprites) {
      cell.append(this.sprites.create(symbol, 'mark'));
    } else {
      cell.textContent = symbol;
    }

    cell.classList.add(symbol === 'X' ? 'mark-x' : 'mark-o');
  }

  highlightReplay(line) {
    line.forEach(index => this.replayCells[index]?.classList.add('win'));
  }

  clearReplayBoard() {
    this.replayCells.forEach(cell => {
      cell.replaceChildren();
      cell.classList.remove('mark-x', 'mark-o', 'win');
    });
    this.setReplayPlaying(false);
  }

  setReplayPlaying(playing) {
    this.replayButton.textContent = playing ? 'REPLAYING…' : 'REPLAY';
  }

  setMessage(text) {
    this.message.textContent = text;
  }

}
