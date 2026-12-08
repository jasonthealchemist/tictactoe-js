'use strict';
/* session.js – the game flow: lobby, polling, moves, rematch, quit */

/* ---------- 6. SESSION: the game flow ---------- */
const session = { role: 'player', baseKey: '', key: '', keys: [], round: 1, myMark: null, board: emptyBoard(), phase: 'idle', scores: { you: 0, opp: 0, draws: 0 }, token: 0, sending: false };
const isSpectator = () => session.role === 'spectator';
const generateRoomCode = () => crypto.randomUUID().replace(/-/g, '').slice(0, CONFIG.ROOM_CODE_LENGTH).toUpperCase();   // a slice of a UUID: unique enough, short enough to share
const roundKey = n => `${session.baseKey}-${n}`;
const guard = fn => async (...args) => { try { await fn(...args); } catch { landingMessage('Cannot reach the server. Is Payara running?'); toast('Cannot reach the server'); } };

function startSession(role, code, mark, phase) {
  Object.assign(session, { role, baseKey: code, key: code, keys: [code], round: 1, myMark: mark, board: emptyBoard(), phase, scores: { you: 0, opp: 0, draws: 0 }, sending: false });
  mainLoop(++session.token);
}
async function mainLoop(token) {                  // one polling loop per session: it does a different job in each phase
  while (token === session.token) {
    try { await tick(token); } catch { toast('Cannot reach the server'); }
    await sleep(CONFIG.POLL_MS);
  }
}
async function tick(token) {
  const { phase, key } = session;
  if (phase === 'lobby') { if (await api.isStarted(key) && token === session.token) enterGame(); }
  else if (phase === 'playing' || phase === 'over') {
    const board = await api.getBoard(key);
    if (token !== session.token || key !== session.key) return;
    board ? applyBoard(board) : opponentLeft();     // a missing board means the other player quit
  } else if (phase === 'rematch') {
    const next = roundKey(session.round + 1), [started, board] = await Promise.all([api.isStarted(next), api.getBoard(key)]);
    if (token !== session.token || phase !== session.phase) return;
    if (!board) opponentLeft(); else if (started) startRound(next, SERVER.FIRST);
  }
}
function enterGame() {
  session.phase = 'playing'; session.board = emptyBoard();
  showView('game'); closeModals(); setText('room-code', session.baseKey);
  document.querySelector('.scoreboard').hidden = isSpectator();
  boardView.clear(); renderScoreboard(); refreshTurn();
}
function startRound(key, mark) {
  Object.assign(session, { key, myMark: mark, round: session.round + 1, board: emptyBoard(), phase: 'playing' });
  closeModals(); boardView.clear(); renderScoreboard(); refreshTurn();
}
function refreshTurn() {
  const next = nextMark(session.board), mine = next === session.myMark;
  $('turn-label').className = `turn m${next}`;
  setText('turn-label', isSpectator() ? `${next}’s turn [${next}]` : mine ? `Your turn [${next}]` : `Opponent’s turn [${next}]`);
  boardView.setTurn(!isSpectator() && mine ? session.myMark : '');
}
function renderScoreboard() {
  const spectator = isSpectator(), me = session.myMark, opp = me === SERVER.FIRST ? SERVER.SECOND : SERVER.FIRST;
  const left = spectator ? SERVER.FIRST : me, right = spectator ? SERVER.SECOND : opp;
  setText('name-you', spectator ? `PLAYER 1: ${left}` : `YOU: ${left}`); setText('name-opp', spectator ? `PLAYER 2: ${right}` : `OPPONENT: ${right}`);
  $('lbl-you').className = `who m${left}`; $('lbl-opp').className = `who right m${right}`;
  setText('score-you', session.scores.you); setText('score-opp', session.scores.opp); setText('score-draws', session.scores.draws);
  document.querySelector('.scoreboard').classList.toggle('watch', spectator);
}
function applyBoard(board) {
  board.forEach((mark, i) => { if (mark && mark !== session.board[i]) boardView.placeMark(i, mark); });
  session.board = board;
  if (session.phase !== 'playing') return;
  const result = evaluate(board);
  result ? finishGame(result) : refreshTurn();
}
async function finishGame({ winner, line }) {
  const token = session.token; session.phase = 'over'; boardView.lock(true);
  if (!isSpectator()) { if (!winner) session.scores.draws++; else if (winner === session.myMark) session.scores.you++; else session.scores.opp++; renderScoreboard(); }
  $('turn-label').className = `turn${winner ? ' m' + winner : ''}`; setText('turn-label', winner ? `${winner} wins!` : 'It’s a draw');
  if (line) { boardView.highlight(line); await sleep(MS.stamp); }
  await sleep(CONFIG.END_DELAY_MS);
  if (token === session.token && session.phase === 'over') openResult(winner);
}
function openResult(winner) {
  const spectator = isSpectator(), won = winner === session.myMark;
  setText('result-title', !winner ? 'It’s a draw' : spectator ? `${winner} wins` : won ? 'You win!' : 'You lost');
  setText('result-text', !winner ? 'The board is full and nobody got three in a row.' : `Three ${winner} in a row.`);
  show('btn-again', !spectator); setText('btn-result-quit', spectator ? 'Stop watching' : 'Quit');
  openModal('m-result');
}
async function onCellClick(i) {
  if (session.phase !== 'playing') return;
  if (isSpectator()) return toast('You are watching this game');
  if (nextMark(session.board) !== session.myMark) return toast('Wait for your opponent’s move');
  if (session.board[i] || session.sending) return toast('That square is taken');
  session.sending = true;
  try {
    const S = CONFIG.SIZE, board = await api.move(session.key, session.myMark, Math.floor(i / S), i % S);
    board ? applyBoard(board) : toast('That square is taken');
  } catch { toast('Cannot reach the server'); }
  session.sending = false;
}
async function playAgain() {
  const next = roundKey(session.round + 1), mark = await api.createGame(next);   // the first to press becomes X and waits; the second one starts the round
  session.keys.push(next);
  if (mark === SERVER.SECOND) startRound(next, mark);
  else if (mark === SERVER.FIRST) { session.phase = 'rematch'; openModal('m-rematch'); }
  else toast('Could not start a new round');
}
function opponentLeft() {
  if (session.phase === 'idle') return;
  session.token++; session.phase = 'idle';
  setText('left-title', isSpectator() ? 'Game ended' : 'Opponent left');
  setText('left-text', isSpectator() ? 'The players left the game.' : 'The other player left, so the game has ended.');
  openModal('m-left');
}
async function goHome() {                         // players remove their rooms from the server; spectators just leave
  const keys = session.role === 'player' ? session.keys : [];
  session.token++; session.phase = 'idle'; session.keys = [];
  showView('landing'); closeModals(); boardView.clear();
  await Promise.allSettled(keys.map(api.reset));
}
function askQuit() { setText('quit-text', isSpectator() ? 'You will stop watching this game.' : 'This ends the game for both players.'); openModal('m-quit'); }

function cancelQuit() {                           // go back to whatever was on screen before the quit question
  if (session.phase === 'over') openModal('m-result'); else if (session.phase === 'rematch') openModal('m-rematch'); else closeModals();
}

