const test = require('node:test');
const assert = require('node:assert/strict');
const { validateSniCode, searchSniCodes, getSniCodeDetails, autocomplete, debouncedAutocomplete } = require('../src');
const sniCodes2025 = require('../src/sni_codes_2025.json');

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

const SNI_2025 = { version: '2025' };

test('SNI 2025 - data is complete and well-formed', () => {
  const codes = sniCodes2025.map(sni => sni.code);
  assert.equal(codes.length, 835);
  assert.equal(new Set(codes).size, 835);
  for (const { code, description } of sniCodes2025) {
    assert.match(code, /^\d{5}$/);
    assert.ok(description && description === description.trim(), `Bad description for ${code}`);
  }
});

test('SNI 2025 - validates against the selected version', () => {
  assert.equal(validateSniCode('62100', SNI_2025), true);
  assert.equal(validateSniCode('62010', SNI_2025), false);
  assert.equal(validateSniCode('62100'), false);
  assert.equal(validateSniCode('62010', { version: '2007' }), true);
});

test('SNI 2025 - same code can have different meanings', () => {
  assert.equal(getSniCodeDetails('20510').description, 'Sprängämnestillverkning');
  assert.equal(getSniCodeDetails('20510', SNI_2025).description, 'Tillverkning av flytande biobränslen');
  assert.equal(getSniCodeDetails('62010', SNI_2025), null);
});

test('SNI 2025 - search results are not shared between versions', () => {
  for (const keyword of ['dataprogrammering', 'dataprogramering']) {
    assert.equal(searchSniCodes(keyword)[0].code, '62010');
    assert.equal(searchSniCodes(keyword, SNI_2025)[0].code, '62100');
    assert.equal(searchSniCodes(keyword)[0].code, '62010');
  }
});

test('SNI 2025 - autocomplete uses the selected version', () => {
  assert.deepEqual(autocomplete('biobränslen'), []);
  assert.deepEqual(autocomplete('biobränslen', SNI_2025), ['Tillverkning av flytande biobränslen']);
});

test('unknown SNI version throws', () => {
  for (const fn of [validateSniCode, searchSniCodes, getSniCodeDetails, autocomplete, debouncedAutocomplete]) {
    assert.throws(() => fn('62010', { version: '2002' }), /Unknown SNI version: 2002/);
    assert.throws(() => fn('62010', { version: 2025 }), /Use one of the strings: '2007', '2025'/);
    assert.throws(() => fn('62100', '2025'), TypeError);
  }
});

test('null options use the default version', () => {
  assert.equal(validateSniCode('62010', null), true);
  assert.equal(validateSniCode('62100', null), false);
});

test('functions still work as array callbacks', () => {
  assert.deepEqual(['62010', '99999'].map(validateSniCode), [true, false]);
});
