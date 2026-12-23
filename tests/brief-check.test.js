'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { checkBrief, verdict } = require('../brief-check.js');

const read = f => fs.readFileSync(path.join(__dirname, '..', 'examples', f), 'utf8');

test('a complete brief scores six of six', () => {
  const r = checkBrief(read('partner-report.txt'));
  assert.strictEqual(r.score, 6);
  assert.strictEqual(verdict(r), 'ready to hand over');
});

test('a vague brief is too vague', () => {
  const r = checkBrief(read('vague.txt'));
  assert.ok(r.score <= 2);
  assert.strictEqual(verdict(r), 'too vague, rewrite it');
});

test('a password in the brief is flagged', () => {
  const r = checkBrief(read('leaky.txt'));
  assert.strictEqual(r.secret, true);
  assert.strictEqual(verdict(r), 'not safe to hand over');
});

test('an empty brief throws', () => {
  assert.throws(() => checkBrief('   '), /empty/);
});
