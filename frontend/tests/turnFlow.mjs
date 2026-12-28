import assert from 'node:assert/strict';
import { getTurnEndpoint, offlineNextTurn } from '../src/lib/turnFlow.js';

assert.equal(getTurnEndpoint('', 20, 20), null);
assert.equal(getTurnEndpoint('Yes', 6, 6).send, false);
assert.equal(getTurnEndpoint('Yes', 7, 7).send, true);
assert.equal(getTurnEndpoint('I tested the service under load', 8, 0.5), null);
assert.equal(getTurnEndpoint('I tested the service under load', 2, 8).send, false);
assert.equal(getTurnEndpoint('I tested the service under load', 3.2, 3.2).send, true);
assert.equal(getTurnEndpoint('I chose caching because', 5, 5).send, false);
assert.equal(getTurnEndpoint('I chose caching because', 6, 6).send, true);
assert.equal(getTurnEndpoint('Not sure', 4, 4).send, false);
assert.equal(getTurnEndpoint('Not sure', 6, 6).send, true);

const questions = [
  { category: 'technical', text: 'Explain caching', max_followups: 1 },
  { category: 'intro', text: 'Next question' },
];
const input = {
  questions,
  index: 0,
  answer: 'I used a cache for repeated requests',
  allowFollowup: true,
  followupsUsed: 0,
};
assert.equal(offlineNextTurn(input).action, 'followup');
assert.equal(offlineNextTurn({ ...input, followupsUsed: 1 }).action, 'next_question');
assert.equal(offlineNextTurn({ ...input, answer: 'I do not know' }).action, 'next_question');
assert.equal(offlineNextTurn({ ...input, allowFollowup: false }).spoken_text, 'Next question');
assert.equal(offlineNextTurn({ ...input, index: 1 }).action, 'finish');
console.log('PASS interview endpoint and offline turn routing');
