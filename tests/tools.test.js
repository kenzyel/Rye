import test from 'node:test';
import assert from 'node:assert/strict';

import { AppError } from '../src/core/error-handler.js';
import { evaluateMath } from '../src/utils/math-eval.js';
import { convertUnit, plugins as utilPlugins } from '../src/plugins/tools/utilities.js';

test('evaluateMath computes arithmetic safely and rejects code injection', () => {
  assert.equal(evaluateMath('(12 + 8) * 3 / 2'), 30);
  assert.equal(evaluateMath('2 ^ 3 + 1'), 9);
  assert.equal(evaluateMath('-5 + 10'), 5);
  assert.throws(() => evaluateMath('10 / 0'), AppError);
  assert.throws(() => evaluateMath('process.exit(1)'), AppError);
});

test('convertUnit and utility plugins work as expected', async () => {
  assert.equal(convertUnit(100, 'c', 'f'), 212);
  assert.equal(convertUnit(2, 'gb', 'mb'), 2048);
  assert.equal(convertUnit(10, 'kg', 'km'), null);

  const b64Cmd = utilPlugins.find((p) => p.name === 'b64');
  const replies = [];
  await b64Cmd.execute({
    args: ['enc', 'Halo RYE'],
    reply: async (t) => replies.push(t),
  });
  assert.equal(replies[0], 'SGFsbyBSWUU=');

  await b64Cmd.execute({
    args: ['dec', 'SGFsbyBSWUU='],
    reply: async (t) => replies.push(t),
  });
  assert.equal(replies[1], 'Halo RYE');
});
