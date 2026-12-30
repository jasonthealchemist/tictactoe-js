import { App } from './components/App.js';
import { Background } from './components/Background.js';
import { GameController } from './game/GameController.js';
import { ApiClient } from './services/ApiClient.js';
import { HistoryApi } from './services/HistoryApi.js';
import { GameRules } from './services/GameRules.js';
import { GameSession } from './game/GameSession.js';
import { SessionStore } from './services/SessionStore.js';

new Background().render('app');

const app = new App();
app.render('app');

const store = new SessionStore();
await store.claimTab();

const controller = new GameController(
  app,
  new ApiClient(),
  new GameRules(),
  new GameSession(),
  store,
  new HistoryApi()
);

controller.start();
