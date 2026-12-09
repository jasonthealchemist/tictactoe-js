'use strict';

const app = new App().render('app');
const controller = new GameController(app, new ApiClient(), new GameRules(), new GameSession());
controller.start();
