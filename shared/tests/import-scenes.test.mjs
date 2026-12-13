import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSceneText, validateImportedScenes } from '../scene-import.mjs';

test('parses pipe-separated scenes, normalizes times and leaves missing times empty', () => {
  assert.deepEqual(parseSceneText('01 | Opening at the diner | 8:00 AM\n04 | Maya waits | 14:30\n07 | Closing conversation'), [
    { number: '01', description: 'Opening at the diner', time: '08:00' },
    { number: '04', description: 'Maya waits', time: '14:30' },
    { number: '07', description: 'Closing conversation', time: '' },
  ]);
});

test('parses common numbered notes without guessing a time from a scene number', () => {
  assert.deepEqual(parseSceneText('Scene 12A: INT. DINER — Maya enters at 9:30 am\n2. EXT. STREET — A late arrival\nUnnumbered sunset'), [
    { number: '12A', description: 'INT. DINER — Maya enters', time: '09:30' },
    { number: '2', description: 'EXT. STREET — A late arrival', time: '' },
    { number: '', description: 'Unnumbered sunset', time: '' },
  ]);
});

test('validates model output, strips extra properties and rejects invalid or oversized results', () => {
  assert.deepEqual(validateImportedScenes({ scenes: [{ number: '1', description: 'Opening', time: '', ignored: 'x' }] }), [{ number: '1', description: 'Opening', time: '' }]);
  for (const value of [null, { scenes: [null] }, { scenes: [{ number: '1', description: 'x', time: '25:00' }] }, { scenes: [{ number: 1, description: 'x', time: '' }] }, { scenes: [{ number: '', description: ' ', time: '' }] }, { scenes: Array(51).fill({ number: '1', description: 'x', time: '' }) }]) {
    assert.throws(() => validateImportedScenes(value));
  }
});

test('rejects empty or oversized pasted lists and never silently truncates scenes', () => {
  assert.throws(() => parseSceneText('   '));
  assert.throws(() => parseSceneText('x'.repeat(12001)));
  assert.throws(() => parseSceneText(Array(51).fill('Scene').join('\n')));
});
