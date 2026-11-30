#!/usr/bin/env node
// Checks the cards. Run it before you push:
//
//   node scripts/check-cards.js
//
// On a pull request, GitHub runs it with --base origin/main, which adds three
// rules: one card per pull request, nothing but that card, and no overwriting
// a colleague's card. Pull requests that pass are merged without review.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DAYS, cardPath, parseCard, validateCard } from '../js/card-format.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const baseFlag = process.argv.indexOf('--base');
const base = baseFlag > -1 ? process.argv[baseFlag + 1] : null;

const problems = [];
const free = [];
const days = Array.from({ length: DAYS }, (_, i) => i + 1);
const expected = new Set(days.map((d) => cardPath(d)));

// 1. Every card file exists and is well formed.
for (const day of days) {
  const path = cardPath(day);
  if (!existsSync(join(root, path))) {
    problems.push(`${path}: the file is missing. Card files are never deleted or renamed.`);
    continue;
  }
  const card = parseCard(readFileSync(join(root, path), 'utf8'));
  for (const p of validateCard(card)) problems.push(`${path}: ${p}`);
  if (!card.error && !card.filled) free.push(day);
}

// 2. Nothing else lives in cards/.
for (const name of readdirSync(join(root, 'cards'))) {
  if (!expected.has(`cards/${name}`) && !name.startsWith('.')) {
    problems.push(`cards/${name}: unexpected file. The cards are 01.md to ${DAYS}.md; edit one of those.`);
  }
}

// 3. On a pull request: one card, and not somebody else's.
if (base) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const changed = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
  const changedCards = changed.filter((f) => expected.has(f));
  const freeList = free.filter((d) => !changedCards.includes(cardPath(d))).join(', ') || 'none';

  if (changedCards.length > 1) {
    problems.push(
      `this pull request changes ${changedCards.length} cards (${changedCards.join(', ')}). ` +
        'One card per pull request: open a separate branch for each.'
    );
  }
  const others = changed.filter((f) => !expected.has(f));
  if (others.length) {
    problems.push(
      `this pull request changes files that are not cards (${others.join(', ')}). ` +
        'A card pull request changes one file in cards/ and nothing else. ' +
        'Changes to the website itself are merged by the maintainer.'
    );
  }
  for (const path of changedCards) {
    let before;
    try {
      before = parseCard(git('show', `${base}:${path}`));
    } catch {
      continue; // the file is new on this branch
    }
    if (!before.filled || before.error) continue;
    const after = existsSync(join(root, path)) ? parseCard(readFileSync(join(root, path), 'utf8')) : {};
    if ((after.from || '').toLowerCase() !== before.from.toLowerCase()) {
      problems.push(
        `${path}: this door is already taken by ${before.from}. ` +
          `Move your text to a free door. Free doors right now: ${freeList}.`
      );
    }
  }
}

if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length > 1 ? 's' : ''} found:\n`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  console.error('');
  process.exit(1);
}
console.log(`All cards are fine. ${DAYS - free.length} of ${DAYS} doors are filled.`);
console.log(free.length ? `Free doors: ${free.join(', ')}.` : 'No free doors left.');
