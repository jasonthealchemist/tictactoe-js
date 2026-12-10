# Tic-Tac-Toe – HTML, CSS AND JAVASCRIPT

Two-player, browser-based Tic-Tac-Toe with a retro pixel-art look. It works to the provided
`TicTacToeServer` WAR running on Payara.

## Project structure

```
tictactoe-js/
├── index.html                    Empty page shell + script tags (loaded in this order)
├── css/
│   ├── base.css                  Theme, reset and arcade frame
│   ├── layout.css                Header and shared screen layout
│   ├── board.css                 Board, cells and turn indicator
│   ├── landing.css               Landing and reconnect screens
│   ├── controls.css              Buttons, inputs and messages
│   ├── game-info.css             HUD and scoreboard
│   ├── overlays.css              Dialogs and toast notifications
│   ├── motion.css                Animations and reduced-motion support
│   ├── responsive.css            Phone and short-screen layouts
│   ├── landscape.css             Landscape and tablet layouts
│   └── background.css            Animated arcade backdrop
├── js/
│   ├── config.js                 Game and background settings
│   ├── assets/
│   │   └── BackgroundSprites.js  Pixel patterns for the animated backdrop
│   ├── utils.js                  sleep(), svgElement()
│   ├── components/               UI classes (Step 1 create, Step 2 attributes, Step 3 append)
│   │   ├── Component.js          Base class: the three steps + render(target)
│   │   ├── Modal.js              One reusable pop-up (lobby, result, rematch, quit, opponent left)
│   │   ├── Toast.js              Short messages ("That square is taken")
│   │   ├── PixelSprites.js       Generates the pixel X and O
│   │   ├── Board.js              The 3 x 3 grid, marks, hover preview
│   │   ├── Scoreboard.js         YOU / DRAWS / OPPONENT
│   │   ├── LandingScreen.js      How to play + create / join / watch
│   │   ├── GameScreen.js         Room code, quit, scoreboard, board, turn indicator
│   │   └── App.js                The CRT screen: builds and renders everything
│   ├── services/
│   │   ├── ApiClient.js          The only class that calls the servlets
│   │   ├── GameRules.js          Whose turn, win lines, win / draw (no DOM)
│   │   └── SessionStore.js       Saves games in the browser (reload + closed-tab reconnect)
│   ├── game/
│   │   ├── GameSession.js        State of the current game (room, marks, scores, phase)
│   │   ├── GameController.js     Composes the game flow modules
│   │   └── controller/           Startup, room actions, presence, persistence, gameplay, exit
│   └── main.js                   Creates the objects and starts the game
```

## How to run

1. **Backend:** start Payara 5 (it needs JDK 8 or 11) and deploy `server/TicTacToeServer.war`
   (admin console at http://localhost:4848, or copy the file into `glassfish/domains/domain1/autodeploy`).
   If a tic-tac-toe server is already deployed, use its context root in `BASE_URL` (`js/config.js`).
   Check it in Postman: `http://localhost:8080/TicTacToeServer/tictactoeserver/check?key=test` should answer `false`.
2. **Frontend:** open this folder in VS Code, install the recommended **Live Server** extension,
   right-click `index.html` and choose **Open with Live Server**.
3. Open the same page in a **second browser window** (a private window works well). Create a room in one
   window and join with the code in the other. A third window can press **Watch** to spectate.

The server allows requests from any origin, so the page can be served by Live Server (port 5500)
while the servlets stay on port 8080. If the page says "Cannot reach the server", check that Payara
is running and that `BASE_URL` in `js/config.js` is correct.

## How the game works

| Step | What happens |
|------|--------------|
| Create room | A room code is made from a UUID. `createGame` answers `X`, so you are Player 1 and wait in the lobby. |
| Join room | `createGame` with the same code answers `O`. The game starts for both players. |
| Playing | Clicking a square calls `move`. Every browser polls `board` every `POLL_MS` and draws any new mark. |
| Turns and wins | The server does not check turns or wins, so `GameRules` does it in the browser (X moves when X and O counts are equal). |
| Play again | The server cannot clear a board, so each rematch uses a new room (`CODE-2`, `CODE-3`...). Both players press **Play again**. |
| Quit | `reset` removes the room. The other player sees "Opponent left" and the game ends. |
| Spectator | **Watch** only polls the board and never calls `move`. It starts at the newest round and follows the players automatically when they press **Play again**. |
| Reload | The game is saved on every change. Reloading the tab brings back the board, scores, round and any open pop-up (also for spectators). |
| Closed tab | The saved game is offered on the home screen as **RECONNECT <code>** (or type the code and press **Join**). The other players see **GAME PAUSED** with a 5:00 countdown. |
| No reconnect | After 5 minutes the waiting player gets **Opponent left**, and the rooms are removed from the server. |

## Reload, closed tabs and the pause

The provided server has no "who is online" feature, so the page works around it:

- The game is saved in `localStorage`, one record per game. `sessionStorage` remembers which record a tab owns, so a reload
  restores the right game even when two windows share one browser.
- When a player's tab closes or reloads (`pagehide`), the page creates a small marker room `<code>-away-<A|B>` with two
  `createGame` calls (`check` reports `true` for a room with two players). The other players and spectators see it while polling.
- If the marker stays for about 2.5 seconds (a reload is shorter than that), the board is locked and a pause pop-up counts down
  `RECONNECT_MS` (5 minutes, `js/config.js`). When the player returns, the marker is removed and the game continues.
- A crash, a power cut or a lost connection does not send the closing signal, so those are **not** detected as a pause.

## Servlet reference

| Endpoint | Parameters | Answer |
|----------|-----------|--------|
| `createGame` | `key` | `X` (new room), `O` (joined), or `[GAME ALREADY STARTED]` |
| `check` | `key` | `true` when two players are in, otherwise `false` |
| `board` | `key` | 9 squares, row by row, each followed by `:` (e.g. `X:::O::::`), or `[GAME NOT YET STARTED]` |
| `move` | `key`, `tile`, `y` (row), `x` (column) | the new board, or `[TAKEN]` |
| `reset` | `key` | `[EXIT]` (room removed) or `[NO GAME TO RESET]` |

