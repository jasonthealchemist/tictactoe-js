/* ==========================================================
   main.js – creates the objects and starts the game
   ========================================================== */

import { App } from './components/App.js';
import { GameController } from './game/GameController.js';
import { ApiClient } from './services/ApiClient.js';
import { GameRules } from './services/GameRules.js';
import { GameSession } from './game/GameSession.js';
import { SessionStore } from './services/SessionStore.js';

const app = new App();
app.render('app');

const controller = new GameController(
  app,
  new ApiClient(),
  new GameRules(),
  new GameSession(),
  new SessionStore()
);

controller.start();
