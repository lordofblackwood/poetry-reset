import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pieceLines, workshopQuestions } from '../assets/js/workshop.js';

test('blank pages invite a personal beginning and duplicate lines remain selectable', () => {
  assert.ok(workshopQuestions([], undefined, 'develop').length > 1);
  assert.deepEqual(pieceLines('look\n\nlook', 'look').map(line => line.key), ['Notes0','Notes2','Draft0']);
});
test('questions follow dialogue, memory, turns, and the chosen craft goal', () => {
  const lines = pieceLines('I miss the smell of burnt toast.', 'She said “leave the light on”.\nI came home but nobody asked why.');
  assert.match(workshopQuestions(lines, lines[0], 'develop')[0], /burnt toast/);
  assert.match(workshopQuestions(lines, lines[1], 'continue')[0], /leave the light on.*who moves first/i);
  assert.match(workshopQuestions(lines, lines[2], 'revise')[0], /before it.*line break/);
  assert.ok(workshopQuestions(lines, lines[2], 'continue').some(q => q.includes('leave the light on')));
});
test('every goal offers distinct alternatives for a one-word line', () => {
  const lines = pieceLines('', 'Salt');
  for (const focus of ['develop','continue','revise']) {
    const questions = workshopQuestions(lines, lines[0], focus);
    assert.ok(new Set(questions).size >= 2);
    assert.ok(questions.some(q => q.includes('Salt')));
  }
});
