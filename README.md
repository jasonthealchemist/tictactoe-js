# Tic-Tac-Toe – Retro (vanilla HTML + CSS + JavaScript)

Two-player, browser-based Tic-Tac-Toe with a retro pixel-art CRT look. It talks to the provided
`TicTacToeServer` WAR running on Payara. No libraries, no frameworks, no `alert()`, no `innerHTML`.

## Coding style (follows the "Sample Base Code for Vanilla JS")

Every UI piece is a class that extends `Component` and is built in the same three steps:

```js
class SomeComponent extends Component {
  initializeElements() { /* Step 1: create the elements and variables  */ }
  setAttributes()      { /* Step 2: set ids, classes, texts, listeners */ }
  appendElements()     { /* Step 3: put the elements together          */ }
}
new SomeComponent().render('app');   // render(target) adds it to the page
```

`index.html` only contains `<div id="app"></div>`; the whole interface is created by JavaScript.

## Project structure

```
tictactoe-retro/
├── index.html                    Empty page shell + script tags (loaded in this order)
├── css/
│   ├── base.css                  Colors, fonts, CRT screen, header
│   ├── components.css            Buttons, inputs, HUD, scoreboard, landing page
│   ├── board.css                 Board frame, cells, pixel marks, hover, turn label
│   └── modals.css                Pop-ups and toast messages
├── js/
│   ├── config.js                 ALL constants (server address, timings, sizes, texts, sprite colors)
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
│   │   └── GameRules.js          Whose turn, win lines, win / draw (no DOM)
│   ├── game/
│   │   ├── GameSession.js        State of the current game (room, marks, scores, phase)
│   │   └── GameController.js     The game flow: lobby, polling, moves, rematch, quit
│   └── main.js                   Creates the objects and starts the game
├── server/tictactoe.war          The provided backend (unchanged, named so the context root is /tictactoe)
├── postman/                      The Postman collection for the five endpoints
└── .vscode/                      Recommends the Live Server extension
```

## How to run

1. **Backend:** start Payara 5 (it needs JDK 8 or 11) and deploy `server/tictactoe.war`
   (admin console at http://localhost:4848, or copy the file into `glassfish/domains/domain1/autodeploy`).
   If a tic-tac-toe server is already deployed, use its context root in `BASE_URL` (`js/config.js`).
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
| Turns and wins | The server does not check turns or wins, so `GameRules` does it in the browser (X moves when X and O counts are equal). |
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

