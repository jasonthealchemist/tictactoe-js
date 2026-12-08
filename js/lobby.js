'use strict';
/* lobby.js – landing page actions: create, join, watch */

/* ---------- landing actions ---------- */
const createRoom = guard(async () => {
  landingMessage('');
  const code = generateRoomCode();
  if (await api.createGame(code) !== SERVER.FIRST) return landingMessage('Could not create the room. Try again.');
  startSession('player', code, SERVER.FIRST, 'lobby');
  setText('lobby-code', code); openModal('m-lobby');
});
const joinRoom = guard(async () => {
  const code = $('join-key').value.trim().toUpperCase();
  if (!code) return landingMessage('Type the room code first.');
  const mark = await api.createGame(code);
  if (mark === SERVER.SECOND) { startSession('player', code, mark, 'playing'); enterGame(); }
  else if (mark === SERVER.FIRST) { await api.reset(code); landingMessage('Room not found. Check the code or create a room.'); }   // we accidentally created it, so remove it again
  else landingMessage('That room already has two players. Press Watch to spectate.');
});
const watchRoom = guard(async () => {
  const code = $('join-key').value.trim().toUpperCase();
  if (!code) return landingMessage('Type the room code first.');
  if (!await api.isStarted(code)) return landingMessage('No running game with that code.');
  startSession('spectator', code, null, 'playing'); enterGame();
});

