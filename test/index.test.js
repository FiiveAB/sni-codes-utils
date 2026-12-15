const test = require('node:test');
const assert = require('node:assert/strict');
const { validateSniCode, searchSniCodes, getSniCodeDetails, autocomplete } = require('../src');

test('validateSniCode - valid code', () => {
  assert.equal(validateSniCode('62010'), true, 'Should return true for a valid SNI code');
});

test('validateSniCode - invalid code', () => {
  assert.equal(validateSniCode('99999'), false, 'Should return false for an invalid SNI code');
});

test('searchSniCodes - search by keyword', () => {
  const results = searchSniCodes('programmering');
  assert.equal(results.length, 1, 'Should find one result for "programmering"');
  assert.equal(results[0].description, 'Dataprogrammering', 'Result description should match');
});

test('searchSniCodes - no matches', () => {
  const results = searchSniCodes('notarealjob');
  assert.equal(results.length, 0, 'Should find no results for an invalid keyword');
});

test('searchSniCodes - no duplicate codes in results', () => {
  const codes = searchSniCodes('och').map(result => result.code);
  assert.equal(new Set(codes).size, codes.length, 'Each code should appear once');
});

test('searchSniCodes - keywords matching Object.prototype members', () => {
  for (const keyword of ['constructor', '__proto__', 'toString']) {
    assert.deepEqual(searchSniCodes(keyword), [], `"${keyword}" should not throw or match`);
    assert.deepEqual(autocomplete(keyword), [], `"${keyword}" should not throw or match`);
  }
});

test('getSniCodeDetails - valid code', () => {
  const details = getSniCodeDetails('01131');
  assert.deepEqual(details, { code: '01131', description: 'Potatisodling' }, 'Should return correct details');
});
