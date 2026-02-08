class CaboApp {
  constructor() {
    this.data = {
      step: 1,
      playerCount: 4,
      tempNames: ['', '', '', ''],
      players: [],
      rounds: [],
      gameOver: false,
      winner: {},
      showModal: false,
      showGameOverModal: false,
      tempRound: {
        callerIndex: -1,
        inputs: ['', '', '', '']
      }
    };

    // Initial render
    this.render();
  }

  // --- Core Logic & Methods from index.js ---

  selectCount(count) {
    count = parseInt(count);
    this.data.playerCount = count;
    this.render();
  }

  onNameInput(index, value) {
    this.data.tempNames[index] = value;
    // No need to re-render as input is already updated by user typing
  }

  startGame() {
    const count = this.data.playerCount;
    const names = this.data.tempNames;
    const finalPlayers = [];

    for (let i = 0; i < count; i++) {
      let nameStr = names[i] || '';
      finalPlayers.push({
        name: nameStr.trim() || ('玩家 ' + (i + 1)),
        totalScore: 0,
        hasReset100: false
      });
    }

    this.data.players = finalPlayers;
    this.data.rounds = [];
    this.data.gameOver = false;
    this.data.showGameOverModal = false;
    this.data.step = 2;

    this.render();
  }

  backToSetup() {
    if (confirm('当前游戏进度将丢失，确定返回吗？')) {
      this.data.step = 1;
      this.render();
    }
  }

  resetGame() {
    if (confirm('确定要清空所有数据并重新开始吗？')) {
      this.startGame();
    }
  }

  openModal() {
    const emptyInputs = [];
    for (let i = 0; i < this.data.players.length; i++) {
      emptyInputs.push('');
    }

    this.data.showModal = true;
    this.data.tempRound.callerIndex = -1;
    this.data.tempRound.inputs = emptyInputs;

    this.render();
  }

  closeModal() {
    // Small delay to mimic the original feel, or just close
    this.data.showModal = false;
    this.render();
  }

  closeGameOverModal() {
    this.data.showGameOverModal = false;
    this.render();
  }

  selectCaller(index) {
    const current = this.data.tempRound.callerIndex;
    this.data.tempRound.callerIndex = (current === index ? -1 : index);
    this.renderModal(); // Only re-render modal parts
  }

  onRoundInput(index, value) {
    if (value === '') {
      this.data.tempRound.inputs[index] = '';
      return;
    }

    let num = parseInt(value, 10);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > 50) num = 50;

    this.data.tempRound.inputs[index] = String(num);

    // Force update input value if it was clamped
    const inputEl = document.getElementById(`score-input-${index}`);
    if (inputEl && inputEl.value !== String(num)) {
      inputEl.value = String(num);
    }
  }

  submitRound() {
    const players = this.data.players;
    const tempRound = this.data.tempRound;
    const inputs = tempRound.inputs;
    const callerIdx = tempRound.callerIndex;

    // Validation
    for (let i = 0; i < players.length; i++) {
      if (inputs[i] === '' || inputs[i] === undefined) {
        alert('请填写完整');
        return;
      }
    }

    const rawScores = inputs.map(item => Number(item));
    const roundResults = this.calculateRoundScores(rawScores, callerIdx);

    const updatedPlayers = [];
    let isGameOver = false;

    for (let j = 0; j < players.length; j++) {
      const oldPlayer = players[j];
      const addedScore = roundResults[j].value;
      let newTotal = oldPlayer.totalScore + addedScore;
      let hasReset = oldPlayer.hasReset100;

      // Rule A: Exact 100
      if (newTotal === 100 && !hasReset) {
        newTotal = 50;
        hasReset = true;
        alert(oldPlayer.name + ' 触发精准降分!');
      }

      // Rule B: Game Over
      if (newTotal > 100) {
        isGameOver = true;
      }

      updatedPlayers.push({
        name: oldPlayer.name,
        totalScore: newTotal,
        hasReset100: hasReset
      });
    }

    const newRound = {
      id: Date.now(),
      scores: roundResults
    };

    this.data.players = updatedPlayers;
    this.data.rounds.push(newRound);
    this.data.showModal = false;

    if (isGameOver) {
      this.handleGameOver(updatedPlayers);
    } else {
      this.render();
    }
  }

  calculateRoundScores(rawScores, callerIdx) {
    const count = rawScores.length;
    const results = [];

    // Kamikaze
    const kamikazeIndex = rawScores.indexOf(50);
    if (kamikazeIndex !== -1) {
      for (let i = 0; i < count; i++) {
        if (i === kamikazeIndex) {
          results.push({ value: 0, type: 'orange' });
        } else {
          results.push({ value: 50, type: 'orange' });
        }
      }
      return results;
    }

    // No Caller
    if (callerIdx === -1) {
      for (let j = 0; j < count; j++) {
        results.push({ value: rawScores[j], type: 'normal' });
      }
      return results;
    }

    // Caller Logic
    const callerScore = rawScores[callerIdx];
    let minScore = rawScores[0];
    for (let k = 1; k < count; k++) {
      if (rawScores[k] < minScore) minScore = rawScores[k];
    }

    const isCallerSuccess = (callerScore === minScore);

    for (let m = 0; m < count; m++) {
      if (m === callerIdx) {
        if (isCallerSuccess) {
          results.push({ value: 0, type: 'green' });
        } else {
          results.push({ value: rawScores[m] + 10, type: 'red' });
        }
      } else {
        results.push({ value: rawScores[m], type: 'normal' });
      }
    }
    return results;
  }

  handleGameOver(finalPlayers) {
    let minScore = 9999;
    let winnerObj = {};

    for (let i = 0; i < finalPlayers.length; i++) {
      if (finalPlayers[i].totalScore < minScore) {
        minScore = finalPlayers[i].totalScore;
        winnerObj = finalPlayers[i];
      }
    }

    this.data.gameOver = true;
    this.data.showGameOverModal = true;
    this.data.winner = winnerObj;

    this.render();
  }

  // --- Rendering Logic ---

  render() {
    // Toggle Pages
    const setupPage = document.getElementById('page-setup');
    const gamePage = document.getElementById('page-game');

    if (this.data.step === 1) {
      setupPage.classList.remove('hidden');
      gamePage.classList.add('hidden');
      this.renderSetup();
    } else {
      setupPage.classList.add('hidden');
      gamePage.classList.remove('hidden');
      this.renderGame();
    }

    // Toggle Modals
    this.renderModal();
    this.renderGameOverModal();
  }

  renderSetup() {
    // Count Options
    const countOptions = document.getElementById('count-options');
    const buttons = countOptions.getElementsByClassName('count-btn');
    for (let btn of buttons) {
      const count = parseInt(btn.getAttribute('data-count'));
      if (count === this.data.playerCount) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    }

    // Name Inputs
    const nameList = document.getElementById('name-list');
    // Only rebuild if count changed to avoid losing focus (though step 1 usually doesn't have focus issues unless dynamic)
    // Since step 1 logic is simple, we can just rebuild. 
    // But to keep input values, we should check.

    // Simple approach: Clear and rebuild. 
    // Since user selects count THEN types, it's fine. 
    // Changing count might clear inputs, which is acceptable or we can preserve.
    // Original logic preserves tempNames array.

    nameList.innerHTML = '';
    for (let i = 0; i < this.data.playerCount; i++) {
      const row = document.createElement('div');
      row.className = 'name-row';
      row.innerHTML = `
                <span class="name-idx">${i + 1}</span>
                <input class="name-input" placeholder="玩家 ${i + 1}" 
                    value="${this.data.tempNames[i] || ''}"
                    oninput="app.onNameInput(${i}, this.value)"
                >
            `;
      nameList.appendChild(row);
    }
  }

  renderGame() {
    // Header Players
    const headerRow = document.getElementById('header-players-row');
    headerRow.innerHTML = '';
    this.data.players.forEach(p => {
      const card = document.createElement('div');
      card.className = 'player-card';
      card.innerHTML = `
                <span class="player-card-name">${p.name}</span>
                <span class="player-card-score">${p.totalScore}</span>
            `;
      headerRow.appendChild(card);
    });

    // Rounds List
    const roundsContainer = document.getElementById('rounds-container');
    roundsContainer.innerHTML = '';
    this.data.rounds.forEach((round, rIdx) => {
      const row = document.createElement('div');
      row.className = 'round-row';

      let scoresHtml = '';
      round.scores.forEach(s => {
        scoresHtml += `<div class="score-block type-${s.type}">${s.value}</div>`;
      });

      row.innerHTML = `
                <div class="round-idx-label">R${rIdx + 1}</div>
                <div class="round-scores-area">
                    ${scoresHtml}
                </div>
            `;
      roundsContainer.appendChild(row);
    });

    // Game Ended Message & New Round Button
    const endedMsg = document.getElementById('game-ended-msg');
    const newRoundBtn = document.getElementById('new-round-btn-area');

    if (this.data.gameOver) {
      endedMsg.classList.remove('hidden');
      newRoundBtn.classList.add('hidden');
    } else {
      endedMsg.classList.add('hidden');
      newRoundBtn.classList.remove('hidden');
    }

    // Scroll to bottom of game body
    const scrollBody = document.getElementById('game-body-scroll');
    // Only scroll if we just added a round (simplification: always scroll on renderGame)
    // requestAnimationFrame(() => {
    //     scrollBody.scrollTop = scrollBody.scrollHeight;
    // });
  }

  renderModal() {
    const modalMask = document.getElementById('modal-mask');
    if (!this.data.showModal) {
      modalMask.classList.add('hidden');
      return;
    }
    modalMask.classList.remove('hidden');

    // Title
    document.getElementById('modal-title').innerText = `Round ${this.data.rounds.length + 1}`;

    // Caller List
    const callerList = document.getElementById('caller-list');
    callerList.innerHTML = '';
    this.data.players.forEach((p, idx) => {
      const isSelected = this.data.tempRound.callerIndex === idx;
      const circle = document.createElement('div');
      circle.className = `caller-circle ${isSelected ? 'selected' : ''}`;
      circle.onclick = () => this.selectCaller(idx);
      circle.innerHTML = `<span class="name-text">${p.name}</span>`;
      callerList.appendChild(circle);
    });

    // Score Inputs
    const inputsRow = document.getElementById('score-inputs-row');
    // Only rebuild if empty to avoid focus loss? 
    // But we need to update values if they change externally (rare here)
    // Since we are inside the modal, we should be careful about rebuilding inputs.
    // We will check if inputs exist.

    if (inputsRow.children.length !== this.data.players.length) {
      inputsRow.innerHTML = '';
      this.data.players.forEach((p, idx) => {
        const col = document.createElement('div');
        col.className = 'input-col';
        // Using onchange or oninput. oninput is better.
        // Added id to find it later
        col.innerHTML = `
                    <span class="input-label" style="font-size:12px;color:#999;margin-bottom:5px;display:block;text-align:center;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.name}</span>
                    <input 
                        id="score-input-${idx}"
                        class="score-input-box" 
                        type="number" 
                        value="${this.data.tempRound.inputs[idx]}" 
                        oninput="app.onRoundInput(${idx}, this.value)"
                    />
                `;
        inputsRow.appendChild(col);
      });
    }
  }

  renderGameOverModal() {
    const mask = document.getElementById('game-over-mask');
    if (!this.data.showGameOverModal) {
      mask.classList.add('hidden');
      return;
    }
    mask.classList.remove('hidden');

    document.getElementById('winner-name').innerText = this.data.winner.name || '';
    document.getElementById('winner-score').innerText = (this.data.winner.totalScore || 0) + ' 分';

    const loserList = document.getElementById('loser-list');
    loserList.innerHTML = '';
    this.data.players.forEach(p => {
      if (p.name !== this.data.winner.name) {
        const row = document.createElement('div');
        row.className = 'loser-row';
        row.innerHTML = `<span>${p.name}</span><span>${p.totalScore}</span>`;
        loserList.appendChild(row);
      }
    });
  }
}

// Initialize
const app = new CaboApp();
