import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { story } from '../src/story.js';

test('the scene captions include the final two sentences of the story', () => {
  const captions = readFileSync(new URL('../public/media/maya-and-the-rabbit.vtt', import.meta.url), 'utf8');
  const text = captions.split(/\r?\n/).filter(line => line && !line.includes('-->')).join(' ');
  const ending = story.paragraphs.at(-1).split('. ').slice(-2).join('. ');
  assert.ok(text.endsWith(ending), `Missing ending: ${ending}`);
});
