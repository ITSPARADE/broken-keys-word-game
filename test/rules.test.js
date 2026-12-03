'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

require('../game/js/rules.js');
const rules = globalThis.BrokenKeysRules;

const SAMPLE_ENTRY = {
  id: 'big',
  say: 'BIG',
  gloss: 'large in size',
  tier: 1,
  best: 10,
  words: [
    'LARGE',
    'HUGE',
    'VAST',
    'GIANT',
    'MASSIVE',
    'TINY',
    'HAPPY',
    'CRY',
    'HURRY',
    'CHAT',
    'MAD',
    'NIMBLE',
    'TRUE',
    'RUSH',
    'FAST'
  ]
};

test('evaluateWord covers every rejection reason and accepted word', () => {
  const used = new Set(['HUGE']);
  const broken = new Set(['V']);

  const shortRes = rules.evaluateWord('hi', SAMPLE_ENTRY, used, broken);
  assert.equal(shortRes.ok, false);
  assert.equal(shortRes.reason, 'short');
  assert.equal(shortRes.message, 'Too short.');

  const selfRes = rules.evaluateWord('big', SAMPLE_ENTRY, used, broken);
  assert.equal(selfRes.ok, false);
  assert.equal(selfRes.reason, 'self');
  assert.equal(selfRes.message, "That's the word itself. Say it differently.");

  const brokenRes = rules.evaluateWord('vast', SAMPLE_ENTRY, used, broken);
  assert.equal(brokenRes.ok, false);
  assert.equal(brokenRes.reason, 'broken');
  assert.equal(brokenRes.message, 'The V key is broken.');

  const usedRes = rules.evaluateWord('huge', SAMPLE_ENTRY, used, broken);
  assert.equal(usedRes.ok, false);
  assert.equal(usedRes.reason, 'used');
  assert.equal(usedRes.message, 'Already said.');

  const acceptedRes = rules.evaluateWord(' giant ', SAMPLE_ENTRY, used, broken);
  assert.equal(acceptedRes.ok, true);
  assert.equal(acceptedRes.reason, 'accepted');
  assert.equal(acceptedRes.word, 'GIANT');

  const unknownRes = rules.evaluateWord('apple', SAMPLE_ENTRY, used, broken);
  assert.equal(unknownRes.ok, false);
  assert.equal(unknownRes.reason, 'unknown');
  assert.equal(unknownRes.message, 'Not in this round\u2019s word list.');

  // Inflections of words not in the current entry must stay unknown
  const foreignInflection = rules.evaluateWord('quicker', SAMPLE_ENTRY, used, broken);
  assert.equal(foreignInflection.ok, false);
  assert.equal(foreignInflection.reason, 'unknown');
});

test('evaluateWord detects inflections across suffixes and stem changes', () => {
  const used = new Set();
  const broken = new Set();

  const cases = [
    ['GIANTS', 'GIANT'],
    ['RUSHES', 'RUSH'],
    ['FASTLY', 'FAST'],
    ['NIMBLY', 'NIMBLE'],
    ['TRULY', 'TRUE'],
    ['FASTER', 'FAST'],
    ['FASTEST', 'FAST'],
    ['LARGER', 'LARGE'],
    ['LARGEST', 'LARGE'],
    ['HUGING', 'HUGE'],
    ['TINIER', 'TINY'],
    ['TINIEST', 'TINY'],
    ['CRIES', 'CRY'],
    ['HURRIED', 'HURRY'],
    ['HAPPILY', 'HAPPY'],
    ['CHATTING', 'CHAT'],
    ['CHATTED', 'CHAT'],
    ['MADDER', 'MAD'],
    ['MADDEST', 'MAD']
  ];

  for (const [input, expectedPlain] of cases) {
    const res = rules.evaluateWord(input, SAMPLE_ENTRY, used, broken);
    assert.equal(res.ok, false, `${input} should be rejected`);
    assert.equal(res.reason, 'inflection', `${input} should be inflection`);
    assert.equal(res.plain, expectedPlain, `${input} -> ${expectedPlain}`);
    assert.equal(res.message, `Use the plain form: ${expectedPlain}`);
  }
});

test('computeBreakCosts preserves unique letter order and excludes used or broken words', () => {
  const entry = {
    id: 'mix',
    say: 'MIX',
    gloss: 'sample',
    tier: 1,
    best: 5,
    words: ['MASSIVE', 'MIGHTY', 'VAST', 'GRAND', 'JUMBO', 'HEFTY']
  };
  // Already used: GRAND; already broken: J (so JUMBO is blocked)
  // After accepting MASSIVE, remaining sayable words are: MIGHTY, VAST, HEFTY
  const costs = rules.computeBreakCosts(
    'MASSIVE',
    entry,
    new Set(['GRAND']),
    new Set(['J'])
  );

  assert.deepEqual(costs, [
    { letter: 'M', cost: 1 }, // MIGHTY
    { letter: 'A', cost: 1 }, // VAST (GRAND is already used)
    { letter: 'S', cost: 1 }, // VAST
    { letter: 'I', cost: 1 }, // MIGHTY
    { letter: 'V', cost: 1 }, // VAST
    { letter: 'E', cost: 1 }  // HEFTY
  ]);
});

test('starsForCount enforces best - 1 for 3 stars and strict intermediate 2-star boundaries', () => {
  // best = 10 -> 3*: 9, 2*: 6, 1*: 3
  assert.deepEqual(
    [0, 2, 3, 5, 6, 8, 9, 10].map((n) => rules.starsForCount(n, 10)),
    [0, 0, 1, 1, 2, 2, 3, 3]
  );

  // best = 8 -> 3*: 7, 2*: 5, 1*: 3
  assert.deepEqual(
    [2, 3, 4, 5, 6, 7].map((n) => rules.starsForCount(n, 8)),
    [0, 1, 1, 2, 2, 3]
  );

  // best = 6 -> 3*: 5, 2*: 4, 1*: 3
  assert.deepEqual(
    [2, 3, 4, 5].map((n) => rules.starsForCount(n, 6)),
    [0, 1, 2, 3]
  );

  // best = 5 -> 3*: 4, 1*: 3 (no distinct integer strictly between 3 and 4)
  assert.deepEqual(
    [2, 3, 4, 5].map((n) => rules.starsForCount(n, 5)),
    [0, 1, 3, 3]
  );

  // Fallback when best is omitted defaults to best=8 (3*: 7, 2*: 5, 1*: 3)
  assert.deepEqual(
    [2, 3, 4, 5, 6, 7].map((n) => rules.starsForCount(n)),
    [0, 1, 1, 2, 2, 3]
  );
});
