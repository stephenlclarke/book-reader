import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { story } from '../src/story.js';

test('the scene captions match the entire story word for word', () => {
  const captions = readFileSync(new URL('../public/media/maya-and-the-rabbit.vtt', import.meta.url), 'utf8');
  const cues = captions.trim().split(/\r?\n\r?\n/);
  assert.equal(cues.shift(), 'WEBVTT');
  const text = cues.map(cue => cue.split(/\r?\n/).slice(1).join(' ')).join(' ');
  assert.equal(text, story.paragraphs.join(' '));
});
