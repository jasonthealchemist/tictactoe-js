'use strict';
/* main.js – connects the buttons and starts the game */

/* ---------- wiring ---------- */
function wire() {
  boardView.onCellClick = onCellClick;
  const on = (id, fn) => $(id).addEventListener('click', fn);
  on('btn-create', createRoom); on('btn-join', joinRoom); on('btn-watch', watchRoom);
  $('join-key').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom(); });
  on('btn-copy', copyCode); on('btn-lobby-copy', copyCode); on('btn-quit', askQuit);
  on('btn-lobby-cancel', goHome); on('btn-left-home', goHome); on('btn-result-quit', askQuit); on('btn-rematch-quit', askQuit);
  on('btn-quit-yes', guard(goHome)); on('btn-quit-no', cancelQuit);
  on('btn-again', guard(playAgain));
}
buildBoard(); wire(); showView('landing');

