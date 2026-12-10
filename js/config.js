/* ==========================================================
   config.js – every constant of the project lives here
   ========================================================== */

/* ---------- Application settings ---------- */

export const CONFIG = {
  BASE_URL: 'http://localhost:8080/TicTacToeServer/tictactoeserver',
  POLL_MS: 800,
  ROOM_CODE_LENGTH: 8,
  SIZE: 3,
  END_DELAY_MS: 900,
  STAMP_MS: 450,
  TOAST_MS: 1800,
  STORAGE_KEY: 'tictactoe.session',
  TAB_KEY: 'tictactoe.tab',
  SESSION_MAX_AGE_MS: 2 * 60 * 60 * 1000,
  RECONNECT_MS: 5 * 60 * 1000,
  AWAY_GRACE_MS: 2500,
  LIVE_MS: 4000,
  PAUSE_TICK_MS: 250
};

export const CELLS = CONFIG.SIZE * CONFIG.SIZE;

/* ---------- Server (servlet names and answers) ---------- */

export const ENDPOINT = {
  CREATE: 'createGame',
  CHECK: 'check',
  MOVE: 'move',
  BOARD: 'board',
  RESET: 'reset'
};

export const SERVER = {
  FIRST: 'X',
  SECOND: 'O',
  TRUE: 'true',
  FULL: '[GAME ALREADY STARTED]',
  TAKEN: '[TAKEN]',
  CELL_SEPARATOR: ':'
};

/* ---------- Game state names ---------- */

export const PHASE = {
  IDLE: 'idle',
  LOBBY: 'lobby',
  PLAYING: 'playing',
  OVER: 'over',
  REMATCH: 'rematch'
};

export const ROLE = {
  PLAYER: 'player',
  SPECTATOR: 'spectator'
};

/* The room creator is seat A and the player who joins is seat B.
   Marks swap between rounds, seats never do, so presence is tracked per seat. */
export const SEAT = {
  HOST: 'A',
  GUEST: 'B'
};

/* A room named "<code>-away-<seat>" exists while that player's tab is gone. */
export const AWAY_MARKER = 'away';

/* ---------- Screens and pop-ups ---------- */

export const VIEW = {
  LANDING: 'landing',
  GAME: 'game'
};

export const MODAL = {
  LOBBY: 'lobby',
  RESULT: 'result',
  REMATCH: 'rematch',
  QUIT: 'quit',
  LEFT: 'left',
  PAUSE: 'pause'
};

/* ---------- Pixel sprites ---------- */

export const SVG_NS = 'http://www.w3.org/2000/svg';

export const SPRITE = {
  pixels: 16,
  xReach: 1.2,
  xMargin: 1,
  oOuter: 6.9,
  oInner: 3.7
};

export const NEIGHBOURS = [
  [-1, -1], [0, -1], [1, -1],
  [-1,  0],          [1,  0],
  [-1,  1], [0,  1], [1,  1]
];

export const PALETTE = {
  [SERVER.FIRST]: {
    fill: '#ff3b30',
    hi: '#ff8a7a',
    lo: '#b3201a',
    line: '#3a0d0d'
  },
  [SERVER.SECOND]: {
    fill: '#2f8cf0',
    hi: '#7cc4ff',
    lo: '#1a5fb0',
    line: '#0b2a55'
  }
};

/* ---------- Arcade background ---------- */

export const BACKGROUND = {
  speed: 1,
  accent: '#ff3b9a',

  /* Pixel maps: '#' is a filled pixel. The colour comes from the CSS `color`. */
  sprites: {
    invader: {
      pixel: 5,
      rows: [
        '  #     #  ',
        '   #   #   ',
        '  #######  ',
        ' ## ### ## ',
        '###########',
        '# ####### #',
        '# #     # #',
        '   ## ##   '
      ]
    },
    ufo: {
      pixel: 6,
      rows: [
        '    #####    ',
        '  #########  ',
        ' ########### ',
        '## ## ## ## #',
        '#############',
        '  ###   ###  ',
        ' #         # '
      ]
    },
    rocket: {
      pixel: 6,
      rows: [
        '   #   ',
        '  ###  ',
        '  ###  ',
        ' ##### ',
        ' ##### ',
        '#######',
        '# ### #',
        '# ### #',
        '  # #  ',
        ' #   # '
      ]
    }
  },

  /* Rows of marching invaders (top is a share of the screen height) */
  marching: [
    { top: '13.75vh', colors: ['#7cff6b', '#7cff6b', '#4de1ff', '#4de1ff', '#ff3b9a'] },
    { top: '21vh', colors: ['#7cff6b', '#7cff6b', '#7cff6b', '#7cff6b', '#7cff6b'] }
  ],

  ufo: { top: '8vh', color: '#ff3b30' },

  rockets: [
    { side: 'left', offset: '7%', bottom: '-80px', color: '#ffffff', delay: '0s' },
    { side: 'right', offset: '8%', bottom: '-380px', color: '#4de1ff', delay: '0s' }
  ]
};

/* ---------- Texts ---------- */

/* How to play: each line is a list of [text, isBold] pieces */
export const HOW_TO_PLAY = [
  [
    ['Press '],
    ['CREATE ROOM', true],
    [' and share the code, or type a friend’s code and press '],
    ['JOIN', true],
    ['.']
  ],
  [
    ['The game starts when two players are in. Player 1 is '],
    ['X', true],
    [', Player 2 is '],
    ['O', true],
    ['.']
  ],
  [
    ['Take turns tapping a square. '],
    ['Three in a row', true],
    [' wins!']
  ],
  [
    ['Press '],
    ['WATCH', true],
    [' with a code to spectate.']
  ]
];
