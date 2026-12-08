'use strict';
/* ui.js – views, modals and toast messages */

/* ---------- 5. UI helpers ---------- */
const MODALS = ['m-lobby', 'm-result', 'm-rematch', 'm-quit', 'm-left'];
const setText = (id, text) => { $(id).textContent = text; };
const show = (id, on = true) => { $(id).hidden = !on; };
const showView = name => ['landing', 'game'].forEach(n => show(`view-${n}`, n === name));
const closeModals = () => MODALS.forEach(m => show(m, false));
const openModal = id => { closeModals(); show(id, true); };
let toastTimer;
function toast(text, kind = '') {
  const t = $('toast'); t.textContent = text; t.className = `toast ${kind}`; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, CONFIG.TOAST_MS);
}
const landingMessage = text => setText('landing-msg', text);
async function copyCode() {
  try { await navigator.clipboard.writeText(session.baseKey); toast('Room code copied', 'ok'); } catch { toast('Select the code and copy it'); }
}

