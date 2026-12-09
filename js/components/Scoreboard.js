import { Component } from './Component.js';
import { SERVER } from '../config.js';

export class Scoreboard extends Component {

  initializeElements() {
    this.container = document.createElement('div');

    this.youBox = document.createElement('div');
    this.youName = document.createElement('span');
    this.youSmall = document.createElement('small');
    this.youWins = document.createElement('b');

    this.middle = document.createElement('div');
    this.drawCount = document.createElement('b');

    this.opponentBox = document.createElement('div');
    this.opponentName = document.createElement('span');
    this.opponentSmall = document.createElement('small');
    this.opponentWins = document.createElement('b');
  }

  setAttributes() {
    this.container.className = 'scoreboard';
    this.container.setAttribute('aria-label', 'Scoreboard');

    this.youBox.id = 'lbl-you';
    this.youName.id = 'name-you';
    this.youWins.id = 'score-you';

    this.middle.className = 'mid';
    this.drawCount.id = 'score-draws';

    this.opponentBox.id = 'lbl-opp';
    this.opponentName.id = 'name-opp';
    this.opponentWins.id = 'score-opp';

    [this.youWins, this.drawCount, this.opponentWins].forEach(count => {
      count.textContent = '0';
    });
  }

  appendElements() {
    this.youSmall.append('WINS ', this.youWins);
    this.opponentSmall.append('WINS ', this.opponentWins);

    this.youBox.append(this.youName, this.youSmall);
    this.middle.append('DRAWS ', this.drawCount);
    this.opponentBox.append(this.opponentName, this.opponentSmall);

    this.container.append(this.youBox, this.middle, this.opponentBox);
  }

  update({ spectator, myMark, scores }) {
    const left = spectator ? SERVER.FIRST : myMark;
    const right = left === SERVER.FIRST ? SERVER.SECOND : SERVER.FIRST;

    this.youName.textContent = spectator ? `PLAYER 1: ${left}` : `YOU: ${left}`;
    this.opponentName.textContent = spectator ? `PLAYER 2: ${right}` : `OPPONENT: ${right}`;

    this.youBox.className = `who m${left}`;
    this.opponentBox.className = `who right m${right}`;

    this.youWins.textContent = scores.you;
    this.opponentWins.textContent = scores.opp;
    this.drawCount.textContent = scores.draws;

    this.container.classList.toggle('watch', spectator);
  }

}
