// Title screen, how-to-play modal, round summary, and final run report views.
(function (global) {
  'use strict';

  function makeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function renderStars(count, maxStars) {
    var total = maxStars || 3;
    var wrap = makeEl('span', 'stars-display');
    for (var i = 0; i < total; i++) {
      var star = makeEl('span', i < count ? 'star filled' : 'star empty', i < count ? '\u2605' : '\u2606');
      wrap.appendChild(star);
    }
    return wrap;
  }

  function makeBrokenChip(letter) {
    var chip = makeEl('span', 'summary-broken-key');
    chip.textContent = letter;
    var x = makeEl('span', 'summary-broken-x', '\u2715');
    chip.appendChild(x);
    return chip;
  }

  function renderTitle(container, handlers) {
    var cb = handlers || {};
    container.innerHTML = '';

    var card = makeEl('div', 'modal-card title-card');

    var header = makeEl('div', 'title-header');
    header.appendChild(makeEl('h2', 'title-logo', 'BROKEN KEYS'));
    header.appendChild(makeEl('p', 'title-subtitle', 'Say the same thing again \u2014 with fewer keys.'));
    card.appendChild(header);

    var diagram = makeEl('div', 'title-diagram');

    var step1 = makeEl('div', 'diagram-step');
    step1.appendChild(makeEl('div', 'diagram-kicker', 'PROMPT'));
    step1.appendChild(makeEl('div', 'diagram-main', 'BIG'));
    step1.appendChild(makeEl('div', 'diagram-sub', 'large in size'));
    diagram.appendChild(step1);

    diagram.appendChild(makeEl('div', 'diagram-arrow', '\u2192'));

    var step2 = makeEl('div', 'diagram-step');
    step2.appendChild(makeEl('div', 'diagram-kicker', 'TYPE SYNONYM'));
    step2.appendChild(makeEl('div', 'diagram-main', 'LARGE \u2713'));
    step2.appendChild(makeEl('div', 'diagram-sub', '+100 pts'));
    diagram.appendChild(step2);

    diagram.appendChild(makeEl('div', 'diagram-arrow', '\u2192'));

    var step3 = makeEl('div', 'diagram-step');
    step3.appendChild(makeEl('div', 'diagram-kicker', 'SHATTER A KEY'));
    var brokenSample = makeEl('div', 'diagram-main diagram-broken');
    brokenSample.appendChild(makeBrokenChip('L'));
    step3.appendChild(brokenSample);
    step3.appendChild(makeEl('div', 'diagram-sub', 'L breaks forever'));
    diagram.appendChild(step3);

    card.appendChild(diagram);

    var bodyGrid = makeEl('div', 'title-body-grid');

    var rulesBox = makeEl('div', 'title-rules-box');
    rulesBox.appendChild(makeEl('h3', 'box-heading', 'HOW IT WORKS'));
    var ol = makeEl('ol', 'title-rules-list');
    ol.appendChild(makeEl('li', '', 'Type a word that means the same.'));
    ol.appendChild(makeEl('li', '', 'Break one of its keys.'));
    ol.appendChild(makeEl('li', '', 'Say it again \u2014 without that key.'));
    rulesBox.appendChild(ol);
    rulesBox.appendChild(makeEl('p', 'title-rules-note', 'Longer chains score more. 3 rounds per run, 60s each.'));
    bodyGrid.appendChild(rulesBox);

    var controlsBox = makeEl('div', 'title-controls-box');
    controlsBox.appendChild(makeEl('h3', 'box-heading', 'CONTROLS'));
    var ctrlList = makeEl('ul', 'title-ctrl-list');
    ctrlList.appendChild(makeEl('li', '', 'A\u2013Z / Click keys: Type or pick key to break'));
    ctrlList.appendChild(makeEl('li', '', 'ENTER: Submit word / Continue'));
    ctrlList.appendChild(makeEl('li', '', '? / HINT: Reveal skeleton (half pts)'));
    ctrlList.appendChild(makeEl('li', '', 'ESC / I\u2019M OUT: End current round'));
    controlsBox.appendChild(ctrlList);
    bodyGrid.appendChild(controlsBox);

    card.appendChild(bodyGrid);

    var actions = makeEl('div', 'modal-actions');
    var startBtn = makeEl('button', 'primary-btn', 'Press ENTER to start');
    startBtn.type = 'button';
    startBtn.addEventListener('click', function () {
      if (cb.onStart) cb.onStart();
    });
    actions.appendChild(startBtn);

    var helpBtn = makeEl('button', 'secondary-btn', 'HOW TO PLAY (H)');
    helpBtn.type = 'button';
    helpBtn.addEventListener('click', function () {
      if (cb.onHelp) cb.onHelp();
    });
    actions.appendChild(helpBtn);
    card.appendChild(actions);

    container.appendChild(card);
  }

  function renderHelpModal(container, handlers) {
    var cb = handlers || {};
    container.innerHTML = '';

    var card = makeEl('div', 'modal-card help-card');
    card.appendChild(makeEl('h2', 'modal-title', 'HOW TO PLAY'));

    var rules = makeEl('div', 'help-section');
    rules.appendChild(makeEl('h3', 'box-heading', 'RULES'));
    var list = makeEl('ol', 'help-rules-list');
    list.appendChild(makeEl('li', '', 'Type a plain-form synonym for the prompt word (3+ letters, not the prompt itself).'));
    list.appendChild(makeEl('li', '', 'After each accepted word, break one of its letters. The ink timer pauses while you choose.'));
    list.appendChild(makeEl('li', '', 'The -N label shows how many remaining words use that letter.'));
    list.appendChild(makeEl('li', '', 'Each word scores 100 \u00d7 (1 + broken keys). Ink stars: \u2605 at 3 words, \u2605\u2605 midway, \u2605\u2605\u2605 at best \u2212 1.'));
    rules.appendChild(list);
    card.appendChild(rules);

    var tableWrap = makeEl('div', 'help-section');
    tableWrap.appendChild(makeEl('h3', 'box-heading', 'CONTROLS'));
    var table = makeEl('table', 'controls-table');
    var rows = [
      ['Type letter', 'A\u2013Z', 'Click on-screen key'],
      ['Delete', 'Backspace', 'Click \u232b key'],
      ['Submit word', 'Enter', 'Click ENTER key'],
      ['Pick key to break', 'Press letter A\u2013Z', 'Click letter tile or key'],
      ['Show hint (\u00bd score)', '?', 'Click HINT button'],
      ['Give up round', 'Esc', 'Click I\u2019M OUT button'],
      ['Rules panel', 'H (between rounds)', 'Click HOW TO PLAY']
    ];
    for (var i = 0; i < rows.length; i++) {
      var tr = makeEl('tr');
      tr.appendChild(makeEl('td', 'ctrl-action', rows[i][0]));
      tr.appendChild(makeEl('td', 'ctrl-key', rows[i][1]));
      tr.appendChild(makeEl('td', 'ctrl-mouse', rows[i][2]));
      table.appendChild(tr);
    }
    tableWrap.appendChild(table);
    card.appendChild(tableWrap);

    var actions = makeEl('div', 'modal-actions');
    var closeBtn = makeEl('button', 'primary-btn', 'CLOSE (ESC)');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', function () {
      if (cb.onClose) cb.onClose();
    });
    actions.appendChild(closeBtn);
    card.appendChild(actions);

    container.appendChild(card);
  }

  function renderRoundSummary(container, summary, runningTotal, totalRounds, handlers) {
    var cb = handlers || {};
    container.innerHTML = '';

    var card = makeEl('div', 'modal-card summary-card');

    var top = makeEl('div', 'summary-top');
    var titleGroup = makeEl('div', 'summary-title-group');
    titleGroup.appendChild(
      makeEl('div', 'summary-kicker', 'ROUND ' + summary.roundIndex + ' / ' + totalRounds + ' \u2014 ' + summary.reason)
    );
    titleGroup.appendChild(
      makeEl('h2', 'modal-title', 'SAY: ' + summary.entry.say + ' (' + summary.entry.gloss + ')')
    );
    top.appendChild(titleGroup);

    var stats = makeEl('div', 'summary-stats');
    stats.appendChild(renderStars(summary.stars, 3));
    stats.appendChild(makeEl('div', 'summary-score-line', 'Round: +' + summary.roundScore + '   |   Total: ' + runningTotal));
    var bestVal = typeof summary.best === 'number' ? summary.best : (summary.entry && summary.entry.best);
    if (typeof bestVal === 'number') {
      stats.appendChild(makeEl('div', 'summary-best-line', 'Best possible: ' + bestVal));
    }
    top.appendChild(stats);
    card.appendChild(top);

    var content = makeEl('div', 'summary-columns');

    var chainCol = makeEl('div', 'summary-chain-col');
    chainCol.appendChild(makeEl('h3', 'box-heading', 'YOUR CHAIN (' + summary.chain.length + ')'));
    var chainList = makeEl('div', 'summary-chain-list');
    if (summary.chain.length === 0) {
      chainList.appendChild(makeEl('div', 'summary-empty', 'No words accepted this round.'));
    } else {
      for (var i = 0; i < summary.chain.length; i++) {
        var item = summary.chain[i];
        var row = makeEl('div', 'summary-chain-row');
        row.appendChild(makeEl('span', 'summary-chain-word', item.word));
        if (item.brokeKey) {
          row.appendChild(makeBrokenChip(item.brokeKey));
        }
        row.appendChild(makeEl('span', 'summary-chain-pts', '+' + item.points));
        chainList.appendChild(row);
      }
    }
    chainCol.appendChild(chainList);
    content.appendChild(chainCol);

    var missedCol = makeEl('div', 'summary-missed-col');
    missedCol.appendChild(makeEl('h3', 'box-heading', 'You could also have said:'));
    var missedWrap = makeEl('div', 'missed-words-wrap');
    if (summary.missed.length === 0) {
      missedWrap.appendChild(makeEl('span', 'summary-empty', 'You said every word in this page!'));
    } else {
      for (var m = 0; m < summary.missed.length; m++) {
        missedWrap.appendChild(makeEl('span', 'missed-chip', summary.missed[m]));
      }
    }
    missedCol.appendChild(missedWrap);
    content.appendChild(missedCol);

    card.appendChild(content);

    var actions = makeEl('div', 'modal-actions');
    var label = summary.roundIndex < totalRounds ? 'ENTER \u2014 next round' : 'ENTER \u2014 final results';
    var nextBtn = makeEl('button', 'primary-btn', label);
    nextBtn.type = 'button';
    nextBtn.addEventListener('click', function () {
      if (cb.onNext) cb.onNext();
    });
    actions.appendChild(nextBtn);
    card.appendChild(actions);

    container.appendChild(card);
  }

  function renderFinalResult(container, results, handlers) {
    var cb = handlers || {};
    container.innerHTML = '';

    var totalScore = 0;
    var totalStars = 0;
    var totalWords = 0;
    for (var i = 0; i < results.length; i++) {
      totalScore += results[i].roundScore;
      totalStars += results[i].stars;
      totalWords += results[i].chain.length;
    }

    var card = makeEl('div', 'modal-card result-card');

    var header = makeEl('div', 'result-header');
    var leftHead = makeEl('div');
    leftHead.appendChild(makeEl('div', 'summary-kicker', 'FINAL REPORT \u2014 ' + totalWords + ' WORDS SAID'));
    leftHead.appendChild(makeEl('h2', 'modal-title', 'SCORE: ' + totalScore));
    header.appendChild(leftHead);

    var starTotalBox = makeEl('div', 'result-total-stars');
    starTotalBox.appendChild(renderStars(totalStars, 9));
    starTotalBox.appendChild(makeEl('div', 'result-stars-label', totalStars + ' / 9 INK STARS'));
    header.appendChild(starTotalBox);
    card.appendChild(header);

    var cols = makeEl('div', 'result-columns');
    for (var r = 0; r < results.length; r++) {
      var res = results[r];
      var col = makeEl('div', 'result-col');

      var colHead = makeEl('div', 'result-col-head');
      colHead.appendChild(makeEl('div', 'result-col-round', 'ROUND ' + res.roundIndex));
      colHead.appendChild(makeEl('div', 'result-col-say', res.entry.say));
      colHead.appendChild(makeEl('div', 'result-col-gloss', res.entry.gloss));

      var meta = makeEl('div', 'result-col-meta');
      meta.appendChild(renderStars(res.stars, 3));
      meta.appendChild(makeEl('span', 'result-col-score', res.roundScore + ' pts'));
      colHead.appendChild(meta);
      var colBest = typeof res.best === 'number' ? res.best : (res.entry && res.entry.best);
      if (typeof colBest === 'number') {
        colHead.appendChild(makeEl('div', 'result-col-best', 'Best possible: ' + colBest));
      }
      col.appendChild(colHead);

      var chainBox = makeEl('div', 'result-col-chain');
      if (res.chain.length === 0) {
        chainBox.appendChild(makeEl('div', 'summary-empty', 'No words'));
      } else {
        for (var w = 0; w < res.chain.length; w++) {
          var item = res.chain[w];
          var row = makeEl('div', 'result-chain-row');
          row.appendChild(makeEl('span', 'result-chain-word', item.word));
          if (item.brokeKey) {
            row.appendChild(makeBrokenChip(item.brokeKey));
          }
          chainBox.appendChild(row);
        }
      }
      col.appendChild(chainBox);

      var miniWrap = makeEl('div', 'result-mini-kb');
      miniWrap.appendChild(global.BrokenKeysKeyboard.renderMiniKeyboard(res.brokenSet));
      col.appendChild(miniWrap);

      cols.appendChild(col);
    }
    card.appendChild(cols);

    var actions = makeEl('div', 'modal-actions');
    var againBtn = makeEl('button', 'primary-btn', 'ENTER \u2014 play again');
    againBtn.type = 'button';
    againBtn.addEventListener('click', function () {
      if (cb.onPlayAgain) cb.onPlayAgain();
    });
    actions.appendChild(againBtn);
    card.appendChild(actions);

    container.appendChild(card);
  }

  global.BrokenKeysScreens = {
    renderTitle: renderTitle,
    renderHelpModal: renderHelpModal,
    renderRoundSummary: renderRoundSummary,
    renderFinalResult: renderFinalResult
  };
})(window);
