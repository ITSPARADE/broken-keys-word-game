// Application bootstrap, 3-round run controller, and global keyboard/button event routing.
(function (global) {
  'use strict';

  var TOTAL_ROUNDS = 3;

  var appMode = 'title';
  var helpOpen = false;
  var runEntries = [];
  var roundResults = [];
  var currentRoundIdx = 0;
  var totalScore = 0;

  var els = {};

  function cacheElements() {
    els = {
      promptWord: document.getElementById('prompt-word'),
      promptGloss: document.getElementById('prompt-gloss'),
      wordList: document.getElementById('word-chain'),
      inputLine: document.getElementById('input-line'),
      inputText: document.getElementById('input-text'),
      hintLine: document.getElementById('hint-line'),
      feedback: document.getElementById('paper-feedback'),
      paper: document.getElementById('paper-sheet'),
      breakOverlay: document.getElementById('break-overlay'),
      sayableCount: document.getElementById('sayable-count'),
      scoreValue: document.getElementById('score-value'),
      roundValue: document.getElementById('round-value'),
      inkBar: document.getElementById('ink-bar'),
      inkFill: document.getElementById('ink-fill'),
      timerText: document.getElementById('timer-text'),
      hintBtn: document.getElementById('btn-hint'),
      giveUpBtn: document.getElementById('btn-giveup'),
      helpBtn: document.getElementById('btn-help'),
      sfxBtn: document.getElementById('btn-sfx'),
      keyboardMount: document.getElementById('keyboard-mount'),
      screenOverlay: document.getElementById('screen-overlay'),
      helpOverlay: document.getElementById('help-overlay')
    };
  }

  function blurActiveButton() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }

  function showTitle() {
    global.BrokenKeysRound.stop();
    global.BrokenKeysKeyboard.reset();
    appMode = 'title';
    els.screenOverlay.classList.remove('hidden');
    global.BrokenKeysScreens.renderTitle(els.screenOverlay, {
      onStart: function () {
        blurActiveButton();
        startNewRun();
      },
      onHelp: function () {
        blurActiveButton();
        openHelp();
      }
    });
  }

  function startNewRun() {
    runEntries = global.BrokenKeysRules.pickRunEntries(global.THESAURUS);
    roundResults = [];
    currentRoundIdx = 0;
    totalScore = 0;
    startRound(0);
  }

  function startRound(idx) {
    currentRoundIdx = idx;
    appMode = 'playing';
    els.screenOverlay.classList.add('hidden');
    els.screenOverlay.innerHTML = '';

    var entry = runEntries[idx];
    global.BrokenKeysRound.start({
      entry: entry,
      roundIndex: idx + 1,
      totalRounds: TOTAL_ROUNDS,
      startingScore: totalScore,
      els: els,
      onComplete: handleRoundComplete
    });
  }

  function handleRoundComplete(summary) {
    roundResults.push(summary);
    totalScore += summary.roundScore;
    appMode = 'summary';
    els.screenOverlay.classList.remove('hidden');

    global.BrokenKeysScreens.renderRoundSummary(
      els.screenOverlay,
      summary,
      totalScore,
      TOTAL_ROUNDS,
      {
        onNext: function () {
          blurActiveButton();
          advanceFromSummary();
        }
      }
    );
  }

  function advanceFromSummary() {
    if (currentRoundIdx + 1 < TOTAL_ROUNDS && currentRoundIdx + 1 < runEntries.length) {
      startRound(currentRoundIdx + 1);
    } else {
      showFinalResult();
    }
  }

  function showFinalResult() {
    appMode = 'result';
    els.screenOverlay.classList.remove('hidden');
    global.BrokenKeysScreens.renderFinalResult(els.screenOverlay, roundResults, {
      onPlayAgain: function () {
        blurActiveButton();
        startNewRun();
      }
    });
  }

  function openHelp() {
    if (helpOpen) return;
    helpOpen = true;
    if (appMode === 'playing') {
      global.BrokenKeysRound.setPaused(true);
    }
    els.helpOverlay.classList.remove('hidden');
    global.BrokenKeysScreens.renderHelpModal(els.helpOverlay, {
      onClose: function () {
        blurActiveButton();
        closeHelp();
      }
    });
  }

  function closeHelp() {
    if (!helpOpen) return;
    helpOpen = false;
    els.helpOverlay.classList.add('hidden');
    els.helpOverlay.innerHTML = '';
    if (appMode === 'playing') {
      global.BrokenKeysRound.setPaused(false);
    }
  }

  function toggleHelp() {
    if (helpOpen) {
      closeHelp();
    } else {
      openHelp();
    }
  }

  function handleKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (helpOpen) {
      if (e.key === 'Escape' || e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        closeHelp();
      }
      return;
    }

    if (appMode === 'title') {
      if (e.key === 'Enter') {
        e.preventDefault();
        startNewRun();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        openHelp();
      }
      return;
    }

    if (appMode === 'summary') {
      if (e.key === 'Enter') {
        e.preventDefault();
        advanceFromSummary();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        openHelp();
      }
      return;
    }

    if (appMode === 'result') {
      if (e.key === 'Enter') {
        e.preventDefault();
        startNewRun();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        openHelp();
      }
      return;
    }

    if (appMode === 'playing') {
      if (e.key === '?') {
        e.preventDefault();
        global.BrokenKeysRound.useHint();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        global.BrokenKeysRound.giveUp();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        global.BrokenKeysRound.handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        global.BrokenKeysRound.handleEnter();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        global.BrokenKeysRound.handleLetter(e.key.toUpperCase());
      }
    }
  }

  function init() {
    cacheElements();

    global.BrokenKeysKeyboard.mount(els.keyboardMount, {
      onLetter: function (ch) {
        blurActiveButton();
        if (appMode === 'playing' && !helpOpen) {
          global.BrokenKeysRound.handleLetter(ch);
        }
      },
      onBackspace: function () {
        blurActiveButton();
        if (appMode === 'playing' && !helpOpen) {
          global.BrokenKeysRound.handleBackspace();
        }
      },
      onEnter: function () {
        blurActiveButton();
        if (appMode === 'playing' && !helpOpen) {
          global.BrokenKeysRound.handleEnter();
        }
      }
    });

    els.hintBtn.addEventListener('click', function () {
      blurActiveButton();
      if (appMode === 'playing' && !helpOpen) {
        global.BrokenKeysRound.useHint();
      }
    });

    els.giveUpBtn.addEventListener('click', function () {
      blurActiveButton();
      if (appMode === 'playing' && !helpOpen) {
        global.BrokenKeysRound.giveUp();
      }
    });

    els.helpBtn.addEventListener('click', function () {
      blurActiveButton();
      toggleHelp();
    });

    els.sfxBtn.addEventListener('click', function () {
      blurActiveButton();
      var muted = global.BrokenKeysSound.toggleMute();
      els.sfxBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    });

    els.helpOverlay.addEventListener('click', function (e) {
      if (e.target === els.helpOverlay) {
        closeHelp();
      }
    });

    document.addEventListener('keydown', handleKeyDown);
    showTitle();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
