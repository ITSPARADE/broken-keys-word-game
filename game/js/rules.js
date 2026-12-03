// Pure game rules: word validation, inflection checks, break-cost math, and scoring.
(function (global) {
  'use strict';

  function toSet(input) {
    if (!input) return new Set();
    return input instanceof Set ? input : new Set(input);
  }

  function normalizeWord(str) {
    return String(str || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  }

  var Y_TO_I_SUFFIXES = ['IEST', 'IER', 'IES', 'IED', 'ILY'];
  var INFLECT_SUFFIXES = ['EST', 'ING', 'ER', 'ED'];
  var wordSetCache = new WeakMap();

  function getWordSet(wordList) {
    if (wordList instanceof Set) return wordList;
    if (!Array.isArray(wordList)) return null;
    var cached = wordSetCache.get(wordList);
    if (cached) return cached;
    var set = new Set();
    for (var i = 0; i < wordList.length; i++) {
      var plain = normalizeWord(wordList[i]);
      if (plain) set.add(plain);
    }
    wordSetCache.set(wordList, set);
    return set;
  }

  function matchCandidate(lookup, candidate, target) {
    return candidate.length >= 3 && candidate !== target && lookup.has(candidate) ? candidate : null;
  }

  function findPlainForm(word, wordList) {
    var target = normalizeWord(word);
    var lookup = getWordSet(wordList);
    if (!target || !lookup || lookup.has(target)) return null;

    var i, suf, stem, hit;

    for (i = 0; i < Y_TO_I_SUFFIXES.length; i++) {
      suf = Y_TO_I_SUFFIXES[i];
      if (target.length >= suf.length + 2 && target.endsWith(suf)) {
        stem = target.slice(0, -suf.length);
        hit = matchCandidate(lookup, stem + 'Y', target);
        if (hit) return hit;
      }
    }

    for (i = 0; i < INFLECT_SUFFIXES.length; i++) {
      suf = INFLECT_SUFFIXES[i];
      if (target.length >= suf.length + 2 && target.endsWith(suf)) {
        stem = target.slice(0, -suf.length);
        hit = matchCandidate(lookup, stem, target) || matchCandidate(lookup, stem + 'E', target);
        if (hit) return hit;
        if (
          stem.length >= 4 &&
          stem[stem.length - 1] === stem[stem.length - 2] &&
          'AEIOU'.indexOf(stem[stem.length - 1]) === -1
        ) {
          hit = matchCandidate(lookup, stem.slice(0, -1), target);
          if (hit) return hit;
        }
      }
    }

    if (target.length >= 4 && target.endsWith('LY')) {
      stem = target.slice(0, -2);
      hit =
        matchCandidate(lookup, stem, target) ||
        matchCandidate(lookup, stem + 'LE', target) ||
        matchCandidate(lookup, stem + 'E', target);
      if (hit) return hit;
    }

    if (target.length >= 5 && target.endsWith('ES')) {
      hit = matchCandidate(lookup, target.slice(0, -2), target);
      if (hit) return hit;
    }

    if (target.length >= 4 && target.endsWith('S')) {
      hit = matchCandidate(lookup, target.slice(0, -1), target);
      if (hit) return hit;
    }

    return null;
  }

  function hasBrokenLetter(word, brokenSet) {
    for (var i = 0; i < word.length; i++) {
      if (brokenSet.has(word[i])) {
        return word[i];
      }
    }
    return null;
  }

  function getSayableWords(entry, usedSet, brokenSet) {
    if (!entry || !Array.isArray(entry.words)) return [];
    var used = toSet(usedSet);
    var broken = toSet(brokenSet);
    var list = [];
    for (var i = 0; i < entry.words.length; i++) {
      var w = entry.words[i];
      if (!used.has(w) && !hasBrokenLetter(w, broken)) {
        list.push(w);
      }
    }
    return list;
  }

  function evaluateWord(rawInput, entry, usedSet, brokenSet) {
    var word = normalizeWord(rawInput);
    var used = toSet(usedSet);
    var broken = toSet(brokenSet);

    if (word.length < 3) {
      return { ok: false, word: word, reason: 'short', message: 'Too short.' };
    }
    if (entry && word === entry.say) {
      return {
        ok: false,
        word: word,
        reason: 'self',
        message: "That's the word itself. Say it differently."
      };
    }

    var brokenChar = hasBrokenLetter(word, broken);
    if (brokenChar) {
      return {
        ok: false,
        word: word,
        reason: 'broken',
        message: 'The ' + brokenChar + ' key is broken.'
      };
    }

    var words = entry && Array.isArray(entry.words) ? entry.words : [];
    var wordSet = getWordSet(words);
    if (wordSet && wordSet.has(word)) {
      if (used.has(word)) {
        return { ok: false, word: word, reason: 'used', message: 'Already said.' };
      }
      return { ok: true, word: word, reason: 'accepted', message: '' };
    }

    var plain = findPlainForm(word, words);
    if (plain) {
      return {
        ok: false,
        word: word,
        reason: 'inflection',
        plain: plain,
        message: 'Use the plain form: ' + plain
      };
    }

    return {
      ok: false,
      word: word,
      reason: 'unknown',
      message: 'Not in this round\u2019s word list.'
    };
  }

  function computeBreakCosts(word, entry, usedSet, brokenSet) {
    var clean = normalizeWord(word);
    var nextUsed = toSet(usedSet);
    nextUsed.add(clean);
    var sayable = getSayableWords(entry, nextUsed, brokenSet);
    var seen = new Set();
    var costs = [];

    for (var i = 0; i < clean.length; i++) {
      var ch = clean[i];
      if (seen.has(ch)) continue;
      seen.add(ch);
      var count = 0;
      for (var j = 0; j < sayable.length; j++) {
        if (sayable[j].indexOf(ch) !== -1) {
          count++;
        }
      }
      costs.push({ letter: ch, cost: count });
    }
    return costs;
  }

  function scoreForWord(brokenCount, usedHint) {
    var base = 100 * (1 + (brokenCount || 0));
    return usedHint ? Math.floor(base / 2) : base;
  }

  function starsForCount(count, best) {
    if (count < 3) return 0;
    var b = (typeof best === 'number' && best >= 4) ? best : 8;
    var threeStar = b - 1;
    var twoStar = Math.min(threeStar - 1, Math.ceil((3 + threeStar) / 2));
    if (count >= threeStar) return 3;
    if (twoStar > 3 && count >= twoStar) return 2;
    return 1;
  }

  function makeHintMask(word) {
    var clean = normalizeWord(word);
    if (!clean) return '';
    var chars = [];
    for (var i = 0; i < clean.length; i++) {
      if (i === 0 || i === clean.length - 1) {
        chars.push(clean[i]);
      } else {
        chars.push('_');
      }
    }
    return chars.join(' ');
  }

  function pickRandom(items) {
    if (!items || items.length === 0) return null;
    return items[Math.floor(Math.random() * items.length)];
  }

  function pickRunEntries(thesaurus) {
    var pool = Array.isArray(thesaurus) ? thesaurus.slice() : [];
    var picked = [];
    var usedIds = new Set();

    [1, 2, 3].forEach(function (tier) {
      var candidates = pool.filter(function (entry) {
        return entry.tier === tier && !usedIds.has(entry.id);
      });
      if (candidates.length === 0) {
        candidates = pool.filter(function (entry) {
          return !usedIds.has(entry.id);
        });
      }
      var chosen = pickRandom(candidates);
      if (chosen) {
        usedIds.add(chosen.id);
        picked.push(chosen);
      }
    });

    return picked;
  }

  global.BrokenKeysRules = {
    normalizeWord: normalizeWord,
    findPlainForm: findPlainForm,
    getSayableWords: getSayableWords,
    evaluateWord: evaluateWord,
    computeBreakCosts: computeBreakCosts,
    scoreForWord: scoreForWord,
    starsForCount: starsForCount,
    makeHintMask: makeHintMask,
    pickRunEntries: pickRunEntries
  };
})(typeof window !== 'undefined' ? window : globalThis);
