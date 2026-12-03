// Single-round state machine: typing, word validation, key-breaking phase, hints, and ink timer.
(function (global) {
  'use strict';

  var ROUND_DURATION_MS = 60000;
  var MAX_HINTS = 2;

  var state = null;
  var timerId = null;
  var rejectTimerId = null;
  var endTransitionId = null;
  var lastTick = 0;

  function clearTimers() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    if (rejectTimerId !== null) {
      clearTimeout(rejectTimerId);
      rejectTimerId = null;
    }
    if (endTransitionId !== null) {
      clearTimeout(endTransitionId);
      endTransitionId = null;
    }
  }

  function setBanner(text, tone) {
    var el = state.els.feedback;
    el.textContent = text || '';
    el.className = 'paper-feedback' + (tone ? ' tone-' + tone : '');
  }

  function renderInputLine() {
    var lineEl = state.els.inputLine;
    var textEl = state.els.inputText;
    textEl.textContent = state.currentInput;
    if (state.phase === 'typing') {
      lineEl.classList.remove('hidden');
    } else {
      lineEl.classList.add('hidden');
    }
  }

  function clearRejectState() {
    if (rejectTimerId !== null) {
      clearTimeout(rejectTimerId);
      rejectTimerId = null;
    }
    if (state && state.els.inputLine) {
      state.els.inputLine.classList.remove('rejected');
    }
  }

  function clearGiveUpPending() {
    if (!state || !state.giveUpPending) return;
    state.giveUpPending = false;
    if (state.els && state.els.giveUpBtn) {
      state.els.giveUpBtn.textContent = "I'M OUT";
    }
  }

  function renderChain() {
    var list = state.els.wordList;
    list.innerHTML = '';
    for (var i = 0; i < state.chain.length; i++) {
      var item = state.chain[i];
      var row = document.createElement('div');
      row.className = 'chain-row';

      var wordSpan = document.createElement('span');
      wordSpan.className = 'chain-word';
      wordSpan.textContent = item.word;
      row.appendChild(wordSpan);

      var stampSpan = document.createElement('span');
      stampSpan.className = 'chain-stamp';
      stampSpan.textContent = '\u2713';
      row.appendChild(stampSpan);

      var ptsSpan = document.createElement('span');
      ptsSpan.className = 'chain-points';
      ptsSpan.textContent = '+' + item.points;
      row.appendChild(ptsSpan);

      if (item.brokeKey) {
        var keyBadge = document.createElement('span');
        keyBadge.className = 'chain-broken-badge';
        keyBadge.textContent = item.brokeKey;
        keyBadge.title = 'Broke ' + item.brokeKey + ' key';
        row.appendChild(keyBadge);
      }

      list.appendChild(row);
    }
    list.scrollTop = list.scrollHeight;
  }

  function spawnScorePopup(points, brokenBefore, wasHinted) {
    var host = state.els.paper;
    var pop = document.createElement('div');
    pop.className = 'score-popup';
    var detail = '';
    if (brokenBefore === 1) {
      detail = '  (1 key broken)';
    } else if (brokenBefore > 1) {
      detail = '  (' + brokenBefore + ' keys broken)';
    }
    if (wasHinted) {
      detail += '  [hint \u00bd]';
    }
    pop.textContent = '+' + points + detail;
    host.appendChild(pop);
    setTimeout(function () {
      if (pop.parentNode) pop.parentNode.removeChild(pop);
    }, 1150);
  }

  function updateHud() {
    var rules = global.BrokenKeysRules;
    var sayableCount = rules.getSayableWords(state.entry, state.usedSet, state.brokenSet).length;
    state.els.sayableCount.textContent = String(sayableCount);
    if (sayableCount <= 2) {
      state.els.sayableCount.classList.add('low-count');
    } else {
      state.els.sayableCount.classList.remove('low-count');
    }

    state.els.scoreValue.textContent = String(state.startingScore + state.roundScore);
    state.els.roundValue.textContent = state.roundIndex + ' / ' + state.totalRounds;

    var leftHints = MAX_HINTS - state.hintsUsed;
    state.els.hintBtn.textContent = 'HINT (' + leftHints + ')';
    state.els.hintBtn.disabled = leftHints <= 0 || state.phase !== 'typing' || sayableCount === 0;
    state.els.giveUpBtn.textContent = state.giveUpPending ? 'CONFIRM' : "I'M OUT";
    state.els.giveUpBtn.disabled = state.phase !== 'typing';

    renderInkBar();
  }

  function renderInkBar() {
    var ratio = Math.max(0, Math.min(1, state.remainingMs / ROUND_DURATION_MS));
    var secs = Math.ceil(state.remainingMs / 1000);
    state.els.inkFill.style.width = (ratio * 100).toFixed(1) + '%';
    state.els.timerText.textContent = secs + 's';
    if (secs <= 10) {
      state.els.inkBar.classList.add('low-ink');
    } else {
      state.els.inkBar.classList.remove('low-ink');
    }
  }

  function renderHintLine() {
    var el = state.els.hintLine;
    if (state.hintActive && state.hintMask) {
      el.textContent = 'HINT: ' + state.hintMask + '  (next word \u00bd score)';
      el.classList.remove('hidden');
    } else {
      el.textContent = '';
      el.classList.add('hidden');
    }
  }

  function enterBreakPhase(word) {
    clearGiveUpPending();
    var rules = global.BrokenKeysRules;
    state.phase = 'breaking';
    state.breakOptions = rules.computeBreakCosts(word, state.entry, state.usedSet, state.brokenSet);
    renderInputLine();
    updateHud();

    var letters = state.breakOptions.map(function (opt) {
      return opt.letter;
    });
    global.BrokenKeysKeyboard.highlightKeys(letters);

    var overlay = state.els.breakOverlay;
    overlay.innerHTML = '';

    var banner = document.createElement('div');
    banner.className = 'break-banner';
    banner.textContent = 'BREAK ONE KEY FROM "' + word + '"';
    overlay.appendChild(banner);

    var sub = document.createElement('div');
    sub.className = 'break-sub';
    sub.textContent = 'Choose a key to shatter. -N shows how many remaining words it blocks.';
    overlay.appendChild(sub);

    var tilesRow = document.createElement('div');
    tilesRow.className = 'break-tiles';
    if (state.breakOptions.length >= 7) {
      tilesRow.classList.add('break-tiles-compact');
    }

    for (var i = 0; i < state.breakOptions.length; i++) {
      (function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'break-tile';
        btn.setAttribute('data-letter', opt.letter);

        var charSpan = document.createElement('span');
        charSpan.className = 'break-tile-letter';
        charSpan.textContent = opt.letter;
        btn.appendChild(charSpan);

        var costSpan = document.createElement('span');
        var costClass = opt.cost === 0 ? 'cost-safe' : (opt.cost >= 3 ? 'cost-danger' : 'cost-mid');
        costSpan.className = 'break-tile-cost ' + costClass;
        costSpan.textContent = '\u2212' + opt.cost;
        btn.appendChild(costSpan);

        btn.addEventListener('click', function () {
          chooseBreakKey(opt.letter);
        });
        tilesRow.appendChild(btn);
      })(state.breakOptions[i]);
    }

    overlay.appendChild(tilesRow);
    overlay.classList.remove('hidden');
  }

  function chooseBreakKey(letter) {
    if (!state || state.phase !== 'breaking') return;
    var ch = String(letter || '').toUpperCase();
    var valid = state.breakOptions.some(function (opt) {
      return opt.letter === ch;
    });
    if (!valid) return;

    state.brokenSet.add(ch);
    state.brokenOrder.push(ch);
    if (state.chain.length > 0) {
      state.chain[state.chain.length - 1].brokeKey = ch;
    }

    global.BrokenKeysKeyboard.highlightKeys([]);
    global.BrokenKeysKeyboard.breakKey(ch, true);
    global.BrokenKeysSound.playBreak();

    state.els.breakOverlay.classList.add('hidden');
    state.els.breakOverlay.innerHTML = '';
    state.breakOptions = [];

    renderChain();

    var remaining = global.BrokenKeysRules.getSayableWords(state.entry, state.usedSet, state.brokenSet);
    if (remaining.length === 0) {
      state.phase = 'ended';
      updateHud();
      setBanner('Nothing left to say.', 'info');
      endTransitionId = setTimeout(function () {
        finishRound('Nothing left to say.');
      }, 550);
      return;
    }

    state.phase = 'typing';
    setBanner('Key ' + ch + ' shattered.', 'info');
    renderInputLine();
    updateHud();
  }

  function finishRound(reason) {
    if (!state || state.finished) return;
    clearGiveUpPending();
    state.finished = true;
    state.phase = 'ended';
    clearTimers();
    global.BrokenKeysKeyboard.highlightKeys([]);
    state.els.breakOverlay.classList.add('hidden');
    state.els.breakOverlay.innerHTML = '';

    global.BrokenKeysSound.playRoundEnd();

    var missed = state.entry.words.filter(function (w) {
      return !state.usedSet.has(w);
    });

    var summary = {
      entry: state.entry,
      best: state.entry.best,
      roundIndex: state.roundIndex,
      roundScore: state.roundScore,
      stars: global.BrokenKeysRules.starsForCount(state.chain.length, state.entry.best),
      chain: state.chain.slice(),
      brokenSet: new Set(state.brokenSet),
      brokenOrder: state.brokenOrder.slice(),
      missed: missed,
      reason: reason
    };

    if (state.onComplete) {
      state.onComplete(summary);
    }
  }

  function handleLetter(rawLetter) {
    if (!state || state.finished || state.paused) return;
    var ch = String(rawLetter || '').toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return;

    if (state.phase === 'breaking') {
      chooseBreakKey(ch);
      return;
    }
    if (state.phase !== 'typing') return;
    clearGiveUpPending();

    if (rejectTimerId !== null) {
      clearRejectState();
      state.currentInput = '';
    }

    if (state.brokenSet.has(ch)) {
      global.BrokenKeysKeyboard.shakeBrokenKey(ch);
      global.BrokenKeysSound.playBrokenKey();
      setBanner('The ' + ch + ' key is broken.', 'error');
      return;
    }

    if (state.currentInput.length >= 16) return;
    state.currentInput += ch;
    global.BrokenKeysKeyboard.pulseKey(ch);
    global.BrokenKeysSound.playKeyClick();
    setBanner('', '');
    renderInputLine();
  }

  function handleBackspace() {
    if (!state || state.finished || state.paused || state.phase !== 'typing') return;
    clearGiveUpPending();
    if (rejectTimerId !== null) {
      clearRejectState();
      state.currentInput = '';
      renderInputLine();
      return;
    }
    if (state.currentInput.length > 0) {
      state.currentInput = state.currentInput.slice(0, -1);
      global.BrokenKeysSound.playKeyClick();
      setBanner('', '');
      renderInputLine();
    }
  }

  function handleEnter() {
    if (!state || state.finished || state.paused || state.phase !== 'typing') return;
    clearGiveUpPending();
    if (!state.currentInput) return;

    clearRejectState();
    var rules = global.BrokenKeysRules;
    var result = rules.evaluateWord(state.currentInput, state.entry, state.usedSet, state.brokenSet);

    if (!result.ok) {
      global.BrokenKeysSound.playReject();
      state.els.inputLine.classList.add('rejected');
      setBanner(result.message, 'error');
      rejectTimerId = setTimeout(function () {
        if (!state || state.finished) return;
        state.els.inputLine.classList.remove('rejected');
        state.currentInput = '';
        renderInputLine();
        rejectTimerId = null;
      }, 800);
      return;
    }

    var brokenBefore = state.brokenSet.size;
    var points = rules.scoreForWord(brokenBefore, state.hintActive);
    var wasHinted = state.hintActive;

    state.usedSet.add(result.word);
    state.roundScore += points;
    state.chain.push({
      word: result.word,
      points: points,
      brokenBefore: brokenBefore,
      brokeKey: null,
      hinted: wasHinted
    });

    state.currentInput = '';
    state.hintActive = false;
    state.hintMask = '';
    renderHintLine();
    setBanner('', '');
    renderChain();
    spawnScorePopup(points, brokenBefore, wasHinted);
    global.BrokenKeysSound.playStamp();

    enterBreakPhase(result.word);
  }

  function useHint() {
    if (!state || state.finished || state.paused || state.phase !== 'typing') return;
    clearGiveUpPending();
    if (state.hintsUsed >= MAX_HINTS) {
      setBanner('No hints left this round.', 'info');
      return;
    }
    if (state.hintActive) {
      setBanner('Hint already shown on the page.', 'info');
      return;
    }
    var sayable = global.BrokenKeysRules.getSayableWords(state.entry, state.usedSet, state.brokenSet);
    if (sayable.length === 0) return;

    var chosen = sayable[Math.floor(Math.random() * sayable.length)];
    state.hintsUsed += 1;
    state.hintActive = true;
    state.hintMask = global.BrokenKeysRules.makeHintMask(chosen);
    global.BrokenKeysSound.playHint();
    renderHintLine();
    setBanner('Hint used: next word scores half points.', 'info');
    updateHud();
  }

  function giveUp() {
    if (!state || state.finished || state.paused || state.phase !== 'typing') return;
    if (!state.giveUpPending) {
      state.giveUpPending = true;
      updateHud();
      setBanner('Press ESC again or click CONFIRM to give up.', 'error');
      return;
    }
    clearGiveUpPending();
    finishRound('Out of words.');
  }

  function setPaused(flag) {
    if (!state) return;
    state.paused = Boolean(flag);
    lastTick = performance.now();
  }

  function getPhase() {
    return state ? state.phase : 'idle';
  }

  function stop() {
    clearTimers();
    clearGiveUpPending();
    if (state && state.els && state.els.giveUpBtn) {
      state.els.giveUpBtn.textContent = "I'M OUT";
    }
    if (state && state.els && state.els.breakOverlay) {
      state.els.breakOverlay.classList.add('hidden');
      state.els.breakOverlay.innerHTML = '';
    }
    global.BrokenKeysKeyboard.highlightKeys([]);
    state = null;
  }

  function start(opts) {
    clearTimers();
    global.BrokenKeysKeyboard.reset();

    state = {
      entry: opts.entry,
      roundIndex: opts.roundIndex,
      totalRounds: opts.totalRounds,
      startingScore: opts.startingScore || 0,
      roundScore: 0,
      usedSet: new Set(),
      brokenSet: new Set(),
      brokenOrder: [],
      chain: [],
      currentInput: '',
      phase: 'typing',
      paused: false,
      finished: false,
      giveUpPending: false,
      remainingMs: ROUND_DURATION_MS,
      hintsUsed: 0,
      hintActive: false,
      hintMask: '',
      breakOptions: [],
      els: opts.els,
      onComplete: opts.onComplete
    };

    state.els.promptWord.textContent = 'SAY: ' + state.entry.say;
    state.els.promptGloss.textContent = state.entry.gloss;
    state.els.wordList.innerHTML = '';
    state.els.breakOverlay.classList.add('hidden');
    state.els.breakOverlay.innerHTML = '';
    setBanner('', '');
    renderHintLine();
    renderInputLine();
    updateHud();

    lastTick = performance.now();
    timerId = setInterval(function () {
      if (!state || state.finished) return;
      var now = performance.now();
      var dt = now - lastTick;
      lastTick = now;

      if (state.phase === 'typing' && !state.paused) {
        state.remainingMs = Math.max(0, state.remainingMs - dt);
        renderInkBar();
        if (state.remainingMs <= 0) {
          finishRound("Time's up.");
        }
      }
    }, 50);
  }

  global.BrokenKeysRound = {
    start: start,
    stop: stop,
    handleLetter: handleLetter,
    handleBackspace: handleBackspace,
    handleEnter: handleEnter,
    useHint: useHint,
    giveUp: giveUp,
    setPaused: setPaused,
    getPhase: getPhase
  };
})(window);
