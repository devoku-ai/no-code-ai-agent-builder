#!/usr/bin/env node
// brief-check.js: score a plain language agent job brief on six parts.
// Core Node only. No network, no model calls.
'use strict';
const fs = require('fs');

const PARTS = [
  { id: 'job', label: 'The job in one sentence',
    test: /\b(check|pull|collect|update|send|write|find|compare|track|summari[sz]e|fill|download|monitor|catch|flag|prepare|draft)\b/i,
    hint: 'Start with a verb and a noun, for example "Pull partner clicks into the sheet".' },
  { id: 'where', label: 'Where the work happens',
    test: /\b(portal|site|website|sheet|spreadsheet|inbox|mailbox|crm|dashboard|admin|folder|repo|https?:\/\/\S+)/i,
    hint: 'Name the portal, sheet, inbox or folder the agent should open.' },
  { id: 'when', label: 'When it runs',
    test: /\b(every|daily|weekly|monthly|hourly|each (day|week|morning)|on (monday|tuesday|wednesday|thursday|friday|weekdays)|at \d{1,2}(:\d{2})?\s?(a\.?m\.?|p\.?m\.?)?)/i,
    hint: 'Give a rhythm such as "every Monday at 8 a.m.".' },
  { id: 'result', label: 'Where the result goes',
    test: /\b(email me|e-?mail|send (me|it|the)|write (it )?(to|into)|update the|post (it )?to|save (it )?to|add (a )?row|message me|report)\b/i,
    hint: 'Say who gets the result and where, for example "email me" or "add a row to the sheet".' },
  { id: 'good', label: 'What a good result looks like',
    test: /\b(only|more than|fewer than|less than|at least|over \d|under \d|\d+\s?%|\d+ (clicks|rows|items|lines)|if .+ (then|,))/i,
    hint: 'Add a rule that tells noise from news, such as "only partners with 10 or more clicks".' },
  { id: 'stop', label: 'When to stop and ask',
    test: /\b(ask me|check with me|tell me|do not (pay|send|delete|submit)|don't (pay|send|delete|submit)|never (pay|send|delete|submit)|before (sending|paying|submitting|deleting)|approval|stop and)\b/i,
    hint: 'Add one line such as "Never pay an invoice. Ask me first."' },
];

const SECRET = /\b(pass(word|wd)?|pwd|api[_ -]?key|token|secret)\s*[:=]\s*\S+/i;

function checkBrief(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('brief is empty');
  }
  const results = PARTS.map(p => ({ id: p.id, label: p.label, ok: p.test.test(text), hint: p.hint }));
  const score = results.filter(r => r.ok).length;
  const secret = SECRET.test(text);
  return { results, score, total: PARTS.length, secret };
}

function render(report) {
  const lines = ['| Part | Found | Fix |', '|---|---|---|'];
  for (const r of report.results) {
    lines.push(`| ${r.label} | ${r.ok ? 'yes' : 'no'} | ${r.ok ? '' : r.hint} |`);
  }
  lines.push('');
  lines.push(`Score: ${report.score} of ${report.total}`);
  if (report.secret) {
    lines.push('Secret in brief: yes. Remove it and store the login in a vault.');
  }
  lines.push(`Verdict: ${verdict(report)}`);
  return lines.join('\n');
}

function verdict(report) {
  if (report.secret) return 'not safe to hand over';
  if (report.score === report.total) return 'ready to hand over';
  if (report.score >= 4) return 'nearly ready, fill the gaps first';
  return 'too vague, rewrite it';
}

function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log('usage: node brief-check.js BRIEF.txt');
    return args.length === 0 ? 2 : 0;
  }
  let text;
  try {
    text = fs.readFileSync(args[0], 'utf8');
  } catch (e) {
    console.error(`error: cannot open ${args[0]}: ${e.code === 'ENOENT' ? 'No such file or directory' : e.message}`);
    return 2;
  }
  let report;
  try {
    report = checkBrief(text);
  } catch (e) {
    console.error(`error: ${args[0]}: ${e.message}`);
    return 2;
  }
  console.log(render(report));
  return report.secret ? 1 : 0;
}

if (require.main === module) {
  process.exit(main(process.argv));
}
module.exports = { checkBrief, render, verdict };
