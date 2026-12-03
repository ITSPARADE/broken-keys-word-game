// On-screen vintage typewriter keyboard renderer, key interactions, and shatter animations.
(function (global) {
  'use strict';

  var ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE', 'ENTER']
  ];

  var MINI_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];

  var keyEls = {};
  var rootEl = null;

  function createCrackSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 64 64');
    svg.setAttribute('class', 'key-cracks');
    svg.setAttribute('aria-hidden', 'true');

    var paths = [
      'M14 6 L28 24 L22 36 L34 58',
      'M48 10 L35 28 L49 44',
      'M8 40 L24 34 L42 38 L56 50'
    ];
    for (var i = 0; i < paths.length; i++) {
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', paths[i]);
      svg.appendChild(p);
    }
    return svg;
  }

  function mount(container, handlers) {
    rootEl = container;
    keyEls = {};
    container.innerHTML = '';

    var cb = handlers || {};

    for (var r = 0; r < ROWS.length; r++) {
      var rowEl = document.createElement('div');
      rowEl.className = 'kb-row kb-row-' + (r + 1);

      var keys = ROWS[r];
      for (var k = 0; k < keys.length; k++) {
        (function (code) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.setAttribute('data-key', code);

          if (code === 'BACKSPACE') {
            btn.className = 'keycap keycap-action keycap-backspace';
            btn.setAttribute('aria-label', 'Backspace');
            btn.innerHTML = '<span class="key-label">&#9003;</span>';
            btn.addEventListener('click', function () {
              if (cb.onBackspace) cb.onBackspace();
            });
          } else if (code === 'ENTER') {
            btn.className = 'keycap keycap-action keycap-enter';
            btn.setAttribute('aria-label', 'Enter');
            btn.innerHTML = '<span class="key-label">ENTER</span>';
            btn.addEventListener('click', function () {
              if (cb.onEnter) cb.onEnter();
            });
          } else {
            btn.className = 'keycap keycap-letter';
            btn.setAttribute('aria-label', code);
            var label = document.createElement('span');
            label.className = 'key-label';
            label.textContent = code;
            btn.appendChild(label);
            btn.appendChild(createCrackSvg());

            var stamp = document.createElement('span');
            stamp.className = 'key-stamp';
            stamp.setAttribute('aria-hidden', 'true');
            stamp.textContent = '\u2715';
            btn.appendChild(stamp);

            btn.addEventListener('click', function () {
              if (cb.onLetter) cb.onLetter(code);
            });
            keyEls[code] = btn;
          }

          rowEl.appendChild(btn);
        })(keys[k]);
      }

      container.appendChild(rowEl);
    }
  }

  function reset() {
    var letters = Object.keys(keyEls);
    for (var i = 0; i < letters.length; i++) {
      var el = keyEls[letters[i]];
      el.classList.remove('broken', 'highlighted', 'shaking', 'pressed');
      var shards = el.querySelectorAll('.key-shard');
      for (var j = 0; j < shards.length; j++) {
        shards[j].remove();
      }
    }
  }

  function spawnShards(keyEl) {
    var count = 7;
    for (var i = 0; i < count; i++) {
      var shard = document.createElement('span');
      shard.className = 'key-shard';
      var dx = Math.round((Math.random() - 0.5) * 90);
      var dy = Math.round(35 + Math.random() * 55);
      var rot = Math.round((Math.random() - 0.5) * 260);
      shard.style.setProperty('--dx', dx + 'px');
      shard.style.setProperty('--dy', dy + 'px');
      shard.style.setProperty('--rot', rot + 'deg');
      shard.style.left = (20 + Math.random() * 60) + '%';
      shard.style.top = (20 + Math.random() * 50) + '%';
      keyEl.appendChild(shard);
      (function (node) {
        setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 720);
      })(shard);
    }
  }

  function breakKey(letter, animate) {
    var ch = String(letter || '').toUpperCase();
    var el = keyEls[ch];
    if (!el) return;
    el.classList.remove('highlighted', 'pressed');
    el.classList.add('broken');
    if (animate) {
      el.classList.remove('shaking');
      void el.offsetWidth;
      el.classList.add('shaking');
      spawnShards(el);
      setTimeout(function () {
        el.classList.remove('shaking');
      }, 360);
    }
  }

  function shakeBrokenKey(letter) {
    var ch = String(letter || '').toUpperCase();
    var el = keyEls[ch];
    if (!el) return;
    el.classList.remove('shaking');
    void el.offsetWidth;
    el.classList.add('shaking');
    setTimeout(function () {
      el.classList.remove('shaking');
    }, 360);
  }

  function highlightKeys(letters) {
    var set = new Set(Array.isArray(letters) ? letters : []);
    var all = Object.keys(keyEls);
    for (var i = 0; i < all.length; i++) {
      var ch = all[i];
      if (set.has(ch)) {
        keyEls[ch].classList.add('highlighted');
      } else {
        keyEls[ch].classList.remove('highlighted');
      }
    }
  }

  function pulseKey(letter) {
    var ch = String(letter || '').toUpperCase();
    var el = keyEls[ch];
    if (!el) return;
    el.classList.add('pressed');
    setTimeout(function () {
      el.classList.remove('pressed');
    }, 110);
  }

  function renderMiniKeyboard(brokenSet) {
    var broken = brokenSet instanceof Set ? brokenSet : new Set(brokenSet || []);
    var wrap = document.createElement('div');
    wrap.className = 'mini-keyboard';
    for (var r = 0; r < MINI_ROWS.length; r++) {
      var row = document.createElement('div');
      row.className = 'mini-kb-row';
      var keys = MINI_ROWS[r];
      for (var k = 0; k < keys.length; k++) {
        var ch = keys[k];
        var cell = document.createElement('span');
        cell.className = 'mini-key' + (broken.has(ch) ? ' mini-broken' : '');
        cell.textContent = ch;
        row.appendChild(cell);
      }
      wrap.appendChild(row);
    }
    return wrap;
  }

  global.BrokenKeysKeyboard = {
    mount: mount,
    reset: reset,
    breakKey: breakKey,
    shakeBrokenKey: shakeBrokenKey,
    highlightKeys: highlightKeys,
    pulseKey: pulseKey,
    renderMiniKeyboard: renderMiniKeyboard
  };
})(window);
