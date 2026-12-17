import { ControllerStartup } from './controller/ControllerStartup.js';
import { ControllerLobby } from './controller/ControllerLobby.js';
import { ControllerSession } from './controller/ControllerSession.js';
import { ControllerPersistence } from './controller/ControllerPersistence.js';
import { ControllerGameplay } from './controller/ControllerGameplay.js';
import { ControllerExit } from './controller/ControllerExit.js';

export class GameController {
  constructor(app, api, rules, session, store, history) {
    Object.assign(this, { app, api, rules, session, store, history });
  }
}

[
  ControllerStartup,
  ControllerLobby,
  ControllerSession,
  ControllerPersistence,
  ControllerGameplay,
  ControllerExit
].forEach(methods => {
  const descriptors = Object.getOwnPropertyDescriptors(methods.prototype);

  delete descriptors.constructor;
  Object.defineProperties(GameController.prototype, descriptors);
});
