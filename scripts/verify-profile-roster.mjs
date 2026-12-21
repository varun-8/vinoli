import assert from 'node:assert/strict';
import { chartProfileRoster } from '../mobile/src/services/profileRoster.ts';

const self = { id: 'self-10', relation: 'self' };
const parent = { id: 'parent-30', relation: 'parent' };
const other = { id: 'other-20', relation: 'other' };
const sample = { id: 'sample-aditya', relation: 'self' };
const saved = Object.freeze([parent, other, self]);
assert.deepEqual(chartProfileRoster(saved), { owner: self, profiles: [self, parent, other] });
assert.deepEqual(saved, [parent, other, self]);
assert.deepEqual(chartProfileRoster([parent, sample]), { owner: undefined, profiles: [parent, sample] });
assert.deepEqual(chartProfileRoster([parent, other]), { owner: undefined, profiles: [parent, other] });
assert.deepEqual(chartProfileRoster([]), { owner: undefined, profiles: [] });
const olderSelf = { id: 'self-1', relation: 'self' };
assert.deepEqual(chartProfileRoster([parent, self, other, olderSelf]), { owner: self, profiles: [self, parent, other, olderSelf] });
console.log('Saved chart roster: 6 checks passed');
