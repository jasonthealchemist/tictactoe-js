# Tic-Tac-Toe – Retro (HTML + CSS + JavaScript)

Two-player, browser-based Tic-Tac-Toe with a retro pixel-art CRT look. It talks to the
provided `TicTacToeServer` WAR running on Payara.

## Project structure

```
tictactoe-retro/
├── index.html            Page layout: landing (how to play), game screen, all modals
├── css/
│   ├── base.css          Colors, fonts, CRT screen, header, typography
│   ├── components.css    Buttons, inputs, HUD, scoreboard, landing page
│   ├── board.css         Board frame, cells, pixel marks, hover, turn label
│   └── modals.css        Pop-ups (lobby, result, quit...), toast messages
├── js/                   (loaded in this order by index.html)
│   ├── config.js         ALL constants: server address, poll speed, board size, server messages
│   ├── dom.js            Tiny helpers: $, sleep, svgEl
│   ├── api.js            The only file that calls the servlets (createGame, check, board, move, reset)
│   ├── rules.js          Pure rules: whose turn, win lines, win / draw detection
│   ├── board.js          The pixel board: sprites, cells, placing marks, hover preview
│   ├── ui.js             Show/hide screens and modals, toast messages
│   ├── session.js        The game flow: lobby, polling, moves, scores, rematch, quit
│   ├── lobby.js          Landing actions: create room, join room, watch room
│   └── main.js           Connects buttons to functions and starts the app
├── server/tictactoe.war  The provided backend (unchanged, named so the context root is /tictactoe)
├── postman/              The Postman collection for the five endpoints
└── .vscode/              Recommends the Live Server extension
```

## How to run

1. **Backend:** start Payara 5 (it needs JDK 8 or 11) and deploy `server/tictactoe.war`
   (admin console at http://localhost:4848, or copy the file into `glassfish/domains/domain1/autodeploy`).
   Check it in Postman: `http://localhost:8080/tictactoe/tictactoeserver/check?key=test` should answer `false`.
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
| Turns and wins | The server does not check turns or wins, so `rules.js` does it in the browser (X moves when X and O counts are equal). |
| Play again | The server cannot clear a board, so each rematch uses a new room (`CODE-2`, `CODE-3`...). Both players press **Play again**. |
| Quit | `reset` removes the room. The other player sees "Opponent left" and the game ends. |
| Spectator | **Watch** only polls the board and never calls `move`. |

## Servlet reference

| Endpoint | Parameters | Answer |
|----------|-----------|--------|
| `createGame` | `key` | `X` (new room), `O` (joined), or `[GAME ALREADY STARTED]` |
| `check` | `key` | `true` when two players are in, otherwise `false` |
| `board` | `key` | 9 squares, row by row, each followed by `:` (e.g. `X:::O::::`), or `[GAME NOT YET STARTED]` |
| `move` | `key`, `tile`, `y` (row), `x` (column) | the new board, or `[TAKEN]` |
| `reset` | `key` | `[EXIT]` (room removed) or `[NO GAME TO RESET]` |

## Rules this project follows

No `alert()` and no `innerHTML` (texts use `textContent`, shapes use `createElementNS`), a room code shown in the game,
a turn indicator, win / lose / draw / quit / play-again pop-ups, a working scoreboard, a lobby that waits for the
second player, a how-to-play section on the landing page, hover effects, and a layout that never scrolls.
