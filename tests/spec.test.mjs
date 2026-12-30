import test from 'node:test';
import assert from 'node:assert/strict';
import { HistoryApi, formatDateSave } from '../js/services/HistoryApi.js';
import { GameRules } from '../js/services/GameRules.js';

const values = new Map();
globalThis.sessionStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key)
};

test('saveMove uses POST and sends only the five specified fields', async () => {
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ msg: 'Record saved.' }) };
  };
  const api = new HistoryApi('http://test/api/v1');
  const body = { gameid: 'g', playerid: 'p', symbol: 'X', location: 4, datesave: '2026-12-19 12:34:56', ignored: true };
  assert.deepEqual(await api.saveMove(body), { msg: 'Record saved.' });
  assert.equal(request.url, 'http://test/api/v1/games/save');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers['Content-Type'], 'application/json');
  assert.deepEqual(Object.keys(JSON.parse(request.options.body)), ['gameid', 'playerid', 'symbol', 'location', 'datesave']);
});

test('player history requests only the selected player ID', async () => {
  let requested;
  globalThis.fetch = async url => {
    requested = url;
    return { ok: true, json: async () => ({ list: [{ gameid: 'g' }], msg: 'Records found.' }) };
  };
  const api = new HistoryApi('http://test/api/v1');
  assert.deepEqual(await api.getPlayerGames('1234'), [{ gameid: 'g' }]);
  assert.equal(requested, 'http://test/api/v1/players/1234/games');
});

test('game detail moves are sorted ascending by save time', async () => {
  let requested;
  globalThis.fetch = async url => {
    requested = url;
    return { ok: true, json: async () => ({ list: [
      { datesave: '2026-12-19 12:00:02' }, { datesave: '2026-12-19 12:00:01' }
    ] }) };
  };
  const api = new HistoryApi('http://test/api/v1');
  const moves = await api.getGame('game-id');
  assert.equal(requested, 'http://test/api/v1/games/game-id');
  assert.deepEqual(moves.map(move => move.datesave), ['2026-12-19 12:00:01', '2026-12-19 12:00:02']);
});

test('API errors surface the server msg and malformed responses use a fallback', async () => {
  const api = new HistoryApi('http://test');
  globalThis.fetch = async () => ({ ok: false, json: async () => ({ msg: 'Record not found.' }) });
  await assert.rejects(api.getPlayerGames('missing'), /Record not found/);
  globalThis.fetch = async () => ({ ok: false, json: async () => null });
  await assert.rejects(api.getPlayerGames('missing'), /unexpected exception/);
});

test('date formatter emits the required yyyy-MM-dd HH:mm:ss shape', () => {
  const date = new Date(2026, 0, 2, 3, 4, 5);
  assert.equal(formatDateSave(date), '2026-01-02 03:04:05');
});

test('game rules detect all eight win lines, draw, empty and next-turn edge cases', () => {
  const rules = new GameRules();
  assert.equal(rules.evaluate(rules.emptyBoard()), null);
  assert.equal(rules.nextMark(rules.emptyBoard()), 'X');
  for (const line of rules.winLines) {
    const board = rules.emptyBoard();
    line.forEach(index => { board[index] = 'X'; });
    assert.equal(rules.evaluate(board)?.winner, 'X', 'win line ' + line.join(','));
  }
  const draw = ['X','O','X','X','O','O','O','X','X'];
  assert.deepEqual(rules.evaluate(draw), { winner: null, line: null });
  assert.equal(rules.nextMark(['X']), 'O');
});
